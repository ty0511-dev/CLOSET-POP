// 여행 코디 — 화면과 서버가 함께 쓰는 형식
import type { DayWeather } from "./weather";

export const MAX_TRIP_DAYS = 14;

export interface TripWeather {
  fetchedAt: string;
  days: DayWeather[];
}

export interface TripPlan {
  summary: string;
  days: { date: string; title: string; itemIds: string[]; note: string }[];
  packing: { id: string; reason: string }[];
  extras: string[];
  missing: string;
  generatedAt: string;
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  latitude: number | null;
  longitude: number | null;
  start_date: string;
  end_date: string;
  purpose: string;
  weather: TripWeather | null;
  plan: TripPlan | null;
  created_at: string;
}

export function describeDay(w: DayWeather) {
  if (w.source === "none" || w.max === null || w.min === null) return "날씨 정보 없음";
  const rain = w.rain !== null ? `, 강수확률 ${w.rain}%` : "";
  return `${w.label}, 최저 ${Math.round(w.min)}° / 최고 ${Math.round(w.max)}°${rain}${w.source === "manual" ? " (사용자 입력 예상치)" : ""}`;
}

export const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
export function prettyDate(ymd: string) {
  const d = new Date(`${ymd}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAY[d.getDay()]})`;
}
