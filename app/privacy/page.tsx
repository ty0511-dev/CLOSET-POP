import type { Metadata } from "next";
import { DocPage } from "@/components/layout/DocPage";
import { CONTACT_EMAIL, OPERATOR_NAME, SITE_NAME } from "../site";

export const metadata: Metadata = {
  title: "개인정보처리방침 — CAPSULE POP",
  description: "CAPSULE POP의 개인정보 수집·이용, 쿠키 및 광고, 이용자 권리에 관한 안내입니다.",
  alternates: { canonical: "/privacy" },
};

const EFFECTIVE_DATE = "2026년 11월 2일";

export default function PrivacyPage() {
  return (
    <DocPage
      eyebrow="PRIVACY POLICY"
      title="개인정보처리방침"
      intro={`${SITE_NAME}(이하 '사이트')는 이용자의 개인정보를 소중히 다루며, 「개인정보 보호법」 등 관련 법령을 지킵니다. 이 방침은 사이트가 어떤 정보를 어떻게 다루는지 안내합니다.`}
    >
      <section>
        <h2>1. 수집하는 개인정보와 저장 위치</h2>
        <p>현재 사이트는 데모 버전으로, 운영자의 서버에 회원 정보를 수집·저장하지 않습니다.</p>
        <ul className="mt-3">
          <li>
            <b>회원가입·이용 기록</b>: 이메일, 닉네임, 비밀번호(암호화된 값), 뽑기·교환·배송 신청 기록은 이용자 기기의
            브라우저 저장소(localStorage)에만 저장되며 운영자에게 전송되지 않습니다.
          </li>
          <li>
            <b>배송지 정보</b>: 배송 신청 화면에 입력한 수령인·연락처·주소도 브라우저에만 저장되며, 실제 배송에 사용되지 않습니다.
          </li>
          <li>
            <b>자동 수집 정보</b>: 사이트 호스팅 업체(Vercel)는 서비스 제공과 보안을 위해 접속 IP, 브라우저 종류, 접속 시간 등의
            접속 기록을 처리할 수 있습니다.
          </li>
          <li>
            <b>문의 메일</b>: 이메일로 문의하는 경우 보낸 사람의 이메일 주소와 문의 내용을 답변 목적으로만 이용합니다.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. 개인정보의 이용 목적</h2>
        <ul>
          <li>사이트 기능(로그인, 컬렉션, 교환, 배송 신청 화면 등) 제공</li>
          <li>문의 응대 및 오류 확인</li>
          <li>사이트 보안 유지와 부정 이용 방지</li>
        </ul>
      </section>

      <section>
        <h2>3. 보유 및 파기</h2>
        <ul>
          <li>브라우저에 저장된 정보는 이용자가 브라우저의 사이트 데이터를 삭제하면 즉시 함께 삭제됩니다.</li>
          <li>문의 메일은 답변 완료 후 1년간 보관한 뒤 삭제합니다. 법령에 따라 보관해야 하는 경우에는 해당 기간 동안 보관합니다.</li>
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
          <li>Vercel Inc. — 웹사이트 호스팅 및 접속 기록 처리</li>
          <li>Google LLC — 광고 게재(Google AdSense)</li>
        </ul>
      </section>

      <section>
        <h2>6. 이용자의 권리</h2>
        <p>
          이용자는 언제든지 자신의 개인정보 열람, 정정, 삭제, 처리 정지를 요청할 수 있습니다. 브라우저에 저장된 정보는 이용자가 직접
          삭제할 수 있으며, 그 밖의 요청은 아래 연락처로 보내 주시면 지체 없이 처리합니다.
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
