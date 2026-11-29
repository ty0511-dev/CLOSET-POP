"use client";
// 고객센터 1:1 문의 — 회원 1명당 대화 1개. 운영자(app_admins)는 모든 대화를 보고 답장한다.
import { useEffect, useState } from "react";
import type { Result } from "./auth";
import { supabaseBrowser } from "./supabase/client";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

export interface SupportMessage {
  id: string;
  user_id: string;
  from_admin: boolean;
  body: string;
  created_at: string;
}

export interface SupportThread {
  user_id: string;
  nickname: string | null;
  avatar_url: string | null;
  last_message: string;
  last_from_admin: boolean;
  last_at: string;
  unread: number;
}

const COLS = "id, user_id, from_admin, body, created_at";
const NOT_READY = "문의 채팅 DB 설정이 아직 안 됐어요. 운영자가 SQL을 실행하면 켜져요.";
const missing = (msg?: string) => !!msg && (msg.includes("support_messages") || msg.includes("does not exist") || msg.includes("schema cache"));

async function myId() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

/** 대화 내용 (userId를 주면 운영자가 그 회원의 대화를 본다) */
export async function fetchSupport(userId?: string): Promise<Result<SupportMessage[]>> {
  const uid = userId ?? (await myId());
  if (!uid) return fail("로그인이 필요해요.");
  const { data, error } = await supabaseBrowser().from("support_messages").select(COLS).eq("user_id", uid).order("created_at", { ascending: true }).limit(500);
  if (error) return fail(missing(error.message) ? NOT_READY : "문의 내용을 불러오지 못했어요.");
  return ok((data ?? []) as SupportMessage[]);
}

/** 보내기 — 회원은 자기 대화에, 운영자는 toUser 대화에 답장 */
export async function sendSupport(body: string, toUser?: string): Promise<Result<SupportMessage>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const text = body.trim();
  if (!text) return fail("내용을 입력해 주세요.");
  const row = toUser ? { user_id: toUser, from_admin: true, body: text.slice(0, 1000) } : { user_id: me, from_admin: false, body: text.slice(0, 1000) };
  const { data, error } = await supabaseBrowser().from("support_messages").insert(row).select(COLS).single();
  if (error) {
    if (error.message.includes("SUPPORT_RATE_LIMIT")) return fail("메시지를 너무 빨리 보내고 있어요. 잠시 후 다시 보내 주세요.");
    return fail(missing(error.message) ? NOT_READY : "메시지를 보내지 못했어요.");
  }
  return ok(data as SupportMessage);
}

/** 새 메시지 실시간 구독 (userId 대화만, 없으면 볼 수 있는 모든 대화) */
export function subscribeSupport(userId: string | null, onMessage: (m: SupportMessage) => void) {
  const supabase = supabaseBrowser();
  const channel = supabase
    .channel(`support:${userId ?? "all"}:${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_messages", ...(userId ? { filter: `user_id=eq.${userId}` } : {}) }, (p) => onMessage(p.new as SupportMessage))
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function markSupportRead(userId?: string) {
  await supabaseBrowser().rpc("mark_support_read", { p_user: userId ?? null });
}

export async function mySupportUnread(): Promise<number> {
  const { data, error } = await supabaseBrowser().rpc("my_support_unread");
  return error || typeof data !== "number" ? 0 : data;
}

export async function isAdmin(): Promise<boolean> {
  const { data, error } = await supabaseBrowser().rpc("is_admin");
  return !error && data === true;
}

export async function fetchSupportThreads(): Promise<Result<SupportThread[]>> {
  const { data, error } = await supabaseBrowser().rpc("admin_support_threads");
  if (error) return fail(missing(error.message) || error.message.includes("admin_support_threads") ? NOT_READY : "문의 목록을 불러오지 못했어요.");
  return ok((data ?? []) as SupportThread[]);
}

// ---------------------------------------------------------------------------
// 운영자 여부 — 로그인한 계정마다 한 번만 확인해서 헤더·하단 탭·채팅 버튼이 함께 쓴다
// ---------------------------------------------------------------------------
const adminCache = new Map<string, boolean>();
const adminWaiters = new Map<string, Promise<boolean>>();

function checkAdmin(uid: string) {
  if (!adminWaiters.has(uid)) adminWaiters.set(uid, isAdmin().then((v) => (adminCache.set(uid, v), v)));
  return adminWaiters.get(uid)!;
}

/** 운영자 여부 — 확인 중이면 null, 로그아웃 상태는 false */
export function useAdminStatus(uid: string | null): boolean | null {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!uid || adminCache.has(uid)) return;
    let alive = true;
    checkAdmin(uid).then(() => alive && bump((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [uid]);
  if (!uid) return false;
  return adminCache.has(uid) ? adminCache.get(uid)! : null;
}

/** 운영자 계정이면 true (확인 전·로그아웃 상태는 false) */
export function useIsAdmin(uid: string | null): boolean {
  return useAdminStatus(uid) === true;
}

/** 운영자: 답장이 필요한(안 읽은 회원 메시지가 있는) 문의 수 — 새 메시지가 오면 다시 센다 */
export function useAdminPending(enabled: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const load = () => fetchSupportThreads().then((r) => r.ok && setN(r.value.filter((t) => t.unread > 0).length));
    load();
    const stop = subscribeSupport(null, (m) => !m.from_admin && load());
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      stop();
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled]);
  return enabled ? n : 0;
}
