import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = privateMetadata("비밀번호 재설정");

export default function ResetPasswordPage() {
  return (
    <AuthShell title="비밀번호 재설정" subtitle="새로 사용할 비밀번호를 입력해 주세요.">
      <ResetPasswordForm />
    </AuthShell>
  );
}
