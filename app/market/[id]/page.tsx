import type { Metadata } from "next";
import { ListingDetail } from "@/components/market/ListingDetail";

export const metadata: Metadata = { title: "상품 — AI CLOSET 중고마켓" };

export default async function ListingPage({ params }: PageProps<"/market/[id]">) {
  const { id } = await params;
  return <ListingDetail id={id} />;
}
