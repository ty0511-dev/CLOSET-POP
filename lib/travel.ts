"use client";
// 여행 코디 — 여행 만들기, 날씨 저장, 짐 체크리스트, AI 계획 요청
import type { Result } from "./auth";
import { supabaseBrowser } from "./supabase/client";
import type { Trip, TripPlan, TripWeather } from "./travel-meta";
import { MAX_TRIP_DAYS } from "./travel-meta";
import { dateRange, fetchTripWeather, todayYmd, type DayWeather } from "./weather";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });
const COLS = "id, title, destination, latitude, longitude, start_date, end_date, purpose, weather, plan, created_at";

async function myId() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

export async function fetchTrips(): Promise<Result<Trip[]>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const { data, error } = await supabaseBrowser().from("trips").select(COLS).eq("owner_id", me).order("start_date", { ascending: false });
  return error ? fail("여행 목록을 불러오지 못했어요.") : ok((data ?? []) as Trip[]);
}

export async function fetchTrip(id: string): Promise<Result<{ trip: Trip; items: { item_id: string; packed: boolean }[] } | null>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const supabase = supabaseBrowser();
  const { data, error } = await supabase.from("trips").select(COLS).eq("id", id).eq("owner_id", me).maybeSingle();
  if (error) return fail("여행을 불러오지 못했어요.");
  if (!data) return ok(null);
  const { data: items } = await supabase.from("trip_items").select("item_id, packed").eq("trip_id", id);
  return ok({ trip: data as Trip, items: (items ?? []) as { item_id: string; packed: boolean }[] });
}

export async function createTrip(input: { title: string; destination: string; lat: number; lon: number; start: string; end: string; purpose: string }): Promise<Result<string>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  if (input.start < todayYmd()) return fail("지난 날짜로는 여행을 만들 수 없어요.");
  if (input.end < input.start) return fail("돌아오는 날이 떠나는 날보다 빨라요.");
  if (dateRange(input.start, input.end).length > MAX_TRIP_DAYS) return fail(`여행은 최대 ${MAX_TRIP_DAYS}일까지 계획할 수 있어요.`);
  let days: DayWeather[];
  try {
    days = await fetchTripWeather(input.lat, input.lon, input.start, input.end);
  } catch {
    return fail("날씨를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  const weather: TripWeather = { fetchedAt: new Date().toISOString(), days };
  const { data, error } = await supabaseBrowser()
    .from("trips")
    .insert({
      owner_id: me,
      title: (input.title.trim() || `${input.destination.split(",")[0]} 여행`).slice(0, 40),
      destination: input.destination.slice(0, 60),
      latitude: input.lat,
      longitude: input.lon,
      start_date: input.start,
      end_date: input.end,
      purpose: input.purpose.trim().slice(0, 100),
      weather,
    })
    .select("id")
    .single();
  return error ? fail("여행을 저장하지 못했어요.") : ok(data.id as string);
}

/** 예보를 다시 받는다. 직접 입력한 날은 예보가 나오기 전까지 유지한다. */
export async function refreshWeather(trip: Trip): Promise<Result<TripWeather>> {
  if (trip.latitude === null || trip.longitude === null) return fail("여행지 위치 정보가 없어요.");
  let fresh: DayWeather[];
  try {
    fresh = await fetchTripWeather(trip.latitude, trip.longitude, trip.start_date, trip.end_date);
  } catch {
    return fail("날씨를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  const old = new Map((trip.weather?.days ?? []).map((d) => [d.date, d]));
  const days = fresh.map((d) => (d.source === "none" && old.get(d.date)?.source === "manual" ? old.get(d.date)! : d));
  return saveWeather(trip.id, { fetchedAt: new Date().toISOString(), days });
}

export async function saveWeather(tripId: string, weather: TripWeather): Promise<Result<TripWeather>> {
  const { error } = await supabaseBrowser().from("trips").update({ weather }).eq("id", tripId);
  return error ? fail("날씨를 저장하지 못했어요.") : ok(weather);
}

export async function deleteTrip(id: string): Promise<Result> {
  const { error } = await supabaseBrowser().from("trips").delete().eq("id", id);
  return error ? fail("삭제하지 못했어요.") : ok(undefined);
}

export async function setPacked(tripId: string, itemId: string, packed: boolean): Promise<Result> {
  const { error } = await supabaseBrowser().from("trip_items").update({ packed }).eq("trip_id", tripId).eq("item_id", itemId);
  return error ? fail("저장하지 못했어요.") : ok(undefined);
}

export async function addTripItems(tripId: string, itemIds: string[]): Promise<Result> {
  if (!itemIds.length) return ok(undefined);
  const { error } = await supabaseBrowser().from("trip_items").upsert(itemIds.map((item_id) => ({ trip_id: tripId, item_id })), { onConflict: "trip_id,item_id", ignoreDuplicates: true });
  return error ? fail("짐 목록에 넣지 못했어요.") : ok(undefined);
}

export async function removeTripItem(tripId: string, itemId: string): Promise<Result> {
  const { error } = await supabaseBrowser().from("trip_items").delete().eq("trip_id", tripId).eq("item_id", itemId);
  return error ? fail("빼지 못했어요.") : ok(undefined);
}

export async function generatePlan(tripId: string): Promise<Result<TripPlan>> {
  try {
    const res = await fetch("/api/travel", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tripId }) });
    const body = (await res.json().catch(() => ({}))) as { plan?: TripPlan; error?: string };
    if (!res.ok || !body.plan) return fail(body.error ?? "AI 계획을 만들지 못했어요.");
    return ok(body.plan);
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
}

// ---------------------------------------------------------------------------
// 옷 말고 챙길 물건 체크리스트
// ---------------------------------------------------------------------------

export interface CheckItem {
  id: string;
  label: string;
  checked: boolean;
}

/** 표가 아직 없으면(SQL 실행 전) ready=false */
export async function fetchChecklist(tripId: string): Promise<Result<{ ready: boolean; items: CheckItem[] }>> {
  const { data, error } = await supabaseBrowser().from("trip_checklist").select("id, label, checked").eq("trip_id", tripId).order("created_at", { ascending: true });
  if (error) return error.code === "PGRST205" || error.code === "42P01" ? ok({ ready: false, items: [] }) : fail("체크리스트를 불러오지 못했어요.");
  return ok({ ready: true, items: (data ?? []) as CheckItem[] });
}

export async function addChecklist(tripId: string, labels: string[]): Promise<Result<CheckItem[]>> {
  const rows = [...new Set(labels.map((l) => l.trim().slice(0, 40)).filter(Boolean))].map((label) => ({ trip_id: tripId, label }));
  if (!rows.length) return fail("챙길 물건을 입력해 주세요.");
  const { data, error } = await supabaseBrowser().from("trip_checklist").insert(rows).select("id, label, checked");
  return error ? fail("체크리스트에 넣지 못했어요.") : ok((data ?? []) as CheckItem[]);
}

export async function toggleChecklist(id: string, checked: boolean): Promise<Result> {
  const { error } = await supabaseBrowser().from("trip_checklist").update({ checked }).eq("id", id);
  return error ? fail("저장하지 못했어요.") : ok(undefined);
}

export async function removeChecklist(id: string): Promise<Result> {
  const { error } = await supabaseBrowser().from("trip_checklist").delete().eq("id", id);
  return error ? fail("지우지 못했어요.") : ok(undefined);
}
