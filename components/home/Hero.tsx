import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { GachaMachine } from "@/components/art/GachaMachine";
import { ProductArt } from "@/components/art/ProductArt";
import type { Art } from "@/lib/types";

const SUB_BANNERS: { eyebrow: string; title: string; href: string; cta: string; art: Art; tone: string }[] = [
  { eyebrow: "NEW ARRIVAL", title: "이번 주 신규 가챠", href: "/gacha?sort=new", cta: "신상 보기", art: { kind: "penguin", color: "#5B6170", accent: "#FFD76A" }, tone: "bg-butter-soft" },
  { eyebrow: "BEST", title: "지금 가장 인기 있는 가챠", href: "/gacha?sort=popular", cta: "랭킹 보기", art: { kind: "bear", color: "#E9C9A4", accent: "#FFD76A" }, tone: "bg-ivory" },
  { eyebrow: "MY COLLECTION", title: "내가 뽑은 캡슐 모아보기", href: "/mypage?tab=collection", cta: "내 컬렉션", art: { kind: "cat", color: "#F2B880", accent: "#F4EDE1" }, tone: "bg-ivory" },
];

export function Hero() {
  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5">
      {/* 메인 배너 */}
      <div className="relative overflow-hidden rounded-[28px] bg-ivory">
        <div className="grid items-center gap-2 md:grid-cols-[1.15fr_1fr] lg:min-h-[540px]">
          <div className="relative z-10 px-7 pb-2 pt-10 md:py-14 md:pl-12 lg:pl-16">
            <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">CAPSULE POP · ONLINE GACHA</p>
            <h1 className="mt-4 text-[34px] font-bold leading-[1.22] tracking-tight md:text-[40px] xl:text-[50px]">
              좋아하는 것이
              <br />
              일상이 되는 순간.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70 md:text-base">
              작은 캡슐 속, 특별한 설렘을
              <br />
              지금, 캡슐팝에서 만나보세요.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/gacha" className="inline-flex h-12 items-center gap-2 rounded-full bg-butter px-7 text-[15px] font-bold transition-colors hover:bg-butter-deep">
                가챠 둘러보기
                <ArrowRight size={18} />
              </Link>
              <Link href="/about" className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium transition-colors hover:bg-butter-soft">
                이용 방법 보기
              </Link>
            </div>
            <dl className="mt-10 hidden gap-8 md:flex">
              {[["진행 중 가챠", "13+"], ["참여 브랜드", "9"], ["꽝 없는 쿠지", "A~E상"]].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-sub">{k}</dt>
                  <dd className="mt-1 font-display text-xl font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 일러스트: 가챠 머신 + 캡슐 + 피규어 */}
          <div className="relative mx-auto h-[340px] w-full max-w-[460px] md:h-[440px] lg:h-[500px]">
            <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-butter/40" />
            <GachaMachine className="absolute bottom-[6%] left-1/2 h-[88%] -translate-x-1/2" />
            <ProductArt art={{ kind: "bear", color: "#E9C9A4", accent: "#FFD76A" }} title="멜로우베어 피규어" className="absolute bottom-[3%] left-[2%] h-[26%] md:left-[-2%]" />
            <ProductArt art={{ kind: "cat", color: "#FFF6E8", accent: "#F7D9D2" }} title="크림 냥 피규어" className="absolute bottom-[3%] right-[2%] h-[23%] md:right-[-2%]" />
            <Capsule className="absolute bottom-[2%] left-[22%] h-[11%]" tint="#FFFFFF" />
            <Capsule className="absolute bottom-[1%] right-[22%] h-[9%]" tint="#FFF1C2" open />
            <Capsule className="absolute right-[6%] top-[14%] h-[9%] rotate-12" tint="#F4EDE1" />
          </div>
        </div>
      </div>

      {/* 우측 서브 배너 3개 */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 lg:gap-5">
        {SUB_BANNERS.map((b) => (
          <Link key={b.eyebrow} href={b.href} className={`group relative flex min-h-[150px] overflow-hidden rounded-[22px] ${b.tone} p-6 lg:min-h-0`}>
            <div className="relative z-10 flex flex-col">
              <p className="font-display text-xs font-semibold tracking-wider text-butter-deep">{b.eyebrow}</p>
              <p className="mt-1.5 max-w-[150px] text-[17px] font-bold leading-snug">{b.title}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13px] font-medium text-ink/70 group-hover:text-ink">
                {b.cta}
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white transition-colors group-hover:bg-butter">
                  <ArrowRight size={13} />
                </span>
              </span>
            </div>
            <ProductArt art={b.art} className="absolute -bottom-2 right-2 h-[118px] w-[118px] transition-transform duration-300 group-hover:-translate-y-1" />
          </Link>
        ))}
      </div>
    </section>
  );
}
