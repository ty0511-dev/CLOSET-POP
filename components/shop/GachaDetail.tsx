"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, Info, Minus, Plus } from "lucide-react";
import { Capsule } from "@/components/art/Capsule";
import { ProductArt } from "@/components/art/ProductArt";
import { brandById, CATEGORY_LABEL, productById } from "@/lib/catalog";
import { machineStatus, totalInitial, totalStock } from "@/lib/engine";
import { dateTime, krw } from "@/lib/format";
import { DRAW_COUNTS } from "@/lib/machines";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { Gacha, Grade } from "@/lib/types";
import { Countdown } from "./Countdown";
import { StockBar } from "./MachineCard";
import { WishButton } from "./WishButton";

const GRADE_ORDER: Grade[] = ["SECRET", "RARE", "NORMAL"];
const GRADE_STYLE: Record<string, string> = {
  SECRET: "bg-ink text-butter",
  RARE: "bg-butter text-ink",
  NORMAL: "bg-ivory text-ink/70",
};
const PAY_MESSAGE: Record<string, string> = {
  cancel: "결제를 취소했어요. 금액은 청구되지 않았어요.",
  fail: "결제가 완료되지 않았어요. 다시 시도해 주세요.",
  soldout: "그 사이 남은 수량이 부족해져 결제를 취소했어요.",
  error: "추첨을 처리하지 못해 결제를 취소했어요. 잠시 후 다시 시도해 주세요.",
};

export function GachaDetail({ m, payReady }: { m: Gacha; payReady: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const session = useSession();
  const { now } = useStore();
  const status = machineStatus(m, now);
  const left = totalStock(m);
  const total = totalInitial(m);
  const brand = brandById(m.brandId);
  const options = DRAW_COUNTS.filter((c) => c <= Math.max(1, left));
  const [count, setCount] = useState<number>(options[0]);
  const [busy, setBusy] = useState(false);
  const payMsg = PAY_MESSAGE[params.get("pay") ?? ""];

  const lineup = [...m.lineup].sort((a, b) => GRADE_ORDER.indexOf(a.grade) - GRADE_ORDER.indexOf(b.grade));
  const step = (dir: 1 | -1) => {
    const i = options.indexOf(count as (typeof DRAW_COUNTS)[number]) + dir;
    if (options[i]) setCount(options[i]);
  };

  const pay = async () => {
    if (session.status === "loading") return;
    if (!session.user) {
      toast("로그인 후 뽑을 수 있어요");
      return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    }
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

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-5 md:px-8 md:pt-8">
      <Link href="/gacha" className="inline-flex items-center gap-0.5 text-sm text-sub hover:text-ink">
        <ChevronLeft size={16} /> 가챠샵
      </Link>

      {payMsg && <p role="alert" className="mt-4 rounded-xl bg-butter-soft px-5 py-3.5 text-sm font-medium">{payMsg}</p>}

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        {/* 비주얼 */}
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

        {/* 정보 + 구매 */}
        <div>
          <p className="text-sm text-sub">
            {brand?.name} · {CATEGORY_LABEL[m.category]}
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold leading-snug tracking-tight md:text-[32px]">{m.name}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink/75">{m.description}</p>
          <p className="mt-5 text-2xl font-bold">
            {krw(m.price)} <span className="text-sm font-normal text-sub">/ 1회</span>
          </p>

          <div className="mt-6 rounded-[24px] bg-ivory p-5">
            {status === "upcoming" ? (
              <>
                <p className="text-sm font-bold">{dateTime(m.openAt)} 오픈</p>
                <div className="mt-3"><Countdown target={m.openAt} /></div>
              </>
            ) : (
              <StockBar m={m} />
            )}
          </div>

          {/* 구매 */}
          <section id="draw" aria-label="뽑기" className="mt-6 scroll-mt-24 rounded-[24px] p-5 ring-1 ring-line">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">뽑기 횟수</p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => step(-1)} aria-label="횟수 줄이기" disabled={status !== "open"} className="grid h-9 w-9 place-items-center rounded-full bg-ivory hover:bg-butter-soft disabled:opacity-40">
                  <Minus size={15} />
                </button>
                <span className="w-12 text-center font-display text-lg font-semibold">{count}회</span>
                <button type="button" onClick={() => step(1)} aria-label="횟수 늘리기" disabled={status !== "open"} className="grid h-9 w-9 place-items-center rounded-full bg-ivory hover:bg-butter-soft disabled:opacity-40">
                  <Plus size={15} />
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {DRAW_COUNTS.map((c) => (
                <button
                  key={c} type="button" onClick={() => setCount(c)} disabled={status !== "open" || c > left}
                  className={`h-10 rounded-full text-sm font-bold transition-colors disabled:opacity-35 ${count === c ? "bg-ink text-white" : "bg-ivory hover:bg-butter-soft"}`}
                >
                  {c}회
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm text-sub">결제 금액</span>
              <span className="text-xl font-bold">{krw(m.price * count)}</span>
            </div>
            <button
              type="button" onClick={pay} disabled={status !== "open" || !payReady || busy}
              className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[16px] font-bold text-[#191919] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-ivory disabled:text-sub"
            >
              {status === "upcoming" ? "오픈 전이에요" : status === "soldout" ? "품절되었어요" : !payReady ? "결제 준비 중" : busy ? "결제창 여는 중…" : "카카오페이 테스트 결제로 뽑기"}
            </button>
            <div className="mt-4 flex gap-2.5 rounded-2xl bg-butter-soft px-4 py-3.5 text-xs leading-relaxed text-ink/80">
              <Info size={15} className="mt-0.5 shrink-0" />
              <p>
                카카오페이 <b className="text-ink">테스트 결제</b>로 진행되어 <b className="text-ink">실제 금액이 청구되지 않아요.</b> 결과는 결제 승인 후 서버에서
                정해지며, 획득한 상품은 내 컬렉션에 보관되고 실물로 배송되지 않아요.
              </p>
            </div>
          </section>

          {/* 라인업 */}
          <section aria-labelledby="lineup" className="mt-10">
            <div className="flex items-end justify-between">
              <h2 id="lineup" className="text-lg font-bold">라인업 · 확률</h2>
              <p className="text-xs text-sub">남은 {left.toLocaleString()} / 전체 {total.toLocaleString()}</p>
            </div>
            <p className="mt-1 text-xs text-sub">확률은 남은 수량에 비례해 실시간으로 바뀌어요.</p>
            <ul className="mt-4 divide-y divide-line rounded-[22px] ring-1 ring-line">
              {lineup.map((l) => {
                const p = productById(l.productId);
                const prob = left ? (l.stock / left) * 100 : 0;
                return (
                  <li key={l.productId} className={`flex items-center gap-3.5 px-4 py-3 ${l.stock === 0 ? "opacity-45" : ""}`}>
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ivory">
                      {p && <ProductArt art={p.art} title={p.name} className="h-[78%] w-[78%]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className={`rounded-md px-1.5 py-0.5 font-display text-[10px] font-semibold ${GRADE_STYLE[l.grade] ?? "bg-ivory"}`}>{l.grade}</span>
                      <p className="mt-1 line-clamp-1 text-sm font-bold">{p?.name ?? l.productId}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-[15px] font-semibold tabular-nums">{prob.toFixed(prob && prob < 1 ? 2 : 1)}%</p>
                      <p className="text-[11px] text-sub tabular-nums">{l.stock} / {l.initialStock}개</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
