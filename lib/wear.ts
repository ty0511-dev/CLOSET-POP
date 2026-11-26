"use client";
// 착용 기록 — 옷 하나당 하루 한 번 (DB unique). 옷장 분석 리포트의 원본 데이터
import type { Result } from "./auth";
import { supabaseBrowser } from "./supabase/client";
import type { ClosetInsight } from "./report";
import { todayYmd } from "./weather";

export interface WearLog {
  id: string;
  cloth_id: string;
  worn_on: string; // YYYY-MM-DD
  outfit_id: string | null;
}

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

async function uid() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

/** 내 착용 기록 전체 (최신순) */
export async function fetchWearLogs(): Promise<Result<WearLog[]>> {
  const me = await uid();
  if (!me) return fail("로그인이 필요해요.");
  const { data, error } = await supabaseBrowser()
    .from("wear_logs")
    .select("id, cloth_id, worn_on, outfit_id")
    .eq("owner_id", me)
    .order("worn_on", { ascending: false })
    .limit(5000);
  return error ? fail("착용 기록을 불러오지 못했어요.") : ok((data ?? []) as WearLog[]);
}

export async function fetchClothWear(clothId: string): Promise<Result<WearLog[]>> {
  const { data, error } = await supabaseBrowser()
    .from("wear_logs")
    .select("id, cloth_id, worn_on, outfit_id")
    .eq("cloth_id", clothId)
    .order("worn_on", { ascending: false });
  return error ? fail("착용 기록을 불러오지 못했어요.") : ok((data ?? []) as WearLog[]);
}

/**
 * 입은 옷 기록. 같은 날 이미 기록한 옷은 건너뛴다.
 * 돌려주는 값: 새로 기록된 옷 수
 */
export async function logWear(clothIds: string[], wornOn = todayYmd(), outfitId: string | null = null): Promise<Result<number>> {
  const me = await uid();
  if (!me) return fail("로그인이 필요해요.");
  if (!clothIds.length) return fail("입은 옷을 골라 주세요.");
  if (wornOn > todayYmd()) return fail("앞으로의 날짜는 기록할 수 없어요.");
  const rows = [...new Set(clothIds)].map((cloth_id) => ({ owner_id: me, cloth_id, worn_on: wornOn, outfit_id: outfitId }));
  const { data, error } = await supabaseBrowser()
    .from("wear_logs")
    .upsert(rows, { onConflict: "cloth_id,worn_on", ignoreDuplicates: true })
    .select("id");
  return error ? fail("착용 기록을 저장하지 못했어요.") : ok((data ?? []).length);
}

export async function removeWear(id: string): Promise<Result> {
  const { error } = await supabaseBrowser().from("wear_logs").delete().eq("id", id);
  return error ? fail("기록을 지우지 못했어요.") : ok(undefined);
}

// ---------------------------------------------------------------------------
// AI 옷장 분석 결과 (회원당 최신 1개 저장)
// ---------------------------------------------------------------------------

export async function fetchInsight(): Promise<ClosetInsight | null> {
  const me = await uid();
  if (!me) return null;
  const { data } = await supabaseBrowser().from("closet_insights").select("result").eq("owner_id", me).maybeSingle();
  return (data?.result as ClosetInsight) ?? null;
}

export async function requestInsight(): Promise<Result<ClosetInsight>> {
  try {
    const res = await fetch("/api/closet/report", { method: "POST" });
    const body = (await res.json().catch(() => ({}))) as { insight?: ClosetInsight; error?: string };
    if (!res.ok || !body.insight) return fail(body.error ?? "AI 분석에 실패했어요.");
    return ok(body.insight);
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
}
