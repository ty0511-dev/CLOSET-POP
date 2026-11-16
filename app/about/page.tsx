import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { GachaMachine } from "@/components/art/GachaMachine";
import { ProductArt } from "@/components/art/ProductArt";
import { productById } from "@/lib/catalog";
import { OpenChatButton } from "@/components/support/OpenChatButton";
import {
  BrowserFrame, CollectionScreen, DetailScreen, DrawScreen, ExchangeConcept, PhoneFrame, ResultScreen, ShopScreen,
} from "./Screens";

const TITLE = "소개 — CAPSULE POP";
const DESCRIPTION =
  "작은 캡슐 속에 담긴 일상의 설렘. 오프라인 가챠의 두근거림을 온라인으로 옮긴 가챠 체험 플랫폼 CAPSULE POP의 기획 배경, 주요 서비스, 이용 흐름과 가치를 소개합니다.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/about", siteName: "CAPSULE POP", locale: "ko_KR", type: "website" },
};

function Art({ id, className }: { id: string; className?: string }) {
  const p = productById(id);
  return p ? <ProductArt art={p.art} title={p.name} className={className} /> : null;
}

/** 섹션 머리말: 번호 + 영문 라벨 */
function Label({ no, children, dark = false }: { no: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`flex items-center gap-3 font-display text-[13px] font-semibold tracking-[0.14em] ${dark ? "text-butter" : "text-butter-deep"}`}>
      <span>{no}</span>
      <span aria-hidden className={`h-px w-8 ${dark ? "bg-butter/60" : "bg-butter-deep/60"}`} />
      <span>{children}</span>
    </p>
  );
}

const wrap = "mx-auto max-w-[1200px] px-4 md:px-8";

const SERVICES = [
  {
    key: "GACHA",
    title: "취향에 맞는 시리즈를\n둘러보세요",
    body: "캐릭터, 동물, 미니어처, 피규어까지. 카테고리와 브랜드, 검색으로 마음에 드는 가챠 시리즈를 찾고, 상세 페이지에서 라인업과 등급, 남은 수량을 미리 확인할 수 있어요.",
    points: ["카테고리 · 브랜드 · 검색 · 정렬", "판매 중 · 오픈 예정 · 품절 상태 표시", "라인업과 등급별 확률 공개"],
  },
  {
    key: "DRAW",
    title: "횟수를 고르고,\n손잡이를 돌리세요",
    body: "1회부터 10회까지 원하는 만큼 고르고 카카오페이 테스트 결제를 마치면 바로 뽑기 화면으로 이동해요. 그다음은 화면 속 머신의 손잡이를 돌려 캡슐을 하나씩 열어 볼 차례예요.",
    points: ["1 · 3 · 5 · 10회 선택", "남은 수량에 따라 바뀌는 확률", "결제 1건당 추첨 1회, 새로고침해도 결과 유지"],
  },
  {
    key: "COLLECTION",
    title: "뽑은 굿즈는 모두\n나만의 컬렉션으로",
    body: "획득한 굿즈는 내 계정의 컬렉션에 등급, 획득 날짜와 함께 차곡차곡 쌓여요. 계정에 연결되어 있어서 다른 기기에서 로그인해도 그대로 볼 수 있고, 지난 뽑기 기록과 테스트 결제 내역도 함께 확인할 수 있어요.",
    points: ["계정에 연결된 디지털 컬렉션", "가챠 기록 · 구매 내역 함께 보기", "본인만 볼 수 있는 활동 기록"],
  },
  {
    key: "EXCHANGE",
    title: "중복 굿즈는 다른 팬과\n바꿀 수 있도록",
    body: "같은 굿즈가 여러 번 나왔을 때, 아직 갖지 못한 굿즈와 바꿀 수 있는 교환마켓을 기획하고 있어요. 교환할 굿즈로 글을 올리고, 다른 회원이 자신의 굿즈로 신청하면, 두 사람이 모두 확인했을 때만 교환이 완료되는 방식을 준비 중이에요.",
    points: ["현재는 이용할 수 없는 준비 중 기능", "양측 확인 후에만 교환 완료", "교환 진행 중인 굿즈는 잠금 처리"],
    soon: true,
  },
] as const;

