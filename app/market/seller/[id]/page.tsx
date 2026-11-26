import type { Metadata } from "next";
import { SellerPage } from "@/components/market/MarketPages";

export const metadata: Metadata = { title: "판매자 — AI CLOSET 중고마켓" };

export default async function SellerRoute({ params }: PageProps<"/market/seller/[id]">) {
  const { id } = await params;
  return <SellerPage id={id} />;
}
