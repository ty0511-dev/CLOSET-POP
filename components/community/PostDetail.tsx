"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Heart, MessageCircle, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { publicImageUrl } from "@/lib/closet-meta";
import { addComment, castVote, deleteComment, deletePost, fetchPost, kindLabel, setLike, type Comment, type Post } from "@/lib/community";
import type { Outfit } from "@/lib/outfits";
import { refreshPoints, useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { markNotificationsRead } from "@/lib/notifications";
import { toast } from "@/lib/toast";
import { Banner, Button, Container, Empty, LinkButton, Spinner } from "@/components/ui";
import { OutfitCard } from "@/components/stylist/OutfitCard";
import { AuthorLine, VoteBar } from "./PostBits";

export function PostDetail({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null); // 운영자는 좋아요·투표를 하지 않는다 (베스트 순위 공정성)
  const me = session.user?.id ?? null;
  const onboarded = Boolean(session.profile?.onboarded);
  const [data, setData] = useState<{ post: Post; outfit: Outfit | null; comments: Comment[] } | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [shown, setShown] = useState(0);

  const load = useCallback(() => fetchPost(id).then((r) => (r.ok ? setData(r.value) : setError(r.error))), [id]);
  // 이 글의 댓글 알림은 글을 열면 읽음
  useEffect(() => {
    if (session.user) markNotificationsRead({ link: `/community/${id}` });
  }, [session.user, id]);
  const ready = session.status !== "loading";
  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  if (error) return <Container className="pt-10"><Banner tone="error">{error}</Banner></Container>;
  if (data === undefined) return <Spinner />;
  if (data === null) return <Empty title="글을 찾을 수 없어요" desc="삭제되었거나 주소가 잘못되었어요." action={<LinkButton href="/community">커뮤니티로</LinkButton>} />;

  const { post, outfit, comments } = data;
  const mine = me === post.author_id;
  const needLogin = () => {
    toast("로그인 후 이용할 수 있어요");
    router.push(`/login?next=/community/${id}`);
  };
  const guard = (fn: () => void) => () => (!me ? needLogin() : !onboarded ? router.push(`/welcome?next=/community/${id}`) : fn());

  const like = guard(async () => {
    const on = !post.liked;
    setData({ ...data, post: { ...post, liked: on, like_count: post.like_count + (on ? 1 : -1) } }); // 먼저 화면에 반영
    const r = await setLike(post.id, on);
    if (!r.ok) {
      toast(r.error, "error");
      load();
    }
  });

  const vote = (choice: "buy" | "skip") =>
    guard(async () => {
      setBusy(choice);
      const first = !post.votes?.mine;
      const r = await castVote(post.id, choice, !first);
      setBusy(null);
      if (!r.ok) return toast(r.error, "error");
      await load();
      const gained = first ? await refreshPoints() : 0;
      toast(gained ? `투표했어요 · +${gained}P` : "투표를 반영했어요");
    })();

  return (
    <Container className="max-w-3xl pt-8 md:pt-12">
      <Link href="/community" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> 커뮤니티</Link>

      <article className="mt-5">
        <span className="rounded-full bg-mist px-3 py-1 text-xs font-bold">{kindLabel(post.kind)}</span>
        <h1 className="mt-3 text-[26px] font-bold leading-snug tracking-tight md:text-[30px]">{post.title}</h1>
        <div className="mt-4 flex items-center justify-between gap-3 border-b border-line pb-5">
          <AuthorLine author={post.author} at={post.created_at} size={32} />
          {mine && (
            <Button
              size="sm"
              variant="ghost"
              busy={busy === "delete"}
              onClick={async () => {
                if (!confirm("이 글을 삭제할까요? 댓글·좋아요·투표도 함께 지워져요.")) return;
                setBusy("delete");
                const r = await deletePost(post);
                setBusy(null);
                if (!r.ok) return toast(r.error, "error");
                toast("글을 삭제했어요");
                router.replace("/community");
              }}
            >
              {busy !== "delete" && <Trash2 size={14} />} 삭제
            </Button>
          )}
        </div>

        {/* 사진 */}
        {post.images.length > 0 && (
          <div className="mt-6">
            <div className="overflow-hidden rounded-3xl bg-mist">
              {/* eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지 */}
              <img src={publicImageUrl("community", post.images[Math.min(shown, post.images.length - 1)])!} alt="" className="max-h-[640px] w-full object-contain" />
            </div>
            {post.images.length > 1 && (
              <div className="mt-2 flex gap-2">
                {post.images.map((p, i) => (
                  <button key={p} type="button" onClick={() => setShown(i)} aria-label={`${i + 1}번째 사진`} className={`h-16 w-16 overflow-hidden rounded-xl ${i === shown ? "ring-2 ring-ink" : "opacity-60"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지 */}
                    <img src={publicImageUrl("community", p)!} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {post.body && <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed">{post.body}</p>}

        {outfit && (
          <div className="mt-6 max-w-md">
            <p className="mb-2 text-[13px] font-bold">공유한 코디</p>
            <OutfitCard title={outfit.title} occasion={outfit.occasion} note={outfit.note} items={outfit.items} ai={outfit.source === "ai"} />
          </div>
        )}

        {/* 살까 말까 투표 */}
        {post.kind === "vote" && post.votes && (
          <section className="mt-8 rounded-3xl bg-mist p-6">
            <p className="font-bold">살까요, 말까요?</p>
            <div className="mt-4"><VoteBar {...post.votes} /></div>
            {admin ? (
              <p className="mt-4 text-sm text-sub">운영자 계정은 투표하지 않아요. 투표 결과만 볼 수 있어요.</p>
            ) : mine ? (
              <p className="mt-4 text-sm text-sub">내 글에는 투표할 수 없어요. 다른 사람들의 의견을 기다려 보세요.</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant={post.votes.mine === "buy" ? "solid" : "line"} busy={busy === "buy"} onClick={() => vote("buy")}><ThumbsUp size={16} /> 사라</Button>
                <Button variant={post.votes.mine === "skip" ? "solid" : "line"} busy={busy === "skip"} onClick={() => vote("skip")}><ThumbsDown size={16} /> 말아</Button>
              </div>
            )}
            {!mine && !admin && <p className="mt-3 text-xs text-sub">처음 투표하면 1P · 투표는 바꿀 수 있어요</p>}
          </section>
        )}

        {/* 반응 */}
        <div className="mt-8 flex items-center gap-3 border-y border-line py-4">
          {mine || admin ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-sub"><Heart size={18} /> 좋아요 {post.like_count}</span>
          ) : (
            <button type="button" onClick={like} aria-pressed={post.liked} className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold ring-1 transition-colors ${post.liked ? "bg-ink text-white ring-ink" : "ring-line hover:ring-ink"}`}>
              <Heart size={17} className={post.liked ? "fill-white" : ""} /> 좋아요 {post.like_count}
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 text-sm text-sub"><MessageCircle size={17} /> 댓글 {post.comment_count}</span>
        </div>
      </article>

      {/* 댓글 */}
      <section className="mt-6">
        <ul className="divide-y divide-line">
          {comments.map((c) => (
            <li key={c.id} className="py-4">
              <div className="flex items-center justify-between gap-3">
                <AuthorLine author={c.author} at={c.created_at} size={24} />
                {c.author_id === me && (
                  <button
                    type="button"
                    className="text-xs text-sub hover:text-ink"
                    onClick={async () => {
                      if (!confirm("댓글을 삭제할까요?")) return;
                      const r = await deleteComment(c.id);
                      if (!r.ok) return toast(r.error, "error");
                      load();
                    }}
                  >
                    삭제
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-line pl-8 text-[15px] leading-relaxed">{c.body}</p>
            </li>
          ))}
        </ul>
        {comments.length === 0 && <p className="py-6 text-center text-sm text-sub">첫 댓글을 남겨 보세요.</p>}

        {me ? (
          <form
            className="mt-4 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!onboarded) return router.push(`/welcome?next=/community/${id}`);
              setBusy("comment");
              const r = await addComment(post.id, comment);
              setBusy(null);
              if (!r.ok) return toast(r.error, "error");
              setComment("");
              await load();
              const gained = mine ? 0 : await refreshPoints();
              if (gained) toast(`댓글을 남겼어요 · +${gained}P`);
            }}
          >
            <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder={mine ? "댓글에 답해 보세요" : "댓글 남기기 (남의 글에 첫 댓글 2P)"} className="h-12 flex-1 rounded-full bg-white px-5 text-[15px] outline-none ring-1 ring-line placeholder:text-mute focus:ring-ink" />
            <Button type="submit" busy={busy === "comment"} disabled={!comment.trim()}>등록</Button>
          </form>
        ) : (
          <div className="mt-4 rounded-2xl bg-mist p-5 text-center text-sm">
            <Link href={`/login?next=/community/${id}`} className="font-bold underline">로그인</Link>하고 댓글을 남겨 보세요.
          </div>
        )}
      </section>
    </Container>
  );
}
