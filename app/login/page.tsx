import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "로그인 — CAPSULE POP",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <AuthShell title="로그인" subtitle="로그인하고 가챠를 뽑아 컬렉션을 채워 보세요.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
