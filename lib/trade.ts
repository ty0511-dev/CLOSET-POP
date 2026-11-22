"use client";
// 교환마켓 데이터 — 조회는 RLS 정책으로, 쓰기는 모두 Supabase 함수(RPC)로 처리한다.
// (supabase/migrations/20261122000000_trade_market.sql 참고)
import { DEMO_TRADE_POSTS, MEMBERS } from "./catalog";
import { supabaseBrowser } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/env";

export type PostStatus = "open" | "in_progress" | "completed" | "cancelled";
export type RequestStatus = "pending" | "accepted" | "in_progress" | "completed" | "rejected" | "cancelled";

export interface TradePost {
  id: string;
  author_id: string;
  item_id: string;
  product_id: string | null;
  machine_id: string | null;
  title: string;
  body: string;
  want_product_ids: string[];
  want_text: string;
  status: PostStatus;
  request_count: number;
  accepted_request_id: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface TradeRequest {
  id: string;
  post_id: string;
  requester_id: string;
  offer_item_id: string;
  product_id: string | null;
  message: string;
  status: RequestStatus;
  confirmed_by_author: boolean;
  confirmed_by_requester: boolean;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface FreeItem {
  id: string;
  product_id: string;
  machine_id: string;
  acquired_at: string;
}

export type Names = Record<string, string>;
export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

const POST_COLS =
  "id, author_id, item_id, product_id, machine_id, title, body, want_product_ids, want_text, status, request_count, accepted_request_id, created_at, updated_at, completed_at";
const REQUEST_COLS =
  "id, post_id, requester_id, offer_item_id, product_id, message, status, confirmed_by_author, confirmed_by_requester, created_at, updated_at, completed_at";

/** Supabase 연결이 없는 로컬 개발 환경에서는 읽기 전용 예시 글을 보여 준다 */
export const isTradeDemo = !isSupabaseConfigured;

const ERRORS: Record<string, string> = {
  NOT_LOGGED_IN: "로그인한 회원만 이용할 수 있어요.",
  INVALID_INPUT: "입력한 내용을 다시 확인해 주세요.",
  ITEM_NOT_OWNED: "내 컬렉션에 있는 굿즈만 교환에 쓸 수 있어요.",
  ITEM_LOCKED: "이미 다른 교환글이나 신청에 쓰이고 있는 굿즈예요.",
  POST_NOT_FOUND: "삭제되었거나 없는 교환글이에요.",
  POST_NOT_OPEN: "이미 다른 신청과 교환을 진행 중이거나 끝난 글이에요.",
  POST_IN_PROGRESS: "교환이 진행 중인 글은 삭제할 수 없어요. 먼저 진행 중인 교환을 취소해 주세요.",
  POST_COMPLETED: "교환이 끝난 글은 삭제할 수 없어요.",
  OWN_POST: "내가 쓴 글에는 교환 신청을 할 수 없어요.",
  DUPLICATE_REQUEST: "이 글에는 이미 교환을 신청했어요.",
  REQUEST_NOT_FOUND: "없는 교환 신청이에요.",
  NOT_ALLOWED: "이 교환에 대한 권한이 없어요.",
  INVALID_STATE: "이미 처리된 신청이에요. 새로고침해서 최신 상태를 확인해 주세요.",
  ITEM_CHANGED: "교환할 굿즈 상태가 바뀌어 교환을 마칠 수 없어요. 새로고침해 주세요.",
};

function toError(e: { message?: string; code?: string } | null): string {
  const msg = e?.message ?? "";
  const code = Object.keys(ERRORS).find((k) => msg.includes(k));
  if (code) return ERRORS[code];
  if (e?.code === "23505") return ERRORS.DUPLICATE_REQUEST; // 동시에 두 번 신청한 경우
  if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) return "네트워크 연결을 확인한 뒤 다시 시도해 주세요.";
  return "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<Result<T>> {
  if (isTradeDemo) return { ok: false, error: "미리보기 화면에서는 교환 기능을 쓸 수 없어요." };
  try {
    const { data, error } = await supabaseBrowser().rpc(fn, args);
    if (error) return { ok: false, error: toError(error) };
    return { ok: true, data: data as T };
  } catch (e) {
    return { ok: false, error: toError(e as Error) };
  }
}

// ---------------------------------------------------------------------------
// 조회
// ---------------------------------------------------------------------------

export async function fetchNames(ids: string[]): Promise<Names> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return {};
  if (isTradeDemo) return Object.fromEntries(MEMBERS.map((m) => [m.id, m.nickname]));
  const { data } = await supabaseBrowser().from("public_profiles").select("id, nickname").in("id", unique);
  return Object.fromEntries((data ?? []).map((p: { id: string; nickname: string }) => [p.id, p.nickname]));
}

