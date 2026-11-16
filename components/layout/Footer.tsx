import Link from "next/link";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/app/site";
import { Logo } from "./Logo";

const COLUMNS = [
  { title: "쇼핑", links: [["가챠샵", "/gacha"], ["신규 가챠", "/gacha?sort=new"], ["인기 가챠", "/gacha?sort=popular"]] },
  { title: "내 정보", links: [["마이페이지", "/mypage"], ["내 컬렉션", "/mypage?tab=collection"], ["가챠 기록", "/mypage?tab=draws"]] },
  { title: "고객 지원", links: [["이용 가이드", "/guide"], ["자주 묻는 질문", "/faq"], ["서비스 소개", "/about"], ["문의하기", "/contact"]] },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-ivory">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-[1.4fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-sub">
            작은 캡슐 속에 담긴 일상의 설렘. 온라인에서 가챠를 즐기고, 나만의 컬렉션을 모아 보세요.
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
        <div className="mx-auto max-w-[1320px] space-y-2.5 px-4 py-6 text-xs text-sub md:px-8">
          <nav aria-label="사이트 정보" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
            <Link href="/about" className="hover:text-ink">소개</Link>
            <Link href="/contact" className="hover:text-ink">문의</Link>
            <Link href="/terms" className="hover:text-ink">이용약관</Link>
            <Link href="/privacy" className="font-bold text-ink hover:underline">개인정보처리방침</Link>
          </nav>
          <p>
            운영자 {OPERATOR_NAME}
            <span className="mx-2 text-line">|</span>
            이메일 <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">{CONTACT_EMAIL}</a>
          </p>
          <p className="font-display">© 2026 CAPSULE POP. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
//