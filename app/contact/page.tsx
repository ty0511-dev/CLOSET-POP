import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { DocPage } from "@/components/layout/DocPage";
import { OpenChatButton } from "@/components/support/OpenChatButton";
import { SUPPORT_HOURS } from "@/components/support/answers";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME } from "../site";

export const metadata: Metadata = pageMetadata({
  title: "문의하기",
  description: `${SITE_NAME} 고객센터 채팅. 옷 등록, AI 코디 추천, 살까 말까, 중고마켓 결제·환불, 회원 계정 등 자주 묻는 질문을 바로 확인하고, 운영자에게 1:1로 문의할 수 있습니다.`,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <DocPage eyebrow="CONTACT" title="문의하기" intro="궁금한 점은 채팅 상담에서 바로 확인할 수 있어요.">
      <section className="rounded-3xl bg-ink p-6 text-white md:p-8">
        <p className="flex items-center gap-2 text-sm font-bold"><MessageCircle size={18} /> 채팅 상담</p>
        <p className="mt-2 max-w-xl text-[15px] text-white/75">
          자주 묻는 질문은 바로 자동 안내해 드리고, 해결되지 않으면 운영자에게 1:1로 문의할 수 있어요. 운영자가 확인한 뒤 같은 채팅창으로 답변드려요. 1:1 문의는 로그인 후 이용할 수 있어요.
        </p>
        <p className="mt-3 text-sm font-bold text-white">운영 시간 · {SUPPORT_HOURS.text}</p>
        <OpenChatButton className="mt-5 h-12 rounded-full bg-white px-6 text-[15px] font-bold text-ink hover:opacity-90" />
      </section>

      <section>
        <h2>문의 전에 확인해 주세요</h2>
        <ul>
          <li>중고마켓 결제는 지금 토스페이먼츠 테스트 결제라 실제로 돈이 나가지 않아요. 결제 취소는 구매자·판매자 모두 상품 화면에서 직접 할 수 있어요.</li>
          <li>{SITE_NAME}은 중고거래의 당사자가 아니에요. 상품 상태·거래 방법은 판매자와 채팅으로 직접 확인해 주세요.</li>
          <li>AI 코디·분석 결과는 참고용이며, AI 기능은 1인당 하루 30회까지 쓸 수 있어요.</li>
          <li>
            개인정보 처리에 관한 내용은 <Link href="/privacy" className="font-medium text-ink underline">개인정보처리방침</Link>, 이용 규칙은{" "}
            <Link href="/terms" className="font-medium text-ink underline">이용약관</Link>에서 확인할 수 있어요.
          </li>
        </ul>
      </section>
    </DocPage>
  );
}
