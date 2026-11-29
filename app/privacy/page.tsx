import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/app/site";
import { DocPage } from "@/components/layout/DocPage";

export const metadata: Metadata = pageMetadata({ title: "개인정보처리방침", description: "CLOSET POP이 수집하는 개인정보 항목, 이용 목적, 보유 기간, 처리 위탁과 이용자의 권리를 안내합니다.", path: "/privacy" });

export default function PrivacyPage() {
  return (
    <DocPage eyebrow="PRIVACY" title="개인정보처리방침" intro="시행일 2026년 11월 26일">
      <section>
        <h2>1. 수집하는 항목</h2>
        <ul>
          <li>이메일 가입: 이메일, 닉네임, 비밀번호(암호화되어 저장되며 운영자도 볼 수 없음)</li>
          <li>간편 로그인(Google·카카오): 계정 식별값, 이메일(제공 시), 프로필 사진(제공 시), 닉네임</li>
          <li>이용 중 생성: 등록한 옷 사진과 정보, 착용 기록, 저장한 코디, 게시글·댓글, 포인트 내역, 여행 일정, 중고마켓 판매글·찜·채팅 메시지, 주문·결제 내역(금액·결제 수단·승인 시각)</li>
          <li>이메일 문의: 보낸 사람의 이메일 주소와 문의 내용 (상담 채팅의 자동 안내는 서버에 저장하지 않음)</li>
        </ul>
      </section>
      <section>
        <h2>2. 이용 목적</h2>
        <ul>
          <li>회원 식별과 로그인 유지</li>
          <li>옷장·코디·옷장 분석·커뮤니티·중고마켓 기능 제공</li>
          <li>문의 응대와 오류 확인</li>
          <li>마케팅 수신에 동의한 경우 새 기능·이벤트 안내</li>
        </ul>
      </section>
      <section>
        <h2>3. 보유 기간</h2>
        <p>회원 탈퇴 시 지체 없이 삭제합니다. 문의 메일은 답변 완료 후 1년간 보관한 뒤 삭제합니다.</p>
      </section>
      <section>
        <h2>4. 처리 위탁 · 국외 이전</h2>
        <ul>
          <li>Supabase Inc. — 회원 인증, 데이터·사진 저장 (서버 위치: 싱가포르)</li>
          <li>Google LLC (Gemini API) — AI 기능 이용 시 사진·입력 내용 분석 (미국). 무료 등급을 이용하는 동안에는 전송된 내용이 Google의 서비스 개선에 활용될 수 있습니다. AI 기능을 쓰지 않으면 전송되지 않습니다.</li>
          <li>(주)토스페이먼츠 — 중고마켓 구매 시 결제 처리 (주문번호·금액·상품명, 결제창에 입력한 정보). 현재 테스트 결제로 운영되어 실제 결제는 일어나지 않습니다.</li>
          <li>Open-Meteo — 여행 날씨 조회 시 여행지 좌표만 전송 (개인정보 미포함)</li>
        </ul>
      </section>
      <section>
        <h2>5. 공개되는 정보</h2>
        <p>커뮤니티에 올린 게시글·사진·댓글과 닉네임, 프로필 사진은 다른 이용자에게 보입니다. 옷장 사진은 게시글에 코디로 공유하거나 중고마켓 판매글로 올린 경우에만 다른 이용자에게 보입니다. 중고마켓 판매글과 판매자 닉네임은 누구나 볼 수 있고, 채팅 메시지는 대화 당사자만 볼 수 있습니다. 착용 기록과 옷장 분석은 본인만 볼 수 있습니다.</p>
      </section>
      <section>
        <h2>6. 쿠키 · 방문 분석 · 광고</h2>
        <p>사이트는 방문 통계를 위해 Google 태그 관리자(Google Tag Manager)를 사용하고, Google AdSense 광고를 게재할 수 있으며, 이 과정에서 쿠키가 사용됩니다.</p>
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
          <li>브라우저 설정에서 쿠키 저장을 거부할 수 있으나, 로그인 등 일부 기능 이용이 제한될 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2>7. 이용자의 권리</h2>
        <p>언제든 자신의 정보를 조회·수정·삭제하거나 탈퇴할 수 있습니다.</p>
      </section>
      <section>
        <h2>8. 개인정보 보호책임자</h2>
        <p>{OPERATOR_NAME} · {CONTACT_EMAIL}</p>
      </section>
    </DocPage>
  );
}
