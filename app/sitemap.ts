import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { SITE_URL } from "./site";

export const revalidate = 3600; // 1시간마다 새 상품·글 반영

// 공개 페이지 + 판매 중인 상품 + 커뮤니티 글 (비회원도 볼 수 있는 것만)
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixed: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/market`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/community`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/demo`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/community/best`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return fixed;
  try {
    const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const [{ data: listings }, { data: posts }] = await Promise.all([
      db.from("listings").select("id, updated_at").neq("status", "sold").order("updated_at", { ascending: false }).limit(1000),
      db.from("posts").select("id, created_at").order("created_at", { ascending: false }).limit(1000),
    ]);
    return [
      ...fixed,
      ...(listings ?? []).map((l) => ({ url: `${SITE_URL}/market/${l.id}`, lastModified: new Date(l.updated_at), changeFrequency: "daily" as const, priority: 0.6 })),
      ...(posts ?? []).map((p) => ({ url: `${SITE_URL}/community/${p.id}`, lastModified: new Date(p.created_at), changeFrequency: "weekly" as const, priority: 0.5 })),
    ];
  } catch {
    return fixed;
  }
}
