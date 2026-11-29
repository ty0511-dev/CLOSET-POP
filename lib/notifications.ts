"use client";
// 알림 — DB 트리거가 만든 내 알림을 읽고, 실시간으로 새 알림을 받는다
import { supabaseBrowser } from "./supabase/client";

export interface AppNotification {
  id: string;
  user_id: string;
  kind: "chat" | "order" | "support" | "comment";
  title: string;
  body: string;
  link: string;
  read_at: string | null;
  created_at: string;
}

const COLS = "id, user_id, kind, title, body, link, read_at, created_at";

/** 최근 알림 (알림 SQL 실행 전이면 null) */
export async function fetchNotifications(limit = 30): Promise<AppNotification[] | null> {
  const { data, error } = await supabaseBrowser().from("notifications").select(COLS).order("created_at", { ascending: false }).limit(limit);
  return error ? null : ((data ?? []) as AppNotification[]);
}

/** 새 알림·묶인 알림 갱신을 실시간으로 받는다 */
export function subscribeNotifications(userId: string, onChange: (n: AppNotification, isNew: boolean) => void) {
  const supabase = supabaseBrowser();
  const channel = supabase
    .channel(`notifications:${userId}:${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (p) => onChange(p.new as AppNotification, true))
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (p) => {
      const n = p.new as AppNotification;
      const old = p.old as Partial<AppNotification>;
      // 같은 대화에 새 메시지가 와서 내용이 바뀐 경우만 '새 알림'으로 본다 (읽음 처리는 아님)
      onChange(n, !n.read_at && (!old.created_at || old.created_at !== n.created_at));
    })
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function markNotificationsRead(opts: { ids?: string[]; link?: string } = {}) {
  await supabaseBrowser().rpc("mark_notifications_read", { p_ids: opts.ids ?? null, p_link: opts.link ?? null });
}