const STEPS = [
  { title: "상품 탐색", body: "가챠샵에서 카테고리와 검색으로 시리즈를 찾아요." },
  { title: "선택 · 테스트 결제", body: "뽑기 횟수를 고르고 카카오페이 테스트 결제를 진행해요." },
  { title: "랜덤 뽑기", body: "결제가 끝나면 남아 있는 캡슐 중 하나가 무작위로 정해져요." },
  { title: "결과 확인", body: "손잡이를 돌리고 캡슐을 열어 결과를 하나씩 확인해요." },
  { title: "컬렉션 저장", body: "획득한 굿즈가 내 컬렉션에 자동으로 저장돼요." },
];

function StepVisual({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="grid grid-cols-2 gap-1.5 p-3">
        {["mellow-sandwich", "nyang-latte", "bakery-strawberry", "puddle-frog"].map((id) => (
          <span key={id} className="grid aspect-square place-items-center rounded-lg bg-ivory"><Art id={id} className="h-[72%] w-[72%]" /></span>
        ))}
      </div>
    );
  if (i === 1)
    return (
      <div className="flex h-full flex-col justify-center gap-2 p-3">
        <div className="grid grid-cols-4 gap-1">
          {[1, 3, 5, 10].map((c) => (
            <span key={c} className={`rounded-full py-1 text-center text-[10px] font-bold ${c === 3 ? "bg-ink text-white" : "bg-ivory"}`}>{c}</span>
          ))}
        </div>
        <span className="rounded-full bg-[#FEE500] py-2 text-center text-[10px] font-bold text-[#191919]">테스트 결제</span>
      </div>
    );
  if (i === 2) return <div className="grid h-full place-items-center bg-butter-soft p-3"><GachaMachine className="h-[88%]" /></div>;
  if (i === 3)
    return (
      <div className="relative grid h-full place-items-center bg-butter-soft">
        <Capsule open className="absolute left-1/2 top-[10%] h-[22%] -translate-x-1/2" />
        <Art id="mellow-basket" className="mt-6 h-[56%]" />
      </div>
    );
  return (
    <div className="flex h-full flex-col justify-end p-3">
      <div className="flex justify-around">
        {["mellow-golden", "mellow-basket", "moss-red"].map((id) => <Art key={id} id={id} className="-mb-1 h-9 w-9 sm:h-12 sm:w-12" />)}
      </div>
      <div className="h-2 rounded-full bg-ivory" />
    </div>
  );
}

const VALUES = [
  { key: "EXPECTATION", title: "열어 보기 전까지\n모르는 설렘", body: "어떤 캡슐이 나올지 모르는 몇 초. 그 짧은 기다림이 주는 두근거림을 가장 소중하게 생각해요." },
  { key: "DISCOVERY", title: "좋아하는 것을\n발견하는 즐거움", body: "작은 브랜드와 캐릭터를 둘러보다 보면, 몰랐던 내 취향을 만나게 돼요." },
  { key: "COLLECTING", title: "하나씩\n채워 가는 기쁨", body: "한 번에 다 갖는 것보다, 하나씩 모아 가는 과정이 더 오래 즐거우니까요." },
];

const INFO: { k: string; v: React.ReactNode }[] = [
  { k: "결제", v: <>모든 결제는 카카오페이 <b className="text-ink">테스트 결제</b>로 진행되며, 실제 금액이 청구되지 않아요.</> },
  { k: "상품", v: "뽑기로 획득한 상품은 내 계정에 연결된 디지털 컬렉션으로 저장돼요." },
  { k: "배송", v: <><b className="text-ink">실제 상품 판매와 배송은 제공하지 않아요.</b> CAPSULE POP은 가챠 경험을 체험하는 서비스예요.</> },
  { k: "브랜드", v: "등장하는 브랜드와 캐릭터는 CAPSULE POP이 직접 만든 가상의 IP예요." },
  {
    k: "개인정보",
    v: (
      <>
        회원가입에는 이메일, 닉네임, 비밀번호만 필요하며, 비밀번호는 암호화되어 저장돼요. 자세한 내용은{" "}
        <Link href="/privacy" className="font-medium text-ink underline underline-offset-2">개인정보처리방침</Link>에서 확인할 수 있어요.
      </>
    ),
  },
  {
    k: "이용 안내",
    v: (
      <>
        처음이라면 <Link href="/guide" className="font-medium text-ink underline underline-offset-2">이용 가이드</Link>와{" "}
        <Link href="/faq" className="font-medium text-ink underline underline-offset-2">자주 묻는 질문</Link>을, 이용 조건은{" "}
        <Link href="/terms" className="font-medium text-ink underline underline-offset-2">이용약관</Link>을 확인해 주세요.
      </>
    ),
  },
];

