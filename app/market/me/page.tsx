import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { MyMarket } from "@/components/market/MarketPages";

export const metadata: Metadata = privateMetadata("내 거래");

export default function MyMarketPage() {
  return (
    <RequireLogin feature="내 거래">
      <MyMarket />
    </RequireLogin>
  );
}
