import { Shirt } from "lucide-react";
import { categoryLabel, colorHex, colorLabel, publicImageUrl, SALE_LABEL, type Cloth, type SaleStatus } from "@/lib/closet-meta";

/** 옷 사진 (없으면 아이콘) — 정사각 */
export function ClothImage({ path, alt, className = "" }: { path: string | null; alt: string; className?: string }) {
  const url = publicImageUrl("closet", path);
  return (
    <div className={`relative aspect-square overflow-hidden bg-mist ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
        <img src={url} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-mute">
          <Shirt size={32} strokeWidth={1.4} />
        </span>
      )}
    </div>
  );
}

export function ColorDot({ k, size = 14 }: { k: string; size?: number }) {
  const hex = colorHex(k);
  return (
    <span
      title={colorLabel(k)}
      className="inline-block shrink-0 rounded-full ring-1 ring-black/15"
      style={{ width: size, height: size, background: hex }}
    />
  );
}

/** 중고마켓 판매 상태 표시 (판매 안 하면 없음) */
export function SaleBadge({ status, className = "" }: { status: SaleStatus | undefined; className?: string }) {
  if (!status || status === "none") return null;
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status === "sold" ? "bg-white text-ink ring-1 ring-ink" : "bg-ink text-white"} ${className}`}>
      {SALE_LABEL[status]}
    </span>
  );
}

export function ClothCard({ c, extra }: { c: Cloth; extra?: React.ReactNode }) {
  return (
    <div className="group">
      <div className="relative">
        <ClothImage path={c.image_path} alt={c.name} className={`rounded-2xl transition-transform group-hover:scale-[0.98] ${c.sale_status === "sold" ? "opacity-45 grayscale" : ""}`} />
        <SaleBadge status={c.sale_status} className="absolute left-2 top-2" />
        {extra}
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-sub">{categoryLabel(c.category)}</p>
          <p className="truncate text-sm font-bold">{c.name}</p>
        </div>
        <span className="mt-1 flex shrink-0 -space-x-1">
          {c.colors.slice(0, 3).map((k) => (
            <ColorDot key={k} k={k} size={12} />
          ))}
        </span>
      </div>
    </div>
  );
}
