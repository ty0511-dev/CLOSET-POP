import type { Metadata } from "next";
import { MarketList } from "@/components/market/MarketList";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "교환마켓 — 중복 굿즈 교환하기 | CAPSULE POP",
  description: "CAPSULE POP에서 중복으로 나온 굿즈를 다른 회원의 굿즈와 교환해 보세요. 내 컬렉션의 굿즈로 교환글을 올리고, 마음에 드는 신청을 수락하면 바로 교환이 완료돼요.",
  path: "/market",
});

export default function MarketPage() {
  return <MarketList />;
}
