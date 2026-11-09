import "server-only";
import { MACHINE_SELECT, mergeMachines, type MachineRow } from "./machines";
import { supabaseServer } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import type { Machine } from "./types";

/** 서버 컴포넌트용: DB의 최신 재고로 가챠·쿠지 목록을 불러온다. */
export async function fetchMachines(): Promise<Machine[]> {
  if (!isSupabaseConfigured) return [];
  const sb = await supabaseServer();
  const { data, error } = await sb.from("machines").select(MACHINE_SELECT);
  if (error || !data) return [];
  return mergeMachines(data as MachineRow[]);
}

export async function fetchMachine(id: string): Promise<Machine | null> {
  if (!isSupabaseConfigured) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("machines").select(MACHINE_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  return mergeMachines([data as MachineRow])[0] ?? null;
}
