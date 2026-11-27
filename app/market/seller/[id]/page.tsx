import type { Metadata } from "next";
import { SellerPage } from "@/components/market/MarketPages";
import { pageMetadata } from "@/lib/seo";
import { supabaseServer } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/market/seller/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: s } = await supabase.from("public_profiles").select("nickname, avatar_url").eq("id", id).maybeSingle();
  if (!s?.nickname) return { title: "판매자를 찾을 수 없어요", robots: { index: false } };
  return pageMetadata({
    title: `${s.nickname}님의 판매 상품`,
    description: `CLOSET POP 중고마켓 판매자 ${s.nickname}님이 올린 옷과 거래 완료 상품을 확인하세요.`,
    path: `/market/seller/${id}`,
  });
}

export default async function SellerRoute({ params }: PageProps<"/market/seller/[id]">) {
  const { id } = await params;
  return <SellerPage id={id} />;
}
