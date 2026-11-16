"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Box, ChevronDown, ChevronLeft, CreditCard, Info, X } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { ProductArt } from "@/components/art/ProductArt";
import { brandById, CATEGORY_LABEL, productById } from "@/lib/catalog";
import { machineStatus, totalInitial, totalStock } from "@/lib/engine";
import { dateTime, krw } from "@/lib/format";
import { DRAW_COUNTS } from "@/lib/machines";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { Gacha, Grade, MachineStatus } from "@/lib/types";
import { Countdown } from "./Countdown";
import { WishButton } from "./WishButton";

const GRADE_ORDER: Grade[] = ["SECRET", "RARE", "NORMAL"];
const GRADE_STYLE: Record<string, string> = {
  SECRET: "bg-ink text-butter",
  RARE: "bg-butter text-ink",
  NORMAL: "bg-white text-ink/70 ring-1 ring-line",
};
const PAY_MESSAGE: Record<string, string> = {
  cancel: "결제를 취소했어요. 금액은 청구되지 않았어요.",
  fail: "결제가 완료되지 않았어요. 다시 시도해 주세요.",
  soldout: "그 사이 남은 수량이 부족해져 결제를 취소했어요.",
  error: "추첨을 처리하지 못해 결제를 취소했어요. 잠시 후 다시 시도해 주세요.",
};

const pct = (n: number) => `${n.toFixed(n && n < 1 ? 2 : 1)}%`;

