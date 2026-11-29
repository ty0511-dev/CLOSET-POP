"use client";
// 관리자 콘솔 데이터 — DB 함수가 운영자인지 확인한 뒤에만 결과를 준다 (일반 회원은 오류)
import type { Result } from "./auth";
import { supabaseBrowser } from "./supabase/client";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });
const NOT_READY = "관리자 콘솔 DB 설정이 아직 안 됐어요. 20261130000000_admin_grades.sql 을 실행해 주세요.";

async function call<T>(fn: string): Promise<Result<T>> {
  const { data, error } = await supabaseBrowser().rpc(fn);
  if (error) {
    if (error.message.includes("NOT_ADMIN")) return fail("운영자만 볼 수 있어요.");
    if (error.message.includes(fn) || error.message.includes("does not exist") || error.message.includes("schema cache")) return fail(NOT_READY);
    return fail("불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return ok(data as T);
}

export interface AdminStats {
  members: number;
  members_7d: number;
  clothes: number;
  posts: number;
  posts_month: number;
  listings_selling: number;
  listings_sold: number;
  orders_paid: number;
  paid_amount: number;
  support_waiting: number;
}

export interface AdminMember {
  id: string;
  nickname: string | null;
  email: string | null;
  provider: string;
  created_at: string;
  last_sign_in_at: string | null;
  points: number;
  earned_points: number;
  clothes: number;
  posts: number;
  comments: number;
  listings: number;
  sold: number;
  bought: number;
  is_admin: boolean;
}

export interface AdminOrder {
  id: string;
  listing_id: string | null;
  title: string;
  amount: number;
  status: "ready" | "paid" | "cancelled" | "failed";
  method: string | null;
  buyer_id: string;
  buyer_nickname: string | null;
  seller_id: string;
  seller_nickname: string | null;
  created_at: string;
  approved_at: string | null;
  cancelled_at: string | null;
}

export interface AdminListing {
  id: string;
  title: string;
  price: number;
  status: string;
  image_path: string | null;
  seller_id: string;
  seller_nickname: string | null;
  buyer_id: string | null;
  buyer_nickname: string | null;
  like_count: number;
  chat_count: number;
  created_at: string;
  sold_at: string | null;
}

export const fetchAdminStats = async () => {
  const r = await call<AdminStats[]>("admin_stats");
  return r.ok ? ok(r.value[0]) : r;
};
export const fetchAdminMembers = () => call<AdminMember[]>("admin_members");
export const fetchAdminOrders = () => call<AdminOrder[]>("admin_orders");
export const fetchAdminListings = () => call<AdminListing[]>("admin_listings");

export const ORDER_STATUS: Record<AdminOrder["status"], string> = { ready: "결제 대기", paid: "결제 완료", cancelled: "결제 취소", failed: "결제 실패" };
export const PROVIDER: Record<string, string> = { email: "이메일", google: "Google", kakao: "카카오" };

/** 한국 시간 기준 그 달의 시작·끝 (ISO) */
export function monthRange(year: number, month: number) {
  const start = new Date(Date.UTC(year, month - 1, 1) - 9 * 3600 * 1000);
  const end = new Date(Date.UTC(year, month, 1) - 9 * 3600 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** 한국 시간 기준 오늘의 연·월 */
export function kstNow() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export function prevMonth(y: number, m: number) {
  return m === 1 ? { year: y - 1, month: 12 } : { year: y, month: m - 1 };
}
