"use client";
// 저장한 코디 — outfits + outfit_items (RLS: 본인 것만 쓰기)
import type { Result } from "./auth";
import type { Cloth } from "./closet-meta";
import { supabaseBrowser } from "./supabase/client";

export type OutfitItem = Pick<Cloth, "id" | "name" | "image_path" | "category" | "colors">;

export interface Outfit {
  id: string;
  title: string;
  occasion: string;
  note: string;
  source: "ai" | "manual";
  created_at: string;
  items: OutfitItem[];
}

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

export const OUTFIT_SELECT = "id, title, occasion, note, source, created_at, outfit_items(position, clothes(id, name, image_path, category, colors))";

type Row = Omit<Outfit, "items"> & { outfit_items: { position: number; clothes: OutfitItem | null }[] };

export function toOutfit(r: Row): Outfit {
  const items = [...(r.outfit_items ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap((x) => (x.clothes ? [x.clothes] : []));
  return { id: r.id, title: r.title, occasion: r.occasion, note: r.note, source: r.source, created_at: r.created_at, items };
}

export async function fetchMyOutfits(): Promise<Result<Outfit[]>> {
  const supabase = supabaseBrowser();
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return fail("로그인이 필요해요.");
  const { data, error } = await supabase.from("outfits").select(OUTFIT_SELECT).eq("owner_id", uid).order("created_at", { ascending: false });
  return error ? fail("저장한 코디를 불러오지 못했어요.") : ok(((data ?? []) as unknown as Row[]).map(toOutfit));
}

export async function saveOutfit(input: { title: string; occasion: string; note: string; source: "ai" | "manual"; itemIds: string[] }): Promise<Result<string>> {
  const supabase = supabaseBrowser();
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return fail("로그인이 필요해요.");
  if (input.itemIds.length < 2) return fail("옷을 2개 이상 골라 주세요.");
  const { data, error } = await supabase
    .from("outfits")
    .insert({ owner_id: uid, title: input.title.trim().slice(0, 40) || "나의 코디", occasion: input.occasion.trim().slice(0, 60), note: input.note.trim().slice(0, 1000), source: input.source })
    .select("id")
    .single();
  if (error) return fail("코디를 저장하지 못했어요.");
  const { error: e2 } = await supabase.from("outfit_items").insert(input.itemIds.map((item_id, position) => ({ outfit_id: data.id, item_id, position })));
  if (e2) {
    await supabase.from("outfits").delete().eq("id", data.id);
    return fail("코디를 저장하지 못했어요.");
  }
  return ok(data.id as string);
}

export async function deleteOutfit(id: string): Promise<Result> {
  const { error } = await supabaseBrowser().from("outfits").delete().eq("id", id);
  return error ? fail("삭제하지 못했어요. 커뮤니티에 공유한 코디는 글을 먼저 지워 주세요.") : ok(undefined);
}
