import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "회원가입 — CAPSULE POP",
  robots: { index: false },
};

export default function SignupPage() {
  return (
    <AuthShell title="회원가입" subtitle="가입하면 체험용 포인트 30,000P를 바로 드려요.">
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
