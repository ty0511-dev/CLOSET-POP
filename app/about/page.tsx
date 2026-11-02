import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/layout/DocPage";
import { CONTACT_EMAIL, OPERATOR_NAME } from "../site";

export const metadata: Metadata = {
  title: "소개 — CAPSULE POP",
  description: "작은 캡슐 속에 담긴 일상의 설렘. 온라인 가챠·쿠지 플랫폼 CAPSULE POP을 소개합니다.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <DocPage
      eyebrow="ABOUT"
      title="작은 캡슐 속에 담긴 일상의 설렘"
      intro="CAPSULE POP은 오프라인 가챠샵과 쿠지샵에서 느끼던 두근거림을 온라인에서 경험할 수 있도록 만든 가챠 플랫폼입니다."
    >
      <section>
        <h2>CAPSULE POP에서 할 수 있는 것</h2>
        <ul>
          <li>여러 브랜드의 가챠와 쿠지를 둘러보고, 라인업과 등급별 확률을 미리 확인할 수 있어요.</li>
          <li>캡슐 머신의 손잡이를 돌려 직접 캡슐을 뽑고, 캡슐이 열리는 순간을 즐길 수 있어요.</li>
          <li>획득한 상품은 내 컬렉션 진열장에 차곡차곡 모여요.</li>
          <li>중복으로 나온 상품은 교환마켓에서 다른 팬과 바꿀 수 있어요.</li>
          <li>모은 상품은 한 번에 묶어서 집으로 배송받을 수 있어요.</li>
        </ul>
      </section>
      <section>
        <h2>현재 운영 상태</h2>
        <p>
          지금의 CAPSULE POP은 서비스 흐름을 체험할 수 있는 <b>데모 버전</b>입니다. 결제·추첨·배송은 실제로 처리되지 않으며,
          회원 정보와 이용 기록은 서버가 아닌 이용자의 브라우저에만 저장됩니다. 등장하는 브랜드와 캐릭터는 모두 데모용으로
          만든 가상의 IP입니다.
        </p>
      </section>
      <section>
        <h2>운영자</h2>
        <p>
          운영자 {OPERATOR_NAME} · 이메일 <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-ink underline">{CONTACT_EMAIL}</a>
        </p>
        <p className="mt-2">
          제휴, 입점, 오류 신고 등은{" "}
          <Link href="/contact" className="font-medium text-ink underline">문의 페이지</Link>를 참고해 주세요.
        </p>
      </section>
    </DocPage>
  );
}
