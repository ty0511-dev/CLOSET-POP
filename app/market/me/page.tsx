import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { MyMarket } from "@/components/market/MarketPages";

export const metadata: Metadata = { title: "내 거래 — AI CLOSET", robots: { index: false } };

export default function MyMarketPage() {
  return (
    <RequireLogin feature="내 거래">
      <MyMarket />
    </RequireLogin>
  );
}
