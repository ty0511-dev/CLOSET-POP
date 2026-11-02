import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { MyPage } from "@/components/member/MyPage";

export const metadata: Metadata = {
  title: "마이페이지 — CAPSULE POP",
  robots: { index: false },
};

export default function MyPageRoute() {
  return (
    <RequireLogin feature="마이페이지">
      <Suspense>
        <MyPage />
      </Suspense>
    </RequireLogin>
  );
}
