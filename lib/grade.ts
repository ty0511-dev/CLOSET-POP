// 회원 등급 — 지금까지 번 포인트(적립 합계) 기준. 운영자는 등급 대신 '운영자'로 표시한다.
import { useEffect, useState } from "react";
import type { Author } from "./community";
import { supabaseBrowser } from "./supabase/client";

export const GRADES = [
  { key: "sprout", label: "새싹", min: 0 },
  { key: "rookie", label: "루키", min: 200 },
  { key: "styler", label: "스타일러", min: 600 },
  { key: "fashionista", label: "패피", min: 1500 },
] as const;

export type Grade = (typeof GRADES)[number];

export function gradeOf(points: number): Grade {
  return [...GRADES].reverse().find((g) => points >= g.min) ?? GRADES[0];
}

/** 다음 등급과 남은 포인트 (최고 등급이면 null) */
export function nextGrade(points: number): { grade: Grade; left: number; pct: number } | null {
  const now = gradeOf(points);
  const i = GRADES.findIndex((g) => g.key === now.key);
  const next = GRADES[i + 1];
  if (!next) return null;
  return { grade: next, left: next.min - points, pct: Math.min(100, Math.round(((points - now.min) / (next.min - now.min)) * 100)) };
}

/**
 * 공개 프로필 (닉네임·사진·번 포인트·운영자 여부).
 * 등급 SQL을 실행하기 전이라 새 칸이 없으면 닉네임·사진만 받아 화면이 깨지지 않게 한다.
 */
export async function fetchPublicProfiles(ids: (string | null | undefined)[]): Promise<Map<string, Author>> {
  const uniq = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  if (!uniq.length) return new Map();
  const db = supabaseBrowser();
  const full = await db.from("public_profiles").select("id, nickname, avatar_url, earned_points, is_admin").in("id", uniq);
  const rows: Author[] = full.error ? (((await db.from("public_profiles").select("id, nickname, avatar_url").in("id", uniq)).data ?? []) as Author[]) : ((full.data ?? []) as Author[]);
  return new Map(rows.map((a) => [a.id, a]));
}

/** 내 번 포인트 (등급 SQL 실행 전이면 null) */
export function useMyEarned(uid: string | null): number | null {
  const [v, setV] = useState<{ uid: string; n: number | null } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    fetchPublicProfiles([uid]).then((m) => alive && setV({ uid, n: m.get(uid)?.earned_points ?? null }));
    return () => {
      alive = false;
    };
  }, [uid]);
  return uid && v?.uid === uid ? v.n : null;
}
