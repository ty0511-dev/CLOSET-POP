"use client";
// 옷장 분석 — 90일 넘게 안 입은 옷과 '예상 판매 금액'(회원이 직접 정하는 희망 가격), 중고마켓 판매 연결
// 서비스가 가격을 확정하지 않는다. AI 추정은 참고용으로만 보여 주고, 저장되는 값은 회원이 정한 가격뿐이다.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Sparkles, Store } from "lucide-react";
import { fetchResalePrices, setResalePrice } from "@/lib/closet";
import type { Cloth } from "@/lib/closet-meta";
import { won } from "@/lib/market-meta";
import { IDLE_DAYS, idleClothes, type IdleItem } from "@/lib/report";
import { toast } from "@/lib/toast";
import type { WearLog } from "@/lib/wear";
import { Button } from "@/components/ui";
import { ClothImage } from "./ClothBits";

const md = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

export function IdleSellCard({ clothes, logs, aiReady }: { clothes: Cloth[]; logs: WearLog[]; aiReady: boolean }) {
  const items = useMemo(() => idleClothes(clothes, logs), [clothes, logs]);
  const [all, setAll] = useState(false);
  // 희망 판매 가격 (DB 설정 전이면 null → 가격 칸을 숨긴다)
  const [prices, setPrices] = useState<Map<string, number | null> | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    fetchResalePrices().then((m) => alive && setPrices(m));
    return () => {
      alive = false;
    };
  }, []);

  const shown = all ? items : items.slice(0, 4);
  const priced = prices ? items.filter((i) => typeof prices.get(i.cloth.id) === "number") : [];
  const total = priced.reduce((a, i) => a + (prices?.get(i.cloth.id) ?? 0), 0);

  return (
    <section className="mt-6 rounded-3xl p-6 ring-2 ring-ink md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 font-display text-xs font-bold tracking-[0.2em]"><Store size={14} /> WEAR IT OR SELL IT</p>
          <h2 className="mt-1 text-xl font-bold">
            {items.length ? <>{IDLE_DAYS}일 넘게 안 입은 옷이 <span className="underline decoration-2 underline-offset-4">{items.length}벌</span> 있어요</> : "정리할 옷이 없어요"}
          </h2>
          <p className="mt-1 text-sm text-sub">
            {items.length
              ? "다시 입어 볼 게 아니라면 예상 판매 금액을 정해 보고, 옷장 사진 그대로 중고마켓에 올려 보세요. 팔리면 옷장과 코디 추천에서 알아서 빠져요."
              : `마지막으로 입은 지(안 입었다면 등록한 지) ${IDLE_DAYS}일이 지난 옷이 생기면 여기에 알려 드려요.`}
          </p>
        </div>
        {items.length > 0 && prices && (
          <div className="rounded-2xl bg-mist px-4 py-3 text-right">
            <p className="text-xs text-sub">예상 판매 금액 합계</p>
            <p className="font-display text-2xl font-bold">{priced.length ? won(total) : "—"}</p>
            <p className="text-[11px] text-sub">{priced.length ? `가격을 정한 ${priced.length}벌 기준` : "옷마다 희망 가격을 정해 보세요"}</p>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <>
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {shown.map((i) => (
              <IdleRow
                key={i.cloth.id}
                item={i}
                aiReady={aiReady}
                price={prices ? prices.get(i.cloth.id) ?? null : null}
                priceReady={!!prices}
                onSaved={(v) => setPrices((m) => (m ? new Map(m).set(i.cloth.id, v) : m))}
              />
            ))}
          </ul>
          {items.length > 4 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 text-sm font-bold underline-offset-4 hover:underline">
              {all ? "접기" : `${items.length - 4}벌 더 보기`}
            </button>
          )}
          {prices && <p className="mt-3 text-xs text-mute">예상 판매 금액은 회원이 직접 정한 희망 가격이에요. ‘AI 추정’은 참고용이며 실제 판매가와 다를 수 있어요.</p>}
        </>
      )}
    </section>
  );
}

