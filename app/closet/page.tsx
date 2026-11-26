import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ClosetView } from "@/components/closet/ClosetView";

export const metadata: Metadata = { title: "내 옷장 — AI CLOSET", robots: { index: false } };

export default function ClosetPage() {
  return (
    <RequireLogin feature="내 옷장">
      <ClosetView />
    </RequireLogin>
  );
}
