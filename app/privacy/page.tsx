import type { Metadata } from "next";
import { DocPage } from "@/components/layout/DocPage";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, OPERATOR_NAME, SITE_NAME } from "../site";

export const metadata: Metadata = pageMetadata({ title: "개인정보처리방침 — CAPSULE POP", description: "CAPSULE POP의 개인정보 수집·이용, 쿠키 및 광고, 이용자 권리에 관한 안내입니다.", path: "/privacy" });

const EFFECTIVE_DATE = "2026년 11월 2일";

export default function PrivacyPage() {
  return (
    <DocPage
      eyebrow="PRIVACY POLICY"
      title="개인정보처리방침"
      intro={`${SITE_NAME}(이하 '사이트')는 이용자의 개인정보를 소중히 다루며, 「개인정보 보호법」 등 관련 법령을 지킵니다. 이 방침은 사이트가 어떤 정보를 어떻게 다루는지 안내합니다.`}
    >
      <section>
        <h2>1. 수집하는 개인정보</h2>
        <p>서비스는 회원가입과 서비스 제공에 필요한 최소한의 정보만 수집하며, 주민등록번호·생년월일·주소·카드번호는 수집하지 않습니다.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink">
                <th className="py-2 pr-4">구분</th><th className="py-2 pr-4">항목</th><th className="py-2">목적</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr><td className="py-2.5 pr-4">필수</td><td className="py-2.5 pr-4">이메일, 비밀번호, 닉네임</td><td className="py-2.5">회원 식별, 로그인, 교환마켓 활동 표시</td></tr>
              <tr><td className="py-2.5 pr-4">선택</td><td className="py-2.5 pr-4">프로필 이미지, 관심 카테고리, 마케팅 수신 동의</td><td className="py-2.5">프로필 표시, 상품 추천, 이벤트 안내</td></tr>
              <tr><td className="py-2.5 pr-4">자동 생성</td><td className="py-2.5 pr-4">약관·개인정보·마케팅 동의 여부와 일시, 가입·로그인 일시</td><td className="py-2.5">동의 이력 관리, 계정 보안</td></tr>
              <tr><td className="py-2.5 pr-4">이용 기록</td><td className="py-2.5 pr-4">테스트 주문·추첨 기록, 컬렉션, 교환 게시글·신청 내역</td><td className="py-2.5">서비스 기능 제공, 마이페이지 표시</td></tr>
              <tr><td className="py-2.5 pr-4">접속 기록</td><td className="py-2.5 pr-4">접속 IP, 브라우저 종류, 접속 시간</td><td className="py-2.5">보안 유지, 부정 이용 방지 (호스팅·인증 업체가 처리)</td></tr>
            </tbody>
          </table>
        </div>
        <ul className="mt-4">
          <li><b>비밀번호</b>는 원문을 저장하지 않고 인증 서비스(Supabase Auth)에서 단방향 암호화(bcrypt)하여 저장하므로 운영자도 알 수 없습니다.</li>
          <li><b>결제 정보</b>: 카카오페이 테스트 결제 시 카드번호 등 결제수단 정보는 카카오페이가 처리하며, 서비스는 주문번호·금액·결제 상태만 저장합니다.</li>
          <li>찜 목록·오픈 알림 등 일부 편의 기능의 기록은 이용자 브라우저 저장소(localStorage)에 저장됩니다.</li>
          <li>이메일로 문의하는 경우 보낸 사람의 이메일 주소와 문의 내용을 답변 목적으로만 이용합니다.</li>
        </ul>
      </section>

      <section>
        <h2>2. 개인정보의 이용 목적</h2>
        <ul>
          <li>회원 가입·식별, 로그인, 비밀번호 재설정 등 계정 관리</li>
          <li>가챠 추첨, 컬렉션, 교환마켓 등 서비스 기능 제공</li>
          <li>마케팅 수신에 동의한 회원에 한해 신규 상품·이벤트 안내</li>
          <li>문의 응대, 오류 확인, 보안 유지와 부정 이용 방지</li>
        </ul>
      </section>

      <section>
        <h2>3. 보유 기간과 파기</h2>
        <ul>
          <li>회원 정보와 이용 기록은 <b>회원 탈퇴 시 지체 없이 삭제</b>합니다. 탈퇴는 마이페이지 &gt; 회원정보 수정에서 직접 할 수 있습니다.</li>
          <li>서비스의 결제는 실제 금전 거래가 없는 테스트 결제이므로, 전자상거래법상 거래 기록 보관 대상이 아니며 탈퇴 시 함께 삭제됩니다.</li>
          <li>문의 메일은 답변 완료 후 1년간 보관한 뒤 삭제합니다.</li>
          <li>전자적 파일은 복구할 수 없는 방법으로 삭제합니다.</li>
        </ul>
      </section>

      <section>
        <h2>4. 쿠키와 광고</h2>
        <p>사이트는 Google AdSense 광고를 게재할 수 있으며, 이 과정에서 쿠키가 사용됩니다.</p>
        <ul className="mt-3">
          <li>Google을 포함한 제3자 광고 사업자는 쿠키를 사용하여 이용자의 이 사이트 및 다른 웹사이트 방문 기록을 바탕으로 광고를 게재합니다.</li>
          <li>Google은 광고 쿠키를 사용하여 이용자의 방문 기록에 기반한 맞춤 광고를 제공할 수 있습니다.</li>
          <li>
            이용자는{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline">
              Google 광고 설정
            </a>
            에서 맞춤 광고를 해제할 수 있으며,{" "}
            <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline">
              www.aboutads.info
            </a>
            에서 제3자 광고 사업자의 쿠키 사용을 거부할 수 있습니다.
          </li>
          <li>
            Google의 데이터 사용 방식은{" "}
            <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline">
              Google 파트너 사이트 정책
            </a>
            에서 확인할 수 있습니다.
          </li>
          <li>브라우저 설정에서 쿠키 저장을 거부할 수 있으나, 일부 기능 이용이 제한될 수 있습니다.</li>
        </ul>
      </section>

      <section>
        <h2>5. 제3자 제공 및 처리 위탁</h2>
        <p>사이트는 이용자의 개인정보를 제3자에게 판매하거나 제공하지 않습니다. 다만 서비스 운영을 위해 다음 업체의 서비스를 이용합니다.</p>
        <ul className="mt-3">
          <li>Supabase Inc. — 회원 인증, 데이터베이스 및 프로필 이미지 저장 (서버 위치: 대한민국 서울 리전)</li>
          <li>Vercel Inc. — 웹사이트 호스팅 및 접속 기록 처리</li>
          <li>카카오페이 — 테스트 결제 처리 (결제 기능 연동 시)</li>
          <li>Google LLC — 광고 게재(Google AdSense)</li>
        </ul>
      </section>

      <section>
        <h2>6. 이용자의 권리</h2>
        <p>
          이용자는 언제든지 자신의 개인정보를 열람·정정·삭제하거나 처리 정지를 요청할 수 있습니다. 마이페이지에서 프로필 확인·수정,
          마케팅 수신 동의 철회, 회원 탈퇴를 직접 할 수 있으며, 그 밖의 요청은 아래 연락처로 보내 주시면 지체 없이 처리합니다.
        </p>
      </section>

      <section>
        <h2>7. 개인정보 보호책임자</h2>
        <ul>
          <li>성명: {OPERATOR_NAME}</li>
          <li>
            이메일: <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-ink underline">{CONTACT_EMAIL}</a>
          </li>
        </ul>
        <p className="mt-3 text-sm text-sub">
          개인정보 침해에 대한 신고나 상담은 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118)에도 문의할 수 있습니다.
        </p>
      </section>

      <section>
        <h2>8. 방침의 변경</h2>
        <p>이 방침은 {EFFECTIVE_DATE}부터 적용됩니다. 내용이 바뀌는 경우 사이트를 통해 미리 알려 드립니다.</p>
      </section>
    </DocPage>
  );
}
