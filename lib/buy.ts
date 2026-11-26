"use client";
// 살까 말까 도우미 — 분석 요청, 기록, 커뮤니티 투표로 공유
import type { Result } from "./auth";
import type { BuyResult, PurchaseCheck } from "./buy-meta";
import { VERDICT } from "./buy-meta";
import { createPost } from "./community";
import { supabaseBrowser } from "./supabase/client";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

export async function analyzeBuy(input: { imagePath: string; name: string; price: number | null; link: string; memo: string }): Promise<Result<{ id: string; result: BuyResult }>> {
  try {
    const res = await fetch("/api/buy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
    const body = (await res.json().catch(() => ({}))) as { id?: string; result?: BuyResult; error?: string };
    if (!res.ok || !body.id || !body.result) return fail(body.error ?? "AI 분석에 실패했어요.");
    return ok({ id: body.id, result: body.result });
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
}

export async function fetchChecks(): Promise<Result<PurchaseCheck[]>> {
  const supabase = supabaseBrowser();
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return fail("로그인이 필요해요.");
  const { data, error } = await supabase
    .from("purchase_checks")
    .select("id, image_path, product_name, price, link, ai_result, post_id, created_at")
    .eq("owner_id", uid)
    .order("created_at", { ascending: false })
    .limit(30);
  return error ? fail("기록을 불러오지 못했어요.") : ok((data ?? []) as PurchaseCheck[]);
}

export async function deleteCheck(c: PurchaseCheck): Promise<Result> {
  const supabase = supabaseBrowser();
  const { error } = await supabase.from("purchase_checks").delete().eq("id", c.id);
  if (error) return fail("삭제하지 못했어요.");
  if (c.image_path) await supabase.storage.from("community").remove([c.image_path]);
  return ok(undefined);
}

/**
 * 커뮤니티 '살까 말까' 투표로 올린다.
 * 사진은 복사해서 쓴다 — 글을 지워도 분석 기록의 사진은 남고, 기록을 지워도 글 사진은 남는다.
 */
export async function shareCheck(c: PurchaseCheck): Promise<Result<string>> {
  if (c.post_id) return ok(c.post_id);
  if (!c.image_path) return fail("사진이 없어 투표를 올릴 수 없어요.");
  const supabase = supabaseBrowser();
  const copyPath = `${c.image_path.split("/")[0]}/${crypto.randomUUID()}.${c.image_path.split(".").pop()}`;
  const { error: copyError } = await supabase.storage.from("community").copy(c.image_path, copyPath);
  if (copyError) return fail("사진을 준비하지 못했어요.");
  const r = c.ai_result;
  const body = [
    c.price !== null ? `가격: ${c.price.toLocaleString()}원` : "",
    c.link ? `링크: ${c.link}` : "",
    r ? `\nAI 의견: ${VERDICT[r.verdict].label} (활용도 ${r.score}점)\n${r.summary}` : "",
    "\n여러분이라면 살까요, 말까요?",
  ].filter(Boolean).join("\n");
  const post = await createPost({ kind: "vote", title: `${c.product_name} 살까요?`.slice(0, 60), body, images: [copyPath], outfitId: null });
  if (!post.ok) {
    await supabase.storage.from("community").remove([copyPath]);
    return post;
  }
  await supabase.from("purchase_checks").update({ post_id: post.value }).eq("id", c.id);
  return ok(post.value);
}
