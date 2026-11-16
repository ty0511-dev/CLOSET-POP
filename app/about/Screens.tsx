// 소개 페이지 전용 서비스 화면 목업.
// 실제 사이트에서 쓰는 일러스트 컴포넌트와 카탈로그 데이터(시리즈 이름·가격·라인업)로 화면 구성을 재현한다.
// 남은 수량·확률처럼 실시간으로 바뀌는 수치는 넣지 않는다.
import { ArrowLeftRight, Search } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { GachaMachine } from "@/components/art/GachaMachine";
import { ProductArt } from "@/components/art/ProductArt";
import { brandById, buildMachines, productById } from "@/lib/catalog";
import { krw } from "@/lib/format";
import type { Gacha } from "@/lib/types";

const GRADE_STYLE: Record<string, string> = {
  SECRET: "bg-ink text-butter",
  RARE: "bg-butter text-ink",
  NORMAL: "bg-ivory text-ink/70",
};

const gachas = buildMachines(Date.now()).filter((m): m is Gacha => m.type === "gacha");
const pick = (id: string) => gachas.find((m) => m.id === id) ?? gachas[0];

function Art({ id, className }: { id: string; className?: string }) {
  const p = productById(id);
  return p ? <ProductArt art={p.art} title={p.name} className={className} /> : null;
}

function Grade({ g }: { g: string }) {
  return <span className={`rounded px-1 py-px font-display text-[9px] font-semibold ${GRADE_STYLE[g] ?? "bg-ivory"}`}>{g}</span>;
}

/** 데스크톱 브라우저 틀 */
export function BrowserFrame({ path, children, className = "" }: { path: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-white ${className}`}>
      <div className="flex items-center gap-3 border-b border-line bg-ivory px-4 py-2.5">
        <span aria-hidden className="flex gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-ink/15" />
          <i className="h-2.5 w-2.5 rounded-full bg-ink/15" />
          <i className="h-2.5 w-2.5 rounded-full bg-ink/15" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-white px-3 py-1 text-[11px] text-sub">capsulepop.co.kr{path}</span>
      </div>
      {children}
    </div>
  );
}

/** 모바일 기기 틀 */
export function PhoneFrame({ children, className = "", onDark = false }: { children: React.ReactNode; className?: string; onDark?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[30px] border-[7px] bg-white ${onDark ? "border-white/90" : "border-ink"} ${className}`}>
      <div aria-hidden className="mx-auto mt-1.5 h-1.5 w-14 rounded-full bg-ink/15" />
      {children}
    </div>
  );
}

