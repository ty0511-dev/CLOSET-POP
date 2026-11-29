"use client";
// 판매자–구매자 채팅 — 새 메시지는 실시간(Supabase Realtime)으로 받고, 연결이 끊겨도 5초마다 확인한다
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import { timeAgo } from "@/lib/community";
import { fetchChatRoom, fetchChats, fetchMessagesAfter, markChatRead, sendMessage, subscribeMessages, type ChatRoomData } from "@/lib/market";
import { won, type ChatMessage, type ChatSummary } from "@/lib/market-meta";
import { markNotificationsRead } from "@/lib/notifications";
import { toast } from "@/lib/toast";
import { Avatar } from "@/components/layout/Header";
import { Banner, Container, Empty, LinkButton, PageHead, Spinner } from "@/components/ui";
import { ListingImage, StatusPill } from "./MarketBits";

export function ChatList() {
  const [chats, setChats] = useState<ChatSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchChats().then((r) => (r.ok ? setChats(r.value) : setError(r.error)));
  }, []);

  return (
    <Container className="max-w-3xl pt-10 md:pt-14">
      <PageHead eyebrow="CHAT" title="채팅" desc="중고마켓 상품으로 나눈 대화예요." />
      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!chats && !error && <Spinner />}
      {chats && chats.length === 0 && <Empty icon={<MessageCircle size={22} />} title="아직 채팅이 없어요" desc="마음에 드는 상품에서 ‘판매자와 채팅하기’를 눌러 보세요." action={<LinkButton href="/market" variant="line">마켓 둘러보기</LinkButton>} />}
      {chats && chats.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {chats.map((c) => (
            <li key={c.id}>
              <Link href={`/market/chats/${c.id}`} className="flex items-center gap-4 py-4 hover:bg-mist">
                <Avatar url={c.other_avatar} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-bold">{c.other_nickname ?? "알 수 없음"}</span>
                    <span className="shrink-0 rounded-full bg-mist px-2 py-0.5 text-[11px]">{c.i_am_seller ? "구매 희망" : "판매자"}</span>
                    <span className="shrink-0 text-xs text-mute">{timeAgo(c.last_message_at)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-sub">{c.last_message || "대화를 시작해 보세요"}</span>
                  <span className="mt-0.5 block truncate text-xs text-mute">{c.listing_title} · {won(c.listing_price)}</span>
                </span>
                {c.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-white" aria-label={`안 읽은 메시지 ${c.unread}개`}>{c.unread}</span>}
                <span className="w-12 shrink-0">
                  <ListingImage l={{ image_path: c.listing_image, title: c.listing_title, status: c.listing_status }} className="rounded-lg" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" });
const hm = (iso: string) => new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

export function ChatRoom({ id }: { id: string }) {
  const [room, setRoom] = useState<ChatRoomData | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const lastAt = useRef<string>("1970-01-01T00:00:00Z");

  const merge = (incoming: ChatMessage[]) => {
    if (!incoming.length) return;
    setRoom((r) => {
      if (!r) return r;
      const seen = new Set(r.messages.map((m) => m.id));
      const add = incoming.filter((m) => !seen.has(m.id));
      if (!add.length) return r;
      const messages = [...r.messages, ...add].sort((a, b) => a.created_at.localeCompare(b.created_at));
      lastAt.current = messages[messages.length - 1].created_at;
      return { ...r, messages };
    });
  };

  useEffect(() => {
    fetchChatRoom(id).then((r) => {
      if (!r.ok) return setError(r.error);
      setRoom(r.value);
      markNotificationsRead({ link: `/market/chats/${id}` });
      if (r.value) {
        const ms = r.value.messages;
        if (ms.length) lastAt.current = ms[ms.length - 1].created_at;
        markChatRead(id);
      }
    });
    const stop = subscribeMessages(id, (m) => {
      merge([m]);
      markChatRead(id);
    });
    const poll = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const ms = await fetchMessagesAfter(id, lastAt.current);
      if (ms.length) {
        merge(ms);
        markChatRead(id);
      }
    }, 5000);
    return () => {
      stop();
      clearInterval(poll);
    };
  }, [id]);

  const count = room?.messages.length ?? 0;
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [count]);

  if (error) return <Container className="pt-10"><Banner tone="error">{error}</Banner></Container>;
  if (room === undefined) return <Spinner />;
  if (room === null) return <Empty title="채팅을 찾을 수 없어요" desc="대화 당사자만 볼 수 있어요." action={<LinkButton href="/market/chats">채팅 목록</LinkButton>} />;

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    const r = await sendMessage(id, text);
    setSending(false);
    if (!r.ok) return toast(r.error, "error");
    setText("");
    merge([r.value]);
  };

  const l = room.listing;
  return (
    <Container className="max-w-3xl pt-6 md:pt-10">
      <div className="flex items-center gap-3">
        <Link href="/market/chats" aria-label="채팅 목록" className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist"><ArrowLeft size={18} /></Link>
        <Avatar url={room.other?.avatar_url ?? null} size={36} />
        <div className="min-w-0">
          <p className="truncate font-bold">{room.other?.nickname ?? "알 수 없음"}</p>
          <p className="text-xs text-sub">{room.isSeller ? "구매 희망자" : "판매자"}</p>
        </div>
      </div>

      {l && (
        <Link href={`/market/${l.id}`} className="mt-4 flex items-center gap-3 rounded-2xl p-3 ring-1 ring-line hover:ring-ink">
          <span className="w-14 shrink-0"><ListingImage l={l} className="rounded-xl" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2"><StatusPill status={l.status} /><span className="truncate text-sm">{l.title}</span></span>
            <span className="mt-0.5 block font-bold">{won(l.price)}</span>
          </span>
          {room.isSeller && <span className="shrink-0 text-xs font-bold underline">상태 바꾸기</span>}
        </Link>
      )}

      <div className="mt-4 h-[calc(100dvh-380px)] min-h-[320px] overflow-y-auto rounded-2xl bg-mist p-4" aria-live="polite">
        {room.messages.length === 0 && <p className="py-10 text-center text-sm text-sub">첫 메시지를 보내 보세요. 사이즈·상태·거래 방법을 물어보면 좋아요.</p>}
        {room.messages.map((m, i) => {
          const mine = m.sender_id === room.me;
          const newDay = i === 0 || day(room.messages[i - 1].created_at) !== day(m.created_at);
          return (
            <div key={m.id}>
              {newDay && <p className="my-3 text-center text-[11px] text-sub">{day(m.created_at)}</p>}
              <div className={`mt-2 flex items-end gap-1.5 ${mine ? "flex-row-reverse" : ""}`}>
                <p className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${mine ? "bg-ink text-white" : "bg-white"}`}>{m.body}</p>
                <span className="shrink-0 text-[10px] text-mute">{hm(m.created_at)}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <form
        className="mt-3 flex items-end gap-2"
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
          rows={1}
          maxLength={1000}
          placeholder="메시지 입력 (Enter 전송, Shift+Enter 줄바꿈)"
          aria-label="메시지"
          className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl bg-white px-4 py-3 text-[15px] outline-none ring-1 ring-line focus:ring-2 focus:ring-ink"
        />
        <button type="submit" disabled={!text.trim() || sending} aria-label="보내기" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40">
          <Send size={18} />
        </button>
      </form>
      <p className="mt-2 text-xs text-mute">계좌·연락처를 주고받을 땐 주의하세요. CLOSET POP은 거래 당사자가 아니에요.</p>
    </Container>
  );
}
