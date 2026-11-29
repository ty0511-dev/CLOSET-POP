"use client";
// 커뮤니티 — 게시글·좋아요·댓글·투표. 포인트는 DB 트리거가 적립한다 (중복·자기 글·하루 한도 방지).
import type { Result } from "./auth";
import { OUTFIT_SELECT, toOutfit, type Outfit } from "./outfits";
import { fetchPublicProfiles } from "./grade";
import { supabaseBrowser } from "./supabase/client";

export type PostKind = "ootd" | "question" | "vote";
export const KINDS: { key: PostKind; label: string; desc: string }[] = [
  { key: "ootd", label: "코디 자랑", desc: "오늘 입은 옷, 저장한 코디를 보여 주세요" },
  { key: "question", label: "질문", desc: "이 옷에 뭘 매치할지, 사이즈·소재 고민을 물어보세요" },
  { key: "vote", label: "살까 말까", desc: "사려는 옷을 올리고 투표를 받아 보세요" },
];
export const kindLabel = (k: string) => KINDS.find((x) => x.key === k)?.label ?? k;

export interface Author {
  id: string;
  nickname: string | null;
  avatar_url: string | null;
  earned_points?: number; // 지금까지 번 포인트 — 등급 배지 (등급 SQL 실행 전엔 없음)
  is_admin?: boolean;
}

export interface Post {
  id: string;
  author_id: string;
  kind: PostKind;
  title: string;
  body: string;
  images: string[];
  outfit_id: string | null;
  like_count: number;
  comment_count: number;
  created_at: string;
  author: Author | null;
  liked?: boolean;
  votes?: { buy: number; skip: number; mine: "buy" | "skip" | null };
  outfitPreview?: Outfit | null;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: Author | null;
}

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });
const POST_COLS = "id, author_id, kind, title, body, images, outfit_id, like_count, comment_count, created_at";

async function myId() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

function authorsOf(ids: string[]): Promise<Map<string, Author>> {
  return fetchPublicProfiles(ids);
}

async function votesOf(postIds: string[], me: string | null) {
  const m = new Map<string, { buy: number; skip: number; mine: "buy" | "skip" | null }>();
  if (!postIds.length) return m;
  postIds.forEach((id) => m.set(id, { buy: 0, skip: 0, mine: null }));
  const { data } = await supabaseBrowser().from("post_votes").select("post_id, user_id, choice").in("post_id", postIds);
  (data ?? []).forEach((v: { post_id: string; user_id: string; choice: "buy" | "skip" }) => {
    const x = m.get(v.post_id)!;
    x[v.choice] += 1;
    if (v.user_id === me) x.mine = v.choice;
  });
  return m;
}

async function outfitsOf(ids: string[]): Promise<Map<string, Outfit>> {
  const uniq = [...new Set(ids)];
  if (!uniq.length) return new Map();
  const { data } = await supabaseBrowser().from("outfits").select(OUTFIT_SELECT).in("id", uniq);
  return new Map(((data ?? []) as unknown as Parameters<typeof toOutfit>[0][]).map((r) => [r.id, toOutfit(r)]));
}

export const PAGE = 18;

export async function fetchPosts(opts: { kind: PostKind | "all"; sort: "new" | "hot"; page: number; authorId?: string }): Promise<Result<{ posts: Post[]; more: boolean }>> {
  const supabase = supabaseBrowser();
  let q = supabase.from("posts").select(POST_COLS);
  if (opts.kind !== "all") q = q.eq("kind", opts.kind);
  if (opts.authorId) q = q.eq("author_id", opts.authorId);
  q = opts.sort === "hot" ? q.order("like_count", { ascending: false }).order("created_at", { ascending: false }) : q.order("created_at", { ascending: false });
  const from = opts.page * PAGE;
  const { data, error } = await q.range(from, from + PAGE); // 하나 더 받아 다음 페이지 여부 확인
  if (error) return fail("게시글을 불러오지 못했어요.");
  const rows = (data ?? []) as Omit<Post, "author">[];
  const more = rows.length > PAGE;
  return ok({ more, posts: await hydrate(rows.slice(0, PAGE)) });
}

/** 글 목록에 작성자·좋아요 여부·투표·코디 미리보기를 붙인다 */
async function hydrate(list: Omit<Post, "author">[]): Promise<Post[]> {
  const supabase = supabaseBrowser();
  const me = await myId();
  const [authors, votes, outfits, liked] = await Promise.all([
    authorsOf(list.map((p) => p.author_id)),
    votesOf(list.filter((p) => p.kind === "vote").map((p) => p.id), me),
    outfitsOf(list.filter((p) => !p.images.length && p.outfit_id).map((p) => p.outfit_id!)),
    me && list.length
      ? supabase.from("post_likes").select("post_id").eq("user_id", me).in("post_id", list.map((p) => p.id)).then((r) => new Set((r.data ?? []).map((x: { post_id: string }) => x.post_id)))
      : Promise.resolve(new Set<string>()),
  ]);
  return list.map((p) => ({
    ...p,
    author: authors.get(p.author_id) ?? null,
    liked: liked.has(p.id),
    votes: p.kind === "vote" ? votes.get(p.id) : undefined,
    outfitPreview: p.outfit_id ? outfits.get(p.outfit_id) ?? null : null,
  }));
}

