import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { ProductArt } from "@/components/art/ProductArt";

const TITLE = "자주 묻는 질문 — CAPSULE POP";
const DESCRIPTION =
  "CAPSULE POP 자주 묻는 질문. 서비스 소개, 회원가입과 비밀번호, 가챠 이용 방법과 확률, 컬렉션 확인, 카카오페이 테스트 결제와 배송 여부까지 서비스 이용 안내를 모았습니다.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/faq", type: "article" });

const link = "font-medium text-ink underline underline-offset-2";

type QA = { q: string; a: React.ReactNode };
const CATEGORIES: { id: string; label: string; eyebrow: string; items: QA[] }[] = [
  {
    id: "service",
    label: "서비스",
    eyebrow: "SERVICE",
    items: [
      {
        q: "CAPSULE POP은 어떤 서비스인가요?",
        a: (
          <>
            <p>
              CAPSULE POP은 온라인으로 가챠를 뽑고, 나온 굿즈를 모아 보는 웹 서비스예요. 가챠
              시리즈를 둘러보고, 카카오페이 테스트 결제로 뽑기를 진행할 수 있어요. 실제 상품은 판매하거나 배송하지 않아요.
            </p>
            <p>
              등장하는 브랜드와 캐릭터는 CAPSULE POP이 직접 만든 가상의 IP예요. 처음이라면{" "}
              <Link href="/guide" className={link}>이용 가이드</Link>를 먼저 읽어 보세요.
            </p>
          </>
        ),
      },
      {
        q: "실제 상품을 구매할 수 있나요?",
        a: (
          <p>
            아니요. CAPSULE POP은 실제 상품을 판매하지 않는 체험형 서비스예요. 뽑기로 획득한 상품은 내 계정에 연결된 디지털 기록으로만 보관되며, 상품의 가격과 결제
            금액도 체험을 위한 값이에요.
          </p>
        ),
      },
      {
        q: "실제 배송도 가능한가요?",
        a: <p>아니요. 실물 상품 배송은 제공하지 않아요. 획득한 상품은 마이페이지의 컬렉션에서 확인할 수 있어요.</p>,
      },
      {
        q: "교환마켓은 어떻게 이용하나요?",
        a: (
          <>
            <p>
              <Link href="/market" className={link}>교환마켓</Link>에서 ‘교환글 등록하기’를 누르고 내 컬렉션에서 교환할 굿즈를 고르면 글을 올릴 수 있어요. 다른 회원의 글에는 내 굿즈를
              골라 교환을 신청할 수 있어요.
            </p>
            <p>
              작성자가 신청을 수락하면 그 자리에서 교환이 완료되고, 굿즈가 서로의 컬렉션으로 옮겨져요. 교환글이나 신청에 쓰인 굿즈는 교환이 끝나거나 취소될 때까지
              다른 교환에 쓸 수 없어요. 교환 현황은 마이페이지의 ‘교환’ 탭에서 볼 수 있어요.
            </p>
          </>
        ),
      },
      {
        q: "쿠지는 어떻게 이용하나요?",
        a: (
          <>
            <p>
              <Link href="/kuji" className={link}>쿠지</Link>는 A상부터 E상까지 꽝 없이 경품이 정해져 있는 등급제 추첨이에요. 쿠지를 고른 뒤 추첨 횟수(1·3·5·10회)를 선택하고
              카카오페이 테스트 결제를 마치면, 서버에서 추첨한 결과를 티켓을 뜯는 화면으로 보여 드려요.
            </p>
            <p>
              확률은 ‘그 등급의 남은 수량 ÷ 전체 남은 수량’으로 계산돼 추첨할 때마다 바뀌어요. 마지막 티켓을 뽑은 분께는 라스트원상을 함께 드려요. 받은 경품과 이용 내역은 마이페이지의
              ‘쿠지’ 탭에서 볼 수 있어요. 데모 서비스라 실제 금액은 청구되지 않고, 실물 경품 배송이나 현금 교환은 제공하지 않아요.
            </p>
          </>
        ),
      },
      {
        q: "포인트, 쿠폰은 이용할 수 있나요?",
        a: (
          <p>
            아직은 이용할 수 없어요. 두 기능 모두 준비 중이며, 마이페이지의 쿠폰 관리·포인트 내역 메뉴도 ‘준비 중’으로 표시되어 있어요. 기능이 공개되면 이용 가이드와
            이 페이지에 함께 안내할게요.
          </p>
        ),
      },
    ],
  },
  {
    id: "member",
    label: "회원",
    eyebrow: "ACCOUNT",
    items: [
      {
        q: "회원가입 없이 이용할 수 있나요?",
        a: (
          <p>
            가챠샵의 시리즈 목록, 상세 정보, 라인업과 확률은 로그인하지 않아도 볼 수 있어요. 캡슐 뽑기, 구매 내역, 뽑기 기록, 컬렉션은 내 계정에 저장되는 기능이라
            회원가입과 로그인이 필요해요. 가입할 때는 이메일, 닉네임, 비밀번호만 입력하면 돼요.
          </p>
        ),
      },
      {
        q: "비밀번호를 잊어버렸어요.",
        a: (
          <>
            <p>
              로그인 화면의 <Link href="/forgot-password" className={link}>비밀번호 찾기</Link>에서 가입한 이메일을 입력해 주세요. 메일로 받은 재설정 링크를 누르면
              새 비밀번호(영문과 숫자를 포함한 8자 이상)를 정할 수 있어요.
            </p>
            <p>
              비밀번호는 암호화된 형태로만 저장되어 운영자도 원래 비밀번호를 알려 드릴 수 없어요. 링크가 만료되었다는 안내가 나오면 비밀번호 찾기를 처음부터 다시
              진행해 주세요.
            </p>
          </>
        ),
      },
      {
        q: "인증 메일이 오지 않아요.",
        a: (
          <p>
            스팸함이나 프로모션함을 먼저 확인해 주세요. 그래도 없다면 가입 완료 화면이나 로그인 화면의 ‘인증 메일 다시 보내기’를 이용할 수 있어요. 짧은 시간에 여러 번
            요청하면 잠시 후 다시 시도하라는 안내가 나올 수 있어요.
          </p>
        ),
      },
      {
        q: "회원 탈퇴는 어떻게 하나요?",
        a: (
          <p>
            마이페이지 → 회원정보 수정 화면의 ‘회원 탈퇴’에서 비밀번호를 다시 확인한 뒤 탈퇴할 수 있어요. 탈퇴하면 계정 정보와 구매 내역, 뽑기 기록, 컬렉션이 즉시
            삭제되며 복구할 수 없어요.
          </p>
        ),
      },
    ],
  },
  {
    id: "gacha",
    label: "가챠",
    eyebrow: "GACHA",
    items: [
      {
        q: "가챠는 어떻게 이용하나요?",
        a: (
          <>
            <p>
              가챠샵에서 판매 중인 시리즈를 골라 상세 페이지로 들어간 뒤, 뽑기 횟수(1·3·5·10회)를 선택하고 ‘카카오페이 테스트 결제로 뽑기’를 눌러 주세요. 테스트
              결제가 끝나면 뽑기 화면으로 바로 이동해요.
            </p>
            <p>
              뽑기 화면에서 손잡이를 돌리고 캡슐을 열어 결과를 하나씩 확인할 수 있어요. 자세한 순서는{" "}
              <Link href="/guide#draw" className={link}>이용 가이드의 캡슐 뽑기 이용 방법</Link>을 참고해 주세요.
            </p>
          </>
        ),
      },
      {
        q: "당첨 확률은 어디에서 확인하나요?",
        a: (
          <>
            <p>
              각 시리즈 상세 페이지의 <b className="text-ink">라인업</b>에서 상품별 확률(%)과 남은 수량 / 전체 수량을 확인할 수 있어요.
            </p>
            <p>
              확률은 고정 값이 아니라 <b className="text-ink">그 상품의 남은 수량 ÷ 시리즈 전체 남은 수량</b>으로 계산되기 때문에, 다른 회원이 뽑을 때마다 바뀌어요.
              화면의 수치는 페이지를 불러온 시점 기준이므로, 최신 수치는 새로고침해서 확인해 주세요.
            </p>
          </>
        ),
      },
      {
        q: "뽑기 결과는 어떻게 결정되나요?",
        a: (
          <>
            <p>
              테스트 결제가 끝나면, 실제 캡슐 머신처럼 남아 있는 캡슐 가운데 하나가 무작위로 정해져요. 남은 수량이 많은 상품일수록 나올 가능성이 높아요.
            </p>
            <p>
              여러 회를 한 번에 뽑으면 한 개씩 순서대로 추첨하고, 이미 뽑힌 캡슐은 다시 들어가지 않아요. 뽑기 화면의 애니메이션은 이미 정해진 결과를 보여 주는
              연출이라, 손잡이를 돌리는 타이밍은 결과에 영향을 주지 않아요.
            </p>
          </>
        ),
      },
      {
        q: "새로고침하면 다시 뽑히거나 결과가 바뀌나요?",
        a: (
          <p>
            아니요. 결제 1건에는 추첨이 한 번만 이루어지고, 같은 결제로 다시 들어오면 이미 저장된 결과를 그대로 보여 줘요. 뽑기 화면을 새로고침하거나 뒤로 갔다가
            돌아와도 결과는 바뀌지 않아요.
          </p>
        ),
      },
    ],
  },
  {
    id: "collection",
    label: "컬렉션",
    eyebrow: "COLLECTION",
    items: [
      {
        q: "획득한 상품은 어디에서 확인하나요?",
        a: (
          <>
            <p>
              <Link href="/mypage?tab=all" className={link}>마이페이지의 전체 탭</Link>에서 지금까지 뽑은 굿즈와 날짜를 볼 수 있어요.
              뽑기 결과 화면의 ‘내 컬렉션 보기’ 버튼이나 화면 아래쪽 탭의 ‘컬렉션’으로도 바로 이동할 수 있어요.
            </p>
            <p>가챠와 쿠지를 나눠 보고 싶으면 ‘가챠’, ‘쿠지’ 탭을 눌러 주세요.</p>
          </>
        ),
      },
      {
        q: "다른 기기에서도 내 컬렉션을 볼 수 있나요?",
        a: (
          <p>
            네. 구매 내역, 뽑기 기록, 컬렉션은 로그인한 계정에 저장되기 때문에, 다른 기기에서 같은 계정으로 로그인해도 그대로 보여요. 다만 상품 카드의
            하트(찜)와 오픈 알림 신청은 현재 사용 중인 브라우저에만 저장되어 다른 기기와 공유되지 않아요.
          </p>
        ),
      },
      {
        q: "내 컬렉션은 다른 사람에게도 보이나요?",
        a: <p>아니요. 구매 내역, 뽑기 기록, 컬렉션은 로그인한 본인만 조회할 수 있어요.</p>,
      },
    ],
  },
  {
    id: "payment",
    label: "결제",
    eyebrow: "PAYMENT",
    items: [
      {
        q: "카카오페이 결제는 실제로 이루어지나요?",
        a: (
          <>
            <p>
              아니요. CAPSULE POP의 결제는 카카오페이 <b className="text-ink">테스트 결제</b> 환경으로 연동되어 있어 실제 금액이 청구되지 않아요. 결제 과정을
              체험할 수 있도록 결제창과 승인 절차만 실제와 비슷하게 진행돼요.
            </p>
            <p>
              결제수단 정보는 카카오페이가 처리하고, CAPSULE POP은 주문 번호, 금액, 결제 상태만 저장해요. 테스트 결제로 완료된 주문은 마이페이지 구매 내역에 TEST로
              표시돼요.
            </p>
          </>
        ),
      },
      {
        q: "결제 후 상품을 받을 수 있나요?",
        a: (
          <p>
            실물 상품은 받을 수 없어요. 테스트 결제가 승인되면 뽑기 결과가 정해지고, 획득한 상품이 내 컬렉션에 디지털 기록으로 추가돼요.
          </p>
        ),
      },
      {
        q: "결제하는 사이 품절되면 어떻게 되나요?",
        a: (
          <p>
            결제를 진행하는 사이 다른 회원의 뽑기로 남은 수량이 선택한 횟수보다 적어지면, 추첨하지 않고 결제를 자동으로 취소해요. 상세 페이지로 돌아와 안내 문구가
            표시돼요.
          </p>
        ),
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-6 md:px-8 md:pt-10">
      {/* 머리말 */}
      <header className="relative overflow-hidden rounded-[32px] bg-ivory px-7 pb-9 pt-10 md:px-12 md:py-14">
        <div className="relative z-10 max-w-xl">
          <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">FAQ</p>
          <h1 className="mt-3 text-[30px] font-bold leading-tight tracking-tight md:text-[40px]">자주 묻는 질문</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
            CAPSULE POP을 이용하면서 많이 궁금해하시는 내용을 모았어요. 질문을 누르면 답변이 펼쳐져요.
          </p>
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-4 bottom-0 hidden h-full w-[40%] md:block">
          <div className="absolute bottom-[-20%] right-[8%] h-[90%] w-[90%] max-w-[300px] rounded-full bg-butter-soft" />
          <ProductArt art={{ kind: "bear", color: "#E9C9A4", accent: "#FFD76A" }} className="absolute bottom-[6%] right-[26%] h-[48%]" />
          <Capsule className="absolute bottom-[8%] right-[10%] h-[22%]" tint="#FFF1C2" open />
          <Capsule className="absolute right-[44%] top-[16%] h-[16%] -rotate-12" />
        </div>
      </header>

      {/* 카테고리 바로가기 */}
      <nav aria-label="질문 분류" className="no-scrollbar -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {CATEGORIES.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold ring-1 ring-line hover:bg-butter-soft hover:ring-butter-soft">
            {c.label}
            <span className="font-display text-xs font-medium text-sub">{c.items.length}</span>
          </a>
        ))}
      </nav>

      <div className="mt-10 space-y-14 md:mt-12">
        {CATEGORIES.map((c) => (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className="scroll-mt-24 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-10">
            <div className="mb-4 md:mb-0">
              <p className="font-display text-sm font-semibold tracking-wider text-butter-deep">{c.eyebrow}</p>
              <h2 id={`${c.id}-title`} className="mt-1 text-[22px] font-bold tracking-tight">{c.label}</h2>
            </div>
            <div className="divide-y divide-line border-y border-ink/80">
              {c.items.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-4 py-5 [&::-webkit-details-marker]:hidden">
                    <span aria-hidden className="font-display text-lg font-semibold text-butter-deep">Q</span>
                    <span className="flex-1 text-[15px] font-bold leading-snug md:text-base">{item.q}</span>
                    <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ivory transition-[transform,background-color] group-open:rotate-45 group-open:bg-butter">
                      <Plus size={16} />
                    </span>
                  </summary>
                  <div className="flex gap-4 pb-6">
                    <span aria-hidden className="font-display text-lg font-semibold text-sub">A</span>
                    <div className="min-w-0 flex-1 space-y-3 pr-2 text-[14.5px] leading-relaxed text-ink/75 md:pr-12">{item.a}</div>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* 추가 문의 */}
      <aside className="mt-16 flex flex-col items-start gap-5 rounded-[28px] bg-butter px-7 py-8 md:flex-row md:items-center md:justify-between md:px-10">
        <div>
          <p className="text-xl font-bold">원하는 답을 찾지 못했나요?</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/guide" className="inline-flex h-12 items-center gap-1.5 rounded-full bg-ink px-6 text-[15px] font-bold text-white hover:bg-ink/85">
            이용 가이드 <ArrowRight size={17} />
          </Link>
          <Link href="/contact" className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium hover:bg-butter-soft">
            문의하기
          </Link>
        </div>
      </aside>
    </div>
  );
}