/** 미착용 옷 한 줄 — 미착용 기간, 예상 판매 금액(직접 입력 / AI 추정 참고), 판매 연결 */
function IdleRow({ item: i, price, priceReady, aiReady, onSaved }: { item: IdleItem; price: number | null; priceReady: boolean; aiReady: boolean; onSaved: (v: number | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"save" | "ai" | null>(null);
  const [ai, setAi] = useState<{ low: number; high: number } | null>(null);

  const save = async (v: number | null) => {
    setBusy("save");
    const r = await setResalePrice(i.cloth.id, v);
    setBusy(null);
    if (!r.ok) return toast(r.error, "error");
    onSaved(v);
    setEditing(false);
    setAi(null);
    toast(v === null ? "예상 판매 금액을 지웠어요" : "예상 판매 금액을 저장했어요");
  };

  const askAi = async () => {
    setBusy("ai");
    const res = await fetch("/api/market/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ clothId: i.cloth.id }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setBusy(null);
    if (!res?.ok) return toast(j.error ?? "AI 추정에 실패했어요. 잠시 후 다시 시도해 주세요.", "error");
    setAi({ low: j.priceLow, high: j.priceHigh });
    // 추정값을 입력칸에 넣어 두기만 한다 — 저장은 회원이 확인하고 직접 누른다
    setText(String(j.price));
    setEditing(true);
  };

  const sellHref = `/market/new?cloth=${i.cloth.id}${price !== null ? `&price=${price}` : ""}`;

  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-mist p-4">
      <Link href={`/closet/${i.cloth.id}`} className="flex items-center gap-3">
        <ClothImage path={i.cloth.image_path} alt={i.cloth.name} className="w-16 shrink-0 rounded-xl" />
        <span className="min-w-0">
          <span className="block truncate font-bold">{i.cloth.name}</span>
          <span className="mt-0.5 block text-xs text-sub">
            <b className="text-ink">{i.idle}일 동안 미착용</b> · {i.last ? `마지막 착용 ${md(i.last)}` : "등록 후 한 번도 안 입음"}
          </span>
        </span>
      </Link>

      {priceReady && (
        <div className="rounded-xl bg-white px-3 py-2.5 text-sm">
          {!editing ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <span className="text-xs text-sub">예상 판매 금액 </span>
                {price !== null ? <b>{won(price)}</b> : <span className="text-sub">아직 정하지 않았어요</span>}
                {price !== null && <span className="ml-1 text-[10px] text-mute">(내가 정한 가격)</span>}
              </span>
              <span className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setText(price !== null ? String(price) : "");
                    setEditing(true);
                  }}
                  className="rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-line hover:ring-ink"
                >
                  {price !== null ? "수정" : "가격 정하기"}
                </button>
                {aiReady && (
                  <button type="button" disabled={busy === "ai"} onClick={askAi} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-line hover:ring-ink disabled:opacity-50">
                    <Sparkles size={12} /> {busy === "ai" ? "추정 중…" : "AI 추정 보기"}
                  </button>
                )}
              </span>
            </div>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                save(text.trim() === "" ? null : Number(text));
              }}
            >
              {ai && (
                <p className="text-xs text-sub">
                  <span className="mr-1 rounded-full bg-mist px-1.5 py-0.5 text-[10px] font-bold">AI 추정</span>
                  {won(ai.low)} ~ {won(ai.high)} · 참고용이라 실제 판매가와 다를 수 있어요
                </p>
              )}
              <div className="flex items-center gap-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
                  inputMode="numeric"
                  placeholder="희망 판매 가격 (원)"
                  aria-label={`${i.cloth.name} 희망 판매 가격`}
                  className="h-9 min-w-0 flex-1 rounded-full bg-mist px-3 text-sm outline-none focus:ring-2 focus:ring-ink"
                />
                <Button size="sm" type="submit" busy={busy === "save"}>저장</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    setAi(null);
                  }}
                >
                  취소
                </Button>
              </div>
              {text && <p className="text-[11px] text-sub">{won(Number(text))}{price !== null && " · 비워서 저장하면 지워져요"}</p>}
            </form>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Link href={sellHref} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-ink text-xs font-bold text-white hover:opacity-90">
          <Store size={13} /> 중고마켓에서 판매하기
        </Link>
        <Link href={`/stylist?item=${i.cloth.id}`} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-white text-xs font-bold ring-1 ring-line hover:ring-ink">
          <Sparkles size={13} /> 코디로 살리기
        </Link>
      </div>
    </li>
  );
}
