"use client";
// 헤더 알림함 — 안 읽은 수 배지, 목록, 브라우저 알림(사이트를 열어 둔 채 다른 탭을 볼 때)
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, BellRing, CreditCard, Headphones, MessageCircle, MessageSquareText } from "lucide-react";
import { timeAgo } from "@/lib/community";
import { fetchNotifications, markNotificationsRead, subscribeNotifications, type AppNotification } from "@/lib/notifications";

const ICON = { chat: MessageCircle, order: CreditCard, support: Headphones, comment: MessageSquareText } as const;

type Perm = "default" | "granted" | "denied" | "unsupported";
const permNow = (): Perm => (typeof window === "undefined" || !("Notification" in window) ? "unsupported" : Notification.permission);

export function NotificationBell({ userId }: { userId: string }) {
  const router = useRouter();
  const [list, setList] = useState<AppNotification[] | null>(null);
  const [ready, setReady] = useState(true); // 알림 SQL 실행 여부
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState<Perm>("unsupported");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetchNotifications().then((r) => {
      if (!alive) return;
      if (r === null) setReady(false);
      else setList(r);
    });
    const stop = subscribeNotifications(userId, (n, isNew) => {
      setList((l) => [n, ...(l ?? []).filter((x) => x.id !== n.id)].sort((a, b) => b.created_at.localeCompare(a.created_at)));
      // 다른 탭을 보고 있을 때만 브라우저 알림 (보고 있는 화면이면 알림함 배지로 충분)
      if (isNew && document.visibilityState !== "visible" && permNow() === "granted") {
        const pop = new Notification(n.title, { body: n.body, icon: "/icons/icon-192.png", tag: n.id });
        pop.onclick = () => {
          window.focus();
          router.push(n.link);
          markNotificationsRead({ ids: [n.id] });
          pop.close();
        };
      }
    });
    return () => {
      alive = false;
      stop();
    };
  }, [userId, router]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  if (!ready) return null;
  const unread = (list ?? []).filter((n) => !n.read_at).length;

  const go = (n: AppNotification) => {
    setOpen(false);
    if (!n.read_at) {
      markNotificationsRead({ ids: [n.id] });
      setList((l) => (l ?? []).map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    }
    router.push(n.link);
  };
  const readAll = () => {
    markNotificationsRead();
    setList((l) => (l ?? []).map((x) => (x.read_at ? x : { ...x, read_at: new Date().toISOString() })));
  };
  const askPermission = async () => {
    if (permNow() === "unsupported") return;
    setPerm(await Notification.requestPermission());
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setPerm(permNow());
        }}
        aria-label={unread ? `알림 ${unread}개` : "알림"}
        aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-full ring-1 ring-line hover:ring-ink"
      >
        <Bell size={17} />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_rgba(0,0,0,0.12)] ring-1 ring-line">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold">알림</p>
            {unread > 0 && <button type="button" onClick={readAll} className="text-xs font-bold text-sub hover:text-ink">모두 읽음</button>}
          </div>
          {perm === "default" && (
            <button type="button" onClick={askPermission} className="flex w-full items-center gap-2 border-b border-line bg-mist px-4 py-3 text-left text-xs hover:bg-line">
              <BellRing size={15} className="shrink-0" />
              <span><b>브라우저 알림 켜기</b> · 다른 탭을 보고 있어도 새 채팅·답장을 알려 드려요</span>
            </button>
          )}
          {perm === "denied" && <p className="border-b border-line bg-mist px-4 py-2.5 text-[11px] text-sub">브라우저 알림이 꺼져 있어요. 주소창 왼쪽 자물쇠 → 알림 허용으로 켤 수 있어요.</p>}
          {!list && <p className="px-4 py-6 text-center text-sm text-sub">불러오는 중…</p>}
          {list && list.length === 0 && <p className="px-4 py-8 text-center text-sm text-sub">아직 알림이 없어요.<br />새 채팅·답장·댓글이 오면 여기에 표시돼요.</p>}
          {list && list.length > 0 && (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {list.map((n) => {
                const Icon = ICON[n.kind] ?? Bell;
                return (
                  <li key={n.id}>
                    <button type="button" onClick={() => go(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-mist ${n.read_at ? "" : "bg-mist/60"}`}>
                      <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${n.read_at ? "bg-mist text-sub" : "bg-ink text-white"}`}><Icon size={15} /></span>
                      <span className="min-w-0 flex-1">
                        <span className={`line-clamp-1 text-[13px] ${n.read_at ? "text-sub" : "font-bold"}`}>{n.title}</span>
                        {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-sub">{n.body}</span>}
                        <span className="mt-0.5 block text-[11px] text-mute">{timeAgo(n.created_at)}</span>
                      </span>
                      {!n.read_at && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-ink" aria-label="안 읽음" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
