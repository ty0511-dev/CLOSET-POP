import Link from "next/link";
import { ArrowUpRight, BarChart3, Luggage, MessageCircle, Shirt, Sparkles, Store, Vote } from "lucide-react";
import type { Metadata } from "next";
import { Container, LinkButton } from "@/components/ui";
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

const FEATURES = [
  { href: "/closet", icon: Shirt, en: "MY CLOSET", title: "사진 한 장으로 옷장 정리", desc: "옷 사진을 올리면 종류·색·계절을 정리해 두고, 필터로 바로 찾아요." },
  { href: "/stylist", icon: Sparkles, en: "AI STYLIST", title: "내 옷으로 만드는 코디", desc: "날씨·일정만 말하면 AI가 내 옷장 속 옷으로 코디를 짜 줘요." },
  { href: "/community", icon: MessageCircle, en: "COMMUNITY", title: "오늘의 코디 공유", desc: "코디를 올리고 좋아요·댓글로 이야기 나누며 포인트를 모아요." },
  { href: "/stylist/buy", icon: Vote, en: "BUY OR NOT", title: "살까 말까 물어보기", desc: "사려는 옷이 내 옷장과 어울리는지 AI와 커뮤니티 투표로 확인해요." },
  { href: "/closet/report", icon: BarChart3, en: "CLOSET REPORT", title: "옷장 분석 리포트", desc: "착용 기록으로 많이 입은 옷·안 입은 옷·활용률을 보고, AI가 습관을 짚어 줘요." },
  { href: "/market", icon: Store, en: "MARKET", title: "안 입는 옷은 중고마켓으로", desc: "옷장 사진 그대로 판매글을 올리고, 채팅으로 거래해요." },
  { href: "/stylist/travel", icon: Luggage, en: "TRAVEL", title: "여행 짐 코디", desc: "여행지 날씨에 맞춰 내 옷으로 날짜별 코디와 짐 목록을 만들어요." },
] as const;

const STEPS = [
  ["01", "옷 등록", "가진 옷을 사진으로 올려요. 정보는 직접 고칠 수 있어요."],
  ["02", "코디 요청", "\"내일 비 오는데 출근룩\"처럼 편하게 물어보세요."],
  ["03", "저장 · 공유", "마음에 드는 코디는 저장하고, 커뮤니티에 올려요."],
] as const;

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      {/* 히어로 */}
      <section className="border-b border-ink">
        <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <p className="font-display text-xs font-semibold tracking-[0.3em] text-sub">WEAR WHAT YOU OWN</p>
            <h1 className="mt-5 text-[40px] font-bold leading-[1.15] tracking-tight md:text-[64px]">
              옷은 많은데
              <br />
              입을 옷이 없다면.
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-sub md:text-base">
              새 옷을 사기 전에, 이미 가진 옷부터 다시 보세요. CLOSET POP이 내 옷장 속 옷으로 오늘의 코디를 찾아 드려요.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <LinkButton href="/closet/new">옷 등록하고 시작하기</LinkButton>
              <LinkButton href="/stylist" variant="line">AI 스타일리스트</LinkButton>
            </div>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line">
            {STEPS.map(([no, t, d]) => (
              <li key={no} className="flex gap-5 bg-white p-6">
                <span className="font-display text-sm font-bold text-mute">{no}</span>
                <div>
                  <p className="font-bold">{t}</p>
                  <p className="mt-1 text-sm text-sub">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 기능 */}
      <Container className="py-16 md:py-20">
        <p className="font-display text-xs font-semibold tracking-[0.3em] text-sub">FEATURES</p>
        <h2 className="mt-2 text-[26px] font-bold tracking-tight md:text-[32px]">옷장에서 시작하는 스타일링</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ href, icon: Icon, en, title, desc }, i) => (
            <li key={href} className={i === 0 ? "lg:row-span-2" : ""}>
              <Link href={href} className={`group flex h-full flex-col justify-between rounded-3xl p-7 transition-colors ${i === 0 ? "min-h-[280px] bg-ink text-white" : "bg-mist hover:bg-line"}`}>
                <div className="flex items-start justify-between">
                  <Icon size={26} strokeWidth={1.6} />
                  <ArrowUpRight size={20} className="opacity-40 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="mt-10">
                  <p className={`font-display text-[11px] font-semibold tracking-[0.25em] ${i === 0 ? "text-white/50" : "text-sub"}`}>{en}</p>
                  <p className="mt-2 text-lg font-bold">{title}</p>
                  <p className={`mt-1.5 text-sm leading-relaxed ${i === 0 ? "text-white/70" : "text-sub"}`}>{desc}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
