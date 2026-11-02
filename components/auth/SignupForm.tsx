"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ImagePlus, MailCheck, X } from "lucide-react";
import {
  checkEmailAvailable, checkNicknameAvailable, EMAIL_RE, resendConfirmation, safeNext, signUp, validateAvatar,
  validateNickname, validatePassword,
} from "@/lib/auth";
import { CATEGORY_LABEL } from "@/lib/catalog";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import type { CategoryId } from "@/lib/types";
import { Banner, Field, NotConfigured, PrimaryButton, SideButton } from "./AuthShell";

type Key = "email" | "nickname" | "password" | "confirm" | "terms" | "privacy" | "avatar" | "form";
type Check = { value: string; ok: boolean } | null;

export function SignupForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const [f, setF] = useState({ email: "", nickname: "", password: "", confirm: "" });
  const [agree, setAgree] = useState({ terms: false, privacy: false, marketing: false });
  const [interests, setInterests] = useState<CategoryId[]>([]);
  const [avatar, setAvatar] = useState<{ file: File; url: string } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [emailCheck, setEmailCheck] = useState<Check>(null);
  const [nickCheck, setNickCheck] = useState<Check>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (session.status === "disabled") return <NotConfigured />;
  if (session.user) {
    return (
      <Banner>
        이미 {session.profile?.nickname ?? session.user.email}님으로 로그인되어 있어요.{" "}
        <Link href="/mypage" className="font-bold underline">마이페이지로 가기</Link>
      </Banner>
    );
  }

  // 인증 메일 발송 완료 화면
  if (sentTo) {
    return (
      <div className="space-y-5">
        <div className="rounded-[22px] bg-butter-soft p-6 text-center">
          <MailCheck className="mx-auto" size={36} />
          <p className="mt-3 text-lg font-bold">가입 신청이 완료되었어요!</p>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            <b className="text-ink">{sentTo}</b>로 인증 메일을 보냈어요.
            <br />
            메일의 링크를 누르면 가입이 완료되고 바로 로그인돼요.
          </p>
        </div>
        <p className="text-center text-xs text-sub">메일이 오지 않았다면 스팸함을 확인하거나 다시 보내 주세요.</p>
        <button
          type="button"
          onClick={async () => {
            const r = await resendConfirmation(sentTo);
            toast(r.ok ? "인증 메일을 다시 보냈어요" : r.error, r.ok ? "info" : "error");
          }}
          className="h-12 w-full rounded-full bg-ivory text-[15px] font-medium hover:bg-butter-soft"
        >
          인증 메일 다시 보내기
        </button>
      </div>
    );
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };
  const allAgreed = agree.terms && agree.privacy && agree.marketing;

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
  const emailOk = emailCheck?.ok && emailCheck.value === f.email.trim().toLowerCase();
  const nickOk = nickCheck?.ok && nickCheck.value === f.nickname.trim();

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
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const e = validate();
        setErrors(e);
        if (Object.keys(e).length) return;
        setBusy(true);
        const r = await signUp({ email: f.email, password: f.password, nickname: f.nickname, interests, marketing: agree.marketing, avatar: avatar?.file ?? null });
        setBusy(false);
        if (!r.ok) {
          const key: Key = r.error.includes("이메일") ? "email" : r.error.includes("닉네임") ? "nickname" : r.error.includes("비밀번호") ? "password" : "form";
          return setErrors({ [key]: r.error });
        }
        if (r.value.signedIn) {
          toast("가입이 완료되었어요. 환영해요!");
          router.replace(next === "/" ? "/mypage" : next);
        } else {
          setSentTo(f.email.trim());
        }
      }}
    >
      <Field
        label="이메일" required type="email" autoComplete="email" placeholder="example@email.com" value={f.email}
        onChange={(e) => { set("email")(e); setEmailCheck(null); }}
        error={errors.email} success={emailOk ? "사용할 수 있는 이메일이에요." : null} hint="로그인 아이디로 사용돼요."
        action={<SideButton onClick={doEmailCheck}>중복 확인</SideButton>}
      />
      <Field
        label="닉네임" required autoComplete="nickname" placeholder="2~12자 (한글·영문·숫자·_)" maxLength={12} value={f.nickname}
        onChange={(e) => { set("nickname")(e); setNickCheck(null); }}
        error={errors.nickname} success={nickOk ? "사용할 수 있는 닉네임이에요." : null} hint="교환마켓과 마이페이지에 표시돼요."
        action={<SideButton onClick={doNickCheck}>중복 확인</SideButton>}
      />
      <Field label="비밀번호" required type="password" autoComplete="new-password" placeholder="영문+숫자 포함 8자 이상" value={f.password} onChange={set("password")} error={errors.password} />
      <Field label="비밀번호 확인" required type="password" autoComplete="new-password" placeholder="비밀번호를 한 번 더 입력" value={f.confirm} onChange={set("confirm")} error={errors.confirm} success={f.confirm && f.confirm === f.password ? "비밀번호가 일치해요." : null} />

      {/* 선택 항목 */}
      <fieldset className="space-y-4 rounded-[20px] bg-ivory p-5">
        <legend className="sr-only">선택 입력 항목</legend>
        <p className="text-sm font-bold">선택 정보 <span className="font-normal text-sub">· 입력하지 않아도 가입할 수 있어요</span></p>
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-white">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- 업로드 전 로컬 미리보기(blob URL)
              <img src={avatar.url} alt="프로필 미리보기" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus size={22} className="text-sub" />
            )}
          </span>
          <div className="text-sm">
            <label className="inline-flex h-9 cursor-pointer items-center rounded-full bg-white px-4 font-bold ring-1 ring-line hover:bg-butter-soft">
              프로필 이미지 선택
              <input
                type="file" accept="image/png,image/jpeg,image/webp" className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const invalid = validateAvatar(file);
                  if (invalid) return setErrors((p) => ({ ...p, avatar: invalid }));
                  setErrors((p) => ({ ...p, avatar: undefined }));
                  setAvatar({ file, url: URL.createObjectURL(file) });
                }}
              />
            </label>
            {avatar && (
              <button type="button" onClick={() => setAvatar(null)} className="ml-2 inline-flex items-center gap-0.5 text-xs text-sub hover:text-ink">
                <X size={13} /> 삭제
              </button>
            )}
            <p className="mt-1 text-xs text-sub">PNG·JPG·WEBP, 2MB 이하</p>
            {errors.avatar && <p className="mt-1 text-xs font-medium">⚠ {errors.avatar}</p>}
          </div>
        </div>
        <div>
          <p className="text-sm font-bold">관심 카테고리</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.entries(CATEGORY_LABEL) as [CategoryId, string][]).map(([id, label]) => {
              const on = interests.includes(id);
              return (
                <button
                  key={id} type="button" aria-pressed={on}
                  onClick={() => setInterests((p) => (on ? p.filter((x) => x !== id) : [...p, id]))}
                  className={`h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors ${on ? "bg-butter font-bold" : "bg-white hover:bg-butter-soft"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </fieldset>

      {/* 약관 동의 */}
      <fieldset className="rounded-[20px] ring-1 ring-line">
        <legend className="sr-only">약관 동의</legend>
        <label className="flex cursor-pointer items-center gap-3 border-b border-line px-5 py-4">
          <input type="checkbox" checked={allAgreed} onChange={(e) => {
            const v = e.target.checked;
            setAgree({ terms: v, privacy: v, marketing: v });
            setErrors((p) => ({ ...p, terms: undefined, privacy: undefined }));
          }} className="h-5 w-5 accent-[#F5C84C]" />
          <span className="text-[15px] font-bold">전체 동의</span>
        </label>
        <div className="space-y-3 px-5 py-4 text-sm">
          {([
            ["terms", "[필수] 이용약관 동의", "/terms"],
            ["privacy", "[필수] 개인정보 수집 및 이용 동의", "/privacy"],
            ["marketing", "[선택] 마케팅 정보 수신 동의", null],
          ] as const).map(([k, label, href]) => (
            <div key={k}>
              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={agree[k]} onChange={(e) => {
                    setAgree((p) => ({ ...p, [k]: e.target.checked }));
                    setErrors((p) => ({ ...p, [k]: undefined }));
                  }} className="h-4.5 w-4.5 accent-[#F5C84C]" />
                  <span className={k === "marketing" ? "text-ink/80" : ""}>{label}</span>
                </label>
                {href && (
                  <Link href={href} target="_blank" className="shrink-0 text-xs text-sub underline underline-offset-2 hover:text-ink">
                    전문 보기
                  </Link>
                )}
              </div>
              {k === "privacy" && (
                <p className="ml-7.5 mt-1 text-xs leading-relaxed text-sub">수집 항목: 이메일, 닉네임, 비밀번호(암호화) · 선택: 프로필 이미지, 관심 카테고리 · 보유 기간: 회원 탈퇴 시까지</p>
              )}
              {k === "marketing" && <p className="ml-7.5 mt-1 text-xs text-sub">신규 가챠 오픈·이벤트 소식을 이메일로 받아요. 동의하지 않아도 가입할 수 있어요.</p>}
              {k !== "marketing" && errors[k] && <p className="ml-7.5 mt-1 text-xs font-medium">⚠ {errors[k]}</p>}
            </div>
          ))}
        </div>
      </fieldset>

      {errors.form && <Banner tone="error">{errors.form}</Banner>}
      <PrimaryButton busy={busy}>{busy ? "가입 중…" : "회원가입"}</PrimaryButton>
      <p className="text-center text-sm text-sub">
        이미 계정이 있나요?{" "}
        <Link href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ink underline underline-offset-4">
          로그인
        </Link>
      </p>
    </form>
  );
}
