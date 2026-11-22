"use client";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Bell, BellRing, Gift } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { ProductArt } from "@/components/art/ProductArt";
import { Countdown } from "@/components/shop/Countdown";
import { MachineCard, machineHref, StockBar } from "@/components/shop/MachineCard";
import { WishButton } from "@/components/shop/WishButton";
import { brandById, EVENT_POINTS, FIRST_DRAW_BONUS, productById } from "@/lib/catalog";
import { claimEventPoints, machineStatus, toggleOpenAlert } from "@/lib/engine";
import { dateTime, krw } from "@/lib/format";
import { useLiveMachines } from "@/lib/machines-client";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { Gacha, Machine } from "@/lib/types";
import { useGuard } from "@/lib/useGuard";
import { SectionHeader } from "./Rails";

function useRanking() {
  const { now } = useStore();
  const machines = useLiveMachines();
  const gachas = machines.filter((m): m is Gacha => m.type === "gacha");
  const popular = gachas.filter((m) => machineStatus(m, now) === "open").sort((a, b) => b.popularity - a.popularity);
  // 쿠지 상세 페이지가 생기기 전까지 홈에는 가챠만 노출한다 (/kuji/* 는 아직 없음)
  const upcoming = gachas.filter((m) => machineStatus(m, now) === "upcoming").sort((a, b) => a.openAt - b.openAt);
  const fresh = gachas.filter((m) => machineStatus(m, now) !== "soldout").sort((a, b) => b.createdAt - a.createdAt);
  return { popular, upcoming, fresh };
}

// ---------------------------------------------------------------------------
// 오픈 예정 + 지금 가장 인기
// ---------------------------------------------------------------------------

function AlertButton({ m }: { m: Machine }) {
  const { user, run } = useStore();
  const guard = useGuard();
  const on = !!user?.openAlerts.includes(m.id);
  return (
    <button
      type="button"
      onClick={() =>
        guard(() => {
          const res = run((db) => toggleOpenAlert(db, m.id));
          if (res.ok) toast(on ? "오픈 알림을 취소했어요" : "오픈 알림을 신청했어요");
          else toast(res.error, "error");
        })
      }
      className={`inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-bold transition-colors ${
        on ? "bg-white text-ink" : "bg-ink text-white hover:bg-ink/90"
      }`}
    >
      {on ? <BellRing size={18} className="text-butter-deep" /> : <Bell size={18} />}
      {on ? "알림 신청 완료" : "오픈 알림 신청"}
    </button>
  );
}

