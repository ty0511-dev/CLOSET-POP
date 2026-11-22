"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Crown, Info, Ticket } from "lucide-react";
import { useState } from "react";
import { ProductArt } from "@/components/art/ProductArt";
import { Countdown } from "@/components/shop/Countdown";
import { productById } from "@/lib/catalog";
import { dateTime, krw } from "@/lib/format";
import { GRADE_STYLE, KUJI_COUNTS, KUJI_STATUS_LABEL, kujiStatus, ticketsLeft, ticketsTotal, type KujiStatus } from "@/lib/kuji";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { Kuji } from "@/lib/types";
import { DemoNotice, GradeChip } from "./KujiBits";
import { TicketShape } from "./KujiList";

const PAY_MESSAGE: Record<string, string> = {
  cancel: "결제를 취소했어요. 금액은 청구되지 않았어요.",
  fail: "결제가 완료되지 않았어요. 다시 시도해 주세요.",
  soldout: "그 사이 남은 티켓이 부족해져 결제를 취소했어요.",
  closed: "그 사이 쿠지가 종료되어 결제를 취소했어요.",
  error: "추첨을 처리하지 못해 결제를 취소했어요. 잠시 후 다시 시도해 주세요.",
};

const pct = (n: number) => `${n.toFixed(n && n < 1 ? 2 : 1)}%`;

