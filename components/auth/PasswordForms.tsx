"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { EMAIL_RE, requestPasswordReset, setNewPassword, validatePassword } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Button, Field } from "@/components/ui";
import { NotConfigured } from "./AuthShell";

/** 비밀번호 찾기 — 재설정 링크 메일 발송 */
export function ForgotPasswordForm() {
  const session = useSession();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (session.status === "disabled") return <NotConfigured />;
  if (sent) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-mist p-6 text-center">
          <MailCheck className="mx-auto" size={36} />
          <p className="mt-3 text-lg font-bold">메일을 확인해 주세요</p>
          <p className="mt-2 text-sm leading-relaxed text-sub">
            <b className="text-ink">{email}</b>(으)로 가입된 계정이 있다면
            <br />
            비밀번호 재설정 링크를 보냈어요. 링크는 1시간 동안 유효해요.
          </p>
        </div>
        <Link href="/login" className="flex h-12 items-center justify-center rounded-full bg-mist text-[15px] font-bold hover:bg-line">
          로그인으로 돌아가기
        </Link>
      </div>
    );
  }
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!EMAIL_RE.test(email.trim())) return setError("가입한 이메일 주소를 정확히 입력해 주세요.");
        setBusy(true);
        const r = await requestPasswordReset(email);
        setBusy(false);
        // 가입 여부를 노출하지 않도록 계정이 없어도 같은 안내를 보여 준다
        if (!r.ok && r.error.includes("요청이 너무 많아요")) return setError(r.error);
        setSent(true);
      }}
    >
      <Field label="이메일" type="email" autoComplete="email" placeholder="가입한 이메일" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} error={error} />
      <Button type="submit" busy={busy} className="w-full">{busy ? "보내는 중…" : "재설정 링크 받기"}</Button>
      <p className="text-center text-sm text-sub">
        비밀번호가 기억났나요? <Link href="/login" className="font-bold text-ink underline underline-offset-4">로그인</Link>
      </p>
    </form>
  );
}

/** 재설정 링크로 들어온 뒤 새 비밀번호 저장 */
export function ResetPasswordForm() {
  const router = useRouter();
  const session = useSession();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ pw?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  if (session.status === "disabled") return <NotConfigured />;
  if (session.status === "loading") return <div className="h-40" aria-busy="true" />;
  if (!session.user) {
    return (
      <div className="space-y-4">
        <Banner tone="error">재설정 링크가 만료되었거나 올바르지 않아요. 비밀번호 찾기를 다시 진행해 주세요.</Banner>
        <Link href="/forgot-password" className="flex h-12 items-center justify-center rounded-full bg-ink text-[15px] font-bold text-white">
          비밀번호 찾기
        </Link>
      </div>
    );
  }
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const next: typeof errors = {};
        const invalid = validatePassword(pw);
        if (invalid) next.pw = invalid;
        if (pw !== confirm) next.confirm = "비밀번호가 일치하지 않아요.";
        setErrors(next);
        if (Object.keys(next).length) return;
        setBusy(true);
        const r = await setNewPassword(pw);
        setBusy(false);
        if (!r.ok) return setErrors({ form: r.error });
        toast("비밀번호를 변경했어요");
        router.replace("/closet");
      }}
    >
      <p className="text-sm text-sub">{session.user.email} 계정의 새 비밀번호를 입력해 주세요.</p>
      <Field label="새 비밀번호" type="password" autoComplete="new-password" placeholder="영문+숫자 포함 8자 이상" value={pw} onChange={(e) => setPw(e.target.value)} error={errors.pw} />
      <Field label="새 비밀번호 확인" type="password" autoComplete="new-password" placeholder="한 번 더 입력" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
      {errors.form && <Banner tone="error">{errors.form}</Banner>}
      <Button type="submit" busy={busy} className="w-full">{busy ? "저장 중…" : "비밀번호 변경"}</Button>
    </form>
  );
}
