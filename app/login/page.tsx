import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = privateMetadata("로그인");

export default function LoginPage() {
  return (
    <AuthShell title="로그인" subtitle="내 옷장과 AI 스타일리스트를 이용하려면 로그인해 주세요.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
