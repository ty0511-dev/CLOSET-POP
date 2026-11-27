import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/app/site";
import { DocPage } from "@/components/layout/DocPage";

export const metadata: Metadata = pageMetadata({ title: "이용약관", description: "CLOSET POP 디지털 옷장·AI 스타일리스트·커뮤니티·중고마켓 서비스 이용약관입니다.", path: "/terms" });

export default function TermsPage() {
  return (
    <DocPage eyebrow="TERMS" title="이용약관" intro="시행일 2026년 11월 26일">
      <section>
        <h2>제1조 (목적)</h2>
        <p>이 약관은 {OPERATOR_NAME}(이하 &quot;운영자&quot;)가 제공하는 CLOSET POP 서비스(이하 &quot;서비스&quot;)의 이용 조건과 절차, 운영자와 회원의 권리·의무를 정합니다.</p>
      </section>
      <section>
        <h2>제2조 (서비스 내용)</h2>
        <ul>
          <li>옷 사진과 정보를 등록·관리하는 옷장 기능</li>
          <li>등록한 옷을 바탕으로 코디를 제안하는 AI 스타일리스트, 구매 도우미, 여행 코디 기능</li>
          <li>게시글·댓글·좋아요·투표 등 커뮤니티 기능과 활동 포인트</li>
          <li>착용 기록과 옷장 분석 리포트, 회원 간 중고 의류 거래를 위한 중고마켓·채팅</li>
        </ul>
        <p>서비스는 무료로 제공되며, 포인트는 현금이나 상품으로 바꿀 수 없는 활동 기록입니다.</p>
      </section>
      <section>
        <h2>제3조 (AI 기능 안내)</h2>
        <p>AI가 제안하는 분류·코디·구매 의견은 참고용이며 정확성을 보장하지 않습니다. AI 기능을 이용하면 올린 사진과 입력 내용이 답변 생성을 위해 AI 제공사(Google Gemini)에 전송되며, 무료 등급 이용 중에는 제공사의 서비스 개선에 활용될 수 있습니다. 개인정보가 담긴 사진은 올리지 마세요.</p>
      </section>
      <section>
        <h2>제4조 (회원의 의무)</h2>
        <ul>
          <li>타인의 사진이나 저작물을 허락 없이 올리지 않습니다.</li>
          <li>욕설, 혐오, 음란, 광고성 게시물을 올리지 않습니다.</li>
          <li>여러 계정이나 자동화된 방법으로 포인트를 부정하게 쌓지 않습니다.</li>
        </ul>
        <p>위반한 게시물은 예고 없이 삭제될 수 있고, 반복되면 이용이 제한될 수 있습니다.</p>
      </section>
      <section>
        <h2>제5조 (게시물)</h2>
        <p>회원이 올린 게시물의 권리는 회원에게 있습니다. 운영자는 서비스 화면에 표시하는 범위에서만 게시물을 이용합니다.</p>
      </section>
      <section>
        <h2>제6조 (중고마켓)</h2>
        <ul>
          <li>운영자는 회원 간 거래를 위한 게시판·채팅·결제 연결만 제공하며, 거래의 당사자가 아닙니다. 배송·상품 상태에 관한 책임은 판매자와 구매자에게 있습니다.</li>
          <li>‘구매하기’ 결제는 토스페이먼츠를 통해 이루어지며, 현재는 테스트 결제로 운영되어 실제 대금이 청구되지 않습니다. 결제는 상품 페이지에서 구매자·판매자가 취소할 수 있습니다.</li>
          <li>채팅으로 외부 계좌 선입금이나 외부 링크 결제를 요구하면 사기일 수 있으니 거래하지 마세요.</li>
          <li>판매자는 상품 상태·사이즈·하자를 사실대로 적어야 하며, 직접 소유한 의류만 올릴 수 있습니다. 위조품·불법 물품은 올릴 수 없습니다.</li>
          <li>채팅 내용은 대화 당사자만 볼 수 있으며, 판매글을 삭제하면 그 글의 채팅도 함께 삭제됩니다.</li>
        </ul>
      </section>
      <section>
        <h2>제7조 (탈퇴)</h2>
        <p>회원은 언제든 탈퇴할 수 있으며, 탈퇴하면 옷장·착용 기록·코디·게시글·판매글·채팅·포인트 등 모든 데이터가 즉시 삭제되어 복구할 수 없습니다.</p>
      </section>
      <section>
        <h2>문의</h2>
        <p>{CONTACT_EMAIL}</p>
      </section>
    </DocPage>
  );
}
