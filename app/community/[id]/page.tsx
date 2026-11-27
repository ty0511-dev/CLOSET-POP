import type { Metadata } from "next";
import { PostDetail } from "@/components/community/PostDetail";
import { publicImageUrl } from "@/lib/closet-meta";
import { pageMetadata, snippet } from "@/lib/seo";
import { supabaseServer } from "@/lib/supabase/server";

const KIND_LABEL: Record<string, string> = { ootd: "코디 자랑", question: "코디 질문", vote: "살까 말까 투표" };

export async function generateMetadata({ params }: PageProps<"/community/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: p } = await supabase.from("posts").select("kind, title, body, images").eq("id", id).maybeSingle();
  if (!p) return { title: "글을 찾을 수 없어요", robots: { index: false } };
  return pageMetadata({
    title: p.title,
    description: snippet(p.body || `${KIND_LABEL[p.kind] ?? "커뮤니티"} 글 — CLOSET POP 패션 커뮤니티에서 의견을 나눠 보세요.`),
    path: `/community/${id}`,
    image: p.images?.[0] ? publicImageUrl("community", p.images[0]) : null,
  });
}

export default async function PostPage({ params }: PageProps<"/community/[id]">) {
  const { id } = await params;
  return <PostDetail id={id} />;
}
