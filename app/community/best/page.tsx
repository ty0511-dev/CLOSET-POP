import type { Metadata } from "next";
import { BestPage } from "@/components/community/BestPosts";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "이달의 베스트 포스팅",
  description: "CLOSET POP 커뮤니티에서 매달 좋아요를 가장 많이 받은 코디·고민·투표 글 1~3위를 소개하고, 작성자에게 상품을 드려요.",
  path: "/community/best",
});

export default function CommunityBestPage() {
  return <BestPage />;
}
