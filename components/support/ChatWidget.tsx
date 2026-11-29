"use client";
// 화면 오른쪽 아래의 상담 채팅 (CAPSULE POP 상담 채팅을 CLOSET POP 흑백 디자인으로 옮김)
// 빠른 질문·직접 입력에 자동 안내로 답하고, 답을 찾지 못하면 운영자 이메일 문의로 안내한다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Home, Mail, MessageCircle, MessagesSquare, Send, X } from "lucide-react";
import { CONTACT_EMAIL, SITE_NAME } from "@/app/site";
import { toast } from "@/lib/toast";
import { findTopic, RESPONSE_TIME, TOPICS, type SupportTopic } from "./answers";

export const OPEN_CHAT_EVENT = "cp:open-support-chat";

/** 다른 화면(문의 페이지 등)에서 상담 채팅을 연다 */
export function openSupportChat() {
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
}

type Msg =
  | { id: number; from: "bot"; at: number; paragraphs: string[]; link?: SupportTopic["link"]; contact?: boolean }
  | { id: number; from: "user"; at: number; text: string };
type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id" | "at"> : never) : never;

const GREETING = [`안녕하세요, ${SITE_NAME} 고객센터예요.`, "궁금한 내용을 아래에서 고르거나 직접 입력해 주세요. 바로 안내해 드릴게요."];
const CONTACT_TOPIC_ID = "contact";

