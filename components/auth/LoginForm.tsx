"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { resendConfirmation, safeNext, signIn, signOut } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Field, NotConfigured, PrimaryButton } from "./AuthShell";

const LINK_ERRORS: Record<string, string> = {
  confirm: "인증 링크가 만료되었거나 이미 사용되었어요. 로그인해 보거나 인증 메일을 다시 받아 주세요.",
  reset: "비밀번호 재설정 링크가 만료되었거나 이미 사용되었어요. 다시 요청해 주세요.",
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

  if (session.status === "disabled") return <NotConfigured />;

  if (session.user) {
    return (
      <div className="rounded-[22px] bg-ivory p-6">
        <p className="font-bold">{session.profile?.nickname ?? session.user.email}님으로 로그인되어 있어요.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={next === "/" ? "/mypage" : next} className="inline-flex h-11 items-center rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">
            {next === "/" ? "마이페이지로" : "이전 페이지로"}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              toast("로그아웃했어요");
            }}
            className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-medium hover:bg-butter-soft"
          >
            다른 계정으로 로그인
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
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
          toast("로그인했어요. 반가워요!");
          router.replace(next);
        }}
      >
        <Field label="이메일" type="email" autoComplete="email" placeholder="example@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="비밀번호" type="password" autoComplete="current-password" placeholder="비밀번호" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-4.5 w-4.5 accent-[#F5C84C]" />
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
                className="mt-2 block font-bold text-butter underline"
              >
                인증 메일 다시 보내기
              </button>
            )}
          </Banner>
        )}
        <PrimaryButton busy={busy}>{busy ? "로그인 중…" : "로그인"}</PrimaryButton>
      </form>
      <p className="text-center text-sm text-sub">
        아직 회원이 아니신가요?{" "}
        <Link href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ink underline underline-offset-4">
          회원가입
        </Link>
      </p>
    </div>
  );
}
