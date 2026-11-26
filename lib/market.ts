"use client";
// 중고마켓 — 판매글·찜·채팅. 판매 상태는 DB 트리거가 옷장(clothes.sale_status)에도 반영한다.
import type { Result } from "./auth";
import type { Cloth } from "./closet-meta";
import type { Author } from "./community";
import { LISTING_COLS, MAX_PRICE, type ChatMessage, type ChatSummary, type Condition, type Listing, type ListingStatus } from "./market-meta";
import { supabaseBrowser } from "./supabase/client";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

async function myId() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

async function profilesOf(ids: (string | null)[]): Promise<Map<string, Author>> {
  const uniq = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  if (!uniq.length) return new Map();
  const { data } = await supabaseBrowser().from("public_profiles").select("id, nickname, avatar_url").in("id", uniq);
  return new Map(((data ?? []) as Author[]).map((a) => [a.id, a]));
}

async function likedSet(ids: string[]) {
  const me = await myId();
  if (!me || !ids.length) return new Set<string>();
  const { data } = await supabaseBrowser().from("listing_likes").select("listing_id").eq("user_id", me).in("listing_id", ids);
  return new Set((data ?? []).map((x: { listing_id: string }) => x.listing_id));
}

export type ListingCardData = Listing & { liked: boolean };
export type Sort = "new" | "low" | "high" | "popular";
export const SORTS: { key: Sort; label: string }[] = [
  { key: "new", label: "최신순" },
  { key: "popular", label: "찜 많은 순" },
  { key: "low", label: "낮은 가격순" },
  { key: "high", label: "높은 가격순" },
];
export const PAGE = 20;

export async function fetchListings(opts: { category: string; q: string; onlySelling: boolean; sort: Sort; page: number }): Promise<Result<{ items: ListingCardData[]; more: boolean }>> {
  let q = supabaseBrowser().from("listings").select(LISTING_COLS);
  if (opts.category !== "all") q = q.eq("category", opts.category);
  if (opts.onlySelling) q = q.neq("status", "sold");
  const word = opts.q.trim().replace(/[%_\\]/g, (m) => `\\${m}`);
  if (word) q = q.ilike("title", `%${word}%`);
  if (opts.sort === "low") q = q.order("price", { ascending: true });
  else if (opts.sort === "high") q = q.order("price", { ascending: false });
  else if (opts.sort === "popular") q = q.order("like_count", { ascending: false });
  q = q.order("created_at", { ascending: false });
  const from = opts.page * PAGE;
  const { data, error } = await q.range(from, from + PAGE);
  if (error) return fail("상품을 불러오지 못했어요.");
  const rows = (data ?? []) as Listing[];
  const list = rows.slice(0, PAGE);
  const liked = await likedSet(list.map((l) => l.id));
  return ok({ items: list.map((l) => ({ ...l, liked: liked.has(l.id) })), more: rows.length > PAGE });
}

export interface ListingDetailData {
  listing: Listing;
  seller: Author | null;
  buyer: Author | null;
  liked: boolean;
  me: string | null;
  myChatId: string | null;
  /** 판매자에게만: 이 글로 대화한 사람 (판매 완료 시 구매자로 고를 수 있다) */
  chatters: { chatId: string; user: Author }[];
  others: Listing[];
  /** 결제로 판매된 경우의 주문 (구매자·판매자에게만 보인다) */
  order: PaidOrder | null;
}

