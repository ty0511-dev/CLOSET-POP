"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { checkNicknameAvailable, completeOnboarding, safeNext, validateNickname } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Button, Field, SideButton, Spinner } from "@/components/ui";
import { Consents, NO_AGREE } from "./Consents";

/** 간편 로그인으로 처음 들어온 회원의 가입 마무리 — 닉네임 + 약관 동의 */
export function WelcomeForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const [nickname, setNickname] = useState("");
  const [nickCheck, setNickCheck] = useState<{ value: string; ok: boolean } | null>(null);
  const [agree, setAgree] = useState(NO_AGREE);
  const [errors, setErrors] = useState<{ nickname?: string; terms?: string; privacy?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const status = session.status;
  const hasUser = Boolean(session.user);
  const onboarded = Boolean(session.profile?.onboarded);
  useEffect(() => {
    if (status !== "ready") return;
    if (!hasUser) router.replace("/login?next=/welcome");
    else if (onboarded) router.replace(next === "/" ? "/closet" : next);
  }, [status, hasUser, onboarded, router, next]);

  if (status !== "ready" || !hasUser || onboarded) return <Spinner />;

  const nickOk = nickCheck?.ok && nickCheck.value === nickname.trim();
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const e: typeof errors = {};
        const invalid = validateNickname(nickname);
        if (invalid) e.nickname = invalid;
        else if (!nickOk) e.nickname = "닉네임 중복 확인을 해 주세요.";
        if (!agree.terms) e.terms = "이용약관에 동의해 주세요.";
        if (!agree.privacy) e.privacy = "개인정보 수집·이용에 동의해 주세요.";
        setErrors(e);
        if (Object.keys(e).length) return;
        setBusy(true);
        const r = await completeOnboarding(nickname, agree.marketing);
        setBusy(false);
        if (!r.ok) return setErrors(r.error.includes("닉네임") ? { nickname: r.error } : { form: r.error });
        toast("가입을 환영해요! 가입 포인트 100P가 적립됐어요");
        router.replace(next === "/" ? "/closet" : next);
      }}
    >
      <Field
        label="닉네임" required placeholder="2~12자 (한글·영문·숫자·_)" maxLength={12} value={nickname}
        onChange={(e) => { setNickname(e.target.value); setNickCheck(null); setErrors((p) => ({ ...p, nickname: undefined })); }}
        error={errors.nickname} success={nickOk ? "사용할 수 있는 닉네임이에요." : null} hint="커뮤니티에 표시돼요."
        action={
          <SideButton
            onClick={async () => {
              const invalid = validateNickname(nickname);
              if (invalid) return setErrors((p) => ({ ...p, nickname: invalid }));
              const r = await checkNicknameAvailable(nickname);
              if (!r.ok) return setErrors((p) => ({ ...p, nickname: r.error }));
              setNickCheck({ value: nickname.trim(), ok: r.value });
              if (!r.value) setErrors((p) => ({ ...p, nickname: "이미 사용 중인 닉네임이에요." }));
            }}
          >
            중복 확인
          </SideButton>
        }
      />
      <Consents agree={agree} onChange={(a) => { setAgree(a); setErrors((p) => ({ ...p, terms: undefined, privacy: undefined })); }} errors={errors} social />
      {errors.form && <Banner tone="error">{errors.form}</Banner>}
      <Button type="submit" busy={busy} className="w-full">
        {busy ? "저장 중…" : "시작하기"}
      </Button>
    </form>
  );
}
