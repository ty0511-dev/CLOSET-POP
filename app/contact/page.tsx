import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { DocPage } from "@/components/layout/DocPage";
import { CONTACT_EMAIL, OPERATOR_NAME } from "../site";
import { CopyEmail } from "./CopyEmail";

export const metadata: Metadata = {
  title: "문의 — CAPSULE POP",
  description: "CAPSULE POP 서비스 이용, 오류 신고, 제휴·입점, 개인정보 관련 문의 안내입니다.",
  alternates: { canonical: "/contact" },
};

const TOPICS = [
  { title: "서비스 이용 문의", subject: "[이용문의] 제목", body: "뽑기, 교환, 배송, 포인트 등 이용 중 궁금한 점" },
  { title: "오류 신고", subject: "[오류신고] 제목", body: "문제가 생긴 페이지 주소, 사용한 기기와 브라우저, 화면 캡처를 함께 보내 주시면 빠르게 확인할 수 있어요." },
  { title: "제휴 · 입점 문의", subject: "[제휴] 브랜드명", body: "가챠·쿠지 입점을 원하는 브랜드나 IP 제휴는 브랜드 소개와 상품 정보를 함께 보내 주세요." },
  { title: "개인정보 관련 문의", subject: "[개인정보] 제목", body: "개인정보 열람·삭제 요청 등은 개인정보처리방침을 확인한 뒤 문의해 주세요." },
];

export default function ContactPage() {
  return (
    <DocPage eyebrow="CONTACT" title="문의하기" intro="궁금한 점이나 불편한 점이 있다면 아래 이메일로 연락해 주세요. 영업일 기준 2~3일 안에 답변드려요.">
      <section className="rounded-[22px] bg-butter-soft p-6 md:p-8">
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          <Mail size={18} /> 이메일 문의
        </p>
        <p className="mt-2 select-all break-all font-display text-2xl font-semibold text-ink md:text-3xl">{CONTACT_EMAIL}</p>
        <p className="mt-1 text-sm text-sub">운영자 {OPERATOR_NAME}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <CopyEmail email={CONTACT_EMAIL} />
          <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex h-11 items-center rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">
            메일 앱으로 열기
          </a>
        </div>
      </section>

      <section>
        <h2>문의 유형별 안내</h2>
        <p>메일 제목에 아래처럼 유형을 적어 주시면 더 빠르게 확인할 수 있어요.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {TOPICS.map((t) => (
            <div key={t.title} className="rounded-2xl bg-ivory p-5">
              <p className="font-bold text-ink">{t.title}</p>
              <p className="mt-1 text-xs text-sub">제목 예시: {t.subject}</p>
              <p className="mt-2 text-sm">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>안내 사항</h2>
        <ul>
          <li>CAPSULE POP의 결제는 실제 금액이 청구되지 않는 테스트 결제이고 실물 배송을 제공하지 않아, 환불·배송 문의는 해당되지 않아요.</li>
          <li>찜 목록 등 브라우저에 저장되는 기록은 운영자가 대신 조회하거나 복구할 수 없어요.</li>
          <li>
            개인정보 처리에 관한 내용은 <Link href="/privacy" className="font-medium text-ink underline">개인정보처리방침</Link>에서 확인할 수 있어요.
          </li>
        </ul>
      </section>
    </DocPage>
  );
}
