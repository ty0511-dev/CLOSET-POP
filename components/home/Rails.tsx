import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ProductArt } from "@/components/art/ProductArt";
import { BRANDS, CATEGORIES } from "@/lib/catalog";

export function SectionHeader({ eyebrow, title, href, linkLabel = "전체보기" }: { eyebrow?: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">{eyebrow}</p>}
        <h2 className="mt-1 text-2xl font-bold tracking-tight md:text-[28px]">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-0.5 rounded-full px-3 py-1.5 text-sm font-medium text-sub hover:bg-ivory hover:text-ink">
          {linkLabel}
          <ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

/** 원형 썸네일 카테고리. selected는 버터 옐로 배경으로 표시 */
export function CategoryRail({ selected }: { selected?: string }) {
  return (
    <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 md:mx-0 md:px-0 lg:justify-between">
      {CATEGORIES.map((c) => {
        const on = selected === c.id;
        return (
          <li key={c.id} className="shrink-0">
            <Link href={c.href} className="group flex w-[76px] flex-col items-center gap-2.5 md:w-[92px]" aria-current={on ? "page" : undefined}>
              <span
                className={`grid h-[76px] w-[76px] place-items-center rounded-full transition-colors md:h-[88px] md:w-[88px] ${
                  on ? "bg-butter" : "bg-ivory group-hover:bg-butter-soft"
                }`}
              >
                <ProductArt art={c.art} title={c.label} className="h-[62%] w-[62%]" />
              </span>
              <span className={`whitespace-nowrap text-[13px] ${on ? "font-bold" : "font-medium text-ink/80"}`}>{c.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function BrandRail() {
  return (
    <ul className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 md:mx-0 md:px-0 lg:justify-between">
      {BRANDS.map((b) => (
        <li key={b.id} className="shrink-0">
          <Link href={`/gacha?brand=${b.id}`} className="group flex w-[104px] flex-col items-center text-center">
            <span className="grid h-[104px] w-[104px] place-items-center rounded-full bg-ivory transition-colors group-hover:bg-butter-soft">
              <ProductArt art={b.art} title={b.name} className="h-[64%] w-[64%]" />
            </span>
            <span className="mt-3 line-clamp-1 font-display text-[13px] font-semibold">{b.name}</span>
            <span className="mt-0.5 line-clamp-1 text-[11px] text-sub">{b.tagline}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
