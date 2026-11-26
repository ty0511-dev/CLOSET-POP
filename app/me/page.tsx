import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { MePage } from "@/components/member/MePage";

export const metadata: Metadata = { title: "내 정보 — AI CLOSET", robots: { index: false } };

export default function Page() {
  return (
    <RequireLogin feature="내 정보">
      <MePage />
    </RequireLogin>
  );
}
