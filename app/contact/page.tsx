import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { DocPage } from "@/components/layout/DocPage";
import { OpenChatButton } from "@/components/support/OpenChatButton";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME } from "../site";
import { CopyEmail } from "./CopyEmail";

export const metadata: Metadata = pageMetadata({
  title: "문의하기",
  description: `${SITE_NAME} 문의 안내. 채팅 상담에서 옷 등록, AI 코디 추천, 살까 말까, 중고마켓 결제·환불, 회원 계정 등 자주 묻는 질문을 바로 확인하고, 운영자에게 이메일로 문의할 수 있습니다.`,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <DocPage eyebrow="CONTACT" title="문의하기" intro="궁금한 점은 채팅 상담에서 바로 확인하고, 해결되지 않으면 운영자에게 이메일로 알려 주세요.">
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-ink p-6 text-white md:p-7">
          <p className="flex items-center gap-2 text-sm font-bold"><MessageCircle size={18} /> 채팅 상담</p>
          <p className="mt-2 text-[15px] text-white/75">옷 등록, AI 코디, 살까 말까, 중고마켓 결제·환불처럼 자주 묻는 질문에 바로 답해 드려요. 화면 오른쪽 아래 채팅 버튼으로도 언제든 열 수 있어요.</p>
          <OpenChatButton className="mt-5 h-12 rounded-full bg-white px-6 text-[15px] font-bold text-ink hover:opacity-90" />
        </div>
        <div className="rounded-3xl bg-mist p-6 md:p-7">
          <p className="flex items-center gap-2 text-sm font-bold text-ink"><Mail size={18} /> 이메일 문의</p>
          <p className="mt-2 break-all text-lg font-bold text-ink">{CONTACT_EMAIL}</p>
          <p className="mt-1 text-sm text-sub">영업일 기준 2~3일 안에 답변드려요.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-sm font-bold text-white hover:opacity-90">
              <Mail size={16} /> 메일 보내기
            </a>
            <CopyEmail email={CONTACT_EMAIL} />
          </div>
        </div>
      </section>

      <section>
        <h2>문의 전에 확인해 주세요</h2>
        <ul>
          <li>중고마켓 결제는 지금 토스페이먼츠 테스트 결제라 실제로 돈이 나가지 않아요. 결제 취소는 구매자·판매자 모두 상품 화면에서 직접 할 수 있어요.</li>
          <li>{SITE_NAME}은 중고거래의 당사자가 아니에요. 상품 상태·거래 방법은 판매자와 채팅으로 직접 확인해 주세요.</li>
          <li>AI 코디·분석 결과는 참고용이며, AI 기능은 1인당 하루 30회까지 쓸 수 있어요.</li>
          <li>메일로 문의할 때는 가입한 이메일이나 닉네임, 문제가 생긴 화면을 함께 적어 주시면 더 빨리 확인할 수 있어요.</li>
          <li>
            개인정보 처리에 관한 내용은 <Link href="/privacy" className="font-medium text-ink underline">개인정보처리방침</Link>, 이용 규칙은{" "}
            <Link href="/terms" className="font-medium text-ink underline">이용약관</Link>에서 확인할 수 있어요.
          </li>
        </ul>
      </section>
    </DocPage>
  );
}
