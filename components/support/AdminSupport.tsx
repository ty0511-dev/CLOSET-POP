"use client";
// 운영자 문의 관리 — 회원별 1:1 문의 목록과 답장 (app_admins에 등록된 계정만, 권한은 DB가 확인)
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Headphones, Send } from "lucide-react";
import { timeAgo } from "@/lib/community";
import { fetchSupport, fetchSupportThreads, markSupportRead, sendSupport, subscribeSupport, type SupportMessage, type SupportThread } from "@/lib/support";
import { markNotificationsRead } from "@/lib/notifications";
import { toast } from "@/lib/toast";
import { Avatar } from "@/components/layout/Header";
import { Banner, Empty, Spinner } from "@/components/ui";

const hm = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

export function AdminSupport() {
  const [threads, setThreads] = useState<SupportThread[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<SupportMessage[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const selRef = useRef<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(() => fetchSupportThreads().then((r) => (r.ok ? setThreads(r.value) : setError(r.error))), []);

  useEffect(() => {
    loadThreads();
    markNotificationsRead({ link: "/admin/support" });
  }, [loadThreads]);

  // 모든 대화의 새 메시지를 실시간으로 받는다 (RLS로 운영자만 전체가 보인다)
  useEffect(() => {
    return subscribeSupport(null, (m) => {
      if (m.user_id === selRef.current) {
        setMsgs((list) => (list && !list.some((x) => x.id === m.id) ? [...list, m] : list));
        if (!m.from_admin) markSupportRead(m.user_id);
      }
      loadThreads();
    });
  }, [loadThreads]);

  useEffect(() => {
    selRef.current = sel;
    if (!sel) return;
    fetchSupport(sel).then((r) => {
      if (!r.ok) return setError(r.error);
      setMsgs(r.value);
      markSupportRead(sel).then(loadThreads);
    });
  }, [sel, loadThreads]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [msgs]);

  const send = async () => {
    if (!sel || !text.trim() || sending) return;
    setSending(true);
    const r = await sendSupport(text, sel);
    setSending(false);
    if (!r.ok) return toast(r.error, "error");
    setText("");
    setMsgs((list) => (list && !list.some((x) => x.id === r.value.id) ? [...list, r.value] : list));
    loadThreads();
  };

  const current = threads?.find((t) => t.user_id === sel);

  return (
    <div>
      <p className="text-sm text-sub">회원이 고객센터 채팅으로 남긴 1:1 문의예요. 답장하면 회원 채팅창에 바로 표시돼요.</p>
      {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}
      {!threads && !error && <Spinner />}
      {threads && threads.length === 0 && <Empty icon={<Headphones size={22} />} title="아직 문의가 없어요" desc="회원이 ‘고객센터에 문의’로 메시지를 보내면 여기에 표시돼요." />}
      {threads && threads.length > 0 && (
        <div className="mt-4 grid gap-4 md:grid-cols-[320px_1fr]">
          <ul className={`divide-y divide-line rounded-2xl ring-1 ring-line ${sel ? "max-md:hidden" : ""}`}>
            {threads.map((t) => (
              <li key={t.user_id}>
                <button type="button" onClick={() => {
                  if (sel === t.user_id) return;
                  setMsgs(null);
                  setSel(t.user_id);
                }} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-mist ${sel === t.user_id ? "bg-mist" : ""}`}>
                  <Avatar url={t.avatar_url} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold">{t.nickname ?? "탈퇴한 회원"}</span>
                      <span className="shrink-0 text-[11px] text-mute">{timeAgo(t.last_at)}</span>
                    </span>
                    <span className="block truncate text-xs text-sub">{t.last_from_admin ? "↳ 답장: " : ""}{t.last_message}</span>
                  </span>
                  {t.unread > 0 ? (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[11px] font-bold text-white">{t.unread}</span>
                  ) : (
                    !t.last_from_admin && <span className="shrink-0 rounded-full bg-mist px-2 py-0.5 text-[10px] font-bold">답장 필요</span>
                  )}
                </button>
              </li>
            ))}
          </ul>

          <section className={`flex min-h-[460px] flex-col rounded-2xl ring-1 ring-line ${sel ? "" : "max-md:hidden"}`}>
            {!sel ? (
              <p className="m-auto text-sm text-sub">왼쪽에서 문의를 골라 주세요.</p>
            ) : (
              <>
                <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                  <button type="button" onClick={() => setSel(null)} aria-label="목록으로" className="grid h-8 w-8 place-items-center rounded-full hover:bg-mist md:hidden"><ArrowLeft size={17} /></button>
                  <Avatar url={current?.avatar_url ?? null} size={32} />
                  <p className="font-bold">{current?.nickname ?? "회원"}</p>
                </div>
                <div className="h-[calc(100dvh-420px)] min-h-[300px] flex-1 overflow-y-auto bg-mist p-4">
                  {!msgs && <Spinner />}
                  {msgs?.map((m) => (
                    <div key={m.id} className={`mt-2 flex items-end gap-1.5 ${m.from_admin ? "flex-row-reverse" : ""}`}>
                      <p className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${m.from_admin ? "bg-ink text-white" : "bg-white"}`}>{m.body}</p>
                      <span className="shrink-0 text-[10px] text-mute">{hm(m.created_at)}</span>
                    </div>
                  ))}
                  <div ref={bottom} />
                </div>
                <form
                  className="flex items-end gap-2 border-t border-line p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send();
                  }}
                >
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    rows={2}
                    maxLength={1000}
                    placeholder="답장 입력 (Enter 전송, Shift+Enter 줄바꿈)"
                    aria-label="답장"
                    className="min-h-12 flex-1 resize-none rounded-2xl bg-white px-4 py-3 text-[14px] outline-none ring-1 ring-line focus:ring-2 focus:ring-ink"
                  />
                  <button type="submit" disabled={!text.trim() || sending} aria-label="답장 보내기" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40">
                    <Send size={18} />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
