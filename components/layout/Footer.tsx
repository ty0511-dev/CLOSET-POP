import Link from "next/link";
import { CONTACT_EMAIL, OPERATOR_NAME, SITE_NAME } from "@/app/site";
import { Logo } from "./Logo";
import { FamilySite } from "./FamilySite";

const COLUMNS = [
  { title: "쇼핑", links: [["가챠샵", "/gacha"], ["신규 가챠", "/gacha?sort=new"], ["인기 가챠", "/gacha?sort=popular"]] },
  { title: "내 정보", links: [["마이페이지", "/mypage"]] },
  { title: "고객 지원", links: [["이용 가이드", "/guide"], ["자주 묻는 질문", "/faq"], ["서비스 소개", "/about"], ["문의하기", "/contact"]] },
];

export function Footer() {
  return (
    // pb-20: 모바일 하단 메뉴(MobileNav)에 푸터 끝이 가리지 않도록
    <footer className="mt-24 bg-ivory pb-20 lg:pb-0">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-[1.4fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-sub">
            온라인으로 가챠를 뽑고, 나온 굿즈를 모아 보세요.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-sub">
            결제는 카카오페이 테스트 결제로 진행되어 실제 금액이 청구되지 않으며, 실물 상품 배송은 제공하지 않습니다.
            등장하는 브랜드와 캐릭터는 CAPSULE POP이 직접 만든 가상의 IP입니다.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <h2 className="text-sm font-bold">{c.title}</h2>
              <ul className="mt-3 space-y-2">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-sub hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-6 text-xs text-sub sm:flex-row sm:items-end sm:justify-between md:px-8">
          <div className="space-y-2.5">
            <nav aria-label="사이트 정보" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              <Link href="/about" className="hover:text-ink">소개</Link>
              <Link href="/contact" className="hover:text-ink">문의</Link>
              <Link href="/terms" className="hover:text-ink">이용약관</Link>
              <Link href="/privacy" className="font-bold text-ink hover:underline">개인정보처리방침</Link>
            </nav>
            <p className="font-display text-sm font-semibold text-ink">{SITE_NAME}</p>
            <p>
              만든 사람 {OPERATOR_NAME}
              <span className="mx-2 text-line">|</span>
              2026 웹페이지 만들기 수업
              <span className="mx-2 text-line">|</span>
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
//