export function KujiDetail({ k, payReady }: { k: Kuji; payReady: boolean }) {
  const params = useSearchParams();
  const { now } = useStore();
  const status = kujiStatus(k, now);
  const left = ticketsLeft(k);
  const total = ticketsTotal(k);
  const payMsg = PAY_MESSAGE[params.get("pay") ?? ""];
  const prizes = [...k.lineup].sort((a, b) => a.grade.localeCompare(b.grade));
  const last = k.lastOne ? productById(k.lastOne.productId) : null;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-20 pt-5 md:px-8 md:pt-8">
      <Link href="/kuji" className="inline-flex items-center gap-0.5 text-sm text-sub hover:text-ink">
        <ChevronLeft size={16} /> 쿠지
      </Link>
      {payMsg && <p role="alert" className="mt-4 rounded-xl bg-butter-soft px-5 py-3.5 text-sm font-medium">{payMsg}</p>}

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
        {/* 대표 이미지 */}
        <div className="relative aspect-square overflow-hidden rounded-[32px] bg-butter-soft lg:sticky lg:top-24 lg:self-start">
          <span aria-hidden className="absolute inset-[10%] rounded-full bg-white/70" />
          <ProductArt art={k.cover} title={k.name} className={`absolute inset-[18%] h-[64%] w-[64%] ${status === "ended" ? "opacity-60 grayscale" : ""}`} />
          <TicketShape className="absolute bottom-[7%] left-[6%] h-[16%] w-auto -rotate-6" />
          <span className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold ${status === "open" ? "bg-butter text-ink" : status === "upcoming" ? "bg-ink text-white" : "bg-white text-sub"}`}>
            {KUJI_STATUS_LABEL[status]}
          </span>
        </div>

        <div>
          <p className="font-display text-sm font-semibold tracking-[0.2em] text-butter-deep">CAPSULE POP KUJI</p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight md:text-[32px]">{k.name}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink/75">{k.description}</p>

          <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-[22px] bg-ivory py-4 text-center">
            <div><dt className="text-[12px] text-sub">1회 추첨</dt><dd className="mt-1 font-bold">{krw(k.price)}</dd></div>
            <div><dt className="text-[12px] text-sub">전체 티켓</dt><dd className="mt-1 font-bold tabular-nums">{total.toLocaleString()}장</dd></div>
            <div><dt className="text-[12px] text-sub">남은 티켓</dt><dd className="mt-1 font-bold tabular-nums text-[#C2583F]">{left.toLocaleString()}장</dd></div>
          </dl>
          <p className="mt-3 text-[13px] text-sub">
            {`${dateTime(k.openAt)} 오픈`}
            {k.endsAt ? ` · ${dateTime(k.endsAt)} 종료` : " · 기한 없이 티켓이 모두 나갈 때까지"}
          </p>
          {status === "upcoming" && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-bold">오픈까지</p>
              <Countdown target={k.openAt} />
            </div>
          )}

          <div className="mt-6 rounded-[26px] p-5 ring-1 ring-line md:p-6">
            <DrawPanel k={k} status={status} left={left} payReady={payReady} />
          </div>
          <div className="mt-4">
            <DemoNotice />
          </div>
        </div>
      </div>

      {/* 경품 등급 안내 */}
      <section aria-labelledby="prizes" className="mt-14">
        <h2 id="prizes" className="text-xl font-bold md:text-2xl">경품 등급 안내</h2>
        <p className="mt-1 text-sm text-sub">꽝 없이 모든 티켓이 아래 경품 중 하나로 바뀌어요. 확률은 지금 남아 있는 수량으로 계산돼요.</p>
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {prizes.map((l, i) => {
            const p = productById(l.productId);
            const soldOut = l.stock === 0;
            const prob = left ? (l.stock / left) * 100 : 0;
            return (
              <motion.li
                key={l.productId}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                className={`relative flex gap-4 overflow-hidden rounded-[24px] bg-white p-4 ring-1 ${soldOut ? "ring-line" : GRADE_STYLE[l.grade]?.ring ?? "ring-line"}`}
              >
                <span className="relative grid h-24 w-24 shrink-0 place-items-center rounded-[18px] bg-ivory">
                  {p && <ProductArt art={p.art} title={p.name} className={`h-[78%] w-[78%] ${soldOut ? "opacity-40 grayscale" : ""}`} />}
                  {soldOut && <span className="absolute rotate-[-12deg] rounded-md bg-ink px-2 py-0.5 font-display text-[11px] font-bold tracking-wider text-white">SOLD OUT</span>}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <GradeChip grade={l.grade} />
                    <span className={`font-display text-lg font-bold tabular-nums ${soldOut ? "text-sub" : ""}`}>{pct(prob)}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 font-bold">{p?.name.replace(/^\[[^\]]+\]\s*/, "") ?? l.productId}</p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] text-sub">{p?.description}</p>
                  <p className="mt-1.5 text-[12px] tabular-nums text-ink/70">남은 수량 <b className={soldOut ? "text-sub" : "text-ink"}>{l.stock}</b> / 전체 {l.initialStock}</p>
                </div>
              </motion.li>
            );
          })}
        </ul>

        {k.lastOne && last && (
          <div className="mt-4 flex gap-4 rounded-[24px] bg-ink p-5 text-white">
            <span className="grid h-24 w-24 shrink-0 place-items-center rounded-[18px] bg-white/10">
              <ProductArt art={last.art} title={last.name} className={`h-[78%] w-[78%] ${k.lastOne.awarded ? "opacity-50 grayscale" : ""}`} />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-display text-sm font-bold text-butter"><Crown size={16} /> LAST ONE</p>
              <p className="mt-1 font-bold">{last.name.replace(/^\[[^\]]+\]\s*/, "")}</p>
              <p className="mt-0.5 text-[13px] text-white/70">{last.description}</p>
              <p className="mt-2 text-[12px] font-bold text-butter">{k.lastOne.awarded ? "이미 지급된 라스트원상이에요." : "마지막 티켓을 뽑은 분께 일반 경품과 함께 드려요."}</p>
            </div>
          </div>
        )}

        <div className="mt-8 rounded-[24px] bg-ivory p-5 text-[14px] leading-relaxed text-ink/75 md:p-6">
          <p className="flex items-center gap-1.5 font-bold text-ink"><Info size={16} /> 확률 안내</p>
          <p className="mt-2">
            각 등급의 확률은 <b className="text-ink">그 등급의 남은 수량 ÷ 전체 남은 수량 × 100</b>으로 계산돼요. 다른 회원이 추첨할 때마다 바뀌고, 이 화면은 페이지를 불러온 시점의
            수량 기준이에요. 추첨 결과는 결제가 승인된 뒤 서버에서 정해지며, 화면에서 결과를 바꿀 수 없어요.
          </p>
        </div>
      </section>
    </div>
  );
}

/** 추첨 횟수 · 동의 · 테스트 결제 — 결제 흐름은 가챠와 같다 (/api/pay/ready) */
function DrawPanel({ k, status, left, payReady }: { k: Kuji; status: KujiStatus; left: number; payReady: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useSession();
  const [count, setCount] = useState<number>(1);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const closed = status !== "open";
  const picked = count <= left ? count : KUJI_COUNTS.filter((c) => c <= left).at(-1) ?? 1;

  const pay = async () => {
    if (busy || session.status === "loading") return;
    if (!session.user) {
      toast("로그인 후 추첨할 수 있어요");
      return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    }
    if (!agree) return toast("주문 내용 확인 및 결제에 동의해 주세요", "error");
    setBusy(true);
    const res = await fetch("/api/pay/ready", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ machineId: k.id, count: picked }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { redirectUrl?: string; error?: string } | null;
    if (json?.redirectUrl) return window.location.assign(json.redirectUrl);
    setBusy(false);
    toast(json?.error ?? "결제를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
  };

  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-bold"><Ticket size={16} className="text-butter-deep" /> 추첨 횟수</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {KUJI_COUNTS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCount(c)}
            disabled={closed || c > left}
            aria-pressed={picked === c}
            className={`h-12 rounded-2xl text-[15px] font-bold transition-colors disabled:opacity-35 ${picked === c ? "bg-ink text-white" : "bg-ivory hover:bg-butter-soft"}`}
          >
            {c}회
          </button>
        ))}
      </div>
      {!closed && left < 10 && <p className="mt-2 text-[12px] text-sub">남은 티켓({left}장)보다 많은 횟수는 고를 수 없어요.</p>}
      <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-sm text-sub">결제 금액 <span className="text-xs">({krw(k.price)} × {picked}회)</span></span>
        <span className="text-xl font-bold">{krw(k.price * picked)}</span>
      </div>
      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} disabled={closed} className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-[#292B30]" />
        <span><b className="text-butter-deep">[필수]</b> 테스트 결제이며 실제 금액이 청구되지 않는다는 점, 추첨 결과가 나온 뒤에는 취소할 수 없다는 점을 확인했어요.</span>
      </label>
      <button
        type="button"
        onClick={pay}
        disabled={closed || !payReady || busy}
        className="mt-4 flex h-14 w-full items-center justify-center rounded-full bg-[#FEE500] text-[16px] font-bold text-[#191919] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-ivory disabled:text-sub"
      >
        {status === "upcoming" ? "오픈 전이에요" : status === "ended" ? "종료된 쿠지예요" : !payReady ? "결제 준비 중" : busy ? "결제창 여는 중…" : `${krw(k.price * picked)} 테스트 결제로 추첨하기`}
      </button>
    </div>
  );
}