function demoPosts(): TradePost[] {
  const base = Date.UTC(2026, 10, 22, 12);
  return DEMO_TRADE_POSTS.map((d, i) => {
    const at = new Date(base - d.agoH * 3_600_000).toISOString();
    return {
      id: `demo-${i}`,
      author_id: d.authorId,
      item_id: `demo-item-${i}`,
      product_id: d.productId,
      machine_id: null,
      title: d.title,
      body: d.body,
      want_product_ids: d.want,
      want_text: d.wantText,
      status: i === 4 ? "completed" : i === 1 ? "in_progress" : "open",
      request_count: [2, 1, 0, 3, 0, 1][i] ?? 0,
      accepted_request_id: null,
      created_at: at,
      updated_at: at,
      completed_at: null,
    };
  });
}

/** 공개 교환글 목록 (내려간 글 제외) */
export async function fetchPosts(): Promise<Result<{ posts: TradePost[]; names: Names }>> {
  if (isTradeDemo) {
    const posts = demoPosts();
    return { ok: true, data: { posts, names: await fetchNames(posts.map((p) => p.author_id)) } };
  }
  const { data, error } = await supabaseBrowser()
    .from("trade_posts")
    .select(POST_COLS)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return { ok: false, error: "교환글을 불러오지 못했어요. 잠시 후 새로고침해 주세요." };
  const posts = (data ?? []) as TradePost[];
  return { ok: true, data: { posts, names: await fetchNames(posts.map((p) => p.author_id)) } };
}

export async function fetchPost(id: string): Promise<Result<TradePost | null>> {
  if (isTradeDemo) return { ok: true, data: demoPosts().find((p) => p.id === id) ?? null };
  const { data, error } = await supabaseBrowser().from("trade_posts").select(POST_COLS).eq("id", id).maybeSingle();
  if (error) return { ok: false, error: "교환글을 불러오지 못했어요. 잠시 후 새로고침해 주세요." };
  return { ok: true, data: (data as TradePost | null) ?? null };
}

/** 이 글의 신청 — 작성자는 전부, 신청자는 자기 신청만 보인다 (RLS) */
export async function fetchRequestsForPost(postId: string): Promise<TradeRequest[]> {
  if (isTradeDemo) return [];
  const { data } = await supabaseBrowser().from("trade_requests").select(REQUEST_COLS).eq("post_id", postId).order("created_at", { ascending: false });
  return (data ?? []) as TradeRequest[];
}

/** 교환에 쓸 수 있는 내 굿즈 (잠기지 않은 것만) */
export async function fetchFreeItems(userId: string): Promise<FreeItem[]> {
  if (isTradeDemo) return [];
  const { data } = await supabaseBrowser()
    .from("collection_items")
    .select("id, product_id, machine_id, acquired_at")
    .eq("owner_id", userId)
    .is("trade_lock", null)
    .order("acquired_at", { ascending: false });
  return (data ?? []) as FreeItem[];
}

/** 내가 가진 굿즈의 상품 ID들 (목록의 '내 굿즈와 같은 시리즈' 필터용) */
export async function fetchOwnedProductIds(userId: string): Promise<string[]> {
  if (isTradeDemo) return [];
  const { data } = await supabaseBrowser().from("collection_items").select("product_id").eq("owner_id", userId);
  return [...new Set((data ?? []).map((r: { product_id: string }) => r.product_id))];
}

