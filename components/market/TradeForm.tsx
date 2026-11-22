"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { productById } from "@/lib/catalog";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { createPost, fetchFreeItems, isTradeDemo, type FreeItem, type PostInput } from "@/lib/trade";
import { ProductTile, SafetyNotice, useSeriesOf } from "./TradeBits";

const input = "w-full rounded-2xl bg-white px-4 py-3 text-[15px] outline-none ring-1 ring-line placeholder:text-sub focus:ring-2 focus:ring-butter-deep";

/** 원하는 굿즈 고르기 (가챠 라인업에서 최대 5개) + 직접 쓰는 조건 */
export function WantPicker({ ids, onIds, text, onText }: { ids: string[]; onIds: (v: string[]) => void; text: string; onText: (v: string) => void }) {
  const { db } = useStore();
  const [q, setQ] = useState("");
  const options = useMemo(() => {
    const all = [...new Set(db.machines.filter((m) => m.type === "gacha").flatMap((m) => m.lineup.map((l) => l.productId)))];
    const w = q.trim().toLowerCase();
    return all.filter((id) => !w || (productById(id)?.name ?? "").toLowerCase().includes(w)).slice(0, 24);
  }, [db.machines, q]);
  const toggle = (id: string) => onIds(ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= 5 ? ids : [...ids, id]);

  return (
    <div className="space-y-3">
      {!!ids.length && (
        <ul className="flex flex-wrap gap-2">
          {ids.map((id) => (
            <li key={id} className="flex items-center gap-2 rounded-full bg-butter-soft py-1 pl-1 pr-2 text-[13px] font-bold">
              <ProductTile productId={id} className="h-8 w-8" ring={false} />
              {productById(id)?.name ?? id}
              <button type="button" onClick={() => toggle(id)} aria-label={`${productById(id)?.name} 빼기`} className="grid h-6 w-6 place-items-center rounded-full hover:bg-white">
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="relative block">
        <span className="sr-only">원하는 굿즈 검색</span>
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="원하는 굿즈 이름으로 찾기 (최대 5개)" className={`${input} pl-10`} />
      </label>
      <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {options.map((id) => {
          const on = ids.includes(id);
          return (
            <li key={id} className="shrink-0">
              <button type="button" onClick={() => toggle(id)} aria-pressed={on} className="relative flex w-[76px] flex-col items-center gap-1.5">
                <ProductTile productId={id} className={`h-[72px] w-[72px] ${on ? "!ring-2 !ring-butter-deep" : ""}`} />
                {on && <span className="absolute right-0 top-0 grid h-5 w-5 place-items-center rounded-full bg-butter-deep text-white"><Check size={12} strokeWidth={3} /></span>}
                <span className="line-clamp-1 w-full text-center text-[11px] font-medium">{productById(id)?.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <input value={text} onChange={(e) => onText(e.target.value.slice(0, 100))} placeholder="직접 쓰기 (예: 같은 시리즈 아무거나 좋아요)" className={input} />
    </div>
  );
}

export function TradeNew() {
  const router = useRouter();
  const session = useSession();
  const seriesOf = useSeriesOf();
  const userId = session.user?.id ?? null;
  const [items, setItems] = useState<FreeItem[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [form, setForm] = useState<PostInput>({ title: "", body: "", wantProductIds: [], wantText: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchFreeItems(userId).then((r) => alive && setItems(r));
    return () => {
      alive = false;
    };
  }, [userId]);

  // 같은 굿즈가 여러 개면(중복) 앞쪽에 보여 준다
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    (items ?? []).forEach((it) => (c[it.product_id] = (c[it.product_id] ?? 0) + 1));
    return c;
  }, [items]);
  const sorted = useMemo(() => [...(items ?? [])].sort((a, b) => (counts[b.product_id] ?? 0) - (counts[a.product_id] ?? 0)), [items, counts]);
  const pickedItem = items?.find((i) => i.id === picked);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedItem) return toast("교환할 굿즈를 먼저 골라 주세요");
    const title = form.title.trim() || `${productById(pickedItem.product_id)?.name ?? "굿즈"} 교환해요`;
    setBusy(true);
    const r = await createPost(pickedItem.id, { ...form, title });
    setBusy(false);
    if (!r.ok) return toast(r.error);
    toast("교환글을 올렸어요");
    router.push(`/market/${r.data}`);
  };

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
      <Link href="/market" className="inline-flex items-center gap-1 text-sm text-sub hover:text-ink">
        <ChevronLeft size={16} /> 교환마켓
      </Link>
      <h1 className="mt-3 text-[26px] font-bold tracking-tight">교환글 등록하기</h1>
      <p className="mt-1 text-sm text-sub">내 컬렉션에 있는 굿즈 중에서 교환할 굿즈를 골라 주세요.</p>
      <div className="mt-5">
        <SafetyNotice />
      </div>

      <form onSubmit={submit} className="mt-8 space-y-8">
        <section>
          <h2 className="text-[17px] font-bold">1. 교환할 굿즈</h2>
          {isTradeDemo ? (
            <p className="mt-3 rounded-2xl bg-ivory px-5 py-8 text-center text-sm text-sub">미리보기 화면에서는 내 컬렉션을 불러올 수 없어요.</p>
          ) : !items ? (
            <div className="mt-3 h-32 animate-pulse rounded-2xl bg-ivory" />
          ) : !items.length ? (
            <div className="mt-3 rounded-2xl bg-ivory px-5 py-10 text-center">
              <p className="font-bold">교환에 쓸 수 있는 굿즈가 없어요</p>
              <p className="mt-1 text-sm text-sub">가챠에서 뽑은 굿즈가 있어야 교환글을 올릴 수 있어요. 이미 다른 교환에 쓰이는 굿즈는 고를 수 없어요.</p>
              <Link href="/gacha" className="mt-4 inline-flex h-11 items-center rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">가챠 둘러보기</Link>
            </div>
          ) : (
            <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {sorted.map((it) => {
                const on = picked === it.id;
                return (
                  <li key={it.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(on ? null : it.id)}
                      aria-pressed={on}
                      className={`relative flex w-full flex-col items-center rounded-[22px] p-2 transition-colors ${on ? "bg-butter-soft ring-2 ring-butter-deep" : "bg-ivory hover:bg-butter-soft/60"}`}
                    >
                      <ProductTile productId={it.product_id} className="aspect-square h-auto w-full" ring={false} />
                      {(counts[it.product_id] ?? 0) > 1 && (
                        <span className="absolute left-3 top-3 rounded-full bg-[#FFD9CE] px-2 py-0.5 text-[10px] font-bold text-[#9A4A35]">중복 {counts[it.product_id]}</span>
                      )}
                      {on && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-butter-deep text-white"><Check size={14} strokeWidth={3} /></span>}
                      <span className="mt-1.5 line-clamp-1 text-[12px] font-bold">{productById(it.product_id)?.name ?? it.product_id}</span>
                      <span className="line-clamp-1 text-[10px] text-sub">{seriesOf(it.product_id, it.machine_id)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-[17px] font-bold">2. 원하는 굿즈</h2>
          <p className="mt-1 text-[13px] text-sub">원하는 굿즈를 고르거나 조건을 직접 써 주세요. 비워 두면 &lsquo;아무거나 좋아요&rsquo;로 보여요.</p>
          <div className="mt-3">
            <WantPicker
              ids={form.wantProductIds}
              onIds={(v) => setForm({ ...form, wantProductIds: v })}
              text={form.wantText}
              onText={(v) => setForm({ ...form, wantText: v })}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[17px] font-bold">3. 글 쓰기</h2>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-bold">제목</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value.slice(0, 60) })}
              placeholder={pickedItem ? `${productById(pickedItem.product_id)?.name ?? "굿즈"} 교환해요` : "예: 라떼 냥 → 낮잠 베어 구해요"}
              className={input}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-bold">교환 조건 · 설명 <span className="font-normal text-sub">(선택)</span></span>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value.slice(0, 1000) })}
              rows={5}
              placeholder="예: 중복으로 2개 나와서 교환해요. 같은 시리즈면 무엇이든 좋아요!"
              className={`${input} resize-none`}
            />
            <span className="mt-1 block text-right text-[11px] text-sub">{form.body.length} / 1000</span>
          </label>
        </section>

        <ul className="space-y-1.5 rounded-2xl bg-ivory px-5 py-4 text-[13px] text-ink/70">
          <li>· 글을 올리면 그 굿즈는 교환이 끝나거나 글을 내릴 때까지 다른 교환에 쓸 수 없어요.</li>
          <li>· 신청을 수락한 뒤 두 사람이 모두 &lsquo;최종 확인&rsquo;을 눌러야 굿즈가 서로 바뀌어요.</li>
        </ul>

        <button type="submit" disabled={busy || !pickedItem || isTradeDemo} className="h-14 w-full rounded-full bg-butter text-[16px] font-bold hover:bg-butter-deep disabled:opacity-40">
          {busy ? "올리는 중…" : "교환글 올리기"}
        </button>
      </form>
    </div>
  );
}
