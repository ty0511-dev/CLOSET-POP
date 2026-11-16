import "server-only";
import { MACHINE_SELECT, mergeMachines, type MachineRow } from "./machines";
import { supabaseServer } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import { buildMachines } from "./catalog";
import type { Machine } from "./types";

/**
 * 로컬 개발(npm run dev)에서 Supabase 연결 정보가 없을 때만 카탈로그 예시 데이터로 화면을 확인할 수 있게 한다.
 * 배포 환경(production)에서는 절대 쓰지 않는다 — 재고·오픈 시각이 실제 DB 값이 아니기 때문.
 */
const devSample = !isSupabaseConfigured && process.env.NODE_ENV === "development";

/** 서버 컴포넌트용: DB의 최신 재고로 가챠·쿠지 목록을 불러온다. */
export async function fetchMachines(): Promise<Machine[]> {
  if (devSample) return buildMachines(Date.now());
  if (!isSupabaseConfigured) return [];
  const sb = await supabaseServer();
  const { data, error } = await sb.from("machines").select(MACHINE_SELECT);
  if (error || !data) return [];
  return mergeMachines(data as MachineRow[]);
}

export async function fetchMachine(id: string): Promise<Machine | null> {
  if (devSample) return buildMachines(Date.now()).find((m) => m.id === id) ?? null;
  if (!isSupabaseConfigured) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("machines").select(MACHINE_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  return mergeMachines([data as MachineRow])[0] ?? null;
}
