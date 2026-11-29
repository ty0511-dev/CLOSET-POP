// 옷장 분석 — 등록한 옷과 착용 기록만으로 계산한다 (화면과 AI 분석 서버가 함께 쓴다)
import type { Cloth } from "./closet-meta";
import { addDays, todayYmd } from "./weather";

export type Period = "all" | "90" | "30";
export const PERIODS: { key: Period; label: string }[] = [
  { key: "all", label: "전체 기간" },
  { key: "90", label: "최근 90일" },
  { key: "30", label: "최근 30일" },
];

/** 잘 입는 옷 기준 (기간 안 착용 횟수) */
export const WELL_USED_MIN = 3;

type Log = { cloth_id: string; worn_on: string };

export interface ReportItem {
  cloth: Cloth;
  count: number;
  last: string | null; // 마지막 착용일
  days: number; // 등록 후 지난 날
}

export interface Share {
  key: string;
  count: number;
  pct: number;
}

export interface ClosetReport {
  period: Period;
  since: string | null;
  total: number; // 분석 대상 (판매 완료 제외)
  soldExcluded: number;
  logCount: number; // 기간 안 착용 기록 수
  wornCount: number; // 한 번 이상 입은 옷 수
  rate: number; // 활용률 %
  ranking: ReportItem[]; // 많이 입은 순
  well: ReportItem[]; // WELL_USED_MIN회 이상
  low: ReportItem[]; // 1 ~ WELL_USED_MIN-1회
  never: ReportItem[]; // 0회
  colorsOwned: Share[];
  colorsWorn: Share[];
  categories: { key: string; total: number; worn: number; rate: number }[];
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const daysBetween = (fromIso: string, to: string) => Math.max(0, Math.floor((new Date(`${to}T00:00:00`).getTime() - new Date(fromIso.slice(0, 10) + "T00:00:00").getTime()) / 86400000));

function shares(counts: Map<string, number>): Share[] {
  const sum = [...counts.values()].reduce((a, b) => a + b, 0);
  return [...counts.entries()]
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => ({ key, count, pct: pct(count, sum) }));
}

export function computeReport(allClothes: Cloth[], allLogs: Log[], period: Period = "all"): ClosetReport {
  const today = todayYmd();
  const since = period === "all" ? null : addDays(today, -(Number(period) - 1));
  const clothes = allClothes.filter((c) => c.sale_status !== "sold");
  const ids = new Set(clothes.map((c) => c.id));
  const logs = allLogs.filter((l) => ids.has(l.cloth_id) && (!since || l.worn_on >= since));

  const count = new Map<string, number>();
  const last = new Map<string, string>();
  for (const l of logs) {
    count.set(l.cloth_id, (count.get(l.cloth_id) ?? 0) + 1);
    if ((last.get(l.cloth_id) ?? "") < l.worn_on) last.set(l.cloth_id, l.worn_on);
  }

  const items: ReportItem[] = clothes.map((c) => ({ cloth: c, count: count.get(c.id) ?? 0, last: last.get(c.id) ?? null, days: daysBetween(c.created_at, today) }));
  const ranking = items.filter((i) => i.count > 0).sort((a, b) => b.count - a.count || (b.last ?? "").localeCompare(a.last ?? ""));
  const never = items.filter((i) => i.count === 0).sort((a, b) => b.days - a.days);

  const owned = new Map<string, number>();
  clothes.forEach((c) => c.colors.forEach((k) => owned.set(k, (owned.get(k) ?? 0) + 1)));
  const byId = new Map(clothes.map((c) => [c.id, c]));
  const worn = new Map<string, number>();
  logs.forEach((l) => byId.get(l.cloth_id)?.colors.forEach((k) => worn.set(k, (worn.get(k) ?? 0) + 1)));

  const cats = new Map<string, { total: number; worn: number }>();
  items.forEach((i) => {
    const x = cats.get(i.cloth.category) ?? { total: 0, worn: 0 };
    x.total += 1;
    if (i.count > 0) x.worn += 1;
    cats.set(i.cloth.category, x);
  });

  return {
    period,
    since,
    total: clothes.length,
    soldExcluded: allClothes.length - clothes.length,
    logCount: logs.length,
    wornCount: ranking.length,
    rate: pct(ranking.length, clothes.length),
    ranking,
    well: ranking.filter((i) => i.count >= WELL_USED_MIN),
    low: ranking.filter((i) => i.count < WELL_USED_MIN).sort((a, b) => a.count - b.count || b.days - a.days),
    never,
    colorsOwned: shares(owned),
    colorsWorn: shares(worn),
    categories: [...cats.entries()].map(([key, v]) => ({ key, ...v, rate: pct(v.worn, v.total) })).sort((a, b) => b.total - a.total),
  };
}

/** 정리 추천 기준 — 마지막으로 입은 지(안 입었으면 등록한 지) 이 날수 이상 */
export const IDLE_DAYS = 90;

export interface IdleItem {
  cloth: Cloth;
  idle: number; // 안 입은 날수
  last: string | null; // 마지막 착용일 (없으면 한 번도 안 입음)
}

/** 오래 안 입은 옷 — 기간 필터와 상관없이 전체 기록으로 계산, 판매 중·완료인 옷은 뺀다 */
export function idleClothes(allClothes: Cloth[], allLogs: Log[]): IdleItem[] {
  const today = todayYmd();
  const last = new Map<string, string>();
  for (const l of allLogs) if ((last.get(l.cloth_id) ?? "") < l.worn_on) last.set(l.cloth_id, l.worn_on);
  return allClothes
    .filter((c) => c.sale_status === "none")
    .map((c) => {
      const l = last.get(c.id) ?? null;
      return { cloth: c, last: l, idle: daysBetween(l ?? c.created_at, today) };
    })
    .filter((i) => i.idle >= IDLE_DAYS)
    .sort((a, b) => b.idle - a.idle);
}

/** AI 소비 습관 분석 결과 (closet_insights.result) */
export interface ClosetInsight {
  summary: string;
  habits: string[];
  well: { id: string; reason: string }[];
  under: { id: string; reason: string; action: "style" | "sell" | "keep" }[];
  tips: string[];
  generatedAt: string;
  basis: { clothes: number; logs: number; rate: number };
}

export const ACTION_LABEL: Record<ClosetInsight["under"][number]["action"], string> = {
  style: "코디로 살려 보기",
  sell: "판매 추천",
  keep: "계절·행사용으로 두기",
};

/** AI 분석을 받으려면 필요한 최소 데이터 */
export const INSIGHT_MIN = { clothes: 3, logs: 3 };
