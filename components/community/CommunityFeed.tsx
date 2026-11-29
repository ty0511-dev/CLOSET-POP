"use client";
import { useCallback, useEffect, useState } from "react";
import { MessageCircle, PenLine } from "lucide-react";
import { fetchPosts, KINDS, type Post, type PostKind } from "@/lib/community";
import { useSession } from "@/lib/session";
import { Banner, Button, Chip, Container, Empty, LinkButton, PageHead, Spinner } from "@/components/ui";
import { PostCard } from "./PostBits";
import { BestStrip } from "./BestPosts";

export function CommunityFeed() {
  const session = useSession();
  const [kind, setKind] = useState<PostKind | "all">("all");
  const [sort, setSort] = useState<"new" | "hot">("new");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    (k: PostKind | "all", s: "new" | "hot", p: number) =>
      fetchPosts({ kind: k, sort: s, page: p }).then((r) => {
        if (!r.ok) return setError(r.error);
        setError(null);
        setMore(r.value.more);
        setPosts((prev) => (p === 0 ? r.value.posts : [...(prev ?? []), ...r.value.posts]));
      }),
    [],
  );

  // 로그인 상태가 정해진 뒤 불러와야 '내가 누른 좋아요·투표'가 맞게 표시된다
  const ready = session.status !== "loading";
  useEffect(() => {
    if (!ready) return;
    load(kind, sort, 0);
  }, [ready, kind, sort, load]);

  const change = (k: PostKind | "all", s: "new" | "hot") => {
    setPosts(null);
    setPage(0);
    setKind(k);
    setSort(s);
  };

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead
        eyebrow="COMMUNITY"
        title="커뮤니티"
        desc="코디를 자랑하고, 고민을 묻고, 살까 말까 투표해요. 활동하면 포인트와 등급이 올라가요."
        action={<LinkButton href="/community/new"><PenLine size={17} /> 글쓰기</LinkButton>}
      />

      <BestStrip />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {[{ key: "all" as const, label: "전체" }, ...KINDS].map((k) => (
            <Chip key={k.key} active={kind === k.key} onClick={() => change(k.key, sort)}>{k.label}</Chip>
          ))}
        </div>
        <div className="flex rounded-full bg-mist p-1 text-[13px]">
          {(["new", "hot"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => change(kind, s)} className={`rounded-full px-3.5 py-1.5 font-bold ${sort === s ? "bg-white shadow-sm" : "text-sub"}`}>
              {s === "new" ? "최신순" : "인기순"}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!posts && !error && <Spinner />}
      {posts && posts.length === 0 && (
        <Empty icon={<MessageCircle size={22} />} title="아직 글이 없어요" desc="첫 글을 올리고 포인트를 받아 보세요." action={<LinkButton href="/community/new"><PenLine size={17} /> 첫 글 쓰기</LinkButton>} />
      )}
      {posts && posts.length > 0 && (
        <>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {posts.map((p) => (
              <li key={p.id}><PostCard p={p} /></li>
            ))}
          </ul>
          {more && (
            <div className="mt-10 flex justify-center">
              <Button
                variant="line"
                busy={loadingMore}
                onClick={async () => {
                  setLoadingMore(true);
                  await load(kind, sort, page + 1);
                  setPage((x) => x + 1);
                  setLoadingMore(false);
                }}
              >
                더 보기
              </Button>
            </div>
          )}
        </>
      )}
    </Container>
  );
}
