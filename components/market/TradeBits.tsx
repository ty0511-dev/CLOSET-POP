"use client";
// 교환마켓 공통 조각: 굿즈 타일 · 원하는 굿즈 · 상태 배지 · 닉네임 · 안내 띠
import { ArrowLeftRight, ShieldAlert } from "lucide-react";
import { ProductArt } from "@/components/art/ProductArt";
import { productById } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { postStatusLabel, type TradePost } from "@/lib/trade";

/** 시리즈(가챠) 이름 — 카탈로그 기준 */
export function useMachineName() {
  const { db } = useStore();
  return (id: string | null | undefined) => (id ? db.machines.find((m) => m.id === id)?.name ?? "" : "");
}

/** 상품이 속한 시리즈 이름 (글에 machine_id가 없을 때 라인업으로 찾는다) */
export function useSeriesOf() {
  const { db } = useStore();
  return (productId: string | null | undefined, machineId?: string | null) => {
    if (machineId) return db.machines.find((m) => m.id === machineId)?.name ?? "";
    return db.machines.find((m) => m.lineup.some((l) => l.productId === productId))?.name ?? "";
  };
}

export function ProductTile({ productId, className = "h-20 w-20", ring = true }: { productId: string | null | undefined; className?: string; ring?: boolean }) {
  const p = productId ? productById(productId) : null;
  return (
    <span className={`grid shrink-0 place-items-center rounded-[20px] bg-white ${ring ? "ring-1 ring-line" : ""} ${className}`}>
      {p ? <ProductArt art={p.art} title={p.name} className="h-[78%] w-[78%]" /> : <span className="text-xs text-sub">?</span>}
    </span>
  );
}

/** 원하는 굿즈: 지정한 굿즈 그림(최대 2개 + 남은 개수) 또는 글로 쓴 조건 */
export function WantPreview({ post, size = "h-20 w-20" }: { post: Pick<TradePost, "want_product_ids" | "want_text">; size?: string }) {
  const ids = post.want_product_ids ?? [];
  if (!ids.length) {
    return (
      <span className={`grid shrink-0 place-items-center rounded-[20px] bg-butter-soft px-2 text-center text-[12px] font-bold leading-snug ring-1 ring-butter/60 ${size}`}>
        <span className="line-clamp-3">{post.want_text || "아무거나 좋아요"}</span>
      </span>
    );
  }
  return (
    <span className="relative">
      <ProductTile productId={ids[0]} className={size} />
      {ids.length > 1 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 font-display text-[11px] font-bold text-white">+{ids.length - 1}</span>
      )}
    </span>
  );
}

export function SwapRow({ post, size = "h-20 w-20" }: { post: TradePost; size?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-[22px] bg-ivory px-4 py-4">
      <ProductTile productId={post.product_id} className={size} />
      <ArrowLeftRight size={20} className="shrink-0 text-butter-deep" />
      <WantPreview post={post} size={size} />
    </div>
  );
}

export function StatusBadge({ post }: { post: Pick<TradePost, "status" | "request_count"> }) {
  const s = postStatusLabel(post);
  return <span className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[12px] font-bold ${s.tone}`}>{s.label}</span>;
}

export function Nick({ name }: { name: string | undefined }) {
  const n = name ?? "회원";
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-butter-soft font-display text-[12px] font-bold text-ink/70">{n.slice(0, 1)}</span>
      <span className="truncate text-sm text-ink/80">{n}</span>
    </span>
  );
}

export function SafetyNotice() {
  return (
    <p className="flex items-center gap-2 rounded-2xl bg-[#FFF1EC] px-4 py-3 text-[13px] text-[#9A4A35]">
      <ShieldAlert size={17} className="shrink-0" />
      <span>교환은 CAPSULE POP 안에서만 진행돼요. 다른 사이트·메신저로 거래를 유도하면 이용이 제한될 수 있어요.</span>
    </p>
  );
}

export function wantNames(post: Pick<TradePost, "want_product_ids" | "want_text">) {
  const names = (post.want_product_ids ?? []).map((id) => productById(id)?.name ?? id);
  if (names.length) return names.join(", ") + (post.want_text ? ` · ${post.want_text}` : "");
  return post.want_text || "아무거나 좋아요";
}
