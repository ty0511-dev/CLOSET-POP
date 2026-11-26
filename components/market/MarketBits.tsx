"use client";
import Link from "next/link";
import { useState } from "react";
import { Heart, MessageCircle, Store } from "lucide-react";
import { publicImageUrl } from "@/lib/closet-meta";
import { timeAgo } from "@/lib/community";
import { setListingLike } from "@/lib/market";
import { statusLabel, won, type Listing, type ListingStatus } from "@/lib/market-meta";
import { toast } from "@/lib/toast";

export function StatusPill({ status, className = "" }: { status: ListingStatus; className?: string }) {
  if (status === "selling") return null;
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status === "sold" ? "bg-white text-ink ring-1 ring-ink" : "bg-ink text-white"} ${className}`}>
      {statusLabel(status)}
    </span>
  );
}

export function ListingImage({ l, className = "" }: { l: Pick<Listing, "image_path" | "title" | "status">; className?: string }) {
  const url = publicImageUrl("community", l.image_path);
  return (
    <div className={`relative aspect-square overflow-hidden bg-mist ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
        <img src={url} alt={l.title} loading="lazy" className={`h-full w-full object-cover ${l.status === "sold" ? "opacity-50 grayscale" : ""}`} />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-mute"><Store size={28} /></span>
      )}
      {l.status === "sold" && <span className="absolute inset-0 grid place-items-center font-display text-sm font-bold tracking-[0.2em]">SOLD OUT</span>}
    </div>
  );
}

export function ListingCard({ l }: { l: Listing }) {
  return (
    <Link href={`/market/${l.id}`} className="group block">
      <div className="relative">
        <ListingImage l={l} className="rounded-2xl transition-transform group-hover:scale-[0.98]" />
        <StatusPill status={l.status} className="absolute left-2 top-2" />
      </div>
      <p className="mt-2.5 truncate text-sm">{l.title}</p>
      <p className="mt-0.5 text-[15px] font-bold">{won(l.price)}</p>
      <p className="mt-1 flex items-center gap-2 text-[11px] text-sub">
        <span>{timeAgo(l.created_at)}</span>
        {l.like_count > 0 && <span className="inline-flex items-center gap-0.5"><Heart size={11} /> {l.like_count}</span>}
        {l.chat_count > 0 && <span className="inline-flex items-center gap-0.5"><MessageCircle size={11} /> {l.chat_count}</span>}
      </p>
    </Link>
  );
}

/** 찜 버튼 — 로그인 필요, 내 상품엔 숨김 */
export function LikeButton({ id, liked, count, loggedIn, onChange }: { id: string; liked: boolean; count: number; loggedIn: boolean; onChange?: (liked: boolean, count: number) => void }) {
  const [state, setState] = useState({ liked, count });
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={state.liked}
      aria-label={state.liked ? "찜 취소" : "찜하기"}
      disabled={busy}
      onClick={async () => {
        if (!loggedIn) return toast("로그인하면 찜할 수 있어요", "error");
        const next = { liked: !state.liked, count: Math.max(0, state.count + (state.liked ? -1 : 1)) };
        setBusy(true);
        setState(next);
        const r = await setListingLike(id, next.liked);
        setBusy(false);
        if (!r.ok) {
          setState(state);
          return toast(r.error, "error");
        }
        onChange?.(next.liked, next.count);
      }}
      className={`inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px] font-bold ring-1 transition-colors ${state.liked ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:ring-ink"}`}
    >
      <Heart size={18} fill={state.liked ? "currentColor" : "none"} /> {state.count}
    </button>
  );
}