export function GachaDetail({ m, payReady }: { m: Gacha; payReady: boolean }) {
  const params = useSearchParams();
  const { now } = useStore();
  const status = machineStatus(m, now);
  const left = totalStock(m);
  const total = totalInitial(m);
  const brand = brandById(m.brandId);
  const [sheet, setSheet] = useState(false);
  const payMsg = PAY_MESSAGE[params.get("pay") ?? ""];
  const lineup = [...m.lineup].sort((a, b) => GRADE_ORDER.indexOf(a.grade) - GRADE_ORDER.indexOf(b.grade) || b.stock - a.stock);

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-32 pt-5 md:px-8 md:pt-8 lg:pb-0">
      <Link href="/gacha" className="inline-flex items-center gap-0.5 text-sm text-sub hover:text-ink">
        <ChevronLeft size={16} /> 가챠샵
      </Link>

      {payMsg && <p role="alert" className="mt-4 rounded-xl bg-butter-soft px-5 py-3.5 text-sm font-medium">{payMsg}</p>}

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        {/* 대표 이미지 */}
        <div className="relative aspect-square overflow-hidden rounded-[32px] bg-ivory lg:sticky lg:top-24 lg:self-start">
          <span aria-hidden className="absolute inset-[10%] rounded-full bg-white/70" />
          <ProductArt art={m.cover} title={m.name} className={`absolute inset-[18%] h-[64%] w-[64%] ${status === "soldout" ? "opacity-50 grayscale" : ""}`} />
          <Capsule className="absolute bottom-[8%] left-[7%] h-[17%]" />
          <Capsule className="absolute right-[8%] top-[9%] h-[12%] -rotate-12" tint="#FFF1C2" />
          <WishButton machineId={m.id} className="absolute right-4 top-4 h-11 w-11" />
          {status !== "open" && (
            <span className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold ${status === "upcoming" ? "bg-ink text-white" : "bg-white text-sub"}`}>
              {status === "upcoming" ? "오픈 예정" : "품절"}
            </span>
          )}
        </div>

        {/* 기본 정보 + (데스크톱) 구매 */}
        <div className="min-w-0">
          <p className="text-sm text-sub">
            {brand?.name} · {CATEGORY_LABEL[m.category]}
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold leading-snug tracking-tight md:text-[32px]">{m.name}</h1>
          <p className="mt-3 flex items-baseline gap-2">
            <span className="text-[26px] font-bold">{krw(m.price)}</span>
            <span className="text-sm text-sub">/ 1회</span>
            <span className={`ml-1 rounded-full px-2.5 py-1 text-xs font-bold ${left ? "bg-butter-soft text-ink" : "bg-ivory text-sub"}`}>
              {left ? `${left.toLocaleString()}개 남음` : "품절"}
            </span>
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/75">{m.description}</p>

          <ul className="mt-6 divide-y divide-line rounded-2xl bg-ivory text-sm">
            <li className="flex items-center gap-3 px-4 py-3.5">
              <CreditCard size={18} className="shrink-0 text-butter-deep" />
              <span>카카오페이 <b>테스트 결제</b> · 실제 금액이 청구되지 않아요</span>
            </li>
            <li className="flex items-center gap-3 px-4 py-3.5">
              <Box size={18} className="shrink-0 text-butter-deep" />
              <span>뽑은 상품은 <b>내 컬렉션</b>에 보관돼요 · 실물 배송 없음</span>
            </li>
          </ul>

          {status === "upcoming" && (
            <div className="mt-6 rounded-[24px] bg-butter-soft p-5">
              <p className="text-sm font-bold">{dateTime(m.openAt)} 오픈</p>
              <div className="mt-3"><Countdown target={m.openAt} /></div>
            </div>
          )}

          <section id="draw" aria-label="뽑기" className="mt-6 hidden scroll-mt-24 rounded-[24px] p-5 ring-1 ring-line lg:block">
            <PurchasePanel m={m} status={status} left={left} payReady={payReady} />
          </section>
        </div>
      </div>

      {/* 라인업 */}
      <section aria-labelledby="lineup" className="mt-14 md:mt-20">
        <div className="flex items-end justify-between gap-4 border-b-2 border-ink pb-3">
          <h2 id="lineup" className="text-xl font-bold md:text-2xl">라인업</h2>
          <p className="text-sm">
            <b className="font-display text-butter-deep">{left.toLocaleString()}개 남음</b>
            <span className="text-sub"> / 전체 {total.toLocaleString()}개</span>
          </p>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
          {lineup.map((l) => {
            const p = productById(l.productId);
            const out = l.stock === 0;
            return (
              <li key={l.productId} className={`rounded-[22px] border border-line bg-white p-3 ${out ? "opacity-50" : ""}`}>
                <span className="relative grid aspect-square place-items-center rounded-2xl bg-ivory">
                  {p && <ProductArt art={p.art} title={p.name} className={`h-[70%] w-[70%] ${out ? "grayscale" : ""}`} />}
                  <span className={`absolute left-2 top-2 rounded-md px-1.5 py-0.5 font-display text-[10px] font-semibold ${GRADE_STYLE[l.grade] ?? "bg-white"}`}>{l.grade}</span>
                  {out && <span className="absolute bottom-2 right-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">소진</span>}
                </span>
                <p className="mt-2.5 line-clamp-1 text-[14px] font-bold">{p?.name ?? l.productId}</p>
                <p className="mt-0.5 flex items-center justify-between text-xs">
                  <span className="font-display font-semibold tabular-nums">{pct(left ? (l.stock / left) * 100 : 0)}</span>
                  <span className="tabular-nums text-sub">{l.stock} / {l.initialStock}개</span>
                </p>
              </li>
            );
          })}
        </ul>
        <ul className="mt-4 space-y-1 text-[13px] text-sub">
          <li>· 다른 회원의 결제가 진행 중이면 화면의 수량과 실제 남은 수량이 조금 다를 수 있어요.</li>
          <li>· SECRET 상품은 수량이 적어서, 다른 회원이 먼저 뽑으면 더 이상 남아 있지 않을 수 있어요.</li>
        </ul>
      </section>

      {/* 확률 안내 */}
      <section aria-labelledby="odds" className="mt-14 md:mt-20">
        <h2 id="odds" className="border-b-2 border-ink pb-3 text-xl font-bold md:text-2xl">확률 안내</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
          지금 남아 있는 캡슐 {left.toLocaleString()}개 가운데 하나가 무작위로 나와요. 각 상품의 확률은 <b className="text-ink">그 상품의 남은 수량 ÷ 전체 남은 수량</b>
          이에요. 여러 회를 한 번에 뽑으면 한 개씩 순서대로 뽑히고, 뽑힌 캡슐은 다시 들어가지 않아요.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-sub">
                <th className="py-2.5 pr-3 font-medium">상품</th>
                <th className="hidden py-2.5 pr-3 font-medium sm:table-cell">등급</th>
                <th className="py-2.5 pr-3 text-right font-medium">계산</th>
                <th className="py-2.5 text-right font-medium">확률</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lineup.map((l) => (
                <tr key={l.productId}>
                  <td className="py-2.5 pr-3 font-medium">{productById(l.productId)?.name ?? l.productId}</td>
                  <td className="hidden py-2.5 pr-3 font-display text-xs font-semibold sm:table-cell">{l.grade}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-sub">{l.stock} / {left}</td>
                  <td className="py-2.5 text-right font-display font-semibold tabular-nums">{pct(left ? (l.stock / left) * 100 : 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-sub">확률은 이 페이지를 불러온 시점의 남은 수량 기준이에요. 최신 수치는 새로고침해서 확인해 주세요.</p>
      </section>

      {/* 유의사항 */}
      <section aria-labelledby="notice" className="mt-14 md:mt-20">
        <h2 id="notice" className="border-b-2 border-ink pb-3 text-xl font-bold md:text-2xl">유의사항</h2>
        <div className="divide-y divide-line border-b border-line">
          {[
            {
              title: "결제 안내",
              items: [
                "결제는 카카오페이 테스트 결제로 진행되어 실제 금액이 청구되지 않아요.",
                "결제할 때 이 시리즈의 라인업 가운데 무작위로 상품이 정해져요.",
                "결제창에서 결제를 그만두면 뽑기 결과는 만들어지지 않아요.",
                "뽑기 결과가 나온 뒤에는 결제를 취소할 수 없어요.",
              ],
            },
            {
              title: "결과 확인 · 보관",
              items: [
                "결제가 끝나면 뽑기 화면으로 이동해 결과를 하나씩 확인할 수 있어요.",
                "뽑은 상품은 마이페이지의 컬렉션에 보관되고, 새로고침해도 결과는 바뀌지 않아요.",
                "결제하는 사이 남은 수량이 부족해지면 결제가 자동으로 취소돼요.",
              ],
            },
            {
              title: "상품 · 배송 안내",
              items: [
                "CAPSULE POP은 실제 상품을 판매하거나 배송하지 않는 체험형 서비스예요.",
                "등장하는 브랜드와 캐릭터는 CAPSULE POP이 직접 만든 가상의 IP예요.",
              ],
            },
          ].map((g, i) => (
            <details key={g.title} open={i === 0} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[15px] font-bold [&::-webkit-details-marker]:hidden">
                {g.title}
                <ChevronDown size={18} className="text-sub transition-transform group-open:rotate-180" />
              </summary>
              <ul className="space-y-1.5 pb-5 text-sm leading-relaxed text-ink/75">
                {g.items.map((t) => <li key={t} className="ml-4 list-disc">{t}</li>)}
              </ul>
            </details>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-sub">
          더 궁금한 점은 <Link href="/faq" className="underline underline-offset-2 hover:text-ink">자주 묻는 질문</Link>에서 확인할 수 있어요.
        </p>
      </section>

      {/* 모바일 하단 고정 바 */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <WishButton machineId={m.id} className="h-12 w-12 shrink-0 bg-ivory" />
          <button
            type="button" onClick={() => setSheet(true)} disabled={status !== "open"}
            className="h-12 flex-1 rounded-full bg-butter text-[16px] font-bold transition-colors hover:bg-butter-deep disabled:bg-ivory disabled:text-sub"
          >
            {status === "upcoming" ? "오픈 전이에요" : status === "soldout" ? "품절되었어요" : "뽑기 진행하기"}
          </button>
        </div>
      </div>

      {sheet && <PurchaseSheet onClose={() => setSheet(false)} m={m} status={status} left={left} payReady={payReady} />}
    </div>
  );
}

/** 모바일: 아래에서 올라오는 구매 시트 */
function PurchaseSheet({ onClose, ...props }: { onClose: () => void } & PanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="뽑기 횟수 선택">
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto h-1.5 w-12 rounded-full bg-line" />
        <div className="mt-4 flex items-center gap-3 border-b border-line pb-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ivory">
            <ProductArt art={props.m.cover} className="h-[78%] w-[78%]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold">{props.m.name}</p>
            <p className="text-sm text-sub">{krw(props.m.price)} / 1회</p>
          </div>
          <button type="button" onClick={onClose} aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-full hover:bg-ivory"><X size={18} /></button>
        </div>
        <div className="pt-4"><PurchasePanel {...props} /></div>
      </div>
    </div>
  );
}

type PanelProps = { m: Gacha; status: MachineStatus; left: number; payReady: boolean };

/** 뽑기 횟수 · 결제 동의 · 테스트 결제 (결제 시작 방식은 기존과 동일) */
function PurchasePanel({ m, status, left, payReady }: PanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useSession();
  const options = DRAW_COUNTS.filter((c) => c <= Math.max(1, left));
  const [count, setCount] = useState<number>(options[0]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);

  const pay = async () => {
    if (session.status === "loading") return;
    if (!session.user) {
      toast("로그인 후 뽑을 수 있어요");
      return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    }
    if (!agree) return toast("주문 내용 확인 및 결제에 동의해 주세요", "error");
    setBusy(true);
    const res = await fetch("/api/pay/ready", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ machineId: m.id, count }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { redirectUrl?: string; error?: string } | null;
    if (json?.redirectUrl) return window.location.assign(json.redirectUrl);
    setBusy(false);
    toast(json?.error ?? "결제를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
  };

  const closed = status !== "open";
  return (
    <div>
      <p className="text-sm font-bold">뽑기 횟수</p>
      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {DRAW_COUNTS.map((c) => (
          <button
            key={c} type="button" onClick={() => setCount(c)} disabled={closed || c > left} aria-pressed={count === c}
            className={`h-11 rounded-xl text-sm font-bold transition-colors disabled:opacity-35 ${count === c ? "bg-ink text-white" : "bg-ivory hover:bg-butter-soft"}`}
          >
            {c}회
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">결제 금액 <span className="text-xs">({krw(m.price)} × {count}회)</span></span>
        <span className="text-xl font-bold">{krw(m.price * count)}</span>
      </div>
      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} disabled={closed} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-[#292B30]" />
        <span>
          <b className="text-butter-deep">[필수]</b> 주문 내용을 확인했으며, 뽑기 결과가 나온 뒤에는 취소할 수 없다는 점에 동의해요.
        </span>
      </label>
      <button
        type="button" onClick={pay} disabled={closed || !payReady || busy}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[16px] font-bold text-[#191919] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-ivory disabled:text-sub"
      >
        {status === "upcoming" ? "오픈 전이에요" : status === "soldout" ? "품절되었어요" : !payReady ? "결제 준비 중" : busy ? "결제창 여는 중…" : `${krw(m.price * count)} 테스트 결제하기`}
      </button>
      <p className="mt-3 flex gap-2 text-xs leading-relaxed text-sub">
        <Info size={14} className="mt-0.5 shrink-0" />
        카카오페이 테스트 결제로 진행되어 실제 금액이 청구되지 않아요.
      </p>
    </div>
  );
}