export async function fetchListing(id: string): Promise<Result<ListingDetailData | null>> {
  const supabase = supabaseBrowser();
  const { data, error } = await supabase.from("listings").select(LISTING_COLS).eq("id", id).maybeSingle();
  if (error) return fail("상품을 불러오지 못했어요.");
  if (!data) return ok(null);
  const l = data as Listing;
  const me = await myId();
  const [chatsRes, othersRes, liked, orderRes] = await Promise.all([
    me ? supabase.from("chats").select("id, buyer_id").eq("listing_id", id) : Promise.resolve({ data: [] as { id: string; buyer_id: string }[] }),
    supabase.from("listings").select(LISTING_COLS).eq("seller_id", l.seller_id).neq("id", id).neq("status", "sold").order("created_at", { ascending: false }).limit(4),
    likedSet([id]),
    me ? supabase.from("market_orders").select("id, buyer_id, amount, method, approved_at").eq("listing_id", id).eq("status", "paid").maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const chats = (chatsRes.data ?? []) as { id: string; buyer_id: string }[];
  const people = await profilesOf([l.seller_id, l.buyer_id, ...chats.map((c) => c.buyer_id)]);
  const isSeller = me === l.seller_id;
  return ok({
    listing: l,
    seller: people.get(l.seller_id) ?? null,
    buyer: l.buyer_id ? people.get(l.buyer_id) ?? null : null,
    liked: liked.has(id),
    me,
    myChatId: !isSeller ? chats.find((c) => c.buyer_id === me)?.id ?? null : null,
    chatters: isSeller ? chats.flatMap((c) => (people.get(c.buyer_id) ? [{ chatId: c.id, user: people.get(c.buyer_id)! }] : [])) : [],
    others: (othersRes.data ?? []) as Listing[],
    order: (orderRes.data as PaidOrder | null) ?? null,
  });
}

/** 옷장의 옷에 연결된 판매글 */
export async function fetchListingOfCloth(clothId: string): Promise<Listing | null> {
  const { data } = await supabaseBrowser().from("listings").select(LISTING_COLS).eq("cloth_id", clothId).maybeSingle();
  return (data as Listing) ?? null;
}

export interface ListingInput {
  title: string;
  price: number;
  condition: Condition;
  size: string;
  category: Cloth["category"];
  description: string;
}

function validate(i: ListingInput): string | null {
  if (!i.title.trim()) return "상품명을 입력해 주세요.";
  if (!Number.isInteger(i.price) || i.price < 0) return "가격을 숫자로 입력해 주세요.";
  if (i.price > MAX_PRICE) return `가격은 ${MAX_PRICE.toLocaleString()}원까지 입력할 수 있어요.`;
  return null;
}

const clean = (i: ListingInput) => ({
  title: i.title.trim().slice(0, 40),
  price: i.price,
  condition: i.condition,
  size: i.size.trim().slice(0, 20),
  category: i.category,
  description: i.description.trim().slice(0, 1000),
});

/**
 * 판매글 등록. 옷장 옷이면 옷장 사진을 마켓용으로 복사해 쓴다
 * (옷장에서 옷을 지워도 판매글 사진은 남고, 판매글을 지워도 옷장 사진은 남는다).
 * uploadedPath: 새로 찍어 올린 사진(community 버킷) — 있으면 이걸 쓴다.
 */
export async function createListing(input: ListingInput & { cloth: Cloth | null; uploadedPath: string | null }): Promise<Result<string>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const bad = validate(input);
  if (bad) return fail(bad);
  const supabase = supabaseBrowser();
  let image = input.uploadedPath;
  let copied = false;
  if (!image && input.cloth?.image_path) {
    const ext = input.cloth.image_path.split(".").pop() ?? "webp";
    const dest = `${me}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("closet").copy(input.cloth.image_path, dest, { destinationBucket: "community" });
    if (error) return fail("옷장 사진을 불러오지 못했어요. 사진을 직접 올려 주세요.");
    image = dest;
    copied = true;
  }
  if (!image) return fail("상품 사진을 올려 주세요.");
  const { data, error } = await supabase
    .from("listings")
    .insert({ seller_id: me, cloth_id: input.cloth?.id ?? null, image_path: image, ...clean(input) })
    .select("id")
    .single();
  if (error) {
    if (copied) await supabase.storage.from("community").remove([image]);
    if (error.code === "23505") return fail("이 옷은 이미 판매글이 있어요.");
    return fail("판매글을 올리지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  return ok(data.id as string);
}

export async function updateListing(id: string, input: ListingInput & { image_path: string }): Promise<Result> {
  const bad = validate(input);
  if (bad) return fail(bad);
  const { error } = await supabaseBrowser().from("listings").update({ ...clean(input), image_path: input.image_path }).eq("id", id);
  return error ? fail("수정 내용을 저장하지 못했어요.") : ok(undefined);
}

export async function setListingStatus(id: string, status: ListingStatus, buyerId: string | null = null): Promise<Result> {
  const { error } = await supabaseBrowser().from("listings").update({ status, buyer_id: status === "sold" ? buyerId : null }).eq("id", id);
  if (error) return fail(error.message.includes("BUYER_NOT_IN_CHAT") ? "이 상품으로 채팅한 사람만 구매자로 고를 수 있어요." : "상태를 바꾸지 못했어요.");
  return ok(undefined);
}

export async function deleteListing(l: Pick<Listing, "id" | "image_path">): Promise<Result> {
  const supabase = supabaseBrowser();
  const { error } = await supabase.from("listings").delete().eq("id", l.id);
  if (error) return fail("삭제하지 못했어요.");
  await supabase.storage.from("community").remove([l.image_path]);
  return ok(undefined);
}

export async function setListingLike(id: string, on: boolean): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const t = supabaseBrowser().from("listing_likes");
  const { error } = on ? await t.insert({ listing_id: id, user_id: me }) : await t.delete().eq("listing_id", id).eq("user_id", me);
  if (error && error.code !== "23505") return fail(on ? "찜하지 못했어요." : "찜을 취소하지 못했어요.");
  return ok(undefined);
}

export type MyMarketData = { selling: Listing[]; bought: (Listing & { seller: Author | null })[]; liked: ListingCardData[] };

/** 내 거래 — 판매 상품 · 구매 내역 · 찜한 상품 */
export async function fetchMyMarket(): Promise<Result<MyMarketData>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const supabase = supabaseBrowser();
  const [s, b, l] = await Promise.all([
    supabase.from("listings").select(LISTING_COLS).eq("seller_id", me).order("created_at", { ascending: false }),
    supabase.from("listings").select(LISTING_COLS).eq("buyer_id", me).order("sold_at", { ascending: false }),
    supabase.from("listing_likes").select(`created_at, listings(${LISTING_COLS})`).eq("user_id", me).order("created_at", { ascending: false }),
  ]);
  if (s.error || b.error || l.error) return fail("거래 내역을 불러오지 못했어요.");
  const bought = (b.data ?? []) as Listing[];
  const sellers = await profilesOf(bought.map((x) => x.seller_id));
  const liked = ((l.data ?? []) as unknown as { listings: Listing | null }[]).flatMap((x) => (x.listings ? [{ ...x.listings, liked: true }] : []));
  return ok({ selling: (s.data ?? []) as Listing[], bought: bought.map((x) => ({ ...x, seller: sellers.get(x.seller_id) ?? null })), liked });
}

/** 판매자 프로필 — 닉네임·사진과 판매 상품 */
export async function fetchSeller(id: string): Promise<Result<{ seller: Author | null; listings: ListingCardData[] }>> {
  const { data, error } = await supabaseBrowser().from("listings").select(LISTING_COLS).eq("seller_id", id).order("created_at", { ascending: false }).limit(100);
  if (error) return fail("판매자 정보를 불러오지 못했어요.");
  const list = (data ?? []) as Listing[];
  const [people, liked] = await Promise.all([profilesOf([id]), likedSet(list.map((l) => l.id))]);
  return ok({ seller: people.get(id) ?? null, listings: list.map((l) => ({ ...l, liked: liked.has(l.id) })) });
}

// ---------------------------------------------------------------------------
// 채팅
// ---------------------------------------------------------------------------

export async function openChat(listingId: string): Promise<Result<string>> {
  const { data, error } = await supabaseBrowser().rpc("open_chat", { p_listing: listingId });
  if (error) {
    const m = error.message;
    if (m.includes("SOLD")) return fail("판매가 끝난 상품이라 새 채팅을 시작할 수 없어요.");
    if (m.includes("OWN_LISTING")) return fail("내 상품에는 채팅할 수 없어요.");
    if (m.includes("NOT_ONBOARDED")) return fail("가입을 마친 뒤 채팅할 수 있어요.");
    if (m.includes("NOT_FOUND")) return fail("삭제된 상품이에요.");
    return fail("채팅을 시작하지 못했어요.");
  }
  return ok(data as string);
}

export async function fetchChats(): Promise<Result<ChatSummary[]>> {
  const { data, error } = await supabaseBrowser().rpc("my_chats");
  return error ? fail("채팅 목록을 불러오지 못했어요.") : ok((data ?? []) as ChatSummary[]);
}

export async function unreadTotal(): Promise<number> {
  const r = await fetchChats();
  return r.ok ? r.value.reduce((a, c) => a + c.unread, 0) : 0;
}

export interface ChatRoomData {
  id: string;
  me: string;
  isSeller: boolean;
  listing: Listing | null;
  other: Author | null;
  messages: ChatMessage[];
}

export async function fetchChatRoom(id: string): Promise<Result<ChatRoomData | null>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const supabase = supabaseBrowser();
  const { data: chat, error } = await supabase.from("chats").select("id, listing_id, seller_id, buyer_id").eq("id", id).maybeSingle();
  if (error) return fail("채팅을 불러오지 못했어요.");
  if (!chat) return ok(null);
  const isSeller = chat.seller_id === me;
  const [{ data: l }, { data: msgs, error: e2 }, people] = await Promise.all([
    supabase.from("listings").select(LISTING_COLS).eq("id", chat.listing_id).maybeSingle(),
    supabase.from("chat_messages").select("id, chat_id, sender_id, body, created_at").eq("chat_id", id).order("created_at", { ascending: true }).limit(500),
    profilesOf([isSeller ? chat.buyer_id : chat.seller_id]),
  ]);
  if (e2) return fail("메시지를 불러오지 못했어요.");
  return ok({ id, me, isSeller, listing: (l as Listing) ?? null, other: people.get(isSeller ? chat.buyer_id : chat.seller_id) ?? null, messages: (msgs ?? []) as ChatMessage[] });
}

export async function fetchMessagesAfter(chatId: string, afterIso: string): Promise<ChatMessage[]> {
  const { data } = await supabaseBrowser().from("chat_messages").select("id, chat_id, sender_id, body, created_at").eq("chat_id", chatId).gt("created_at", afterIso).order("created_at", { ascending: true });
  return (data ?? []) as ChatMessage[];
}

export async function sendMessage(chatId: string, body: string): Promise<Result<ChatMessage>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const text = body.trim();
  if (!text) return fail("메시지를 입력해 주세요.");
  const { data, error } = await supabaseBrowser().from("chat_messages").insert({ chat_id: chatId, sender_id: me, body: text.slice(0, 1000) }).select("id, chat_id, sender_id, body, created_at").single();
  return error ? fail("메시지를 보내지 못했어요.") : ok(data as ChatMessage);
}

export async function markChatRead(chatId: string) {
  await supabaseBrowser().rpc("mark_chat_read", { p_chat: chatId });
}

/** 새 메시지 실시간 구독 (Supabase Realtime). 돌려주는 함수로 구독을 끊는다 */
export function subscribeMessages(chatId: string, onMessage: (m: ChatMessage) => void) {
  const supabase = supabaseBrowser();
  const channel = supabase
    .channel(`chat:${chatId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `chat_id=eq.${chatId}` }, (p) => onMessage(p.new as ChatMessage))
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// 구매하기 — 토스페이먼츠 결제창 (테스트 키면 실제 돈이 나가지 않는다)
// ---------------------------------------------------------------------------

export interface PaidOrder {
  id: string;
  buyer_id: string;
  amount: number;
  method: string | null;
  approved_at: string | null;
}

type TossWindow = {
  TossPayments?: (clientKey: string) => {
    payment: (o: { customerKey: string }) => {
      requestPayment: (o: Record<string, unknown>) => Promise<void>;
    };
  };
};

function loadTossSdk(): Promise<NonNullable<TossWindow["TossPayments"]>> {
  const w = window as unknown as TossWindow;
  if (w.TossPayments) return Promise.resolve(w.TossPayments);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://js.tosspayments.com/v2/standard";
    s.onload = () => (w.TossPayments ? resolve(w.TossPayments) : reject(new Error("sdk")));
    s.onerror = () => reject(new Error("sdk"));
    document.head.appendChild(s);
  });
}

