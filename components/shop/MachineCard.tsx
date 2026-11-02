"use client";
import Link from "next/link";
import { ProductArt } from "@/components/art/ProductArt";
import { brandById } from "@/lib/catalog";
import { machineStatus, totalInitial, totalStock } from "@/lib/engine";
import { won } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Machine } from "@/lib/types";
import { WishButton } from "./WishButton";

export const machineHref = (m: Machine) => `/${m.type}/${m.id}`;

export function StockBar({ m }: { m: Machine }) {
  const left = totalStock(m);
  const total = totalInitial(m);
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-sub">남은 수량</span>
        <span className="font-medium tabular-nums">
          <b className={left === 0 ? "text-sub" : ""}>{left.toLocaleString()}</b>
          <span className="text-sub"> / {total.toLocaleString()}</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-butter-deep" style={{ width: `${(left / total) * 100}%` }} />
      </div>
    </div>
  );
}

export function StatusBadge({ m }: { m: Machine }) {
  const { now } = useStore();
  const s = machineStatus(m, now);
  if (s === "upcoming") return <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">오픈 예정</span>;
  if (s === "soldout") return <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-sub">품절</span>;
  return null;
}

export function MachineCard({ m, rank, isNew = false }: { m: Machine; rank?: number; isNew?: boolean }) {
  const { now } = useStore();
  const status = machineStatus(m, now);
  const brand = brandById(m.brandId);
  return (
    <article className="group relative flex flex-col">
      <Link href={machineHref(m)} className="relative block aspect-square overflow-hidden rounded-[var(--radius-card)] bg-ivory">
        <ProductArt art={m.cover} title={m.name} className={`absolute inset-[12%] h-[76%] w-[76%] transition-transform duration-300 group-hover:scale-105 ${status === "soldout" ? "opacity-50 grayscale" : ""}`} />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {rank !== undefined && (
            <span className="grid h-8 min-w-8 place-items-center rounded-full bg-butter px-2 font-display text-sm font-semibold">{rank}</span>
          )}
          {isNew && <span className="rounded-full bg-butter px-2.5 py-1 font-display text-[11px] font-semibold">NEW</span>}
          {m.type === "kuji" && <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold">쿠지</span>}
          <StatusBadge m={m} />
        </div>
      </Link>
      <WishButton machineId={m.id} className="absolute right-3 top-3" />
      <div className="mt-3.5 flex flex-1 flex-col">
        <p className="text-xs text-sub">{brand?.name}</p>
        <Link href={machineHref(m)} className="mt-0.5 line-clamp-1 text-[15px] font-bold hover:underline">
          {m.name}
        </Link>
        <p className="mt-1 text-[15px]">
          <span className="font-bold">{won(m.price)}</span>
          <span className="text-xs text-sub"> / 1회</span>
        </p>
        <div className="mt-3">
          <StockBar m={m} />
        </div>
        <Link
          href={`${machineHref(m)}#draw`}
          className={`mt-4 flex h-10 items-center justify-center rounded-full text-sm font-bold transition-colors ${
            status === "open" ? "bg-butter hover:bg-butter-deep" : "bg-ivory text-sub"
          }`}
        >
          {status === "open" ? "뽑기" : status === "upcoming" ? "오픈 알림 받기" : "품절 · 상세 보기"}
        </Link>
      </div>
    </article>
  );
}
