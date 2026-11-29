"use client";
// 화면 오른쪽 아래의 고객센터 채팅 (CAPSULE POP 상담 채팅을 CLOSET POP 흑백 디자인으로 옮김)
// - 자주 묻는 질문: 빠른 질문 버튼에 자동 안내로 답한다 (입력창은 잠겨 있음)
// - '문의하기' → 자주 묻는 질문 화면 (질문 버튼을 누르면 자동 답변)
// - 거기서 '운영자에게 문의'를 누르면 입력창이 열리고, 보낸 내용은 운영자에게 실제로 전달된다 (로그인 필요)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Headphones, Home, Lock, MessageCircle, MessagesSquare, Send, X } from "lucide-react";
import { SITE_NAME } from "@/app/site";
import { useSession } from "@/lib/session";
import { fetchSupport, markSupportRead, mySupportUnread, sendSupport, subscribeSupport, useAdminPending, useIsAdmin, type SupportMessage } from "@/lib/support";
import { markNotificationsRead } from "@/lib/notifications";
import { toast } from "@/lib/toast";
import { receivedNotice, SUPPORT_HOURS, TOPICS, type SupportTopic } from "./answers";

export const OPEN_CHAT_EVENT = "cp:open-support-chat";

/** 다른 화면(문의 페이지 등)에서 고객센터 채팅(자주 묻는 질문 화면)을 연다 */
export function openSupportChat() {
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
}

type BotMsg = { id: number; from: "bot"; at: number; paragraphs: string[]; link?: SupportTopic["link"] } | { id: number; from: "user"; at: number; text: string };
type NewBotMsg = BotMsg extends infer M ? (M extends BotMsg ? Omit<M, "id" | "at"> : never) : never;

const GREETING = [`안녕하세요, ${SITE_NAME} 고객센터예요.`, "자주 묻는 질문을 아래에서 골라 주세요. 직접 물어보고 싶으면 ‘운영자에게 문의’를 눌러 주세요."];
const OPERATOR_INTRO = ["운영자에게 바로 전달되는 1:1 문의예요.", "궁금한 점을 남겨 주시면 확인 후 이 채팅창으로 답변드려요.", `운영 시간: ${SUPPORT_HOURS.text}`];

const time = (at: number | string) => new Intl.DateTimeFormat("ko-KR", { hour: "numeric", minute: "2-digit" }).format(new Date(at));
const day = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });

/** 옷걸이 로고 (app/icon.svg와 같은 모양) */
function HangerMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M27.2 20.4a4.8 4.8 0 1 1 6.4 4.5c-1 .4-1.6 1.2-1.6 2.2V30M32 30 50.2 41.6c1.9 1.2 1 4-1.2 4H15c-2.2 0-3.1-2.8-1.2-4L32 30" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Avatar({ size = "h-8 w-8" }: { size?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-ink text-white ${size}`}>
      <HangerMark className="h-[70%] w-[70%]" />
    </span>
  );
}

function BotBubble({ paragraphs, at, link, onLink }: { paragraphs: string[]; at?: number | string; link?: SupportTopic["link"]; onLink?: () => void }) {
  return (
    <li className="max-w-[92%]">
      <div className="space-y-2 rounded-[18px] rounded-tl-md bg-mist px-3.5 py-2.5 text-[14.5px] leading-relaxed">
        {paragraphs.map((p) => <p key={p} className="whitespace-pre-wrap break-words">{p}</p>)}
      </div>
      {link && (
        <Link href={link.href} onClick={onLink} className="mt-2 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[13px] font-bold ring-1 ring-line hover:ring-ink">
          {link.label} <ChevronRight size={14} />
        </Link>
      )}
      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-sub">
        <HangerMark className="h-3.5 w-3.5" /> {SITE_NAME}{at !== undefined && `, ${time(at)}`}
      </p>
    </li>
  );
}

function UserBubble({ text, at }: { text: string; at?: number | string }) {
  return (
    <li className="flex flex-col items-end">
      <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-[18px] rounded-br-md bg-ink px-3.5 py-2.5 text-[14px] leading-relaxed text-white">{text}</p>
      {at !== undefined && <span className="mt-1 text-[10px] text-mute">{time(at)}</span>}
    </li>
  );
}

