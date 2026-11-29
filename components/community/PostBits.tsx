"use client";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { kindLabel, timeAgo, type Author, type Post } from "@/lib/community";
import { publicImageUrl } from "@/lib/closet-meta";
import { Avatar } from "@/components/layout/Header";
import { ClothImage } from "@/components/closet/ClothBits";
import { GradeBadge } from "./GradeBadge";

export function AuthorLine({ author, at, size = 28 }: { author: Author | null; at: string; size?: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar url={author?.avatar_url ?? null} size={size} />
      <span className="truncate text-[13px] font-bold">{author?.nickname ?? "알 수 없음"}</span>
      <GradeBadge points={author?.earned_points} admin={author?.is_admin} />
      <span className="shrink-0 text-xs text-mute">{timeAgo(at)}</span>
    </span>
  );
}

export function VoteBar({ buy, skip, mine }: { buy: number; skip: number; mine?: "buy" | "skip" | null }) {
  const total = buy + skip;
  const pct = total ? Math.round((buy / total) * 100) : 50;
  return (
    <div>
      <div className={`flex h-2 overflow-hidden rounded-full ${total ? "bg-mute" : "bg-line"}`}>
        <span className="bg-ink transition-[width]" style={{ width: total ? `${pct}%` : "0%" }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-sub">
        <span className={mine === "buy" ? "font-bold text-ink" : ""}>사라 {buy}</span>
        <span>{total ? `${total}명 참여` : "아직 투표 없음"}</span>
        <span className={mine === "skip" ? "font-bold text-ink" : ""}>말아 {skip}</span>
      </div>
    </div>
  );
}

/** 피드 카드 — 사진(없으면 코디 옷 사진 묶음) + 제목 + 반응 */
export function PostCard({ p }: { p: Post }) {
  const cover = p.images[0] ? publicImageUrl("community", p.images[0]) : null;
  const outfitItems = p.outfitPreview?.items ?? [];
  return (
    <Link href={`/community/${p.id}`} className="group block overflow-hidden rounded-3xl bg-white ring-1 ring-line transition-shadow hover:shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
      <div className="relative aspect-[4/5] bg-mist">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
          <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : outfitItems.length ? (
          <div className="grid h-full grid-cols-2 gap-px bg-line">
            {outfitItems.slice(0, 4).map((it) => (
              <ClothImage key={it.id} path={it.image_path} alt={it.name} className="aspect-auto h-full" />
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-[15px] font-bold leading-snug text-ink/70">{p.title}</div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold shadow-sm">{kindLabel(p.kind)}</span>
        {p.images.length > 1 && <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">+{p.images.length - 1}</span>}
      </div>
      <div className="space-y-2.5 p-4">
        <p className="line-clamp-1 text-[15px] font-bold">{p.title}</p>
        {p.kind === "vote" && p.votes && <VoteBar {...p.votes} />}
        <div className="flex items-center justify-between gap-2">
          <AuthorLine author={p.author} at={p.created_at} size={22} />
          <span className="flex shrink-0 items-center gap-2.5 text-xs text-sub">
            <span className="inline-flex items-center gap-0.5"><Heart size={13} className={p.liked ? "fill-ink text-ink" : ""} /> {p.like_count}</span>
            <span className="inline-flex items-center gap-0.5"><MessageCircle size={13} /> {p.comment_count}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
