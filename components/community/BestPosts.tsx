"use client";
// 이달의 베스트 — 그달 좋아요가 가장 많은 글 1~3위 (작성자에게 상품)
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Gift, Heart, MessageCircle, Trophy } from "lucide-react";
import { kstNow, monthRange, prevMonth } from "@/lib/admin";
import { fetchBestPosts, type Post } from "@/lib/community";
import { Container, Empty, PageHead, Spinner } from "@/components/ui";
import { AuthorLine, PostCard } from "./PostBits";

export const BEST_RULES = [
  "매달 1일부터 말일까지(한국 시간) 올라온 커뮤니티 글 중 좋아요를 가장 많이 받은 1~3위를 뽑아요.",
  "좋아요가 같으면 댓글이 많은 글, 그것도 같으면 먼저 올린 글이 앞서요.",
  "순위는 다음 달 초에 확정되고, 당첨자에게는 운영자가 1:1 문의 채팅으로 상품 받는 방법을 안내해요.",
  "여러 계정으로 좋아요를 누르는 등 부정한 방법이 확인되면 선정에서 제외돼요. 운영자 글은 순위에서 빠져요.",
  "안내 후 14일 안에 답이 없으면 당첨이 취소될 수 있어요.",
];

const label = (y: number, m: number) => `${y}년 ${m}월`;

function useBest(year: number, month: number) {
  const [state, setState] = useState<{ key: string; posts: Post[] | null; error: string | null }>({ key: "", posts: null, error: null });
  const key = `${year}-${month}`;
  useEffect(() => {
    let alive = true;
    fetchBestPosts(monthRange(year, month)).then((r) => alive && setState({ key, posts: r.ok ? r.value : [], error: r.ok ? null : r.error }));
    return () => {
      alive = false;
    };
  }, [year, month, key]);
  return state.key === key ? state : { key, posts: null, error: null };
}

/** 커뮤니티 위쪽 '이달의 베스트' 띠 */
export function BestStrip() {
  const { year, month } = kstNow();
  const { posts } = useBest(year, month);
  return (
    <section className="mt-6 rounded-3xl bg-ink p-5 text-white md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 font-display text-xs font-bold tracking-[0.2em] text-white/70"><Trophy size={14} /> BEST OF THE MONTH</p>
          <h2 className="mt-1 text-lg font-bold">{month}월의 베스트 포스팅</h2>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-white/70"><Gift size={13} /> 이달 좋아요 1~3위에게 상품을 드려요</p>
        </div>
        <Link href="/community/best" className="inline-flex items-center gap-0.5 text-[13px] font-bold text-white/80 hover:text-white">
          지난 베스트·선정 기준 <ChevronRight size={15} />
        </Link>
      </div>
      {!posts && <p className="mt-4 text-sm text-white/60">불러오는 중…</p>}
      {posts && posts.length === 0 && <p className="mt-4 text-sm text-white/70">아직 좋아요를 받은 글이 없어요. 첫 베스트의 주인공이 되어 보세요!</p>}
      {posts && posts.length > 0 && (
        <ol className="mt-4 grid gap-2 md:grid-cols-3">
          {posts.map((p, i) => (
            <li key={p.id}>
              <Link href={`/community/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-ink hover:opacity-90">
                <span className="w-6 shrink-0 text-center font-display text-xl font-bold">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{p.title}</span>
                  <span className="mt-1 flex items-center justify-between gap-2">
                    <AuthorLine author={p.author} at={p.created_at} size={18} />
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-sub"><Heart size={12} className="fill-ink text-ink" /> {p.like_count}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** /community/best — 월별 베스트와 선정 기준 */
export function BestPage() {
  const now = kstNow();
  const months = Array.from({ length: 6 }, (_, i) => {
    let ym = now;
    for (let k = 0; k < i; k++) ym = prevMonth(ym.year, ym.month);
    return ym;
  });
  const [sel, setSel] = useState(0);
  const { year, month } = months[sel];
  const { posts, error } = useBest(year, month);
  const isNow = sel === 0;

  return (
    <Container className="pt-10 md:pt-14">
      <Link href="/community" className="text-sm text-sub hover:text-ink">← 커뮤니티</Link>
      <div className="mt-4">
        <PageHead eyebrow="BEST" title="이달의 베스트 포스팅" desc="매달 좋아요를 가장 많이 받은 글 1~3위 작성자에게 상품을 드려요." />
      </div>

      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {months.map((m, i) => (
          <button key={`${m.year}-${m.month}`} type="button" aria-pressed={sel === i} onClick={() => setSel(i)} className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-bold ${sel === i ? "bg-ink text-white" : "ring-1 ring-line hover:ring-ink"}`}>
            {label(m.year, m.month)}{i === 0 ? " (진행 중)" : ""}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-sub">{isNow ? "지금 순위예요. 말일까지 좋아요가 바뀌면 순위도 바뀌어요." : `${label(year, month)} 최종 순위예요.`}</p>
      {error && <p className="mt-4 text-sm">{error}</p>}
      {!posts && !error && <Spinner />}
      {posts && posts.length === 0 && <Empty icon={<Trophy size={22} />} title="좋아요를 받은 글이 없어요" desc={isNow ? "이번 달 첫 베스트의 주인공이 되어 보세요." : "이 달에는 베스트로 뽑힐 글이 없었어요."} />}
      {posts && posts.length > 0 && (
        <ol className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
          {posts.map((p, i) => (
            <li key={p.id} className="relative">
              <span className="absolute -left-2 -top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-ink font-display text-base font-bold text-white shadow">{i + 1}</span>
              <PostCard p={p} />
            </li>
          ))}
        </ol>
      )}

      <section className="mt-12 rounded-3xl bg-mist p-6 md:p-8">
        <h2 className="inline-flex items-center gap-2 font-bold"><Gift size={18} /> 선정 기준과 상품 안내</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink/80">
          {BEST_RULES.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p className="mt-4 inline-flex items-center gap-1 text-xs text-sub"><MessageCircle size={13} /> 궁금한 점은 오른쪽 아래 고객센터 채팅으로 물어봐 주세요.</p>
      </section>
    </Container>
  );
}
