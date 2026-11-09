"use client";
import { useEffect, useState } from "react";
import { MACHINE_SELECT, mergeMachines, type MachineRow } from "./machines";
import { useStore } from "./store";
import { supabaseBrowser } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/env";
import type { Machine } from "./types";

let cache: { at: number; machines: Machine[] } | null = null;
let pending: Promise<Machine[] | null> | null = null;

function load(): Promise<Machine[] | null> {
  if (cache && Date.now() - cache.at < 30_000) return Promise.resolve(cache.machines);
  pending ??= Promise.resolve(supabaseBrowser().from("machines").select(MACHINE_SELECT))
    .then(({ data, error }) => {
      if (error || !data?.length) return null;
      const machines = mergeMachines(data as MachineRow[]);
      cache = { at: Date.now(), machines };
      return machines;
    })
    .catch(() => null)
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** 화면용: DB 재고 기준 가챠·쿠지 목록. 불러오기 전이나 DB가 비어 있으면 카탈로그 기본값을 보여 준다. */
export function useLiveMachines(): Machine[] {
  const { db } = useStore();
  const [live, setLive] = useState<Machine[] | null>(cache?.machines ?? null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    load().then((m) => {
      if (alive && m) setLive(m);
    });
    return () => {
      alive = false;
    };
  }, []);
  return live ?? db.machines;
}