/** 마이페이지 '교환' 탭 — 내가 쓴 글, 받은 신청, 보낸 신청 */
export interface MyTrades {
  posts: TradePost[];
  received: (TradeRequest & { post: TradePost | null })[];
  sent: (TradeRequest & { post: TradePost | null })[];
  names: Names;
}

export async function fetchMyTrades(userId: string): Promise<Result<MyTrades>> {
  if (isTradeDemo) return { ok: true, data: { posts: [], received: [], sent: [], names: {} } };
  const sb = supabaseBrowser();
  const [posts, received, sent] = await Promise.all([
    sb.from("trade_posts").select(POST_COLS).eq("author_id", userId).neq("status", "cancelled").order("created_at", { ascending: false }),
    sb.from("trade_requests").select(`${REQUEST_COLS}, post:trade_posts!inner(${POST_COLS})`).eq("post.author_id", userId).order("created_at", { ascending: false }),
    sb.from("trade_requests").select(`${REQUEST_COLS}, post:trade_posts(${POST_COLS})`).eq("requester_id", userId).order("created_at", { ascending: false }),
  ]);
  if (posts.error || received.error || sent.error) return { ok: false, error: "교환 기록을 불러오지 못했어요. 잠시 후 새로고침해 주세요." };
  const r = (received.data ?? []) as unknown as MyTrades["received"];
  const s = (sent.data ?? []) as unknown as MyTrades["sent"];
  const names = await fetchNames([...r.map((x) => x.requester_id), ...s.map((x) => x.post?.author_id ?? "")]);
  return { ok: true, data: { posts: (posts.data ?? []) as TradePost[], received: r, sent: s, names } };
}

// ---------------------------------------------------------------------------
// 쓰기 (모두 서버 함수에서 로그인 회원·소유권·상태를 다시 검증한다)
// ---------------------------------------------------------------------------

export interface PostInput {
  title: string;
  body: string;
  wantProductIds: string[];
  wantText: string;
}

export const createPost = (itemId: string, p: PostInput) =>
  rpc<string>("trade_create_post", { p_item_id: itemId, p_title: p.title, p_body: p.body, p_want_product_ids: p.wantProductIds, p_want_text: p.wantText });
export const updatePost = (postId: string, p: PostInput) =>
  rpc<void>("trade_update_post", { p_post_id: postId, p_title: p.title, p_body: p.body, p_want_product_ids: p.wantProductIds, p_want_text: p.wantText });
export const deletePost = (postId: string) => rpc<void>("trade_delete_post", { p_post_id: postId });
export const requestTrade = (postId: string, offerItemId: string, message: string) =>
  rpc<string>("trade_request", { p_post_id: postId, p_offer_item_id: offerItemId, p_message: message });
export const respondRequest = (requestId: string, accept: boolean) => rpc<void>("trade_respond", { p_request_id: requestId, p_accept: accept });
export const cancelRequest = (requestId: string) => rpc<void>("trade_cancel_request", { p_request_id: requestId });
export const confirmTrade = (requestId: string) => rpc<"confirmed" | "completed">("trade_confirm", { p_request_id: requestId });

// ---------------------------------------------------------------------------
// 표시용
// ---------------------------------------------------------------------------

export function postStatusLabel(p: Pick<TradePost, "status" | "request_count">): { label: string; tone: string } {
  if (p.status === "completed") return { label: "교환 완료", tone: "bg-ivory text-sub" };
  if (p.status === "in_progress") return { label: "교환 진행 중", tone: "bg-[#FFE3D9] text-[#B4533A]" };
  if (p.request_count > 0) return { label: "교환 신청 중", tone: "bg-butter-soft text-ink" };
  return { label: "교환 가능", tone: "bg-butter text-ink" };
}

export const REQUEST_LABEL: Record<RequestStatus, string> = {
  pending: "답변 대기",
  accepted: "수락됨 · 최종 확인 대기",
  in_progress: "진행 중",
  completed: "교환 완료",
  rejected: "거절됨",
  cancelled: "취소됨",
};
