import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = privateMetadata("회원가입");

export default function SignupPage() {
  return (
    <AuthShell title="회원가입" subtitle="간편 로그인 또는 이메일로 1분 만에 시작해요.">
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
