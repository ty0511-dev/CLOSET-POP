import type { Metadata } from "next";
import { connection } from "next/server";
import { ListingDetail } from "@/components/market/ListingDetail";
import { categoryLabel, publicImageUrl } from "@/lib/closet-meta";
import { conditionLabel, statusLabel, won } from "@/lib/market-meta";
import { pageMetadata, snippet } from "@/lib/seo";
import { supabaseServer } from "@/lib/supabase/server";
import { isTossConfigured } from "@/lib/toss";

export async function generateMetadata({ params }: PageProps<"/market/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: l } = await supabase.from("listings").select("title, price, condition, size, category, description, image_path, status").eq("id", id).maybeSingle();
  if (!l) return { title: "상품을 찾을 수 없어요", robots: { index: false } };
  const info = [statusLabel(l.status), conditionLabel(l.condition), categoryLabel(l.category), l.size ? `사이즈 ${l.size}` : ""].filter(Boolean).join(" · ");
  return pageMetadata({
    title: `${l.title} ${won(l.price)}`,
    description: snippet(`${info}. ${l.description || "CLOSET POP 중고마켓에서 채팅으로 거래하세요."}`),
    path: `/market/${id}`,
    image: publicImageUrl("community", l.image_path),
  });
}

export default async function ListingPage({ params, searchParams }: PageProps<"/market/[id]">) {
  await connection(); // 결제 키 연결 여부를 요청 시점에 확인
  const [{ id }, { pay }] = await Promise.all([params, searchParams]);
  return (
    <ListingDetail
      id={id}
      payReady={isTossConfigured()}
      testMode={(process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "").startsWith("test_")}
      pay={typeof pay === "string" ? pay : null}
    />
  );
}