export function ChatWidget() {
  const pathname = usePathname();
  const session = useSession();
  const uid = session.user?.id ?? null;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"home" | "faq" | "operator">("home");
  const [botMsgs, setBotMsgs] = useState<BotMsg[]>([]);
  const [typing, setTyping] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  // 운영자 문의
  const [thread, setThread] = useState<SupportMessage[] | null>(null);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const admin = useIsAdmin(uid);
  const pending = useAdminPending(admin);
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const viewingOperator = useRef(false);
  useEffect(() => {
    viewingOperator.current = open && view === "operator";
  }, [open, view]);

  const pushBot = (m: NewBotMsg) => setBotMsgs((prev) => [...prev, { ...m, id: nextId.current++, at: Date.now() } as BotMsg]);

  const startFaq = () => {
    setOpen(true);
    setView("faq");
    setBotMsgs((prev) => (prev.length ? prev : [{ id: nextId.current++, from: "bot", at: Date.now(), paragraphs: GREETING }]));
  };
  const startOperator = () => {
    setThreadError(null);
    setOpen(true);
    setView("operator");
  };

  // 외부에서 열기('채팅으로 문의하기') → 운영자 문의 + Esc로 닫기
  useEffect(() => {
    const onOpen = () => startFaq();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    // 알림의 '운영자 답장' 링크(#support)로 들어오면 운영자 문의 창을 바로 연다
    const onHash = () => {
      if (window.location.hash !== "#support") return;
      startOperator();
      history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    onHash();
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  // 로그인한 회원: 안 읽은 운영자 답장 수 + 새 메시지 실시간 수신
  useEffect(() => {
    if (!uid) return;
    mySupportUnread().then(setUnread);
    const stop = subscribeSupport(uid, (m) => {
      setThread((t) => (t && !t.some((x) => x.id === m.id) ? [...t, m] : t));
      if (m.from_admin) {
        if (viewingOperator.current) markSupportRead();
        else setUnread((n) => n + 1);
      }
    });
    return stop;
  }, [uid]);

  // 운영자 문의 화면을 열면 대화 불러오기 + 읽음 처리
  useEffect(() => {
    if (!open || view !== "operator" || !uid) return;
    fetchSupport().then((r) => {
      if (!r.ok) return setThreadError(r.error);
      setThread(r.value);
      markSupportRead();
      markNotificationsRead({ link: "/contact#support" });
      setUnread(0);
    });
  }, [open, view, uid]);

  // 새 메시지가 오면 맨 아래로
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [botMsgs, typing, view, thread]);

  // 판매자–구매자 채팅방·관리자 문의 화면에서는 입력창과 겹치지 않게 숨긴다
  if (pathname.startsWith("/market/chats/") || pathname.startsWith("/admin")) return null;

  const ask = (t: SupportTopic) => {
    if (typing) return;
    pushBot({ from: "user", text: t.label });
    setTyping(true);
    timer.current = window.setTimeout(() => {
      setTyping(false);
      pushBot({ from: "bot", paragraphs: t.answer, link: t.link });
    }, 650);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || sending || !uid) return;
    setSending(true);
    const r = await sendSupport(text);
    setSending(false);
    if (!r.ok) return toast(r.error, "error");
    setInput("");
    setThread((t) => (t && !t.some((x) => x.id === r.value.id) ? [...t, r.value] : t ?? [r.value]));
  };

  const operatorReady = view === "operator" && !!uid && !threadError;
  const badge = uid ? unread : 0;


  // 운영자: 고객센터 창 대신 문의 관리로 바로 가는 버튼 (답장이 필요한 문의 수 표시)
  if (admin) {
    return (
      <Link
        href="/admin/support"
        aria-label={pending > 0 ? `문의 관리, 답장이 필요한 문의 ${pending}개` : "문의 관리"}
        className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-ink text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] hover:opacity-90 md:bottom-6 md:right-6"
      >
        <Headphones size={24} />
        {pending > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold text-ink ring-2 ring-ink">{pending}</span>}
      </Link>
    );
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label={`${SITE_NAME} 고객센터 채팅`}
          className="fixed inset-x-3 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-50 flex h-[min(620px,calc(100dvh-12rem))] flex-col overflow-hidden rounded-3xl bg-mist shadow-[0_16px_48px_rgba(0,0,0,0.18)] ring-1 ring-line sm:left-auto sm:right-6 sm:w-[380px] md:bottom-24 md:h-[min(640px,calc(100dvh-8rem))]"
        >
          {view === "home" ? (
            <>
              <div className="flex-1 overflow-y-auto px-4 pb-4 pt-5">
                <div className="flex items-center gap-3 px-1">
                  <Avatar size="h-14 w-14" />
                  <div className="min-w-0">
                    <p className="font-display text-[22px] font-bold leading-tight tracking-wide">{SITE_NAME}</p>
                    <button type="button" onClick={() => setShowInfo((v) => !v)} className="mt-0.5 inline-flex items-center gap-0.5 text-[13px] text-sub hover:text-ink">
                      답변 안내 보기 <ChevronRight size={14} className={`transition-transform ${showInfo ? "rotate-90" : ""}`} />
                    </button>
                  </div>
                </div>
                {showInfo && (
                  <p className="mt-3 rounded-2xl bg-white px-4 py-3 text-[13px] leading-relaxed text-ink/75">
                    자주 묻는 질문은 바로 자동 안내해 드려요. 운영자 1:1 문의는 로그인 후 남길 수 있고, 운영자가 확인한 뒤 채팅으로 답변드려요.
                  </p>
                )}

                <div className="mt-4 rounded-3xl bg-white p-4">
                  <div className="flex gap-2.5">
                    <Avatar />
                    <div className="min-w-0 text-[14.5px] leading-relaxed">
                      <p className="text-[12px] font-bold">{SITE_NAME}</p>
                      <p className="mt-0.5">안녕하세요! {SITE_NAME} 고객센터예요.</p>
                      <p className="mt-2">자주 묻는 질문은 바로 자동으로 답해 드리고, 해결되지 않으면 운영자에게 1:1로 문의할 수 있어요.</p>
                    </div>
                  </div>
                  <button type="button" onClick={startFaq} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-[15px] font-bold text-white hover:opacity-90">
                    문의하기 <Send size={16} />
                    {badge > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] text-ink" aria-label={`운영자 답장 ${badge}개`}>{badge}</span>}
                  </button>
                </div>

              </div>
              <Tabs view={view} onHome={() => setView("home")} onChat={startFaq} />
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 border-b border-line bg-white px-3 py-3">
                <button type="button" onClick={() => setView(view === "operator" ? "faq" : "home")} aria-label={view === "operator" ? "자주 묻는 질문으로" : "처음 화면으로"} className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist">
                  <ChevronLeft size={20} />
                </button>
                <Avatar />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold leading-tight">{view === "operator" ? "운영자 1:1 문의" : SITE_NAME}</p>
                  <p className="truncate text-[11.5px] text-sub">{view === "operator" ? "운영자가 확인 후 답변드려요" : "자주 묻는 질문 자동 안내"}</p>
                </div>
              </div>

              <div ref={listRef} className="flex-1 overflow-y-auto bg-white px-4 py-4">
                {view === "faq" ? (
                  <>
                    <ul className="space-y-4" aria-live="polite">
                      {botMsgs.map((m) => (m.from === "user" ? <UserBubble key={m.id} text={m.text} /> : <BotBubble key={m.id} paragraphs={m.paragraphs} at={m.at} link={m.link} onLink={() => setOpen(false)} />))}
                      {typing && (
                        <li className="flex gap-1 py-2" aria-label="답변 작성 중">
                          {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-ink/25" style={{ animationDelay: `${i * 0.15}s` }} />)}
                        </li>
                      )}
                    </ul>
                    {!typing && (
                      <div className="mt-5 flex flex-wrap justify-end gap-1.5">
                        {TOPICS.map((t) => (
                          <button key={t.id} type="button" onClick={() => ask(t)} className="rounded-full bg-white px-3.5 py-2 text-[13px] font-medium ring-1 ring-line transition-colors hover:ring-ink">
                            {t.label}
                          </button>
                        ))}
                        <button type="button" onClick={startOperator} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[13px] font-bold text-white ring-1 ring-ink hover:opacity-90">
                          운영자에게 문의
                          {badge > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] text-ink" aria-label={`운영자 답장 ${badge}개`}>{badge}</span>}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <ul className="space-y-4" aria-live="polite">
                    <BotBubble paragraphs={OPERATOR_INTRO} />
                    {session.status === "loading" && <li className="text-center text-xs text-sub">불러오는 중…</li>}
                    {session.status !== "loading" && !uid && (
                      <li className="rounded-2xl p-4 text-center ring-1 ring-line">
                        <p className="text-sm font-bold">로그인하면 운영자에게 문의할 수 있어요</p>
                        <p className="mt-1 text-xs text-sub">답변을 받을 계정이 필요해요.</p>
                        <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={() => setOpen(false)} className="mt-3 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-bold text-white hover:opacity-90">
                          로그인하기
                        </Link>
                      </li>
                    )}
                    {threadError && <li className="rounded-2xl bg-mist p-4 text-sm">{threadError}</li>}
                    {uid && thread?.map((m, i) => {
                      const newDay = i === 0 || day(thread[i - 1].created_at) !== day(m.created_at);
                      return (
                        <li key={m.id} className="list-none">
                          {newDay && <p className="my-2 text-center text-[11px] text-sub">{day(m.created_at)}</p>}
                          <ul>{m.from_admin ? <BotBubble paragraphs={[m.body]} at={m.created_at} /> : <UserBubble text={m.body} at={m.created_at} />}</ul>
                        </li>
                      );
                    })}
                    {/* 마지막 메시지가 회원 문의면(아직 운영자 답장 전) 접수 안내를 보여 준다 — 저장하지 않는 자동 안내 */}
                    {uid && thread && thread.length > 0 && !thread[thread.length - 1].from_admin && (
                      <BotBubble paragraphs={receivedNotice(thread[thread.length - 1].created_at)} at={thread[thread.length - 1].created_at} />
                    )}
                  </ul>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="flex items-end gap-2 border-t border-line bg-white px-3 py-3"
              >
                {operatorReady ? (
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    rows={1}
                    maxLength={1000}
                    placeholder="운영자에게 보낼 내용을 입력해 주세요"
                    aria-label="문의 내용"
                    className="max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-3xl bg-mist px-4 py-3 text-[14px] outline-none placeholder:text-sub focus:ring-2 focus:ring-ink"
                  />
                ) : (
                  <button type="button" onClick={view === "faq" ? startOperator : undefined} className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-mist px-4 text-left text-[13px] text-sub">
                    <Lock size={14} className="shrink-0" />
                    <span className="truncate">{view === "faq" ? "‘운영자에게 문의’를 누르면 입력할 수 있어요" : "로그인 후 입력할 수 있어요"}</span>
                  </button>
                )}
                <button type="submit" disabled={!operatorReady || !input.trim() || sending} aria-label="보내기" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white disabled:bg-line disabled:text-sub">
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) setView("home");
        }}
        aria-label={open ? "상담 채팅 닫기" : badge > 0 ? `상담 채팅 열기, 운영자 답장 ${badge}개` : "상담 채팅 열기"}
        aria-expanded={open}
        className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-50 grid h-14 w-14 place-items-center rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-colors md:bottom-6 md:right-6 ${open ? "bg-white text-ink ring-1 ring-line" : "bg-ink text-white hover:opacity-90"}`}
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
        {!open && badge > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold text-ink ring-2 ring-ink">{badge}</span>}
      </button>
    </>
  );
}

function Tabs({ view, onHome, onChat }: { view: "home" | "faq" | "operator"; onHome: () => void; onChat: () => void }) {
  const cls = (on: boolean) => `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${on ? "text-ink" : "text-sub hover:text-ink"}`;
  return (
    <nav className="flex border-t border-line bg-mist" aria-label="상담 메뉴">
      <button type="button" onClick={onHome} className={cls(view === "home")}><Home size={20} /> 홈</button>
      <button type="button" onClick={onChat} className={cls(view !== "home")}><MessagesSquare size={20} /> 대화</button>
    </nav>
  );
}