/**
 * 이달의 베스트 — 그달(한국 시간)에 올라온 글 중 좋아요가 많은 순 (같으면 댓글 많은 순, 먼저 올린 순).
 * 좋아요 0개인 글과 운영자 글은 빼고, 상위 limit개.
 */
export async function fetchBestPosts(range: { start: string; end: string }, limit = 3): Promise<Result<Post[]>> {
  const { data, error } = await supabaseBrowser()
    .from("posts")
    .select(POST_COLS)
    .gte("created_at", range.start)
    .lt("created_at", range.end)
    .gt("like_count", 0)
    .order("like_count", { ascending: false })
    .order("comment_count", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit + 5);
  if (error) return fail("베스트 글을 불러오지 못했어요.");
  const posts = await hydrate((data ?? []) as Omit<Post, "author">[]);
  return ok(posts.filter((p) => !p.author?.is_admin).slice(0, limit));
}

export async function fetchPost(id: string): Promise<Result<{ post: Post; outfit: Outfit | null; comments: Comment[] } | null>> {
  const supabase = supabaseBrowser();
  const { data, error } = await supabase.from("posts").select(POST_COLS).eq("id", id).maybeSingle();
  if (error) return fail("게시글을 불러오지 못했어요.");
  if (!data) return ok(null);
  const p = data as Omit<Post, "author">;
  const me = await myId();
  const [{ data: cs }, outfits, votes, likedRow] = await Promise.all([
    supabase.from("comments").select("id, post_id, author_id, body, created_at").eq("post_id", id).order("created_at", { ascending: true }),
    outfitsOf(p.outfit_id ? [p.outfit_id] : []),
    votesOf(p.kind === "vote" ? [p.id] : [], me),
    me ? supabase.from("post_likes").select("post_id").eq("post_id", id).eq("user_id", me).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const comments = (cs ?? []) as Omit<Comment, "author">[];
  const authors = await authorsOf([p.author_id, ...comments.map((c) => c.author_id)]);
  return ok({
    post: { ...p, author: authors.get(p.author_id) ?? null, liked: Boolean(likedRow.data), votes: votes.get(p.id) },
    outfit: p.outfit_id ? outfits.get(p.outfit_id) ?? null : null,
    comments: comments.map((c) => ({ ...c, author: authors.get(c.author_id) ?? null })),
  });
}

export async function createPost(input: { kind: PostKind; title: string; body: string; images: string[]; outfitId: string | null }): Promise<Result<string>> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const title = input.title.trim();
  if (!title) return fail("제목을 입력해 주세요.");
  if (input.kind === "vote" && !input.images.length) return fail("살까 말까 글에는 옷 사진이 1장 이상 필요해요.");
  const { data, error } = await supabaseBrowser()
    .from("posts")
    .insert({ author_id: me, kind: input.kind, title: title.slice(0, 60), body: input.body.trim().slice(0, 2000), images: input.images.slice(0, 4), outfit_id: input.outfitId })
    .select("id")
    .single();
  return error ? fail("게시글을 올리지 못했어요. 잠시 후 다시 시도해 주세요.") : ok(data.id as string);
}

export async function deletePost(p: Pick<Post, "id" | "images">): Promise<Result> {
  const supabase = supabaseBrowser();
  const { error } = await supabase.from("posts").delete().eq("id", p.id);
  if (error) return fail("삭제하지 못했어요.");
  if (p.images.length) await supabase.storage.from("community").remove(p.images);
  return ok(undefined);
}

export async function setLike(postId: string, on: boolean): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const t = supabaseBrowser().from("post_likes");
  const { error } = on ? await t.insert({ post_id: postId, user_id: me }) : await t.delete().eq("post_id", postId).eq("user_id", me);
  if (error && error.code !== "23505") return fail(on ? "좋아요를 누르지 못했어요." : "좋아요를 취소하지 못했어요.");
  return ok(undefined);
}

export async function castVote(postId: string, choice: "buy" | "skip", already: boolean): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const supabase = supabaseBrowser();
  if (already) {
    const { error } = await supabase.from("post_votes").update({ choice }).eq("post_id", postId).eq("user_id", me);
    return error ? fail("투표를 바꾸지 못했어요.") : ok(undefined);
  }
  const { error } = await supabase.from("post_votes").insert({ post_id: postId, user_id: me, choice });
  if (!error) return ok(undefined);
  if (error.code === "23505") {
    const { error: e2 } = await supabase.from("post_votes").update({ choice }).eq("post_id", postId).eq("user_id", me);
    return e2 ? fail("투표를 바꾸지 못했어요.") : ok(undefined);
  }
  return fail("투표하지 못했어요.");
}

export async function addComment(postId: string, body: string): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const text = body.trim();
  if (!text) return fail("댓글을 입력해 주세요.");
  const { error } = await supabaseBrowser().from("comments").insert({ post_id: postId, author_id: me, body: text.slice(0, 500) });
  return error ? fail("댓글을 올리지 못했어요.") : ok(undefined);
}

export async function deleteComment(id: string): Promise<Result> {
  const { error } = await supabaseBrowser().from("comments").delete().eq("id", id);
  return error ? fail("댓글을 삭제하지 못했어요.") : ok(undefined);
}

/** 상대 시간 (방금 · n분 전 · n시간 전 · 날짜) */
export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "방금";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
  return new Date(iso).toLocaleDateString("ko-KR");
}
