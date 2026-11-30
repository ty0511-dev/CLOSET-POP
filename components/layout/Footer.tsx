import Link from "next/link";
import { CONTACT_EMAIL, OPERATOR_NAME, SITE_NAME } from "@/app/site";
import { FamilySite } from "./FamilySite";

const COLUMNS = [
  { title: "핵심 서비스", links: [["내 옷장", "/closet"], ["착용 기록", "/closet"], ["옷장 분석", "/closet/report"], ["중고마켓", "/market"]] },
  { title: "부가 기능", links: [["AI 코디", "/stylist"], ["살까 말까", "/stylist/buy"], ["커뮤니티", "/community"], ["여행 코디", "/stylist/travel"]] },
  { title: "고객 지원", links: [["이용약관", "/terms"], ["개인정보처리방침", "/privacy"], ["문의하기", "/contact"]] },
];

export function Footer() {
  return (
    // pb-20: 모바일 하단 메뉴(MobileNav)에 푸터 끝이 가리지 않도록
    <footer className="mt-24 bg-mist pb-20 md:pb-0">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-[1.4fr_2fr]">
        <div>
          <Link href="/" className="font-display text-[19px] font-bold tracking-[0.18em]">CLOSET POP</Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-sub">입을 옷은 꺼내 입고, 안 입는 옷은 팔고. 옷 등록부터 착용 기록, 안 입는 옷 판매까지 한 흐름으로 관리하세요.</p>
          <p className="mt-4 text-xs leading-relaxed text-sub">
            AI 분류·코디 추천은 참고용이며 정확하지 않을 수 있어요. AI 기능을 쓰면 올린 사진과 입력 내용이 답변 생성을 위해 AI 제공사(Google Gemini)로 전송돼요.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <h2 className="text-sm font-bold">{c.title}</h2>
              <ul className="mt-3 space-y-2">
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    {href.startsWith("mailto:") ? (
                      <a href={href} className="text-sm text-sub hover:text-ink">{label}</a>
                    ) : (
                      <Link href={href} className="text-sm text-sub hover:text-ink">{label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 text-xs text-sub sm:flex-row sm:items-end sm:justify-between md:px-8">
          <div className="space-y-2.5">
            <nav aria-label="사이트 정보" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <Link href="/terms" className="hover:text-ink">이용약관</Link>
              <Link href="/privacy" className="font-bold text-ink hover:underline">개인정보처리방침</Link>
            </nav>
            <p className="font-display text-sm font-semibold tracking-[0.12em] text-ink">{SITE_NAME}</p>
            <p>
              만든 사람 {OPERATOR_NAME}
              <span className="mx-2 text-mute">|</span>
              이메일 <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">{CONTACT_EMAIL}</a>
            </p>
            <p className="font-display">© 2026 {SITE_NAME}. All rights reserved.</p>
          </div>
          <FamilySite />
        </div>
      </div>
    </footer>
  );
}
