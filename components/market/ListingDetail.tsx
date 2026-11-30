"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CreditCard, MessageCircle, Pencil, Shirt, Trash2, Info } from "lucide-react";
import { categoryLabel } from "@/lib/closet-meta";
import { timeAgo } from "@/lib/community";
import { cancelPayment, deleteListing, fetchChats, fetchListing, openChat, setListingStatus, startPayment, type ListingDetailData } from "@/lib/market";
import { conditionLabel, STATUS, statusLabel, won, type ChatSummary, type ListingStatus } from "@/lib/market-meta";
import { useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { markNotificationsRead } from "@/lib/notifications";
import { toast } from "@/lib/toast";
import { Avatar } from "@/components/layout/Header";
import { Banner, Button, Container, Empty, LinkButton, Spinner } from "@/components/ui";
import { EditListing } from "./ListingForm";
import { LikeButton, ListingCard, ListingImage, StatusPill } from "./MarketBits";
import { GradeBadge } from "@/components/community/GradeBadge";

const PAY_MESSAGE: Record<string, { tone: "info" | "error"; text: string }> = {
  done: { tone: "info", text: "테스트 결제가 완료됐어요. 체험용 결제라 실제로 청구된 금액은 없어요. 판매자에게 채팅으로 거래 방법을 물어보세요." },
  fail: { tone: "error", text: "테스트 결제가 승인되지 않았어요. 실제로 청구된 금액은 없어요. 다시 시도해 주세요." },
  sold: { tone: "error", text: "그사이 다른 사람이 먼저 구매했어요. 결제는 승인되지 않았어요. (테스트 결제 · 실제 청구 없음)" },
  canceled: { tone: "info", text: "테스트 결제를 취소했어요. 실제로 청구된 금액은 없어요." },
};

export function ListingDetail({ id, payReady, pay }: { id: string; payReady: boolean; pay: string | null }) {
  const router = useRouter();
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null);
  const [data, setData] = useState<ListingDetailData | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [soldPick, setSoldPick] = useState(false);
  const [buyer, setBuyer] = useState<string>("");
  const [payConfirm, setPayConfirm] = useState(false); // 결제 직전 '테스트 결제' 확인 단계
  // 판매자: 이 상품으로 온 구매 문의 채팅 (마지막 메시지·안 읽은 수)
  const [myChats, setMyChats] = useState<ChatSummary[] | null>(null);

  const load = useCallback(() => fetchListing(id).then((r) => (r.ok ? setData(r.value) : setError(r.error))), [id]);
  const ready = session.status !== "loading";
  useEffect(() => {
    if (ready) load();
  }, [ready, load]);
  // 이 상품의 결제·취소 알림은 상품을 열면 읽음
  useEffect(() => {
    if (session.user) markNotificationsRead({ link: `/market/${id}` });
  }, [session.user, id]);
  const isSeller = !!data && data.me === data.listing.seller_id;
  useEffect(() => {
    if (!isSeller) return;
    let alive = true;
    fetchChats().then((r) => alive && setMyChats(r.ok ? r.value.filter((c) => c.listing_id === id && c.i_am_seller) : []));
    return () => {
      alive = false;
    };
  }, [isSeller, id]);

  if (error) return <Container className="pt-10"><Banner tone="error">{error}</Banner></Container>;
  if (data === undefined) return <Spinner />;
  if (data === null) return <Empty title="상품을 찾을 수 없어요" desc="삭제되었거나 주소가 잘못되었어요." action={<LinkButton href="/market">중고마켓으로</LinkButton>} />;

  const { listing: l, seller, chatters, others, order } = data;
  const mine = data.me === l.seller_id;
  const iBought = Boolean(order && order.buyer_id === data.me);
  const canBuy = !mine && payReady && l.status === "selling" && l.price > 0;

  const buy = async () => {
    if (!session.user) {
      toast("로그인하면 구매할 수 있어요");
      return router.push(`/login?next=/market/${l.id}`);
    }
    setPayConfirm(false);
    setBusy("buy");
    const r = await startPayment(l.id);
    setBusy(null);
    if (!r.ok) toast(r.error, "error");
  };

  const refund = async () => {
    if (!order || !confirm(`${won(order.amount)} 테스트 결제를 취소할까요? (실제 청구된 금액은 없어요)
상품은 다시 판매 중으로 돌아가요.`)) return;
    setBusy("refund");
    const r = await cancelPayment(order.id);
    setBusy(null);
    if (!r.ok) return toast(r.error, "error");
    toast("테스트 결제를 취소했어요");
    load();
  };

  if (editing) {
    return (
      <EditListing
        listing={l}
        onDone={(u) => {
          setEditing(false);
          if (u) setData({ ...data, listing: u });
        }}
      />
    );
  }

  const changeStatus = async (s: ListingStatus, buyerId: string | null = null) => {
    setBusy(s);
    const r = await setListingStatus(l.id, s, buyerId);
    setBusy(null);
    if (!r.ok) return toast(r.error, "error");
    setSoldPick(false);
    toast(`${statusLabel(s)}(으)로 바꿨어요${l.cloth_id ? " · 옷장에도 반영됐어요" : ""}`);
    load();
  };

  const chat = async () => {
    if (!session.user) {
      toast("로그인하면 판매자와 채팅할 수 있어요");
      return router.push(`/login?next=/market/${l.id}`);
    }
    if (data.myChatId) return router.push(`/market/chats/${data.myChatId}`);
    setBusy("chat");
    const r = await openChat(l.id);
    setBusy(null);
    if (!r.ok) return toast(r.error, "error");
    router.push(`/market/chats/${r.value}`);
  };

  const info: [string, string][] = [
    ["상품 상태", conditionLabel(l.condition)],
    ["사이즈", l.size || "—"],
    ["카테고리", categoryLabel(l.category)],
  ];

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/market" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> 중고마켓</Link>
      {pay && PAY_MESSAGE[pay] && <div className="mt-4"><Banner tone={PAY_MESSAGE[pay].tone}>{PAY_MESSAGE[pay].text}</Banner></div>}

      <div className="mt-6 grid gap-10 lg:grid-cols-[480px_1fr]">
        <ListingImage l={l} className="rounded-3xl" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={l.status} />
            <span className="text-sm text-sub">{categoryLabel(l.category)} · {timeAgo(l.created_at)}</span>
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-snug tracking-tight md:text-[30px]">{l.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-display text-[28px] font-bold">{won(l.price)}</span>
            {l.price > 0 && <span className="rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-ink">테스트 결제 · 실제로 청구되지 않아요</span>}
          </p>
          <p className="mt-1 text-sm text-sub">찜 {l.like_count} · 채팅 {l.chat_count}</p>

          <dl className="mt-6 divide-y divide-line border-y border-line">
            {info.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[88px_1fr] gap-4 py-3.5 text-[15px]">
                <dt className="text-sub">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {/* 판매자 */}
          <Link href={`/market/seller/${l.seller_id}`} className="mt-6 flex items-center gap-3 rounded-2xl p-3 ring-1 ring-line hover:ring-ink">
            <Avatar url={seller?.avatar_url ?? null} size={40} />
            <span className="min-w-0 flex-1">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-bold">{seller?.nickname ?? "알 수 없음"}</span>
                <GradeBadge points={seller?.earned_points} admin={seller?.is_admin} />
              </span>
              <span className="block text-xs text-sub">판매자 상품 모두 보기</span>
            </span>
          </Link>

          {l.status === "sold" && (data.buyer || data.me === l.buyer_id) && (mine || data.me === l.buyer_id) && (
            <p className="mt-4 rounded-xl bg-mist px-4 py-3 text-sm">
              {data.me === l.buyer_id ? "내가 구매한 상품이에요." : `${data.buyer?.nickname ?? "구매자"}님에게 판매했어요.`}
              {l.sold_at && <span className="ml-1 text-sub">({new Date(l.sold_at).toLocaleDateString("ko-KR")})</span>}
            </p>
          )}

          {/* 운영자: 구매·찜·채팅 대신 관리 안내 */}
          {admin && !mine && (
            <Link href="/admin/trades" className="mt-6 flex items-center justify-between rounded-2xl bg-mist px-5 py-4 text-sm hover:ring-1 hover:ring-ink">
              <span><b>운영자 계정</b><span className="ml-1 text-sub">· 구매·찜·채팅은 회원 기능이라 숨겼어요.</span></span>
              <span className="shrink-0 font-bold">거래 내역 보기 →</span>
            </Link>
          )}

          {/* 구매자 쪽 버튼 */}
          {!mine && !admin && (
            <>
              {iBought && order && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist px-5 py-4 text-sm">
                  <span>
                    <b>{won(order.amount)} 결제 완료</b>
                    {order.approved_at && <span className="ml-1 text-sub">({new Date(order.approved_at).toLocaleString("ko-KR")})</span>}
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">테스트 결제 · 실제로 청구되지 않았어요</span>
                  </span>
                  <Button size="sm" variant="line" busy={busy === "refund"} onClick={refund}>결제 취소</Button>
                </div>
              )}
              {canBuy && (
                <div className="mt-6">
                  {!payConfirm ? (
                    <Button className="w-full" busy={busy === "buy"} onClick={() => (session.user ? setPayConfirm(true) : buy())}>
                      {busy !== "buy" && <CreditCard size={18} />} {won(l.price)} 구매하기
                    </Button>
                  ) : (
                    <div className="rounded-2xl p-4 ring-2 ring-ink" role="alertdialog" aria-label="테스트 결제 안내">
                      <p className="inline-flex items-center gap-1.5 font-bold"><Info size={16} /> 테스트 결제예요</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-sub">
                        <li>CLOSET POP은 체험형 서비스라 <b className="text-ink">토스페이먼츠 테스트 결제</b>로 진행돼요.</li>
                        <li>카드 정보를 입력해도 <b className="text-ink">실제 금액 {won(l.price)}은 청구되지 않아요.</b></li>
                        <li>결제창에도 ‘[테스트 결제]’와 ‘실제 결제가 안되는 테스트입니다’가 표시돼요.</li>
                      </ul>
                      <div className="mt-3 flex gap-2">
                        <Button className="flex-1" busy={busy === "buy"} onClick={buy}>{busy !== "buy" && <CreditCard size={16} />} 테스트 결제 진행하기</Button>
                        <Button variant="ghost" onClick={() => setPayConfirm(false)}>취소</Button>
                      </div>
                    </div>
                  )}
                  <p className="mt-2 text-center text-xs font-bold">테스트 결제 · 실제로 청구되지 않아요</p>
                </div>
              )}
              <div className={`${canBuy || iBought ? "mt-3" : "mt-6"} flex gap-2`}>
                <LikeButton key={String(data.liked)} id={l.id} liked={data.liked} count={l.like_count} loggedIn={Boolean(session.user)} />
                <Button className="flex-1" variant={canBuy ? "line" : "solid"} busy={busy === "chat"} disabled={l.status === "sold" && !data.myChatId} onClick={chat}>
                  {busy !== "chat" && <MessageCircle size={18} />}
                  {data.myChatId ? "채팅 이어가기" : l.status === "sold" ? "판매 완료된 상품" : "판매자와 채팅하기"}
                </Button>
              </div>
            </>
          )}

          {/* 판매자: 구매 문의 채팅 (잘 보이게 따로) */}
          {mine && (
            <section className="mt-6 rounded-2xl p-5 ring-2 ring-ink">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 font-bold">
                  <MessageCircle size={18} /> 구매 문의 채팅 <span className="text-sub">{data.chatters.length}</span>
                  {(myChats ?? []).some((c) => c.unread > 0) && (
                    <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-white">새 메시지 {(myChats ?? []).reduce((a, c) => a + c.unread, 0)}</span>
                  )}
                </p>
                <Link href="/market/chats" className="text-xs font-bold text-sub hover:text-ink">전체 채팅 →</Link>
              </div>
              {data.chatters.length === 0 ? (
                <p className="mt-3 text-sm text-sub">아직 문의가 없어요. 구매자가 채팅을 보내면 여기에 바로 표시돼요.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {data.chatters.map((c) => {
                    const sum = myChats?.find((x) => x.id === c.chatId);
                    return (
                      <li key={c.chatId}>
                        <Link href={`/market/chats/${c.chatId}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                          <Avatar url={c.user.avatar_url} size={38} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold">{c.user.nickname ?? "알 수 없음"}</span>
                              <GradeBadge points={c.user.earned_points} admin={c.user.is_admin} />
                              {sum && <span className="shrink-0 text-[11px] text-mute">{timeAgo(sum.last_message_at)}</span>}
                            </span>
                            <span className="block truncate text-xs text-sub">{sum ? sum.last_message || "대화를 시작해 보세요" : "불러오는 중…"}</span>
                          </span>
                          {sum && sum.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-white" aria-label={`안 읽은 메시지 ${sum.unread}개`}>{sum.unread}</span>}
                          <span className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white">답장하기</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* 판매자 관리 */}
          {mine && (
            <div className="mt-4 rounded-2xl bg-mist p-5">
              {order && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm">
                  <span>
                    <b>{data.buyer?.nickname ?? "구매자"}님이 {won(order.amount)} 결제했어요</b>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">테스트 결제 · 실제로 청구되지 않았어요</span>
                  </span>
                  <Button size="sm" variant="line" busy={busy === "refund"} onClick={refund}>결제 취소(환불)</Button>
                </div>
              )}
              <p className="text-sm font-bold">판매 상태</p>
              {order && <p className="mt-1 text-xs text-sub">결제로 판매된 상품은 결제를 취소해야 상태를 바꿀 수 있어요.</p>}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {STATUS.map((s) => (
                  <Button
                    key={s.key}
                    size="sm"
                    variant={l.status === s.key ? "solid" : "line"}
                    busy={busy === s.key}
                    disabled={Boolean(order) || (l.status === s.key && s.key !== "sold")}
                    onClick={() => (s.key === "sold" ? setSoldPick(true) : changeStatus(s.key))}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
              {soldPick && (
                <div className="mt-4 rounded-xl bg-white p-4">
                  <p className="text-sm font-bold">누구에게 팔았나요?</p>
                  <p className="mt-0.5 text-xs text-sub">고른 사람의 ‘구매 내역’에 이 상품이 표시돼요.</p>
                  <select value={buyer} onChange={(e) => setBuyer(e.target.value)} aria-label="구매자" className="mt-3 h-11 w-full rounded-xl bg-white px-3 text-sm ring-1 ring-line">
                    <option value="">채팅 밖에서 거래했어요 (구매자 선택 안 함)</option>
                    {chatters.map((c) => <option key={c.user.id} value={c.user.id}>{c.user.nickname ?? "알 수 없음"}</option>)}
                  </select>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" busy={busy === "sold"} onClick={() => changeStatus("sold", buyer || null)}>판매 완료로 바꾸기</Button>
                    <Button size="sm" variant="ghost" onClick={() => setSoldPick(false)}>취소</Button>
                  </div>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="line" onClick={() => setEditing(true)}><Pencil size={14} /> 수정</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="bg-white"
                  busy={busy === "delete"}
                  onClick={async () => {
                    if (!confirm(`'${l.title}' 판매글을 삭제할까요?${l.chat_count ? "\n채팅 내용도 함께 지워져요." : ""}${l.cloth_id ? "\n옷장의 옷은 그대로 남고 판매 표시만 사라져요." : ""}`)) return;
                    setBusy("delete");
                    const r = await deleteListing(l);
                    setBusy(null);
                    if (!r.ok) return toast(r.error, "error");
                    toast("판매글을 삭제했어요");
                    router.push("/market/me");
                  }}
                >
                  {busy !== "delete" && <Trash2 size={14} />} 삭제
                </Button>
                {l.cloth_id && <LinkButton href={`/closet/${l.cloth_id}`} size="sm" variant="ghost" className="bg-white"><Shirt size={14} /> 옷장의 옷</LinkButton>}
              </div>
            </div>
          )}

          {l.description && (
            <div className="mt-8">
              <p className="text-sm font-bold">상품 설명</p>
              <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{l.description}</p>
            </div>
          )}
        </div>
      </div>

      {others.length > 0 && (
        <section className="mt-14 border-t border-line pt-8">
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-bold">{seller?.nickname ?? "판매자"}님의 다른 상품</h2>
            <Link href={`/market/seller/${l.seller_id}`} className="text-sm font-bold underline-offset-4 hover:underline">전체 보기</Link>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
            {others.map((o) => <li key={o.id}><ListingCard l={o} /></li>)}
          </ul>
        </section>
      )}
    </Container>
  );
}
