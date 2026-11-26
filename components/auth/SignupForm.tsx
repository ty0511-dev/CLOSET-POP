"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { checkEmailAvailable, checkNicknameAvailable, EMAIL_RE, resendConfirmation, safeNext, signUp, validateNickname, validatePassword } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Button, Field, SideButton } from "@/components/ui";
import { NotConfigured } from "./AuthShell";
import { Consents, NO_AGREE } from "./Consents";
import { SocialButtons } from "./SocialButtons";

type Key = "email" | "nickname" | "password" | "confirm" | "terms" | "privacy" | "form";
type Check = { value: string; ok: boolean } | null;

export function SignupForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const [f, setF] = useState({ email: "", nickname: "", password: "", confirm: "" });
  const [agree, setAgree] = useState(NO_AGREE);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [emailCheck, setEmailCheck] = useState<Check>(null);
  const [nickCheck, setNickCheck] = useState<Check>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (session.status === "disabled") return <NotConfigured />;
  if (session.user) {
    return (
      <Banner>
        이미 로그인되어 있어요. <Link href="/closet" className="font-bold underline">내 옷장으로 가기</Link>
      </Banner>
    );
  }

  if (sentTo) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-mist p-6 text-center">
          <MailCheck className="mx-auto" size={36} />
          <p className="mt-3 text-lg font-bold">인증 메일을 보냈어요</p>
          <p className="mt-2 text-sm leading-relaxed text-sub">
            <b className="text-ink">{sentTo}</b>로 보낸 메일의 링크를 누르면
            <br />
            가입이 완료되고 바로 로그인돼요.
          </p>
        </div>
        <Button
          variant="ghost"
          className="w-full"
          onClick={async () => {
            const r = await resendConfirmation(sentTo);
            toast(r.ok ? "인증 메일을 다시 보냈어요" : r.error, r.ok ? "info" : "error");
          }}
        >
          인증 메일 다시 보내기
        </Button>
      </div>
    );
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };
  const emailOk = emailCheck?.ok && emailCheck.value === f.email.trim().toLowerCase();
  const nickOk = nickCheck?.ok && nickCheck.value === f.nickname.trim();

  const doEmailCheck = async () => {
    if (!EMAIL_RE.test(f.email.trim())) return setErrors((p) => ({ ...p, email: "올바른 이메일 주소를 입력해 주세요." }));
    const r = await checkEmailAvailable(f.email);
    if (!r.ok) return setErrors((p) => ({ ...p, email: r.error }));
    setEmailCheck({ value: f.email.trim().toLowerCase(), ok: r.value });
    if (!r.value) setErrors((p) => ({ ...p, email: "이미 가입된 이메일이에요." }));
  };
  const doNickCheck = async () => {
    const invalid = validateNickname(f.nickname);
    if (invalid) return setErrors((p) => ({ ...p, nickname: invalid }));
    const r = await checkNicknameAvailable(f.nickname);
    if (!r.ok) return setErrors((p) => ({ ...p, nickname: r.error }));
    setNickCheck({ value: f.nickname.trim(), ok: r.value });
    if (!r.value) setErrors((p) => ({ ...p, nickname: "이미 사용 중인 닉네임이에요." }));
  };

  const validate = () => {
    const e: Partial<Record<Key, string>> = {};
    if (!EMAIL_RE.test(f.email.trim())) e.email = "올바른 이메일 주소를 입력해 주세요.";
    else if (!emailOk) e.email = "이메일 중복 확인을 해 주세요.";
    const nick = validateNickname(f.nickname);
    if (nick) e.nickname = nick;
    else if (!nickOk) e.nickname = "닉네임 중복 확인을 해 주세요.";
    const pw = validatePassword(f.password);
    if (pw) e.password = pw;
    if (!f.confirm) e.confirm = "비밀번호를 한 번 더 입력해 주세요.";
    else if (f.password !== f.confirm) e.confirm = "비밀번호가 일치하지 않아요.";
    if (!agree.terms) e.terms = "이용약관에 동의해 주세요.";
    if (!agree.privacy) e.privacy = "개인정보 수집·이용에 동의해 주세요.";
    return e;
  };

  return (
    <div className="space-y-5">
      <form
        noValidate
        className="space-y-5"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const e = validate();
          setErrors(e);
          if (Object.keys(e).length) return;
          setBusy(true);
          const r = await signUp({ email: f.email, password: f.password, nickname: f.nickname, marketing: agree.marketing });
          setBusy(false);
          if (!r.ok) {
            const key: Key = r.error.includes("이메일") ? "email" : r.error.includes("닉네임") ? "nickname" : r.error.includes("비밀번호") ? "password" : "form";
            return setErrors({ [key]: r.error });
          }
          if (r.value.signedIn) {
            toast("가입을 환영해요! 가입 포인트 100P가 적립됐어요");
            router.replace(next === "/" ? "/closet" : next);
          } else {
            setSentTo(f.email.trim());
          }
        }}
      >
        <Field
          label="이메일" required type="email" autoComplete="email" placeholder="example@email.com" value={f.email}
          onChange={(e) => { set("email")(e); setEmailCheck(null); }}
          error={errors.email} success={emailOk ? "사용할 수 있는 이메일이에요." : null}
          action={<SideButton onClick={doEmailCheck}>중복 확인</SideButton>}
        />
        <Field
          label="닉네임" required autoComplete="nickname" placeholder="2~12자 (한글·영문·숫자·_)" maxLength={12} value={f.nickname}
          onChange={(e) => { set("nickname")(e); setNickCheck(null); }}
          error={errors.nickname} success={nickOk ? "사용할 수 있는 닉네임이에요." : null} hint="커뮤니티에 표시돼요."
          action={<SideButton onClick={doNickCheck}>중복 확인</SideButton>}
        />
        <Field label="비밀번호" required type="password" autoComplete="new-password" placeholder="영문+숫자 포함 8자 이상" value={f.password} onChange={set("password")} error={errors.password} />
        <Field label="비밀번호 확인" required type="password" autoComplete="new-password" placeholder="비밀번호를 한 번 더 입력" value={f.confirm} onChange={set("confirm")} error={errors.confirm} success={f.confirm && f.confirm === f.password ? "비밀번호가 일치해요." : null} />
        <Consents agree={agree} onChange={(a) => { setAgree(a); setErrors((p) => ({ ...p, terms: undefined, privacy: undefined })); }} errors={errors} />
        {errors.form && <Banner tone="error">{errors.form}</Banner>}
        <Button type="submit" busy={busy} className="w-full">
          {busy ? "가입 중…" : "가입하기"}
        </Button>
      </form>
      <SocialButtons next={next} />
      <p className="text-center text-sm text-sub">
        이미 계정이 있나요?{" "}
        <Link href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ink underline underline-offset-4">
          로그인
        </Link>
      </p>
    </div>
  );
}
