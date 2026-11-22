import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { TradeNew } from "@/components/market/TradeForm";

export const metadata: Metadata = {
  title: "교환글 등록 — CAPSULE POP",
  robots: { index: false },
};

export default function MarketNewPage() {
  return (
    <RequireLogin feature="교환글 등록">
      <TradeNew />
    </RequireLogin>
  );
}
