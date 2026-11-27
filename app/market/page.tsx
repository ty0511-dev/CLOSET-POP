import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { MarketHome } from "@/components/market/MarketHome";

export const metadata: Metadata = pageMetadata({
  title: "중고마켓",
  description: "옷장에서 잠자는 옷을 사진 그대로 올려 팔고, 다른 사람의 옷을 찜하고 채팅으로 거래하세요. CLOSET POP 패션 중고거래 마켓.",
  path: "/market",
});

export default function MarketPage() {
  return <MarketHome />;
}