/** 주문을 만들고 토스 결제창을 연다. 결제를 마치면 서버(/api/market/pay/confirm)가 승인 후 상품 페이지로 돌려보낸다 */
export async function startPayment(listingId: string): Promise<Result> {
  const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
  if (!clientKey) return fail("결제 기능이 아직 연결되지 않았어요.");
  let ready: { orderId: string; amount: number; orderName: string; customerKey: string; customerEmail?: string };
  try {
    const res = await fetch("/api/market/pay/ready", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ listingId }) });
    const body = (await res.json().catch(() => ({}))) as typeof ready & { error?: string };
    if (!res.ok) return fail(body.error ?? "결제를 준비하지 못했어요.");
    ready = body;
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
  try {
    const TossPayments = await loadTossSdk();
    const payment = TossPayments(clientKey).payment({ customerKey: ready.customerKey });
    const origin = window.location.origin;
    await payment.requestPayment({
      method: "CARD",
      amount: { currency: "KRW", value: ready.amount },
      orderId: ready.orderId,
      orderName: ready.orderName,
      successUrl: `${origin}/api/market/pay/confirm`,
      failUrl: `${origin}/api/market/pay/fail?order=${ready.orderId}`,
      ...(ready.customerEmail ? { customerEmail: ready.customerEmail } : {}),
    });
    return ok(undefined); // 보통 여기 오기 전에 결제창으로 이동한다
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "USER_CANCEL" || code === "PAY_PROCESS_CANCELED") return fail("결제를 취소했어요.");
    return fail("결제창을 열지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
}

export async function cancelPayment(orderId: string): Promise<Result> {
  try {
    const res = await fetch("/api/market/pay/cancel", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId }) });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return res.ok ? ok(undefined) : fail(body.error ?? "결제를 취소하지 못했어요.");
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
}
