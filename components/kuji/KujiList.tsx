"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, Search, Ticket } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductArt } from "@/components/art/ProductArt";
import { productById } from "@/lib/catalog";
import { dateTime, krw } from "@/lib/format";
import { GRADE_STYLE, KUJI_STATUS_LABEL, kujiStatus, ticketsLeft, ticketsTotal, type KujiStatus } from "@/lib/kuji";
import { useStore } from "@/lib/store";
import type { Kuji } from "@/lib/types";
import { DemoNotice } from "./KujiBits";

type Filter = "all" | KujiStatus;
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "open", label: "진행 중" },
  { id: "upcoming", label: "오픈 예정" },
  { id: "ended", label: "종료" },
];

export function KujiList({ kujis }: { kujis: Kuji[] }) {
  const { now } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<"new" | "popular">("new");
  const [q, setQ] = useState("");

  const sorted = useMemo(() => {
    const w = q.trim().toLowerCase();
    return kujis
      .filter((k) => !w || [k.name, k.description, ...k.lineup.map((l) => productById(l.productId)?.name ?? "")].join(" ").toLowerCase().includes(w))
      .sort((a, b) => (sort === "popular" ? b.popularity - a.popularity : b.createdAt - a.createdAt));
  }, [kujis, q, sort]);

  const live = sorted.filter((k) => kujiStatus(k, now) !== "ended" && (filter === "all" || kujiStatus(k, now) === filter));
  const ended = sorted.filter((k) => kujiStatus(k, now) === "ended" && (filter === "all" || filter === "ended"));
  const chip = (on: boolean) => `inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-line hover:text-ink"}`;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-8 md:px-8 md:pt-12">
      <header className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-9 text-white md:px-10 md:py-12">
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-butter/90" />
        <span aria-hidden className="pointer-events-none absolute -bottom-20 right-28 h-40 w-40 rounded-full bg-[#F7A58F]/80" />
        <span aria-hidden className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 rotate-6 md:block">
          <TicketShape className="h-28 w-48" />
        </span>
        <p className="relative font-display text-sm font-semibold tracking-[0.2em] text-butter">CAPSULE POP KUJI</p>
        <h1 className="relative mt-2 text-[28px] font-bold tracking-tight md:text-[36px]">특별한 경품을 랜덤으로 획득해 보세요.</h1>
        <p className="relative mt-2 max-w-xl text-[15px] text-white/70">꽝 없는 등급제 추첨이에요. 모든 티켓이 A상부터 E상까지의 경품으로 바뀌고, 마지막 티켓을 뽑은 분께는 라스트원상을 드려요.</p>
      </header>

      <div className="mt-5">
        <DemoNotice />
      </div>

      <section aria-label="쿠지 찾기" className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} className={chip(filter === f.id)} aria-pressed={filter === f.id}>{f.label}</button>
          ))}
        </div>
        <label className="relative flex-1">
          <span className="sr-only">쿠지 검색</span>
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="쿠지 이름이나 경품으로 검색" className="h-11 w-full rounded-full bg-white pl-11 pr-4 text-sm outline-none ring-1 ring-line placeholder:text-sub focus:ring-2 focus:ring-butter-deep" />
        </label>
        <div className="flex shrink-0 gap-1">
          {([["new", "최신순"], ["popular", "인기순"]] as const).map(([id, label]) => (
            <button key={id} onClick={() => setSort(id)} className={chip(sort === id)} aria-pressed={sort === id}>{label}</button>
          ))}
        </div>
      </section>

      {filter !== "ended" && (
        <section aria-label="진행 중 · 오픈 예정 쿠지" className="mt-6">
          {!live.length ? (
            <Empty text={kujis.length ? "조건에 맞는 쿠지가 없어요" : "지금 공개된 쿠지가 없어요"} />
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {live.map((k, i) => <KujiCard key={k.id} k={k} i={i} now={now} />)}
            </ul>
          )}
        </section>
      )}

      {!!ended.length && (
        <section aria-labelledby="ended-kuji" className="mt-12">
          <h2 id="ended-kuji" className="mb-4 text-lg font-bold">종료된 쿠지</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ended.map((k, i) => <KujiCard key={k.id} k={k} i={i} now={now} />)}
          </ul>
        </section>
      )}
      {filter === "ended" && !ended.length && <div className="mt-6"><Empty text="종료된 쿠지가 없어요" /></div>}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-[28px] bg-ivory px-6 py-16 text-center">
      <Ticket size={34} className="mx-auto text-butter-deep" />
      <p className="mt-3 font-bold">{text}</p>
      <Link href="/gacha" className="mt-4 inline-flex h-11 items-center gap-1 rounded-full bg-white px-5 text-sm font-bold hover:bg-butter-soft">가챠 둘러보기 <ChevronRight size={16} /></Link>
    </div>
  );
}