export function OpeningAndHot() {
  const { popular, upcoming } = useRanking();
  const soon = upcoming[0];
  const hot = popular[0];
  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-5">
      {soon && (
        <div className="relative overflow-hidden rounded-[28px] bg-butter-soft p-7 md:p-10">
          <div className="relative z-10 max-w-md">
            <p className="font-display text-sm font-semibold tracking-wider text-butter-deep">OPENING SOON</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight md:text-[30px]">곧 만날 새로운 가챠</h2>
            <p className="mt-3 text-[15px] font-bold">{soon.name}</p>
            <p className="mt-1 text-sm text-sub">
              {brandById(soon.brandId)?.name} · {dateTime(soon.openAt)} 오픈
            </p>
            <div className="mt-6">
              <Countdown target={soon.openAt} size="lg" />
            </div>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <AlertButton m={soon} />
              <Link href={machineHref(soon)} className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium hover:bg-ivory">
                라인업 미리보기
              </Link>
            </div>
          </div>
          <div className="pointer-events-none mt-8 flex justify-center md:absolute md:bottom-0 md:right-6 md:top-0 md:mt-0 md:w-[42%] md:items-center">
            <div className="relative aspect-square w-[240px] md:w-full md:max-w-[340px]">
              <div className="absolute inset-[6%] rounded-full bg-white/70" />
              <ProductArt art={soon.cover} title={soon.name} className="absolute inset-[16%] h-[68%] w-[68%]" />
              <Capsule className="absolute bottom-[4%] left-[2%] h-[22%]" />
              <Capsule className="absolute right-[4%] top-[6%] h-[16%] -rotate-12" tint="#FFF1C2" />
            </div>
          </div>
        </div>
      )}

      {hot && (
        <article className="flex flex-col rounded-[28px] bg-ivory p-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-sm font-semibold tracking-wider text-butter-deep">NOW HOT</p>
              <h2 className="mt-1 text-xl font-bold">지금 가장 인기 있는 가챠</h2>
            </div>
            <WishButton machineId={hot.id} className="bg-white" />
          </div>
          <Link href={machineHref(hot)} className="relative mt-5 grid flex-1 place-items-center rounded-[22px] bg-white py-6">
            <span className="absolute left-4 top-4 rounded-full bg-butter px-3 py-1 font-display text-sm font-semibold">1위</span>
            <ProductArt art={hot.cover} title={hot.name} className="h-44 w-44" />
            <ul className="mt-2 flex gap-2" aria-label="라인업 일부">
              {hot.lineup.slice(1, 5).map((l) => (
                <li key={l.productId} className="grid h-11 w-11 place-items-center rounded-full bg-ivory">
                  <ProductArt art={productById(l.productId)!.art} className="h-8 w-8" />
                </li>
              ))}
            </ul>
          </Link>
          <div className="mt-5">
            <p className="text-xs text-sub">{brandById(hot.brandId)?.name}</p>
            <p className="mt-0.5 text-lg font-bold">{hot.name}</p>
            <p className="mt-1 font-bold">
              {krw(hot.price)} <span className="text-xs font-normal text-sub">/ 1회</span>
            </p>
            <div className="mt-3">
              <StockBar m={hot} />
            </div>
            <Link href={`${machineHref(hot)}#draw`} className="mt-5 flex h-12 items-center justify-center gap-1.5 rounded-full bg-butter text-[15px] font-bold hover:bg-butter-deep">
              지금 뽑으러 가기 <ArrowRight size={17} />
            </Link>
          </div>
        </article>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 인기 가챠 (가로형 카드 3개)
// ---------------------------------------------------------------------------

export function PopularSection() {
  const { popular } = useRanking();
  return (
    <section>
      <SectionHeader eyebrow="BEST" title="인기 가챠" href="/gacha?sort=popular" />
      <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
        {popular.slice(0, 3).map((m, i) => (
          <article key={m.id} className="group relative flex gap-4 rounded-[22px] bg-white p-3 ring-1 ring-line md:flex-col lg:flex-row">
            <Link href={machineHref(m)} className="relative grid aspect-square w-[42%] shrink-0 place-items-center rounded-2xl bg-ivory md:w-full lg:w-[46%]">
              <span className="absolute left-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-butter font-display text-sm font-semibold">{i + 1}</span>
              <ProductArt art={m.cover} title={m.name} className="h-[74%] w-[74%] transition-transform duration-300 group-hover:scale-105" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col py-1 pr-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-sub">{brandById(m.brandId)?.name}</p>
                  <Link href={machineHref(m)} className="mt-0.5 line-clamp-2 text-[15px] font-bold leading-snug hover:underline">
                    {m.name}
                  </Link>
                </div>
                <WishButton machineId={m.id} className="-mr-1 -mt-1 shrink-0 bg-ivory" />
              </div>
              <p className="mt-2 font-bold">
                {krw(m.price)} <span className="text-xs font-normal text-sub">/ 1회</span>
              </p>
              <div className="mt-auto pt-3">
                <StockBar m={m} />
                <Link href={`${machineHref(m)}#draw`} className="mt-3 flex h-10 items-center justify-center rounded-full bg-butter text-sm font-bold hover:bg-butter-deep">
                  뽑기
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 내 컬렉션 · 교환마켓 배너
// ---------------------------------------------------------------------------

const SHELF = [
  ["mellow-sandwich", "nyang-latte", "puddle-frog", "moss-red"],
  ["bakery-strawberry", "ghosty-boo", "dino-laptop", "cinema-director"],
];

export function CollectionExchangeBanners() {
  return (
    <section className="grid gap-4 md:grid-cols-2 lg:gap-5">
      <Link href="/mypage?tab=collection" className="group relative flex min-h-[300px] flex-col overflow-hidden rounded-[28px] bg-ivory p-8 md:p-10">
        <p className="font-display text-sm font-semibold tracking-wider text-butter-deep">MY COLLECTION</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">나만의 컬렉션을 모아보세요.</h2>
        <p className="mt-2 text-sm text-sub">뽑은 피규어와 굿즈가 진열장에 차곡차곡 쌓여요.</p>
        <span className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-butter px-5 py-2.5 text-sm font-bold group-hover:bg-butter-deep">
          내 컬렉션 보기 <ArrowRight size={16} />
        </span>
        {/* 진열장 */}
        <div className="mt-8 space-y-0 md:mt-auto" aria-hidden>
          {SHELF.map((row, r) => (
            <div key={r}>
              <div className="flex justify-around px-2">
                {row.map((id) => (
                  <ProductArt key={id} art={productById(id)!.art} className="-mb-1 h-16 w-16 md:h-20 md:w-20" />
                ))}
              </div>
              <div className="h-3 rounded-full bg-white shadow-[0_6px_0_-2px_#EFE9DC]" />
              {r === 0 && <div className="h-4" />}
            </div>
          ))}
        </div>
      </Link>

      {/* 교환마켓 */}
      <Link href="/market" className="group relative flex min-h-[300px] flex-col overflow-hidden rounded-[28px] bg-butter-soft p-8 md:p-10">
        <p className="font-display text-sm font-semibold tracking-wider text-butter-deep">EXCHANGE MARKET</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">원하는 굿즈와 교환할 수 있어요.</h2>
        <p className="mt-2 text-sm text-sub">중복으로 나온 굿즈를 다른 회원의 굿즈와 바꿔 보세요. 마음에 드는 신청을 수락하면 바로 교환돼요.</p>
        <span className="mt-6 inline-flex w-fit items-center rounded-full bg-white px-5 py-2.5 text-sm font-bold transition-colors group-hover:bg-butter">
          교환마켓 가기
        </span>
        <div className="mt-8 flex items-center justify-center gap-3 md:mt-auto md:gap-6" aria-hidden>
          <div className="grid h-32 w-32 place-items-center rounded-full bg-white md:h-36 md:w-36">
            <ProductArt art={productById("mellow-golden")!.art} className="h-24 w-24" />
          </div>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-butter transition-transform duration-500 group-hover:rotate-180">
            <ArrowLeftRight size={20} />
          </span>
          <div className="grid h-32 w-32 place-items-center rounded-full bg-white md:h-36 md:w-36">
            <ProductArt art={productById("nyang-barista")!.art} className="h-24 w-24" />
          </div>
        </div>
      </Link>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 신규 가챠
// ---------------------------------------------------------------------------

export function NewArrivals() {
  const { fresh } = useRanking();
  return (
    <section>
      <SectionHeader eyebrow="NEW ARRIVAL" title="신규 가챠" href="/gacha?sort=new" />
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-5 lg:gap-5">
        {fresh.slice(0, 5).map((m) => (
          <div key={m.id} className="w-[64%] shrink-0 snap-start sm:w-[40%] md:w-auto">
            <MachineCard m={m} isNew />
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 이벤트 배너 (실제 포인트 지급과 연결)
// ---------------------------------------------------------------------------

export function EventBanner() {
  const { user, run } = useStore();
  const guard = useGuard();
  const claimed = !!user?.welcomeClaimed;
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-butter px-7 py-9 md:px-12 md:py-12">
      <div className="relative z-10 max-w-xl">
        <p className="font-display text-sm font-semibold tracking-wider text-ink/60">WELCOME EVENT</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight md:text-[30px]">
          첫 방문 웰컴 포인트 {EVENT_POINTS.toLocaleString()}P 즉시 지급
        </h2>
        <p className="mt-2 text-[15px] text-ink/70">
          로그인 후 받기 버튼을 누르면 바로 적립돼요. 첫 뽑기를 완료하면 {FIRST_DRAW_BONUS.toLocaleString()}P를 추가로 드려요.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={claimed}
            onClick={() =>
              guard(() => {
                const res = run((db) => claimEventPoints(db));
                if (res.ok) toast(`${EVENT_POINTS.toLocaleString()}P가 적립되었어요`);
                else toast(res.error, "error");
              })
            }
            className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
          >
            <Gift size={18} />
            {claimed ? "이미 받았어요" : "포인트 받기"}
          </button>
          <Link href="/events" className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium hover:bg-butter-soft">
            진행 중인 이벤트
          </Link>
        </div>
      </div>
      <div className="pointer-events-none absolute -right-6 bottom-[-30px] hidden h-[260px] w-[360px] md:block" aria-hidden>
        <Capsule className="absolute bottom-6 left-4 h-36" open />
        <Capsule className="absolute bottom-16 right-24 h-24 rotate-12" tint="#FFF1C2" />
        <div className="absolute right-8 top-6 grid h-20 w-20 place-items-center rounded-full bg-white font-display text-3xl font-semibold text-butter-deep">P</div>
      </div>
    </section>
  );
}
