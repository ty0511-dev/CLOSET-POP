import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { WelcomeForm } from "@/components/auth/WelcomeForm";

export const metadata: Metadata = privateMetadata("가입 마무리");

export default function WelcomePage() {
  return (
    <AuthShell title="거의 다 됐어요" subtitle="커뮤니티에서 쓸 닉네임을 정하고 약관에 동의해 주세요.">
      <Suspense>
        <WelcomeForm />
      </Suspense>
    </AuthShell>
  );
}
