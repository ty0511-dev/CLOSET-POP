import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/layout/DocPage";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, OPERATOR_NAME, SITE_NAME } from "../site";

export const metadata: Metadata = pageMetadata({ title: "이용약관 — CAPSULE POP", description: "CAPSULE POP 서비스 이용약관입니다. 테스트 결제, 추첨, 컬렉션, 회원 탈퇴 등 서비스 이용 조건을 안내합니다.", path: "/terms" });

export default function TermsPage() {
  return (
    <DocPage eyebrow="TERMS OF SERVICE" title="이용약관" intro={`이 약관은 ${OPERATOR_NAME}(이하 '운영자')가 운영하는 ${SITE_NAME}(이하 '서비스')의 이용 조건과 절차, 회원과 운영자의 권리·의무를 정합니다.`}>
      <section>
        <h2>제1조 (서비스의 성격)</h2>
        <ul>
          <li>서비스는 학교 프로젝트로 개발·운영되는 <b>비상업</b> 온라인 가챠·쿠지 플랫폼입니다.</li>
          <li>모든 결제는 카카오페이 <b>테스트 결제</b> 환경으로만 처리되며, 실제 금액이 청구되거나 환불되지 않습니다.</li>
          <li>추첨으로 획득한 상품은 서비스 안에서만 보관·교환되는 디지털 기록이며, <b>실제 상품은 배송되지 않습니다.</b></li>
          <li>서비스에 등장하는 브랜드와 캐릭터는 서비스가 직접 만든 가상의 IP입니다.</li>
        </ul>
      </section>
      <section>
        <h2>제2조 (회원가입)</h2>
        <ul>
          <li>회원가입은 이용자가 이 약관과 개인정보 수집·이용에 동의하고 가입 신청을 한 뒤, 운영자가 이를 승낙함으로써 성립합니다.</li>
          <li>이메일 인증이 필요한 경우 인증을 마친 뒤 서비스를 이용할 수 있습니다.</li>
          <li>타인의 이메일을 도용하거나 허위 정보로 가입한 경우 운영자는 회원 자격을 제한하거나 해지할 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제3조 (회원의 의무)</h2>
        <ul>
          <li>회원은 자신의 계정과 비밀번호를 안전하게 관리해야 하며, 제3자에게 이용하게 해서는 안 됩니다.</li>
          <li>회원은 교환마켓 등에서 다른 회원을 비방하거나, 불법·음란·광고성 게시물을 올려서는 안 됩니다.</li>
          <li>서비스의 정상적인 운영을 방해하거나 자동화 수단으로 추첨·교환 기능을 악용해서는 안 됩니다.</li>
        </ul>
      </section>
      <section>
        <h2>제4조 (추첨과 교환)</h2>
        <ul>
          <li>추첨 결과는 테스트 결제 승인이 확인된 뒤 서버에서 결정되며, 화면의 연출은 이미 결정된 결과를 보여 주는 것입니다.</li>
          <li>각 상품의 당첨 확률은 남은 수량에 비례하며 상품 상세 페이지에 표시됩니다.</li>
          <li>교환은 게시글 작성자가 교환 신청을 수락한 때에 완료되며, 수락 전에는 상품의 소유가 바뀌지 않습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제5조 (게시물)</h2>
        <ul>
          <li>회원이 작성한 게시물의 책임은 작성자에게 있습니다.</li>
          <li>운영자는 이 약관이나 법령을 위반한 게시물을 사전 통지 없이 삭제할 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제6조 (회원 탈퇴)</h2>
        <ul>
          <li>회원은 마이페이지의 회원정보 수정에서 언제든지 탈퇴할 수 있습니다.</li>
          <li>탈퇴 시 계정 정보와 추첨·컬렉션·교환 기록은 즉시 삭제되며 복구할 수 없습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제7조 (서비스의 변경·중단과 책임)</h2>
        <ul>
          <li>서비스는 비상업 프로젝트로 운영되므로 기능이 예고 없이 변경되거나 중단될 수 있습니다.</li>
          <li>운영자는 테스트 환경의 특성상 발생하는 데이터 손실이나 오류에 대해 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제8조 (개인정보 보호)</h2>
        <p>
          운영자는 회원의 개인정보를 <Link href="/privacy" className="font-medium text-ink underline">개인정보처리방침</Link>에 따라 보호합니다.
        </p>
      </section>
      <section>
        <h2>부칙</h2>
        <p>이 약관은 2026년 11월 2일부터 적용됩니다. 문의: {CONTACT_EMAIL}</p>
      </section>
    </DocPage>
  );
}
