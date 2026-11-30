"use client";
// 옷장 데이터 — 브라우저에서 Supabase(RLS: 본인 옷만)로 읽고 쓴다
import type { Result } from "./auth";
import type { Cloth, ClothDraft } from "./closet-meta";
import { supabaseBrowser } from "./supabase/client";

const COLUMNS = "id, owner_id, image_path, name, category, colors, seasons, styles, material, brand, memo, ai_tagged, sale_status, created_at";
const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

async function uid() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

/** 내 옷 전체. activeOnly면 판매 완료된 옷은 뺀다 (코디·여행 짐 고를 때) */
export async function fetchClothes(opts: { activeOnly?: boolean } = {}): Promise<Result<Cloth[]>> {
  const owner = await uid();
  if (!owner) return fail("로그인이 필요해요.");
  let q = supabaseBrowser().from("clothes").select(COLUMNS).eq("owner_id", owner);
  if (opts.activeOnly) q = q.neq("sale_status", "sold");
  const { data, error } = await q.order("created_at", { ascending: false });
  return error ? fail("옷장을 불러오지 못했어요.") : ok((data ?? []) as Cloth[]);
}

/** 내 옷장 상세 — 커뮤니티에 공유된 남의 옷은 조회는 되지만(RLS), 여기선 내 옷만 연다 */
export async function fetchCloth(id: string): Promise<Result<Cloth | null>> {
  const owner = await uid();
  if (!owner) return fail("로그인이 필요해요.");
  const { data, error } = await supabaseBrowser().from("clothes").select(COLUMNS).eq("id", id).eq("owner_id", owner).maybeSingle();
  return error ? fail("옷 정보를 불러오지 못했어요.") : ok((data as Cloth) ?? null);
}

/** 사용자가 쓸 수 있는 칸만 보낸다 (id·판매 상태 등은 DB가 관리) */
function clean(d: ClothDraft): ClothDraft {
  return {
    image_path: d.image_path,
    name: d.name.trim(),
    category: d.category,
    colors: d.colors,
    seasons: d.seasons,
    styles: d.styles,
    material: d.material.trim(),
    brand: d.brand.trim(),
    memo: d.memo.trim(),
    ai_tagged: d.ai_tagged,
  };
}

export async function createCloth(d: ClothDraft): Promise<Result<string>> {
  const owner = await uid();
  if (!owner) return fail("로그인이 필요해요.");
  const { data, error } = await supabaseBrowser().from("clothes").insert({ ...clean(d), owner_id: owner }).select("id").single();
  return error ? fail("옷을 저장하지 못했어요.") : ok(data.id as string);
}

export async function updateCloth(id: string, d: ClothDraft): Promise<Result> {
  const { error } = await supabaseBrowser().from("clothes").update(clean(d)).eq("id", id);
  return error ? fail("수정 내용을 저장하지 못했어요.") : ok(undefined);
}

export async function deleteCloth(c: Cloth): Promise<Result> {
  const supabase = supabaseBrowser();
  const { error } = await supabase.from("clothes").delete().eq("id", c.id);
  if (error) return fail("삭제하지 못했어요.");
  if (c.image_path) await supabase.storage.from("closet").remove([c.image_path]);
  return ok(undefined);
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** 긴 변 1280px로 줄여 용량을 낮춘다 (AI 분석 속도·저장 공간 절약) */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
    if (blob && blob.type === "image/webp") return blob;
    return (await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88))) ?? file;
  } catch {
    return file;
  }
}

/** 사진 업로드 → 저장 경로 반환 */
export async function uploadImage(bucket: "closet" | "community" | "avatars", file: File): Promise<Result<string>> {
  if (!IMAGE_TYPES.includes(file.type)) return fail("PNG, JPG, WEBP 사진만 올릴 수 있어요.");
  if (file.size > 15 * 1024 * 1024) return fail("15MB 이하 사진만 올릴 수 있어요.");
  const owner = await uid();
  if (!owner) return fail("로그인이 필요해요.");
  const blob = await shrink(file);
  if (blob.size > 5 * 1024 * 1024) return fail("사진 용량이 너무 커요. 다른 사진을 골라 주세요.");
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const path = `${owner}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseBrowser().storage.from(bucket).upload(path, blob, { contentType: blob.type });
  return error ? fail("사진을 올리지 못했어요.") : ok(path);
}

export async function removeImage(bucket: "closet" | "community" | "avatars", path: string) {
  await supabaseBrowser().storage.from(bucket).remove([path]);
}

/** AI 자동 분류 — 서버(/api/closet/classify)가 AI(Gemini 또는 Claude)로 사진을 분석한다 */
export async function classifyImage(imagePath: string): Promise<Result<Partial<ClothDraft>>> {
  try {
    const res = await fetch("/api/closet/classify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ imagePath }),
    });
    const body = (await res.json().catch(() => ({}))) as { result?: Partial<ClothDraft>; error?: string };
    if (!res.ok || !body.result) return fail(body.error ?? "AI 분석에 실패했어요.");
    return ok(body.result);
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
}

// ---------------------------------------------------------------------------
// 희망 판매 가격 — 회원이 직접 정하는 '예상 판매 금액' (서비스가 가격을 확정하지 않는다)
// 옷장 기본 조회(COLUMNS)와 분리해서, DB 설정 전이어도 옷장 화면이 깨지지 않게 한다.
// ---------------------------------------------------------------------------

/** 내 옷들의 희망 판매 가격 (DB 설정 전이면 null) */
export async function fetchResalePrices(): Promise<Map<string, number | null> | null> {
  const owner = await uid();
  if (!owner) return null;
  const { data, error } = await supabaseBrowser().from("clothes").select("id, resale_price").eq("owner_id", owner);
  if (error) return null;
  return new Map((data as { id: string; resale_price: number | null }[]).map((r) => [r.id, r.resale_price]));
}

/** 희망 판매 가격 저장 (null이면 지움) */
export async function setResalePrice(id: string, price: number | null): Promise<Result> {
  if (price !== null && (!Number.isInteger(price) || price < 0 || price > 10_000_000)) return fail("가격은 0원부터 1,000만 원까지 입력할 수 있어요.");
  const { error } = await supabaseBrowser().from("clothes").update({ resale_price: price }).eq("id", id);
  return error ? fail("가격을 저장하지 못했어요.") : ok(undefined);
}
