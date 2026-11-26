import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = privateMetadata("비밀번호 찾기");

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="비밀번호 찾기" subtitle="가입한 이메일로 비밀번호 재설정 링크를 보내 드려요.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
