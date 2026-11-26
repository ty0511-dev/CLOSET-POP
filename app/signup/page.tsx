import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "회원가입 — AI CLOSET",
  robots: { index: false },
};

export default function SignupPage() {
  return (
    <AuthShell title="회원가입" subtitle="간편 로그인 또는 이메일로 1분 만에 시작해요.">
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
