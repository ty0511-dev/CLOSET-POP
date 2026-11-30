import Link from "next/link";
import { ArrowUpRight, BarChart3, Footprints, Luggage, MessageCircle, Shirt, Sparkles, Store, Vote } from "lucide-react";
import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { HeroActions } from "@/components/layout/HeroActions";
import { CONTACT_EMAIL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/", home: true });

// 구조화 데이터 — 검색엔진이 사이트 이름·로고·설명을 정확히 알도록
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, alternateName: ["클로젯팝", "클로젯 팝"], url: SITE_URL, description: SITE_DESCRIPTION, inLanguage: "ko-KR", publisher: { "@id": `${SITE_URL}/#org` } },
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icons/icon-512.png`, email: CONTACT_EMAIL },
    { "@type": "WebApplication", name: SITE_NAME, url: SITE_URL, applicationCategory: "LifestyleApplication", operatingSystem: "Web", description: SITE_DESCRIPTION, offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" } },
  ],
};

// 핵심 기능 — '옷 등록 → 착용 기록 → 분석 → 판매' 흐름을 이루는 기능
const CORE = [
  { href: "/closet", icon: Shirt, en: "MY CLOSET", title: "옷장", desc: "옷 사진을 올리면 종류·색·계절이 자동으로 정리돼요. 가진 옷을 한눈에 봐요." },
  { href: "/closet", icon: Footprints, en: "WEAR LOG", title: "착용 기록", desc: "오늘 입은 옷을 눌러 기록해요. 쌓인 기록이 옷장 분석의 기준이 돼요." },
  { href: "/closet/report", icon: BarChart3, en: "CLOSET REPORT", title: "옷장 분석", desc: "옷장 활용률을 계산하고, 90일 넘게 안 입은 옷을 찾아 판매를 제안해요." },
  { href: "/market", icon: Store, en: "MARKET", title: "중고마켓", desc: "옷장 사진 그대로 판매글을 올려요. 팔리면 내 옷장에서 자동으로 정리돼요." },
] as const;

// 부가 기능 — 유지하되 핵심 흐름보다 작게 보여 준다
const EXTRA = [
  { href: "/stylist", icon: Sparkles, title: "AI 코디", desc: "내 옷장 속 옷으로 코디 추천" },
  { href: "/stylist/buy", icon: Vote, title: "살까 말까", desc: "사기 전에 내 옷장과 비교" },
  { href: "/community", icon: MessageCircle, title: "커뮤니티", desc: "코디 공유·질문·투표" },
  { href: "/stylist/travel", icon: Luggage, title: "여행 코디", desc: "여행지 날씨에 맞춘 짐 코디" },
] as const;

// 핵심 서비스 흐름
const FLOW = [
  ["01", "옷 등록", "가진 옷을 사진으로 올려요. 종류·색·계절은 자동으로 정리돼요."],
  ["02", "착용 기록", "입은 날을 기록하면 자주 입는 옷과 안 입는 옷이 보여요."],
  ["03", "90일 미착용 분석", "옷장 분석이 90일 넘게 안 입은 옷을 찾아 알려 줘요."],
  ["04", "판매글 작성", "그 옷을 옷장 사진 그대로 중고마켓에 올려요."],
  ["05", "옷장 자동 정리", "판매가 끝나면 내 옷장과 코디 추천에서 알아서 빠져요."],
] as const;

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      {/* 히어로 — 문제 제기(타깃) → 해결(CLOSET POP) → 핵심 흐름 */}
      <section className="border-b border-ink">
        <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <p className="font-display text-xs font-semibold tracking-[0.3em] text-sub">WEAR IT OR SELL IT</p>
            <h1 className="mt-5 text-[40px] font-bold leading-[1.15] tracking-tight md:text-[60px]">
              옷은 많은데,
              <br />
              입을 옷은 없나요?
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-sub md:text-base">
              옷을 자주 구매하지만 정작 손이 가는 옷은 정해져 있다면,
              <br className="hidden sm:block" /> CLOSET POP에서 나만의 옷장을 관리해 보세요.
            </p>
            <p className="mt-6 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-mist px-4 py-2 text-[14px] font-bold md:text-[15px]">
              입을 옷은 꺼내 입고, <span className="underline decoration-2 underline-offset-4">안 입는 옷은 팔고</span>
            </p>
            <HeroActions />
          </div>
          <div>
            <p className="font-display text-[11px] font-semibold tracking-[0.25em] text-sub">HOW IT WORKS</p>
            <ol className="mt-3 grid gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line">
              {FLOW.map(([no, t, d]) => (
                <li key={no} className="flex gap-5 bg-white px-6 py-4">
                  <span className="font-display text-sm font-bold text-mute">{no}</span>
                  <div>
                    <p className="font-bold">{t}</p>
                    <p className="mt-0.5 text-sm text-sub">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      {/* 핵심 기능 */}
      <Container className="py-16 md:py-20">
        <p className="font-display text-xs font-semibold tracking-[0.3em] text-sub">CORE</p>
        <h2 className="mt-2 text-[26px] font-bold tracking-tight md:text-[32px]">옷 등록부터 판매까지, 하나의 흐름으로</h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-sub">
          옷장 관리 앱과 중고거래 앱을 따로 쓸 필요 없어요. 기록한 만큼 안 입는 옷이 보이고, 안 입는 옷은 바로 판매로 이어져요.
        </p>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE.map(({ href, icon: Icon, en, title, desc }, i) => (
            <li key={en}>
              <Link href={href} className={`group flex h-full min-h-[240px] flex-col justify-between rounded-3xl p-7 transition-colors ${i === 2 ? "bg-ink text-white" : "bg-mist hover:bg-line"}`}>
                <div className="flex items-start justify-between">
                  <span className="inline-flex items-center gap-3">
                    <span className={`font-display text-sm font-bold ${i === 2 ? "text-white/50" : "text-mute"}`}>0{i + 1}</span>
                    <Icon size={26} strokeWidth={1.6} />
                  </span>
                  <ArrowUpRight size={20} className="opacity-40 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="mt-10">
                  <p className={`font-display text-[11px] font-semibold tracking-[0.25em] ${i === 2 ? "text-white/50" : "text-sub"}`}>{en}</p>
                  <p className="mt-2 text-lg font-bold">{title}</p>
                  <p className={`mt-1.5 text-sm leading-relaxed ${i === 2 ? "text-white/70" : "text-sub"}`}>{desc}</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>

        {/* 부가 기능 */}
        <div className="mt-16 border-t border-line pt-10">
          <p className="font-display text-xs font-semibold tracking-[0.3em] text-sub">MORE</p>
          <h2 className="mt-2 text-lg font-bold">함께 쓰면 좋은 기능</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {EXTRA.map(({ href, icon: Icon, title, desc }) => (
              <li key={href}>
                <Link href={href} className="flex h-full items-center gap-3 rounded-2xl p-4 ring-1 ring-line transition-colors hover:ring-ink">
                  <Icon size={20} strokeWidth={1.6} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{title}</span>
                    <span className="block text-xs text-sub">{desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </>
  );
}
