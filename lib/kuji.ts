// 쿠지 공통: 진행 상태 · 등급 표시 · 추첨 횟수
import type { Kuji } from "./types";

export type KujiStatus = "upcoming" | "open" | "ended";

/** 한 번에 고를 수 있는 추첨 횟수 */
export const KUJI_COUNTS = [1, 3, 5, 10] as const;

export const ticketsLeft = (k: Kuji) => k.lineup.reduce((s, l) => s + l.stock, 0);
export const ticketsTotal = (k: Kuji) => k.lineup.reduce((s, l) => s + l.initialStock, 0);

/** 오픈 전 → 진행 중 → 종료(운영자 종료 · 기한 지남 · 티켓 소진) */
export function kujiStatus(k: Kuji, now = Date.now()): KujiStatus {
  if (k.closed || (k.endsAt !== undefined && k.endsAt <= now) || ticketsLeft(k) === 0) return "ended";
  if (now < k.openAt) return "upcoming";
  return "open";
}

export const KUJI_STATUS_LABEL: Record<KujiStatus, string> = { upcoming: "오픈 예정", open: "진행 중", ended: "종료" };

/** 등급 표시 — 브랜드 톤(버터 옐로 · 코랄 피치)에 맞춘 차분한 색 */
export const GRADE_STYLE: Record<string, { label: string; chip: string; ring: string }> = {
  A: { label: "A상", chip: "bg-butter text-ink", ring: "ring-butter-deep" },
  B: { label: "B상", chip: "bg-[#FFD9CE] text-[#9A4A35]", ring: "ring-[#F7A58F]" },
  C: { label: "C상", chip: "bg-[#E3EFFA] text-[#3E6A93]", ring: "ring-[#9CC8F0]" },
  D: { label: "D상", chip: "bg-[#E2F4EC] text-[#3C7A62]", ring: "ring-[#9EDCC8]" },
  E: { label: "E상", chip: "bg-ivory text-ink/70", ring: "ring-line" },
  LAST: { label: "라스트원상", chip: "bg-ink text-butter", ring: "ring-ink" },
};

export const gradeLabel = (g: string) => GRADE_STYLE[g]?.label ?? g;

/** 높은 등급 — 결과 화면에서 특별 연출 */
export const isTopGrade = (g: string) => g === "A" || g === "LAST";
