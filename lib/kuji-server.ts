import "server-only";
// 쿠지 데이터 = 카탈로그(이름·이미지·설명) + Supabase(재고·오픈/종료 시각·라스트원상).
// 쿠지 마이그레이션(20261124000000_kuji.sql)을 아직 실행하지 않았다면 추가 칸 없이 기본 정보만 보여 준다.
import { buildMachines } from "./catalog";
import { MACHINE_SELECT, mergeMachines, type MachineRow } from "./machines";
import { isSupabaseConfigured } from "./supabase/env";
import { supabaseServer } from "./supabase/server";
import type { Kuji } from "./types";

const devSample = !isSupabaseConfigured && process.env.NODE_ENV === "development";
const KUJI_SELECT = `${MACHINE_SELECT}, ends_at, closed_at, enable_last_one, last_one_product_id, last_one_at`;

type KujiRow = MachineRow & {
  ends_at?: string | null;
  closed_at?: string | null;
  enable_last_one?: boolean;
  last_one_product_id?: string | null;
  last_one_at?: string | null;
};

function toKujis(rows: KujiRow[]): Kuji[] {
  const merged = mergeMachines(rows).filter((m): m is Kuji => m.type === "kuji");
  return merged.map((k) => {
    const r = rows.find((x) => x.id === k.id);
    if (!r || r.enable_last_one === undefined) return { ...k, endsAt: undefined, closed: false, lastOne: null };
    return {
      ...k,
      endsAt: r.ends_at ? new Date(r.ends_at).getTime() : undefined,
      closed: Boolean(r.closed_at),
      lastOne: r.enable_last_one && r.last_one_product_id ? { productId: r.last_one_product_id, awarded: Boolean(r.last_one_at) } : null,
    };
  });
}

async function query(id?: string): Promise<KujiRow[]> {
  const sb = await supabaseServer();
  const run = (cols: string) => {
    const q = sb.from("machines").select(cols).eq("type", "kuji");
    return id ? q.eq("id", id) : q;
  };
  const full = await run(KUJI_SELECT);
  if (!full.error) return (full.data ?? []) as unknown as KujiRow[];
  // 마이그레이션 전: 기본 칸만
  const basic = await run(MACHINE_SELECT);
  return (basic.data ?? []) as unknown as KujiRow[];
}

/** 공개된 쿠지 목록 (비공개 쿠지는 RLS로 제외된다) */
export async function fetchKujis(): Promise<Kuji[]> {
  if (devSample) return buildMachines(Date.now()).filter((m): m is Kuji => m.type === "kuji");
  if (!isSupabaseConfigured) return [];
  return toKujis(await query());
}

export async function fetchKuji(id: string): Promise<Kuji | null> {
  if (devSample) return buildMachines(Date.now()).find((m): m is Kuji => m.type === "kuji" && m.id === id) ?? null;
  if (!isSupabaseConfigured) return null;
  return toKujis(await query(id))[0] ?? null;
}