export default function AboutPage() {
  return (
    <div className="overflow-x-clip">
      {/* SECTION 01. MAIN INTRODUCTION */}
      <section aria-labelledby="about-hero" className={`${wrap} pt-10 md:pt-16`}>
        <p className="font-display text-[13px] font-semibold tracking-[0.14em] text-butter-deep">ABOUT CAPSULE POP</p>
        <h1 id="about-hero" className="mt-4 text-[40px] font-bold leading-[1.12] tracking-tight sm:text-[56px] lg:text-[76px]">
          작은 캡슐 하나에
          <br />
          오늘의 설렘을 담다.
        </h1>
        <div className="mt-6 grid gap-6 md:mt-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <p className="max-w-xl text-[16px] leading-relaxed text-ink/70 md:text-[18px]">
            CAPSULE POP은 오프라인 가챠의 두근거림을 웹으로 옮긴 온라인 가챠 체험 플랫폼이에요. 좋아하는 시리즈를 고르고, 손잡이를 돌리고, 나온 굿즈를 나만의
            컬렉션으로 모아 보세요.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/gacha" className="inline-flex h-12 items-center gap-1.5 rounded-full bg-butter px-6 text-[15px] font-bold hover:bg-butter-deep">
              가챠 둘러보기 <ArrowRight size={17} />
            </Link>
            <Link href="/guide" className="inline-flex h-12 items-center rounded-full bg-ivory px-6 text-[15px] font-medium hover:bg-butter-soft">
              이용 가이드
            </Link>
          </div>
        </div>

        <div className="relative mt-10 overflow-hidden rounded-[28px] bg-butter md:mt-14">
          <div className="relative mx-auto h-[300px] max-w-[980px] sm:h-[380px] md:h-[460px]" aria-hidden>
            <div className="absolute bottom-0 left-0 right-0 h-[16%] bg-butter-deep/50" />
            <GachaMachine className="absolute bottom-[8%] left-1/2 h-[82%] -translate-x-1/2" />
            <Art id="mellow-sandwich" className="absolute bottom-[10%] left-[4%] h-[30%] sm:left-[12%]" />
            <Art id="nyang-latte" className="absolute bottom-[10%] left-[22%] hidden h-[24%] sm:block" />
            <Art id="bakery-strawberry" className="absolute bottom-[10%] right-[22%] hidden h-[22%] sm:block" />
            <Art id="ghosty-boo" className="absolute bottom-[10%] right-[4%] h-[28%] sm:right-[12%]" />
            <Capsule className="absolute left-[8%] top-[14%] h-[13%] -rotate-12" tint="#FFFFFF" />
            <Capsule className="absolute right-[10%] top-[10%] h-[11%] rotate-12" tint="#FFF1C2" open />
            <Capsule className="absolute right-[30%] top-[28%] hidden h-[8%] sm:block" tint="#F4EDE1" />
          </div>
        </div>
      </section>

      {/* SECTION 02. ABOUT CAPSULE POP */}
      <section aria-labelledby="about-story" className={`${wrap} mt-24 md:mt-36`}>
        <Label no="01">ABOUT CAPSULE POP</Label>
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
          <div>
            <h2 id="about-story" className="text-[30px] font-bold leading-[1.25] tracking-tight md:text-[44px]">
              손잡이를 돌리던
              <br />그 순간을 온라인으로.
            </h2>
            <div className="mt-7 space-y-4 text-[15px] leading-[1.85] text-ink/75 md:text-[16px]">
              <p>
                가챠는 손잡이를 돌리면 무엇이 들었는지 모르는 캡슐이 굴러 나오는 작은 뽑기 기계예요. 원하는 굿즈가 나오기를 바라며 캡슐을 여는 순간의 긴장감, 좋아하는
                캐릭터를 하나씩 모아 가는 재미는 굿즈 수집의 가장 큰 즐거움이에요.
              </p>
              <p>
                하지만 마음에 드는 시리즈를 만나려면 매장을 직접 찾아가야 하고, 어떤 상품이 얼마나 남아 있는지 알기도 어려워요. CAPSULE POP은 이 경험을 온라인으로 옮겨,
                언제 어디서든 시리즈를 둘러보고 남은 수량과 확률을 확인한 뒤 뽑기를 즐길 수 있도록 기획했어요.
              </p>
              <p>캡슐이 굴러 나와 열리는 순간은 화면 속 머신으로 그대로 담았어요. 뽑은 굿즈는 내 계정의 컬렉션에 차곡차곡 쌓여요.</p>
            </div>
          </div>
          <div className="lg:pt-4">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[28px] bg-butter-soft" aria-hidden>
              <div className="absolute left-1/2 top-[46%] aspect-square w-[54%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
              <Capsule open className="absolute left-1/2 top-[8%] h-[20%] -translate-x-1/2" />
              <Art id="mellow-golden" className="absolute left-1/2 top-[30%] h-[38%] -translate-x-1/2" />
              <Capsule className="absolute bottom-[10%] left-[8%] h-[14%] -rotate-12" tint="#FFFFFF" />
              <Capsule className="absolute bottom-[14%] right-[10%] h-[11%] rotate-12" tint="#F4EDE1" />
              <Capsule className="absolute right-[16%] top-[12%] h-[9%]" tint="#FFF1C2" />
              <p className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[13px] font-semibold tracking-[0.14em] text-ink/50">
                THE MOMENT IT POPS
              </p>
            </div>
            <dl className="mt-8 grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                ["투명하게", "라인업 · 등급 · 남은 수량 공개"],
                ["공정하게", "남은 캡슐 중 무작위 추첨"],
                ["내 것으로", "계정에 쌓이는 컬렉션"],
              ].map(([k, v]) => (
                <div key={k} className="py-4 sm:px-4 sm:first:pl-0">
                  <dt className="text-[15px] font-bold">{k}</dt>
                  <dd className="mt-1 text-[13px] text-sub">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* SECTION 03. OUR SERVICE */}
      <section aria-labelledby="about-service" className="mt-24 bg-ivory py-20 md:mt-36 md:py-28">
        <div className={wrap}>
          <Label no="02">OUR SERVICE</Label>
          <h2 id="about-service" className="mt-6 text-[30px] font-bold leading-[1.25] tracking-tight md:text-[44px]">
            고르고, 뽑고, 모으는
            <br />
            CAPSULE POP의 네 가지 경험
          </h2>

          <div className="mt-16 space-y-20 md:mt-24 md:space-y-32">
            {SERVICES.map((s, i) => (
              <article key={s.key} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
                <div className={i % 2 ? "lg:order-2" : ""}>
                  <p className="flex items-center gap-2.5">
                    <span className="font-display text-[44px] font-semibold leading-none text-butter-deep md:text-[56px]">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-display text-sm font-semibold tracking-[0.14em]">{s.key}</span>
                    {"soon" in s && <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">준비 중</span>}
                  </p>
                  <h3 className="mt-5 whitespace-pre-line text-[26px] font-bold leading-[1.3] tracking-tight md:text-[34px]">{s.title}</h3>
                  <p className="mt-5 text-[15px] leading-[1.85] text-ink/75 md:text-[16px]">{s.body}</p>
                  <ul className="mt-6 divide-y divide-line border-y border-line">
                    {s.points.map((p) => (
                      <li key={p} className="py-3 text-[14px] font-medium">{p}</li>
                    ))}
                  </ul>
                </div>
                <div className={i % 2 ? "lg:order-1" : ""}>
                  {s.key === "GACHA" && (
                    <BrowserFrame path="/gacha?category=character"><ShopScreen /></BrowserFrame>
                  )}
                  {s.key === "DRAW" && (
                    <div className="relative sm:pb-16 sm:pl-14 lg:pl-16">
                      <BrowserFrame path="/gacha/mellow-picnic"><DetailScreen /></BrowserFrame>
                      <PhoneFrame className="absolute bottom-0 left-0 hidden w-[30%] max-w-[170px] sm:block">
                        <DrawScreen />
                      </PhoneFrame>
                    </div>
                  )}
                  {s.key === "COLLECTION" && (
                    <BrowserFrame path="/mypage?tab=collection"><CollectionScreen /></BrowserFrame>
                  )}
                  {s.key === "EXCHANGE" && <ExchangeConcept />}
                </div>
              </article>
            ))}
          </div>
          <p className="mt-12 text-xs text-sub">* 서비스 화면은 실제 화면 구성을 바탕으로 다시 그린 예시이며, 표시된 상품과 구성은 실제 재고와 다를 수 있어요.</p>
        </div>
      </section>

      {/* SECTION 04. HOW IT WORKS */}
      <section aria-labelledby="about-how" className={`${wrap} mt-24 md:mt-36`}>
        <Label no="03">HOW IT WORKS</Label>
        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <h2 id="about-how" className="text-[30px] font-bold leading-[1.25] tracking-tight md:text-[44px]">
            탐색부터 컬렉션까지,
            <br />
            다섯 걸음이면 충분해요.
          </h2>
          <Link href="/guide" className="inline-flex items-center gap-1 text-sm font-bold underline underline-offset-4 hover:text-butter-deep">
            자세한 이용 방법 보기 <ArrowRight size={15} />
          </Link>
        </div>
        <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
          <span aria-hidden className="absolute left-0 right-0 top-[19px] hidden h-px bg-line lg:block" />
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex items-center gap-4 sm:flex-col sm:items-stretch sm:gap-0">
              <span className="relative hidden h-10 w-10 place-items-center rounded-full bg-butter font-display text-[15px] font-semibold sm:grid">{i + 1}</span>
              <div className="aspect-[4/3] w-[128px] shrink-0 overflow-hidden rounded-2xl border border-line bg-white sm:mt-5 sm:w-auto">
                <StepVisual i={i} />
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[17px] font-bold sm:mt-4">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-butter font-display text-xs font-semibold sm:hidden">{i + 1}</span>
                  {s.title}
                </p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink/70">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* SECTION 05. OUR VALUE */}
      <section aria-labelledby="about-value" className="mt-24 bg-ink py-20 text-white md:mt-36 md:py-28">
        <div className={wrap}>
          <Label no="04" dark>OUR VALUE</Label>
          <h2 id="about-value" className="mt-6 text-[34px] font-bold leading-[1.2] tracking-tight md:text-[56px]">
            오늘도, 작은 캡슐
            <br />
            <span className="text-butter">하나만큼의 설렘을.</span>
          </h2>
          <div className="mt-16 grid gap-12 md:grid-cols-[minmax(0,1fr)_auto] md:gap-16">
            <ul className="grid gap-10 sm:grid-cols-3 sm:gap-8">
              {VALUES.map((v, i) => (
                <li key={v.key} className="border-t border-white/20 pt-6">
                  <p className="font-display text-xs font-semibold tracking-[0.14em] text-butter">0{i + 1} · {v.key}</p>
                  <p className="mt-4 whitespace-pre-line text-[22px] font-bold leading-[1.35] md:text-[24px]">{v.title}</p>
                  <p className="mt-3 text-[14px] leading-relaxed text-white/65">{v.body}</p>
                </li>
              ))}
            </ul>
            <div className="mx-auto hidden w-[220px] lg:block">
              <PhoneFrame onDark><ResultScreen /></PhoneFrame>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 06. SERVICE INFORMATION */}
      <section aria-labelledby="about-info" className={`${wrap} mt-24 md:mt-36`}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <Label no="05">SERVICE INFORMATION</Label>
            <h2 id="about-info" className="mt-6 text-[30px] font-bold leading-[1.25] tracking-tight md:text-[40px]">
              이용 전에
              <br />꼭 알아 두세요.
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/70">CAPSULE POP은 실제 상품을 판매하지 않는 체험형 서비스예요. 결제, 상품, 개인정보에 관한 기본 안내를 확인해 주세요.</p>
          </div>
          <dl className="divide-y divide-line border-y-2 border-ink">
            {INFO.map((r) => (
              <div key={r.k} className="grid gap-1.5 py-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-6">
                <dt className="text-[15px] font-bold">{r.k}</dt>
                <dd className="text-[15px] leading-relaxed text-ink/75">{r.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* SECTION 07. CONTACT */}
      <section aria-labelledby="about-contact" className={`${wrap} mt-24 md:mt-36`}>
        <div className="grid gap-8 rounded-[28px] bg-butter px-6 py-12 sm:px-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:px-14 md:py-16">
          <div className="min-w-0">
            <Label no="06">CONTACT</Label>
            <h2 id="about-contact" className="mt-6 text-[28px] font-bold leading-[1.25] tracking-tight md:text-[40px]">
              궁금한 점이 있다면
              <br />
              채팅으로 물어보세요.
            </h2>
            <p className="mt-5 text-[15px] leading-relaxed text-ink/75">뽑기 방법, 테스트 결제, 컬렉션, 회원 계정처럼 자주 묻는 질문에 바로 답해 드려요.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <OpenChatButton className="h-12 rounded-full bg-ink px-6 text-[15px] font-bold text-white hover:bg-ink/85" />
            <Link href="/faq" className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-medium hover:bg-butter-soft">
              자주 묻는 질문
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
