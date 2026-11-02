"use client";
// 브라우저 저장소 기반 데모 스토어. UI는 useStore()로 읽고, 변경은 run(엔진 함수)으로만 한다.
// ⚠️ DEMO: 변경 직전에 저장소를 다시 읽어 다른 탭의 변경을 반영하지만, 진짜 동시성 제어는 서버가 필요하다.
import { useCallback, useSyncExternalStore } from "react";
import { useClock } from "./clock";
import { createSeed, currentUser, DB_VERSION, EngineError, flushOpenAlerts } from "./engine";
import type { DB } from "./types";

const KEY = "capsulepop-db";
// 서버 렌더링용 고정 스냅샷 — 정적인 정보(상품명·가격·이미지)는 SSR되고, 수치는 마운트 후 갱신된다.
export const STATIC_TIME = Date.UTC(2026, 10, 1);
const STATIC_DB: DB = createSeed(STATIC_TIME);

let cache: DB | null = null;
const listeners = new Set<() => void>();

function read(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === DB_VERSION) return parsed;
    }
  } catch {
    // 손상된 저장소는 새로 시드한다
  }
  const seed = createSeed();
  write(seed);
  return seed;
}

function write(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // 저장 불가(시크릿 모드 등) — 메모리에서만 유지
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = read();
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): DB {
  if (!cache) {
    cache = flushOpenAlerts(read());
    write(cache);
  }
  return cache;
}

/** 엔진 함수를 적용하고 저장한다. 실패 시 EngineError 메시지를 반환. */
export function commit<T>(fn: (db: DB) => { db: DB; value: T }): { ok: true; value: T } | { ok: false; error: string } {
  try {
    const latest = typeof window === "undefined" ? getSnapshot() : read();
    const { db, value } = fn(latest);
    cache = db;
    write(db);
    emit();
    return { ok: true, value };
  } catch (e) {
    if (e instanceof EngineError) return { ok: false, error: e.message };
    throw e;
  }
}

export function resetDemo() {
  cache = createSeed();
  write(cache);
  emit();
}

export function useStore() {
  const db = useSyncExternalStore(subscribe, getSnapshot, () => STATIC_DB);
  const ready = db !== STATIC_DB;
  const user = ready ? currentUser(db) : null;
  const run = useCallback((fn: (db: DB) => DB) => commit((d) => ({ db: fn(d), value: undefined })), []);
  // 오픈/품절 판정 기준 시각 — 하이드레이션 중에는 서버와 같은 고정 시각을 써서 HTML 불일치를 막는다
  const tick = useClock(15_000);
  const now = ready && tick ? tick : STATIC_TIME;
  return { db, user, ready, run, now };
}