/** 쿠지 티켓 모양 장식 */
export function TicketShape({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 110" className={className} aria-hidden>
      <path d="M16 6 H184 a10 10 0 0 0 10 10 V44 a11 11 0 0 0 0 22 V94 a10 10 0 0 0 -10 10 H16 a10 10 0 0 0 -10 -10 V66 a11 11 0 0 0 0 -22 V16 a10 10 0 0 0 10 -10 Z" fill="#FFF4D1" />
      <line x1="140" y1="16" x2="140" y2="94" stroke="#F5C84C" strokeWidth="3" strokeDasharray="5 6" />
      <text x="72" y="64" textAnchor="middle" fontSize="22" fontWeight="800" fill="#292B30" fontFamily="var(--font-display), sans-serif">KUJI</text>
      <circle cx="168" cy="55" r="12" fill="#F5C84C" />
    </svg>
  );
}

function KujiCard({ k, i, now }: { k: Kuji; i: number; now: number }) {
  const status = kujiStatus(k, now);
  const left = ticketsLeft(k);
  const total = ticketsTotal(k);
  const ratio = total ? (left / total) * 100 : 0;
  const grades = [...k.lineup].sort((a, b) => a.grade.localeCompare(b.grade));
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.05 }}>
      <Link href={`/kuji/${k.id}`} className={`group flex h-full flex-col overflow-hidden rounded-[28px] bg-white ring-1 ring-line transition-transform hover:-translate-y-0.5 ${status === "ended" ? "opacity-70" : ""}`}>
        <div className="relative aspect-[4/3] bg-butter-soft">
          <span aria-hidden className="absolute inset-x-[14%] inset-y-[12%] rounded-full bg-white/70" />
          <ProductArt art={k.cover} title={k.name} className={`absolute inset-[16%] h-[68%] w-[68%] transition-transform duration-300 group-hover:scale-105 ${status === "ended" ? "grayscale" : ""}`} />
          <span className={`absolute left-4 top-4 rounded-full px-3 py-1 text-[12px] font-bold ${status === "open" ? "bg-butter text-ink" : status === "upcoming" ? "bg-ink text-white" : "bg-white text-sub"}`}>
            {KUJI_STATUS_LABEL[status]}
          </span>
          {k.lastOne && <span className="absolute right-4 top-4 rounded-full bg-ink px-3 py-1 text-[11px] font-bold text-butter">{k.lastOne.awarded ? "라스트원상 지급 완료" : "라스트원상"}</span>}
          {/* 등급 구성 미리보기 */}
          <ul className="absolute inset-x-4 bottom-3 flex justify-center gap-1.5">
            {grades.map((l) => {
              const p = productById(l.productId);
              return (
                <li key={l.productId} className={`grid h-11 w-11 place-items-center rounded-xl bg-white ring-2 ${GRADE_STYLE[l.grade]?.ring ?? "ring-line"}`} title={p?.name}>
                  {p && <ProductArt art={p.art} title={p.name} className="h-[74%] w-[74%]" />}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="line-clamp-1 text-[17px] font-bold">{k.name}</p>
          <p className="mt-1 text-[13px] text-sub">
            {status === "upcoming" ? `${dateTime(k.openAt)} 오픈` : k.endsAt ? `${dateTime(k.endsAt)} 종료` : "기한 없이 진행"}
          </p>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-[13px] text-sub">1회</span>
            <span className="text-lg font-bold">{krw(k.price)}</span>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[12px]">
              <span className="text-sub">남은 티켓</span>
              <span className="tabular-nums"><b>{left.toLocaleString()}</b><span className="text-sub"> / {total.toLocaleString()} · {ratio.toFixed(0)}%</span></span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-[#F7A58F]" style={{ width: `${ratio}%` }} />
            </div>
          </div>
          <span className="mt-5 inline-flex h-11 items-center justify-center gap-1 rounded-full bg-ivory text-sm font-bold transition-colors group-hover:bg-butter">
            자세히 보기 <ChevronRight size={16} />
          </span>
        </div>
      </Link>
    </motion.li>
  );
}
