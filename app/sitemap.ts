import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { SITE_URL } from "./site";

// 가챠 목록이 바뀌어도 반영되도록 1시간마다 다시 만든다
export const revalidate = 3600;

/** 공개된 가챠 상세 페이지 주소 */
async function gachaPages(): Promise<MetadataRoute.Sitemap> {
  if (!isSupabaseConfigured) return [];
  try {
    const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await sb.from("machines").select("id, created_at").eq("type", "gacha");
    if (error || !data) return [];
    return data.map((m) => ({
      url: `${SITE_URL}/gacha/${m.id}`,
      lastModified: new Date(m.created_at),
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly") => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    page("", 1, "daily"),
    page("/gacha", 0.9, "daily"),
    page("/kuji", 0.8, "daily"),
    page("/market", 0.7, "daily"),
    ...(await gachaPages()),
    page("/guide", 0.8, "monthly"),
    page("/faq", 0.8, "monthly"),
    page("/about", 0.6, "monthly"),
    page("/contact", 0.4, "monthly"),
    page("/terms", 0.3, "monthly"),
    page("/privacy", 0.3, "monthly"),
  ];
}
