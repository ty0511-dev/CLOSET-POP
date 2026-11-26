import Link from "next/link";
import { Sparkles } from "lucide-react";
import { categoryLabel } from "@/lib/closet-meta";
import type { OutfitItem } from "@/lib/outfits";
import { ClothImage } from "@/components/closet/ClothBits";

/** 코디 카드 — 옷 사진 묶음 + 제목 + 설명. 채팅·저장 목록·커뮤니티에서 함께 쓴다 */
export function OutfitCard({ title, occasion, note, items, ai, linkItems = false, footer }: {
  title: string;
  occasion?: string;
  note?: string;
  items: OutfitItem[];
  ai?: boolean;
  linkItems?: boolean;
  footer?: React.ReactNode;
}) {
  return (
    <article className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      <ul className={`grid gap-px bg-line ${items.length <= 2 ? "grid-cols-2" : items.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
        {items.map((it) => {
          const inner = (
            <>
              <ClothImage path={it.image_path} alt={it.name} />
              <span className="block truncate px-2 py-1.5 text-[11px] text-sub">
                <b className="font-bold text-ink">{categoryLabel(it.category)}</b> {it.name}
              </span>
            </>
          );
          return (
            <li key={it.id} className="bg-white">
              {linkItems ? <Link href={`/closet/${it.id}`} className="block hover:opacity-80">{inner}</Link> : inner}
            </li>
          );
        })}
      </ul>
      <div className="p-5">
        <div className="flex items-center gap-2">
          <h3 className="text-[17px] font-bold">{title}</h3>
          {ai && (
            <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-[11px] font-medium">
              <Sparkles size={11} /> AI
            </span>
          )}
        </div>
        {occasion && <p className="mt-0.5 text-xs text-sub">{occasion}</p>}
        {note && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/80">{note}</p>}
        {footer && <div className="mt-4">{footer}</div>}
      </div>
    </article>
  );
}
