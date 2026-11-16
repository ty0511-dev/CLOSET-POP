import type { Metadata } from "next";
import Link from "next/link";
import { CategoryRail } from "@/components/home/Rails";
import { MachineCard } from "@/components/shop/MachineCard";
import { brandById, BRANDS, CATEGORY_LABEL, productById } from "@/lib/catalog";
import { fetchMachines } from "@/lib/machines-server";
import { pageMetadata } from "@/lib/seo";
import type { CategoryId, Gacha } from "@/lib/types";

export const metadata: Metadata = pageMetadata({
  title: "가챠샵 — 온라인 가챠 시리즈 둘러보기 | CAPSULE POP",
  description: "캐릭터, 동물, 미니어처, 키링까지. CAPSULE POP의 가챠 시리즈별 라인업과 남은 수량에 따른 확률을 확인하고 온라인 랜덤 뽑기를 체험해 보세요.",
  path: "/gacha",
});

const SORTS = [
  { id: "popular", label: "인기순" },
  { id: "new", label: "최신순" },
  { id: "low", label: "낮은 가격순" },
  { id: "high", label: "높은 가격순" },
] as const;

/** 판매 중 → 오픈 예정 → 품절 순으로 묶은 뒤 정렬 기준을 적용한다 */
function compareBy(sort: string, now = Date.now()) {
  const rank = (m: Gacha) => (m.openAt > now ? 1 : m.lineup.every((l) => l.stock === 0) ? 2 : 0);
  return (a: Gacha, b: Gacha) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (sort === "new") return b.openAt - a.openAt;
    if (sort === "low") return a.price - b.price;
    if (sort === "high") return b.price - a.price;
    return b.popularity - a.popularity;
  };
}

export default async function GachaListPage({ searchParams }: PageProps<"/gacha">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const category = one(sp.category) as CategoryId | "";
  const brand = one(sp.brand);
  const q = one(sp.q).trim();
  const sort = SORTS.some((s) => s.id === one(sp.sort)) ? one(sp.sort) : "popular";

  const all = (await fetchMachines()).filter((m): m is Gacha => m.type === "gacha");
  const needle = q.toLowerCase();
  const list = all
    .filter((m) => !category || m.category === category)
    .filter((m) => !brand || m.brandId === brand)
    .filter((m) => {
      if (!needle) return true;
      const words = [m.name, brandById(m.brandId)?.name ?? "", ...m.lineup.map((l) => productById(l.productId)?.name ?? "")];
      return words.some((w) => w.toLowerCase().includes(needle));
    })
    .sort(compareBy(sort));

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(category && { category }), ...(brand && { brand }), ...(q && { q }), ...(sort !== "popular" && { sort }), ...patch });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    const s = p.toString();
    return s ? `/gacha?${s}` : "/gacha";
  };
  const heading = q ? `'${q}' 검색 결과` : brand ? (brandById(brand)?.name ?? "가챠샵") : category ? CATEGORY_LABEL[category] ?? "가챠샵" : "가챠샵";

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-8 md:px-8 md:pt-12">
      <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">GACHA SHOP</p>
      <h1 className="mt-1 text-[28px] font-bold tracking-tight md:text-[34px]">{heading}</h1>
      <p className="mt-2 text-sm text-sub">라인업과 등급별 확률을 확인하고, 원하는 횟수만큼 뽑아 보세요.</p>

      <section className="mt-8" aria-label="카테고리">
        <CategoryRail selected={category || (brand || q ? undefined : "all")} />
      </section>

      {brand && (
        <div className="mt-6 flex flex-wrap gap-2">
          {BRANDS.map((b) => (
            <Link key={b.id} href={href({ brand: b.id === brand ? "" : b.id })}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium ${b.id === brand ? "bg-butter font-bold" : "bg-ivory hover:bg-butter-soft"}`}>
              {b.name}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p className="text-sm">
          총 <b className="font-display">{list.length}</b>개
          {(category || brand || q) && (
            <Link href="/gacha" className="ml-3 text-xs text-sub underline underline-offset-2 hover:text-ink">필터 초기화</Link>
          )}
        </p>
        <nav aria-label="정렬" className="flex gap-1">
          {SORTS.map((s) => (
            <Link key={s.id} href={href({ sort: s.id === "popular" ? "" : s.id })} aria-current={sort === s.id ? "true" : undefined}
              className={`rounded-full px-3 py-1.5 text-[13px] ${sort === s.id ? "bg-ink font-bold text-white" : "text-sub hover:bg-ivory hover:text-ink"}`}>
              {s.label}
            </Link>
          ))}
        </nav>
      </div>

      {list.length ? (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {list.map((m) => (
            <li key={m.id}><MachineCard m={m} /></li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-[24px] bg-ivory px-6 py-16 text-center">
          <p className="text-[15px] font-bold">{all.length ? "조건에 맞는 가챠가 없어요." : "가챠 라인업을 준비하고 있어요."}</p>
          <p className="mt-1.5 text-sm text-sub">{all.length ? "다른 카테고리나 검색어로 찾아보세요." : "곧 새로운 가챠로 찾아올게요."}</p>
          {all.length > 0 && (
            <Link href="/gacha" className="mt-5 inline-flex h-11 items-center rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">전체 가챠 보기</Link>
          )}
        </div>
      )}
    </div>
  );
}
