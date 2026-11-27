import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CommunityFeed } from "@/components/community/CommunityFeed";

export const metadata: Metadata = pageMetadata({
  title: "패션 커뮤니티",
  description: "오늘의 코디(OOTD)를 공유하고, 코디 고민을 묻고, 살까 말까 고민되는 옷은 투표로 정해요. CLOSET POP 패션 커뮤니티.",
  path: "/community",
});

export default function CommunityPage() {
  return <CommunityFeed />;
}
