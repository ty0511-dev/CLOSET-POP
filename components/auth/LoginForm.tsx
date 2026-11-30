"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { resendConfirmation, safeNext, signIn } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Button, Field } from "@/components/ui";
import { NotConfigured } from "./AuthShell";
import { SocialButtons } from "./SocialButtons";

const LINK_ERRORS: Record<string, string> = {
  confirm: "로그인 링크가 만료되었거나 이미 사용되었어요. 다시 시도해 주세요.",
  reset: "비밀번호 재설정 링크가 만료되었거나 이미 사용되었어요. 다시 요청해 주세요.",
  oauth: "간편 로그인을 완료하지 못했어요. 다시 시도해 주세요.",
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const linkError = LINK_ERRORS[params.get("error") ?? ""];
  const session = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const loggedIn = Boolean(session.user);
  useEffect(() => {
    if (loggedIn) router.replace(next);
  }, [loggedIn, router, next]);

  if (session.status === "disabled") return <NotConfigured />;
  if (session.user) return <div className="h-40" aria-busy="true" />;

  return (
    <div className="space-y-5">
      {linkError && <Banner tone="error">{linkError}</Banner>}
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setUnconfirmed(false);
          if (!email.trim() || !password) return setError("이메일과 비밀번호를 입력해 주세요.");
          setBusy(true);
          const res = await signIn(email, password, keep);
          setBusy(false);
          if (!res.ok) {
            setUnconfirmed(res.error.includes("인증"));
            return setError(res.error);
          }
          toast("로그인했어요");
          router.replace(next);
        }}
      >
        <Field label="이메일" type="email" autoComplete="email" placeholder="example@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="비밀번호" type="password" autoComplete="current-password" placeholder="비밀번호" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-4 w-4 accent-black" />
            로그인 상태 유지
          </label>
          <Link href="/forgot-password" className="text-sub underline-offset-4 hover:text-ink hover:underline">
            비밀번호 찾기
          </Link>
        </div>
        {error && (
          <Banner tone="error">
            {error}
            {unconfirmed && (
              <button
                type="button"
                onClick={async () => {
                  const r = await resendConfirmation(email);
                  toast(r.ok ? "인증 메일을 다시 보냈어요" : r.error, r.ok ? "info" : "error");
                }}
                className="mt-2 block font-bold underline"
              >
                인증 메일 다시 보내기
              </button>
            )}
          </Banner>
        )}
        <Button type="submit" busy={busy} className="w-full">
          {busy ? "로그인 중…" : "로그인"}
        </Button>
      </form>
      <SocialButtons next={next} />
      <p className="text-center text-sm text-sub">
        아직 회원이 아니신가요?{" "}
        <Link href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ink underline underline-offset-4">
          이메일로 가입
        </Link>
      </p>
      <p className="text-center text-sm">
        <Link href="/demo" className="text-sub underline underline-offset-4 hover:text-ink">로그인 없이 내 옷 사진으로 AI 코디 체험하기</Link>
      </p>
    </div>
  );
}