/** 가챠샵 목록 화면 */
export function ShopScreen() {
  const list = ["mellow-picnic", "nyang-cafe", "bakery-mini", "puddle-rain"].map(pick);
  return (
    <div className="p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-display text-[10px] font-semibold tracking-wide text-butter-deep">GACHA SHOP</p>
          <p className="text-base font-bold sm:text-lg">가챠샵</p>
        </div>
        <span className="hidden h-8 w-40 items-center justify-between rounded-full bg-ivory px-3 text-[10px] text-sub sm:flex">
          원하는 가챠를 검색해 보세요 <Search size={12} className="text-ink" />
        </span>
      </div>
      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-hidden text-[10px] font-medium">
        {["전체", "캐릭터", "동물", "미니어처", "피규어"].map((c, i) => (
          <span key={c} className={`shrink-0 rounded-full px-2.5 py-1 ${i === 0 ? "bg-butter font-bold" : "bg-ivory"}`}>{c}</span>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {list.map((m) => (
          <li key={m.id} className="min-w-0">
            <span className="grid aspect-square place-items-center rounded-xl bg-ivory">
              <ProductArt art={m.cover} title={m.name} className="h-[70%] w-[70%]" />
            </span>
            <p className="mt-1.5 truncate text-[9px] text-sub">{brandById(m.brandId)?.name}</p>
            <p className="truncate text-[11px] font-bold">{m.name}</p>
            <p className="text-[11px] font-bold">{krw(m.price)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 가챠 상세의 구매 영역 */
export function DetailScreen() {
  const m = pick("mellow-picnic");
  const lineup = [...m.lineup].reverse().slice(0, 3);
  return (
    <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] sm:gap-5 sm:p-6">
      <span className="relative grid aspect-square place-items-center rounded-xl bg-ivory">
        <ProductArt art={m.cover} title={m.name} className="h-[62%] w-[62%]" />
        <Capsule className="absolute bottom-[8%] left-[8%] h-[16%]" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] text-sub">{brandById(m.brandId)?.name}</p>
        <p className="text-[15px] font-bold leading-snug">{m.name}</p>
        <p className="mt-1 text-[13px] font-bold">
          {krw(m.price)} <span className="text-[10px] font-normal text-sub">/ 1회</span>
        </p>
        <div className="mt-3 grid grid-cols-4 gap-1">
          {[1, 3, 5, 10].map((c) => (
            <span key={c} className={`rounded-full py-1 text-center text-[10px] font-bold ${c === 3 ? "bg-ink text-white" : "bg-ivory"}`}>{c}회</span>
          ))}
        </div>
        <span className="mt-2.5 block truncate rounded-full bg-[#FEE500] px-2 py-2 text-center text-[10px] font-bold text-[#191919]">테스트 결제로 뽑기</span>
        <p className="mt-3 text-[10px] font-bold">라인업 · 확률</p>
        <ul className="mt-1 divide-y divide-line">
          {lineup.map((l) => (
            <li key={l.productId} className="flex items-center gap-2 py-1">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ivory"><Art id={l.productId} className="h-[80%] w-[80%]" /></span>
              <Grade g={l.grade} />
              <span className="truncate text-[10px] font-medium">{productById(l.productId)?.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** 뽑기 화면 (손잡이 돌리기) */
export function DrawScreen() {
  return (
    <div className="flex flex-col items-center bg-butter-soft px-4 pb-5 pt-4">
      <p className="font-display text-[10px] font-semibold tracking-wider text-ink/50">1 / 3</p>
      <p className="text-[11px] font-bold">멜로우베어 피크닉 시리즈</p>
      <GachaMachine className="mt-3 w-[78%]" />
      <span className="mt-3 w-full rounded-full bg-ink py-2 text-center text-[10px] font-bold text-white">손잡이 돌리기</span>
    </div>
  );
}

/** 뽑기 결과 (캡슐 열림) */
export function ResultScreen() {
  return (
    <div className="flex flex-col items-center bg-butter-soft px-4 pb-5 pt-6">
      <div className="relative grid aspect-square w-[78%] place-items-center rounded-full bg-white">
        <Capsule open className="absolute -top-3 left-1/2 h-[28%] -translate-x-1/2" />
        <Art id="mellow-golden" className="h-[62%] w-[62%]" />
      </div>
      <span className="mt-4"><Grade g="SECRET" /></span>
      <p className="mt-1 text-[12px] font-bold">{productById("mellow-golden")?.name}</p>
      <p className="text-[10px] font-bold text-butter-deep">시크릿 등급을 뽑았어요!</p>
      <span className="mt-3 w-full rounded-full bg-ink py-2 text-center text-[10px] font-bold text-white">다음 캡슐</span>
    </div>
  );
}

/** 마이페이지 컬렉션 탭 */
export function CollectionScreen() {
  const items: [string, string][] = [
    ["mellow-golden", "SECRET"], ["mellow-basket", "RARE"], ["mellow-sandwich", "NORMAL"], ["nyang-latte", "NORMAL"],
    ["bakery-strawberry", "NORMAL"], ["moss-red", "NORMAL"], ["ghosty-boo", "NORMAL"], ["puddle-frog", "NORMAL"],
  ];
  return (
    <div className="p-4 sm:p-6">
      <div className="flex gap-1.5 text-[10px] font-bold">
        {["구매 내역", "가챠 기록", "컬렉션", "교환 활동"].map((t) => (
          <span key={t} className={`shrink-0 rounded-full px-2.5 py-1 ${t === "컬렉션" ? "bg-ink text-white" : "bg-ivory text-ink/60"}`}>{t}</span>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-4 gap-2.5">
        {items.map(([id, g]) => (
          <li key={id} className="min-w-0">
            <span className="relative grid aspect-square place-items-center rounded-xl bg-ivory">
              <Art id={id} className="h-[70%] w-[70%]" />
            </span>
            <p className="mt-1 truncate text-[9px] font-bold sm:text-[10px]">{productById(id)?.name}</p>
            <Grade g={g} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 교환마켓 기획 콘셉트 (아직 구현되지 않은 기능) */
export function ExchangeConcept() {
  return (
    <div className="rounded-2xl border-2 border-dashed border-ink/15 bg-white px-5 py-8 sm:px-8 sm:py-10">
      <p className="text-center font-display text-[11px] font-semibold tracking-wider text-sub">CONCEPT · 기획 중인 기능</p>
      <div className="mt-6 flex items-center justify-center gap-3 sm:gap-6">
        {(["mellow-sandwich", "nyang-latte"] as const).map((id, i) => (
          <div key={id} className="contents">
            {i === 1 && (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-butter sm:h-12 sm:w-12">
                <ArrowLeftRight size={18} />
              </span>
            )}
            <div className="text-center">
              <span className="grid h-24 w-24 place-items-center rounded-full bg-ivory sm:h-32 sm:w-32">
                <Art id={id} className="h-[68%] w-[68%]" />
              </span>
              <p className="mt-2 text-[11px] font-bold">{i === 0 ? "내 중복 굿즈" : "상대의 굿즈"}</p>
            </div>
          </div>
        ))}
      </div>
      <ol className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-2 text-center text-[10px] font-medium text-ink/70">
        {["교환글 작성", "교환 신청", "양측 확인 후 완료"].map((s, i) => (
          <li key={s} className="rounded-full bg-ivory px-1 py-1.5"><b className="font-display text-butter-deep">{i + 1}</b> {s}</li>
        ))}
      </ol>
    </div>
  );
}
