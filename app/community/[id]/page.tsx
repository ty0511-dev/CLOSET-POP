import type { Metadata } from "next";
import { PostDetail } from "@/components/community/PostDetail";

export const metadata: Metadata = { title: "커뮤니티 — AI CLOSET" };

export default async function PostPage({ params }: PageProps<"/community/[id]">) {
  const { id } = await params;
  return <PostDetail id={id} />;
}
