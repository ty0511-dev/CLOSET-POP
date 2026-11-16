import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { DocPage } from "@/components/layout/DocPage";
import { OpenChatButton } from "@/components/support/OpenChatButton";

export const metadata: Metadata = pageMetadata({ title: "문의 — CAPSULE POP", description: "CAPSULE POP 문의 안내. 채팅 상담에서 뽑기 방법, 결제, 컬렉션, 회원 계정 등 자주 묻는 질문을 바로 확인할 수 있습니다.", path: "/contact" });

export default function ContactPage() {
  return (
    <DocPage eyebrow="CONTACT" title="문의하기" intro="궁금한 점은 채팅 상담에서 바로 확인할 수 있어요.">
      <section className="rounded-[22px] bg-butter-soft p-6 md:p-8">
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          <MessageCircle size={18} /> 채팅 상담
        </p>
        <p className="mt-2 text-[15px] text-ink/80">
          뽑기 방법, 테스트 결제, 컬렉션, 회원 계정처럼 자주 묻는 질문에 바로 답해 드려요. 화면 오른쪽 아래의 채팅 버튼으로도 언제든 열 수 있어요.
        </p>
        <OpenChatButton className="mt-5 h-12 rounded-full bg-ink px-6 text-[15px] font-bold text-white hover:bg-ink/85" />
      </section>

      <section>
        <h2>문의 전에 확인해 주세요</h2>
        <ul>
          <li>
            이용 방법은 <Link href="/guide" className="font-medium text-ink underline">이용 가이드</Link>와{" "}
            <Link href="/faq" className="font-medium text-ink underline">자주 묻는 질문</Link>에서 먼저 확인할 수 있어요.
          </li>
          <li>결제는 실제 금액이 청구되지 않는 테스트 결제이고 실물 배송을 제공하지 않아, 환불·배송 문의는 해당되지 않아요.</li>
          <li>찜 목록 등 브라우저에 저장되는 기록은 운영자가 대신 조회하거나 복구할 수 없어요.</li>
          <li>
            개인정보 처리에 관한 내용은 <Link href="/privacy" className="font-medium text-ink underline">개인정보처리방침</Link>에서 확인할 수 있어요.
          </li>
        </ul>
      </section>
    </DocPage>
  );
}
