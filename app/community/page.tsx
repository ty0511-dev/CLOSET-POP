import type { Metadata } from "next";
import { CommunityFeed } from "@/components/community/CommunityFeed";

export const metadata: Metadata = {
  title: "커뮤니티 — AI CLOSET",
  description: "오늘의 코디를 공유하고, 코디 고민을 묻고, 살까 말까 투표하는 AI CLOSET 커뮤니티.",
  alternates: { canonical: "/community" },
};

export default function CommunityPage() {
  return <CommunityFeed />;
}
