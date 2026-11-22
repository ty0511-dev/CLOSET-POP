import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { GachaMachine } from "@/components/art/GachaMachine";
import { Bullets, Callout, Steps } from "@/components/content/InfoBlocks";

const TITLE = "이용 가이드 — CAPSULE POP";
const DESCRIPTION =
  "CAPSULE POP 이용 방법을 처음부터 안내합니다. 회원가입, 가챠 둘러보기, 캡슐 뽑기, 뽑기 결과와 컬렉션 확인, 카카오페이 테스트 결제까지 가챠 체험 가이드를 확인하세요.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/guide", type: "article" });

const SECTIONS = [
  { id: "intro", label: "CAPSULE POP 소개" },
  { id: "account", label: "회원가입 및 로그인" },
  { id: "browse", label: "가챠 상품 둘러보기" },
  { id: "draw", label: "캡슐 뽑기 이용 방법" },
  { id: "result", label: "뽑기 결과 확인" },
  { id: "mypage", label: "마이페이지와 컬렉션" },
  { id: "payment", label: "테스트 결제 안내" },
  { id: "notice", label: "이용 시 유의사항" },
] as const;

function Section({ id, no, title, lead, children }: { id: string; no: number; title: string; lead: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-line pt-10 first:border-t-0 first:pt-0 md:pt-12">
      <p className="font-display text-sm font-semibold tracking-wider text-butter-deep">{String(no).padStart(2, "0")}</p>
      <h2 id={`${id}-title`} className="mt-1 text-[22px] font-bold tracking-tight md:text-[26px]">{title}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink/75 md:text-base">{lead}</p>
      <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-ink/80">{children}</div>
    </section>
  );
}

function SubTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="pt-2 text-[16px] font-bold text-ink">{children}</h3>;
}

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-6 md:px-8 md:pt-10">
      {/* 머리말 */}
      <header className="relative overflow-hidden rounded-[32px] bg-butter-soft">
        <div className="grid items-center md:grid-cols-[1.3fr_1fr]">
          <div className="relative z-10 px-7 pb-4 pt-10 md:py-14 md:pl-12">
            <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">USER GUIDE</p>
            <h1 className="mt-3 text-[30px] font-bold leading-tight tracking-tight md:text-[40px]">CAPSULE POP 이용 가이드</h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink/75">
              처음 오셨나요? 회원가입부터 캡슐 뽑기, 확률, 컬렉션 확인까지 CAPSULE POP을 이용하는 방법을 순서대로 안내해 드려요.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2 text-[13px] font-medium">
              {["카카오페이 테스트 결제 · 실제 청구 없음", "실물 배송 없는 디지털 컬렉션", "새로고침해도 결과 그대로"].map((t) => (
                <li key={t} className="rounded-full bg-white px-3.5 py-1.5">{t}</li>
              ))}
            </ul>
          </div>
          <div aria-hidden className="relative mx-auto h-[240px] w-full max-w-[340px] md:h-[340px]">
            <div className="absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70" />
            <GachaMachine className="absolute bottom-[6%] left-1/2 h-[84%] -translate-x-1/2" />
            <Capsule className="absolute bottom-[4%] left-[10%] h-[14%]" tint="#FFFFFF" />
            <Capsule className="absolute right-[10%] top-[12%] h-[11%] rotate-12" tint="#FFF1C2" open />
          </div>
        </div>
      </header>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:mt-14 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
        {/* 목차 */}
        <nav aria-label="가이드 목차" className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm font-bold">목차</p>
          <ol className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
            {SECTIONS.map((s, i) => (
              <li key={s.id} className="shrink-0">
                <a href={`#${s.id}`} className="flex items-center gap-2 whitespace-nowrap rounded-full bg-ivory px-3.5 py-2 text-[13px] font-medium text-ink/75 hover:bg-butter-soft hover:text-ink lg:rounded-xl lg:bg-transparent lg:px-3">
                  <span className="font-display text-xs text-butter-deep">{String(i + 1).padStart(2, "0")}</span>
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-[760px] space-y-12">
          <Section id="intro" no={1} title="CAPSULE POP 소개" lead="CAPSULE POP은 캐릭터 가챠를 온라인으로 뽑고, 획득한 굿즈를 내 계정의 컬렉션에 모을 수 있는 웹 서비스예요.">
            <Bullets
              items={[
                "캐릭터, 동물, 미니어처 등 여러 시리즈의 라인업과 상품별 남은 수량을 확인할 수 있어요.",
                "원하는 시리즈를 골라 카카오페이 테스트 결제로 뽑기를 진행하면, 뽑기 화면에서 캡슐을 하나씩 열어 볼 수 있어요.",
                "뽑은 상품은 내 계정에 연결된 디지털 컬렉션으로 보관되고, 마이페이지에서 언제든 다시 볼 수 있어요.",
              ]}
            />
            <Callout title="먼저 알아 두세요" tone="butter">
              CAPSULE POP은 <b>실제 상품을 판매하거나 배송하지 않는 체험형 서비스</b>예요. 결제는 테스트 환경에서만 이루어져 실제 금액이 청구되지 않아요.
              등장하는 브랜드와 캐릭터는 CAPSULE POP이 직접 만든 가상의 IP예요. 포인트와 쿠폰은 아직 준비 중인 기능이에요.
            </Callout>
          </Section>

          <Section id="account" no={2} title="회원가입 및 로그인" lead="가챠 목록과 상세 페이지는 로그인하지 않아도 자유롭게 둘러볼 수 있어요. 캡슐 뽑기, 뽑기 기록, 컬렉션은 내 계정에 저장되기 때문에 회원가입 후 이용할 수 있어요.">
            <SubTitle>회원가입 순서</SubTitle>
            <Steps
              items={[
                { title: "회원가입 화면 열기", body: "화면 오른쪽 위의 ‘로그인’을 누른 뒤, 아래의 회원가입 링크로 이동해요." },
                { title: "이메일과 닉네임 입력", body: "로그인에 쓸 이메일과 닉네임(2~12자, 한글·영문·숫자·_)을 입력하고 각각 ‘중복 확인’을 눌러 주세요." },
                { title: "비밀번호 설정", body: "영문과 숫자를 모두 포함해 8자 이상으로 정하고, 확인란에 한 번 더 입력해요." },
                { title: "약관 동의 후 가입", body: "이용약관과 개인정보 수집·이용(필수)에 동의해요. 마케팅 정보 수신은 선택이라 동의하지 않아도 가입할 수 있어요." },
              ]}
            />
            <p>
              가입 후 <b>인증 메일</b>이 발송된 경우에는 메일함에서 링크를 눌러 인증을 마쳐야 로그인할 수 있어요. 메일이 보이지 않으면 스팸함을 확인하거나, 가입 완료
              화면 또는 로그인 화면의 ‘인증 메일 다시 보내기’를 이용해 주세요.
            </p>
            <SubTitle>로그인과 로그아웃</SubTitle>
            <Bullets
              items={[
                "가입한 이메일과 비밀번호로 로그인해요. ‘로그인 상태 유지’를 끄고 로그인하면, 브라우저를 닫았다가 다시 열거나 새 창에서 접속할 때 다시 로그인해야 해요. 개인 기기에서만 켜 두는 것을 권장해요.",
                <>
                  비밀번호를 잊었다면 로그인 화면의 <b>비밀번호 찾기</b>에서 가입한 이메일을 입력해 주세요. 메일로 받은 재설정 링크를 누르면 새 비밀번호를 정할 수 있어요.
                </>,
                "로그아웃은 마이페이지 상단의 ‘로그아웃’ 버튼이나, 화면 오른쪽 위 계정 메뉴에서 할 수 있어요.",
              ]}
            />
            <Callout>
              비밀번호는 암호화되어 저장되기 때문에 운영자도 원래 비밀번호를 알 수 없어요. 그래서 비밀번호를 잊었을 때는 알려 드리는 대신 새로 설정하는 방식으로
              안내해요.
            </Callout>
          </Section>

          <Section id="browse" no={3} title="가챠 상품 둘러보기" lead="상단 메뉴의 ‘가챠’를 누르면 가챠샵에서 현재 준비된 모든 시리즈를 볼 수 있어요. 각 카드에는 브랜드, 1회 가격, 남은 수량이 함께 표시돼요.">
            <SubTitle>원하는 시리즈 찾기</SubTitle>
            <Bullets
              items={[
                "카테고리: 캐릭터, 애니/영화, 동물, 일상소품, 키링/액세서리, 미니어처, 피규어 중 하나를 골라 볼 수 있어요.",
                "검색: 화면 위 검색창에 시리즈 이름, 브랜드 이름, 상품 이름을 입력하면 관련 시리즈를 찾아 줘요.",
                "정렬: 인기순, 최신순, 낮은 가격순, 높은 가격순으로 바꿀 수 있어요. 목록은 판매 중 → 오픈 예정 → 품절 순서로 묶여서 보여요.",
              ]}
            />
            <SubTitle>시리즈의 세 가지 상태</SubTitle>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["판매 중", "지금 바로 뽑을 수 있는 시리즈예요."],
                ["오픈 예정", "오픈 일시와 남은 시간이 표시되고, 오픈 전에는 뽑을 수 없어요."],
                ["품절", "남은 수량이 0개가 되어 더 이상 뽑을 수 없어요."],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[18px] bg-ivory px-4 py-4">
                  <p className="text-[15px] font-bold text-ink">{k}</p>
                  <p className="mt-1 text-[14px] text-ink/70">{v}</p>
                </div>
              ))}
            </div>
            <p>
              시리즈를 누르면 상세 페이지로 이동해요. 상세 페이지에서는 시리즈 설명, 1회 가격, 전체 수량 대비 남은 수량, 그리고 <b>라인업</b>과 <b>확률 안내</b>를 확인할 수 있어요.
            </p>
            <Callout title="확률">
              확률은 남은 수량에 따라 바뀌기 때문에, 뽑기 전에 상세 페이지의 라인업과 확률 안내에서 확인해 주세요.
            </Callout>
            <Callout title="쿠지 이용 방법">
              상단 메뉴의 ‘쿠지’에서 진행 중인 쿠지를 고르고, 등급별 경품(A~E상)과 남은 수량 기준 확률을 확인한 뒤 추첨 횟수(1·3·5·10회)를 골라 테스트 결제로 추첨해요.
              결과는 티켓을 뜯어서 확인하고, 마지막 티켓을 뽑으면 라스트원상을 함께 받아요. 오픈 전이거나 종료된 쿠지, 티켓이 모두 나간 쿠지는 추첨할 수 없어요.
              실제 금액은 청구되지 않아요.
            </Callout>
          </Section>

          <Section id="draw" no={4} title="캡슐 뽑기 이용 방법" lead="뽑기는 상세 페이지에서 횟수를 고르고 테스트 결제를 마치면 진행돼요. 결제가 끝나면 곧바로 뽑기 화면으로 이동해요.">
            <Steps
              items={[
                { title: "시리즈 고르기", body: "가챠샵에서 판매 중인 시리즈를 골라 상세 페이지로 들어가요." },
                { title: "뽑기 횟수 선택", body: "1회, 3회, 5회, 10회 중에서 골라요. 남은 수량보다 많은 횟수는 선택할 수 없어요. 결제 금액은 ‘1회 가격 × 횟수’로 표시돼요." },
                { title: "테스트 결제 진행", body: "‘카카오페이 테스트 결제로 뽑기’ 버튼을 누르면 카카오페이 테스트 결제창이 열려요. 실제 금액은 청구되지 않아요." },
                { title: "뽑기 화면으로 이동", body: "결제가 끝나면 뽑기 화면으로 바로 이동해요. 이제 손잡이를 돌려 캡슐을 열어 보세요." },
              ]}
            />
            <Bullets
              items={[
                "로그인하지 않은 상태에서 뽑기 버튼을 누르면 로그인 화면으로 이동하고, 로그인 후 원래 보던 상품으로 돌아와요.",
                "결제창에서 취소하거나 결제가 완료되지 않으면 상세 페이지로 돌아오고, 뽑기 결과는 만들어지지 않아요.",
                "결제하는 사이 다른 회원의 뽑기로 남은 수량이 부족해지면, 결제가 자동으로 취소돼요.",
              ]}
            />
          </Section>

          <Section id="result" no={5} title="뽑기 결과 확인 방법" lead="결제가 끝나면 이번에 뽑은 캡슐의 결과가 바로 정해져요. 뽑기 화면에서는 손잡이를 돌리고 캡슐을 열면서 결과를 하나씩 확인해요.">
            <Steps
              items={[
                { title: "손잡이 돌리기", body: "머신의 손잡이를 잡고 한 바퀴 돌리면 캡슐이 배출구로 굴러 나와요. 손잡이를 톡 누르기만 해도 자동으로 돌아가요." },
                { title: "캡슐 열기", body: "나온 캡슐을 누르면 뚜껑이 열리면서 상품이 공개되고, 컬렉션 카드로 보여 줘요." },
                { title: "다음 캡슐", body: "여러 회를 뽑았다면 ‘다음 캡슐 뽑기’로 하나씩 열어 보거나, ‘건너뛰고 결과 보기’로 한 번에 확인할 수 있어요." },
                { title: "결과 모아 보기", body: "이번에 획득한 상품을 한 화면에 모아 보여 줘요. 여기서 ‘내 컬렉션 보기’나 ‘한 번 더 뽑기’로 이어갈 수 있어요." },
              ]}
            />
            <Bullets
              items={[
                "손잡이를 돌리는 타이밍이나 캡슐을 여는 순서는 결과에 영향을 주지 않아요.",
                "뽑기 화면에서 새로고침하거나 뒤로 갔다가 돌아와도 다시 추첨되거나 결과가 바뀌지 않아요. 결제 1건에는 추첨이 한 번만 이루어져요.",
                "뽑기 결과 화면은 결과를 받은 본인만 볼 수 있어요. 지난 결과는 마이페이지의 ‘전체’ 탭에서 다시 확인할 수 있어요.",
              ]}
            />
          </Section>

          <Section id="mypage" no={6} title="마이페이지와 컬렉션 이용 방법" lead="마이페이지에서는 내 프로필과 활동 기록을 한곳에서 볼 수 있어요. 기록은 로그인한 계정에 연결되어 있어서, 다른 기기에서 같은 계정으로 로그인해도 그대로 보여요.">
            <SubTitle>활동 기록 탭</SubTitle>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[14px]">
                <thead>
                  <tr className="border-b-2 border-ink/80 text-ink">
                    <th className="w-[110px] py-2.5 pr-4 font-bold">탭</th>
                    <th className="py-2.5 font-bold">보여 주는 내용</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-ink/75">
                  <tr><td className="py-3 pr-4 font-bold text-ink">전체</td><td className="py-3">지금까지 뽑은 굿즈를 최신순으로 한꺼번에 보여 줘요. 굿즈마다 시리즈, 뽑은 날짜, 1회 금액, 주문번호가 함께 나와요. 테스트 결제로 뽑은 굿즈에는 TEST 표시가 붙어요.</td></tr>
                  <tr><td className="py-3 pr-4 font-bold text-ink">가챠</td><td className="py-3">가챠에서 뽑은 굿즈만 모아 보여 줘요.</td></tr>
                  <tr><td className="py-3 pr-4 font-bold text-ink">쿠지</td><td className="py-3">쿠지 이용 내역(추첨한 쿠지 · 날짜 · 횟수 · 테스트 결제 금액 · 등급별 결과)과 쿠지에서 받은 경품을 보여 줘요.</td></tr>
                  <tr><td className="py-3 pr-4 font-bold text-ink">교환</td><td className="py-3">받은 교환 신청, 진행 중인 교환, 내가 쓴 교환글, 보낸 신청, 완료된 교환을 모아 보여 줘요.</td></tr>
                </tbody>
              </table>
            </div>
            <p>
              화면 아래쪽 탭의 ‘컬렉션’이나 뽑기 결과 화면의 ‘내 컬렉션 보기’를 누르면 마이페이지 목록으로 바로 이동해요. 활동 기록은 로그인한 본인만 볼 수 있어요.
            </p>
            <p>
              닉네임, 프로필 이미지, 비밀번호 변경과 회원 탈퇴는 <b>마이페이지 → 회원정보 수정</b>에서 할 수 있어요.
            </p>
            <Callout>마이페이지의 찜 목록, 쿠폰 관리, 포인트 내역 메뉴는 ‘준비 중’으로 표시되어 있으며 아직 이용할 수 없어요.</Callout>
          </Section>

          <Section id="payment" no={7} title="테스트 결제 안내" lead="CAPSULE POP의 결제는 카카오페이 테스트 결제 환경으로 연동되어 있어요. 결제 과정을 실제와 비슷하게 체험할 수 있지만, 돈이 오가지는 않아요.">
            <Callout title="실제 금액이 청구되지 않아요" tone="butter">
              화면에 표시되는 가격과 결제 금액은 체험을 위한 값이에요. 테스트 결제를 완료해도 실제로 돈이 빠져나가지 않고, 그래서 환불 대상이 되는 금액도 없어요.
            </Callout>
            <Bullets
              items={[
                "결제수단 정보는 카카오페이가 처리하며, CAPSULE POP은 주문 번호, 금액, 결제 상태만 저장해요.",
                "테스트 결제를 마쳐도 실물 상품을 받을 수는 없어요. 획득한 상품은 내 컬렉션에 디지털 기록으로만 보관돼요.",
                "결제창에서 취소하거나 승인되지 않은 주문은 뽑기 결과가 만들어지지 않아 마이페이지에 나오지 않아요.",
              ]}
            />
          </Section>

          <Section id="notice" no={8} title="서비스 이용 시 유의사항" lead="CAPSULE POP을 편하게 이용하실 수 있도록, 이용 전에 꼭 알아 두면 좋은 내용을 모았어요.">
            <Bullets
              items={[
                "CAPSULE POP은 실제 상품 판매와 배송을 제공하지 않는 체험형 서비스예요. 획득한 상품은 서비스 안에서만 보관되는 디지털 기록이에요.",
                "상품별 확률은 남은 수량에 따라 실시간으로 달라져요. 이전에 본 확률이 다음 뽑기에서도 그대로 유지되지는 않아요.",
                "상품 카드의 하트(찜)와 오픈 알림 신청은 지금 사용 중인 브라우저에만 저장돼요. 다른 기기와 공유되지 않고, 브라우저 데이터를 지우면 사라질 수 있어요.",
                "포인트와 쿠폰은 아직 제공하지 않는 기능이에요. 쿠지도 가챠처럼 테스트 결제로만 진행되며 실제 금액이 청구되지 않아요.",
                "회원 탈퇴 시 계정 정보와 뽑기·컬렉션 기록이 즉시 삭제되며 다시 복구할 수 없어요.",
                "자동화 프로그램 등으로 뽑기 기능을 악용하거나, 서비스 운영을 방해하는 행위는 이용약관에 따라 제한돼요.",
                "체험형 프로젝트로 운영되고 있어, 서비스를 개선하는 과정에서 기능과 화면이 바뀔 수 있어요.",
              ]}
            />
            <p>
              더 자세한 내용은{" "}
              <Link href="/terms" className="font-medium text-ink underline underline-offset-2">이용약관</Link>과{" "}
              <Link href="/privacy" className="font-medium text-ink underline underline-offset-2">개인정보처리방침</Link>에서 확인할 수 있어요. 궁금한 점이 남았다면{" "}
              <Link href="/faq" className="font-medium text-ink underline underline-offset-2">자주 묻는 질문</Link>을 먼저 살펴보거나{" "}
              <Link href="/contact" className="font-medium text-ink underline underline-offset-2">문의하기</Link>로 연락해 주세요.
            </p>
          </Section>

          {/* 마무리 */}
          <aside className="flex flex-col items-start gap-5 rounded-[28px] bg-ink px-7 py-8 text-white md:flex-row md:items-center md:justify-between md:px-10">
            <div>
              <p className="font-display text-sm font-semibold tracking-wider text-butter">READY TO POP?</p>
              <p className="mt-1.5 text-xl font-bold">이제 첫 캡슐을 뽑아 볼까요?</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/gacha" className="inline-flex h-12 items-center gap-1.5 rounded-full bg-butter px-6 text-[15px] font-bold text-ink hover:bg-butter-deep">
                가챠샵 둘러보기 <ArrowRight size={17} />
              </Link>
              <Link href="/faq" className="inline-flex h-12 items-center rounded-full bg-white/10 px-6 text-[15px] font-medium hover:bg-white/20">
                자주 묻는 질문
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