const time = (at: number) => new Intl.DateTimeFormat("ko-KR", { hour: "numeric", minute: "2-digit" }).format(at);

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

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"home" | "chat">("home");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  // 외부에서 열기 + Esc로 닫기
  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setView("chat");
      setMessages((prev) => (prev.length ? prev : [{ id: nextId.current++, from: "bot", at: Date.now(), paragraphs: GREETING }]));
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  // 새 메시지가 오면 맨 아래로
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, view]);

  // 판매자–구매자 채팅방에서는 입력창과 겹치지 않게 숨긴다
  if (pathname.startsWith("/market/chats/")) return null;

  const push = (m: NewMsg) => setMessages((prev) => [...prev, { ...m, id: nextId.current++, at: Date.now() } as Msg]);

  const startChat = () => {
    setView("chat");
    if (!messages.length) push({ from: "bot", paragraphs: GREETING });
  };

  const reply = (topic: SupportTopic | null) => {
    setTyping(true);
    timer.current = window.setTimeout(() => {
      setTyping(false);
      if (topic) push({ from: "bot", paragraphs: topic.answer, link: topic.link });
      else push({ from: "bot", paragraphs: ["말씀하신 내용에 맞는 안내를 찾지 못했어요.", `운영자에게 직접 문의해 주시면 ${RESPONSE_TIME}`], contact: true });
    }, 650);
  };

  const ask = (topicId: string) => {
    if (typing) return;
    if (topicId === CONTACT_TOPIC_ID) {
      push({ from: "user", text: "운영자에게 문의하고 싶어요" });
      setTyping(true);
      timer.current = window.setTimeout(() => {
        setTyping(false);
        push({ from: "bot", paragraphs: ["운영자 문의는 이메일로 받고 있어요.", RESPONSE_TIME], contact: true });
      }, 650);
      return;
    }
    const topic = TOPICS.find((t) => t.id === topicId)!;
    push({ from: "user", text: topic.label });
    reply(topic);
  };

  const send = () => {
    const text = input.trim();
    if (!text || typing) return;
    setInput("");
    push({ from: "user", text });
    reply(findTopic(text));
  };

  const copyEmail = () =>
    navigator.clipboard.writeText(CONTACT_EMAIL).then(
      () => toast("이메일 주소를 복사했어요"),
      () => toast("복사하지 못했어요. 주소를 직접 선택해 주세요", "error"),
    );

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
                    자주 묻는 질문은 채팅에서 바로 안내해 드려요. 운영자 문의는 이메일로 받고 있으며, {RESPONSE_TIME}
                  </p>
                )}

                <div className="mt-4 rounded-3xl bg-white p-4">
                  <div className="flex gap-2.5">
                    <Avatar />
                    <div className="min-w-0 text-[14.5px] leading-relaxed">
                      <p className="text-[12px] font-bold">{SITE_NAME}</p>
                      <p className="mt-0.5">안녕하세요! {SITE_NAME} 고객센터예요.</p>
                      <p className="mt-2">옷 등록, AI 코디, 중고마켓 결제처럼 자주 묻는 내용은 채팅으로 바로 안내해 드려요.</p>
                    </div>
                  </div>
                  <button type="button" onClick={startChat} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-[15px] font-bold text-white hover:opacity-90">
                    문의하기 <Send size={16} />
                  </button>
                </div>
              </div>
              <Tabs view={view} onHome={() => setView("home")} onChat={startChat} />
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 border-b border-line bg-white px-3 py-3">
                <button type="button" onClick={() => setView("home")} aria-label="처음 화면으로" className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist">
                  <ChevronLeft size={20} />
                </button>
                <Avatar />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold leading-tight">{SITE_NAME}</p>
                  <p className="truncate text-[11.5px] text-sub">자동 안내 · 운영자 답변은 이메일로</p>
                </div>
              </div>

              <div ref={listRef} className="flex-1 overflow-y-auto bg-white px-4 py-4">
                <ul className="space-y-4" aria-live="polite">
                  {messages.map((m) =>
                    m.from === "user" ? (
                      <li key={m.id} className="flex justify-end">
                        <p className="max-w-[80%] rounded-[18px] rounded-br-md bg-ink px-3.5 py-2.5 text-[14px] leading-relaxed text-white">{m.text}</p>
                      </li>
                    ) : (
                      <li key={m.id} className="max-w-[92%]">
                        <div className="space-y-2 rounded-[18px] rounded-tl-md bg-mist px-3.5 py-2.5 text-[14.5px] leading-relaxed">
                          {m.paragraphs.map((p) => <p key={p}>{p}</p>)}
                        </div>
                        {m.link && (
                          <Link href={m.link.href} onClick={() => setOpen(false)} className="mt-2 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[13px] font-bold ring-1 ring-line hover:ring-ink">
                            {m.link.label} <ChevronRight size={14} />
                          </Link>
                        )}
                        {m.contact && (
                          <div className="mt-2 rounded-2xl p-3.5 ring-1 ring-line">
                            <p className="break-all text-[14px] font-bold">{CONTACT_EMAIL}</p>
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              <button type="button" onClick={copyEmail} className="inline-flex h-9 items-center gap-1 rounded-full bg-mist px-3.5 text-[12.5px] font-bold hover:bg-line">
                                <Copy size={13} /> 주소 복사
                              </button>
                              <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex h-9 items-center gap-1 rounded-full bg-ink px-3.5 text-[12.5px] font-bold text-white hover:opacity-90">
                                <Mail size={13} /> 메일 보내기
                              </a>
                            </div>
                          </div>
                        )}
                        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-sub">
                          <HangerMark className="h-3.5 w-3.5" /> {SITE_NAME}, {time(m.at)}
                        </p>
                      </li>
                    ),
                  )}
                  {typing && (
                    <li className="flex gap-1 py-2" aria-label="답변 작성 중">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-ink/25" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </li>
                  )}
                </ul>

                {!typing && (
                  <div className="mt-5 flex flex-wrap justify-end gap-1.5">
                    {[...TOPICS.map((t) => ({ id: t.id, label: t.label })), { id: CONTACT_TOPIC_ID, label: "운영자에게 문의" }].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => ask(t.id)}
                        className={`rounded-full px-3.5 py-2 text-[13px] font-medium ring-1 transition-colors ${t.id === CONTACT_TOPIC_ID ? "bg-ink text-white ring-ink hover:opacity-90" : "bg-white ring-line hover:ring-ink"}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="flex items-center gap-2 border-t border-line bg-white px-3 py-3"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={200}
                  placeholder="궁금한 내용을 입력해 주세요"
                  aria-label="문의 내용"
                  className="h-11 min-w-0 flex-1 rounded-full bg-mist px-4 text-[14px] outline-none placeholder:text-sub focus:ring-2 focus:ring-ink"
                />
                <button type="submit" disabled={!input.trim() || typing} aria-label="보내기" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white disabled:bg-line disabled:text-sub">
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "상담 채팅 닫기" : "상담 채팅 열기"}
        aria-expanded={open}
        className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-50 grid h-14 w-14 place-items-center rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-colors md:bottom-6 md:right-6 ${open ? "bg-white text-ink ring-1 ring-line" : "bg-ink text-white hover:opacity-90"}`}
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </>
  );
}

function Tabs({ view, onHome, onChat }: { view: "home" | "chat"; onHome: () => void; onChat: () => void }) {
  const cls = (on: boolean) => `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${on ? "text-ink" : "text-sub hover:text-ink"}`;
  return (
    <nav className="flex border-t border-line bg-mist" aria-label="상담 메뉴">
      <button type="button" onClick={onHome} className={cls(view === "home")}><Home size={20} /> 홈</button>
      <button type="button" onClick={onChat} className={cls(view === "chat")}><MessagesSquare size={20} /> 대화</button>
    </nav>
  );
}
