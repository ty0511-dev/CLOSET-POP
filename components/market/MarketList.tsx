"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { MessageSquareHeart, Plus, Search, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CATEGORY_LABEL, productById } from "@/lib/catalog";
import { shortDate } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { fetchOwnedProductIds, fetchPosts, isTradeDemo, type Names, type TradePost } from "@/lib/trade";
import type { CategoryId } from "@/lib/types";
import { Nick, SafetyNotice, StatusBadge, SwapRow, useSeriesOf, wantNames } from "./TradeBits";

type StatusFilter = "active" | "open" | "in_progress" | "completed" | "all";
const STATUS: { id: StatusFilter; label: string }[] = [
  { id: "active", label: "진행 중인 글" },
  { id: "open", label: "교환 가능" },
  { id: "in_progress", label: "교환 진행 중" },
  { id: "completed", label: "교환 완료" },
  { id: "all", label: "전체" },
];

export function MarketList() {
  const session = useSession();
  const { db } = useStore();
  const seriesOf = useSeriesOf();
  const [state, setState] = useState<{ posts: TradePost[]; names: Names } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [owned, setOwned] = useState<string[] | null>(null);
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [sort, setSort] = useState<"new" | "popular">("new");

  useEffect(() => {
    let alive = true;
    fetchPosts().then((r) => {
      if (!alive) return;
      if (r.ok) setState(r.data);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, []);

  const userId = session.user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchOwnedProductIds(userId).then((ids) => alive && setOwned(ids));
    return () => {
      alive = false;
    };
  }, [userId]);

  // '내 굿즈와 같은 시리즈': 내가 가진 굿즈가 속한 가챠의 라인업
  const mySeries = useMemo(() => {
    const set = new Set<string>();
    (owned ?? []).forEach((pid) => db.machines.filter((m) => m.lineup.some((l) => l.productId === pid)).forEach((m) => m.lineup.forEach((l) => set.add(l.productId))));
    return set;
  }, [owned, db.machines]);

  const list = useMemo(() => {
    if (!state) return [];
    const words = q.trim().toLowerCase();
    return state.posts
      .filter((p) => {
        if (status === "active" && !(p.status === "open" || p.status === "in_progress")) return false;
        if (status !== "active" && status !== "all" && p.status !== status) return false;
        const product = p.product_id ? productById(p.product_id) : null;
        if (category !== "all" && product?.category !== category) return false;
        if (scope === "mine" && !(p.product_id && mySeries.has(p.product_id))) return false;
        if (!words) return true;
        const hay = [p.title, p.body, product?.name, seriesOf(p.product_id, p.machine_id), wantNames(p), state.names[p.author_id]].join(" ").toLowerCase();
        return hay.includes(words);
      })
      .sort((a, b) => (sort === "popular" ? b.request_count - a.request_count : 0) || b.created_at.localeCompare(a.created_at));
  }, [state, q, status, category, scope, mySeries, sort, seriesOf]);

  const chip = (on: boolean) =>
    `inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-line hover:text-ink"}`;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-8 md:px-8 md:pt-12">
      <header className="relative overflow-hidden rounded-[32px] bg-butter-soft px-6 py-8 md:px-10 md:py-10">
        <span aria-hidden className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-butter/60" />
        <span aria-hidden className="pointer-events-none absolute -bottom-16 right-24 h-32 w-32 rounded-full bg-[#FFD9CE]/70" />
        <p className="relative font-display text-sm font-semibold tracking-wide text-butter-deep">TRADE MARKET</p>
        <h1 className="relative mt-1 text-[28px] font-bold tracking-tight md:text-[34px]">교환마켓</h1>
        <p className="relative mt-2 text-[15px] text-ink/70">중복으로 획득한 굿즈를 다른 회원과 교환해 보세요.</p>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <Link href="/market/new" className="inline-flex h-12 items-center gap-1.5 rounded-full bg-ink px-6 text-[15px] font-bold text-white hover:bg-ink/85">
            <Plus size={18} /> 교환글 등록하기
          </Link>
          <Link href="/mypage?tab=trades" className="inline-flex h-12 items-center gap-1.5 rounded-full bg-white px-6 text-[15px] font-bold hover:bg-ivory">
            <UserRound size={17} /> 내 교환 현황
          </Link>
        </div>
      </header>

      <div className="mt-5">
        <SafetyNotice />
      </div>
      {isTradeDemo && (
        <p className="mt-3 rounded-2xl bg-ivory px-4 py-3 text-[13px] text-sub">미리보기 화면이에요. 회원 서버가 연결되지 않아 예시 교환글을 보여 줘요.</p>
      )}

      {/* 검색 · 필터 */}
      <section aria-label="교환글 찾기" className="mt-8 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div role="tablist" aria-label="보기 범위" className="flex gap-1 rounded-full bg-ivory p-1">
            {([["all", "전체"], ["mine", "내 굿즈와 같은 시리즈"]] as const).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={scope === id}
                onClick={() => setScope(id)}
                disabled={id === "mine" && !userId}
                title={id === "mine" && !userId ? "로그인하면 쓸 수 있어요" : undefined}
                className={`h-9 rounded-full px-4 text-[13px] font-bold transition-colors disabled:opacity-40 ${scope === id ? "bg-white text-ink shadow-sm" : "text-ink/60"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="relative flex-1">
            <span className="sr-only">교환글 검색</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="굿즈 이름, 캐릭터, 시리즈, 글 제목으로 검색"
              className="h-11 w-full rounded-full bg-white pl-11 pr-4 text-sm outline-none ring-1 ring-line placeholder:text-sub focus:ring-2 focus:ring-butter-deep"
            />
          </label>
          <div className="flex shrink-0 gap-1">
            {([["new", "최신순"], ["popular", "인기순"]] as const).map(([id, label]) => (
              <button key={id} onClick={() => setSort(id)} className={chip(sort === id)} aria-pressed={sort === id}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
          <button onClick={() => setCategory("all")} className={chip(category === "all")}>전체 카테고리</button>
          {(Object.keys(CATEGORY_LABEL) as CategoryId[]).map((c) => (
            <button key={c} onClick={() => setCategory(c)} className={chip(category === c)}>{CATEGORY_LABEL[c]}</button>
          ))}
        </div>
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
          {STATUS.map((s) => (
            <button key={s.id} onClick={() => setStatus(s.id)} className={`${chip(status === s.id)} h-8 text-[12px]`}>{s.label}</button>
          ))}
        </div>
      </section>

      {/* 목록 */}
      <section aria-label="교환글 목록" className="mt-6">
        {error ? (
          <p className="rounded-2xl bg-ivory px-5 py-4 text-sm">{error}</p>
        ) : !state ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-[300px] animate-pulse rounded-[28px] bg-ivory" />)}
          </div>
        ) : !list.length ? (
          <div className="rounded-[28px] bg-ivory px-6 py-16 text-center">
            <MessageSquareHeart size={36} className="mx-auto text-butter-deep" />
            <p className="mt-4 font-bold">{state.posts.length ? "조건에 맞는 교환글이 없어요" : "아직 등록된 교환글이 없어요"}</p>
            <p className="mt-1 text-sm text-sub">중복으로 나온 굿즈가 있다면 첫 교환글을 올려 보세요.</p>
            <Link href="/market/new" className="mt-5 inline-flex h-11 items-center gap-1 rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">
              <Plus size={16} /> 교환글 등록하기
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm text-sub">총 <b className="text-ink">{list.length}</b>개</p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p, i) => {
                const product = p.product_id ? productById(p.product_id) : null;
                return (
                  <motion.li key={p.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }}>
                    <Link
                      href={`/market/${p.id}`}
                      className={`flex h-full flex-col rounded-[28px] bg-white p-5 shadow-[0_6px_20px_rgba(41,43,48,0.05)] ring-1 ring-line transition-transform hover:-translate-y-0.5 ${p.status === "completed" ? "opacity-70" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-1 text-[16px] font-bold">{p.title}</p>
                        <StatusBadge post={p} />
                      </div>
                      <p className="mt-1 line-clamp-1 text-[13px] text-sub">
                        {product?.name ?? "굿즈"} · {seriesOf(p.product_id, p.machine_id) || "CAPSULE POP"}
                      </p>
                      <div className="mt-4">
                        <SwapRow post={p} />
                      </div>
                      <p className="mt-3 line-clamp-1 text-[12px] text-ink/60">원해요: {wantNames(p)}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                        <Nick name={state.names[p.author_id]} />
                        <span className="shrink-0 text-[12px] text-sub">
                          {p.request_count > 0 && p.status !== "completed" && <b className="mr-1.5 text-butter-deep">신청 {p.request_count}</b>}
                          {shortDate(new Date(p.created_at).getTime())}
                        </span>
                      </div>
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
