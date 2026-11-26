"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, CloudRain, MapPin, Plus, RefreshCw, Sparkles, Trash2, X } from "lucide-react";
import { fetchClothes } from "@/lib/closet";
import { categoryLabel, type Cloth } from "@/lib/closet-meta";
import { addChecklist, addTripItems, deleteTrip, fetchChecklist, fetchTrip, generatePlan, refreshWeather, removeChecklist, removeTripItem, saveWeather, setPacked, toggleChecklist, type CheckItem } from "@/lib/travel";
import { prettyDate, type Trip } from "@/lib/travel-meta";
import { toast } from "@/lib/toast";
import type { DayWeather } from "@/lib/weather";
import { Banner, Button, Chip, Container, Empty, LinkButton, Spinner, inputClass } from "@/components/ui";
import { ClothImage } from "@/components/closet/ClothBits";
import { OutfitCard } from "@/components/stylist/OutfitCard";

type Item = { item_id: string; packed: boolean };

export function TripDetail({ id, aiReady }: { id: string; aiReady: boolean }) {
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [items, setItems] = useState<Item[]>([]);
  const [clothes, setClothes] = useState<Cloth[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [checks, setChecks] = useState<{ ready: boolean; items: CheckItem[] }>({ ready: true, items: [] });
  const byId = useMemo(() => new Map(clothes.map((c) => [c.id, c])), [clothes]);

  const load = () =>
    fetchTrip(id).then((r) => {
      if (!r.ok) return setError(r.error);
      setTrip(r.value?.trip ?? null);
      setItems(r.value?.items ?? []);
    });
  useEffect(() => {
    load();
    fetchClothes({ activeOnly: true }).then((r) => r.ok && setClothes(r.value));
    fetchChecklist(id).then((r) => r.ok && setChecks(r.value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) return <Container className="pt-10"><Banner tone="error">{error}</Banner></Container>;
  if (trip === undefined) return <Spinner />;
  if (trip === null) return <Empty title="여행을 찾을 수 없어요" action={<LinkButton href="/stylist/travel">여행 목록으로</LinkButton>} />;

  const days = trip.weather?.days ?? [];
  const reasonOf = new Map((trip.plan?.packing ?? []).map((p) => [p.id, p.reason]));
  const packedCount = items.filter((i) => i.packed).length;

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/stylist/travel" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> 여행 목록</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="font-display text-xs font-semibold tracking-[0.25em] text-sub">TRAVEL</p>
          <h1 className="mt-2 text-[28px] font-bold tracking-tight md:text-[34px]">{trip.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-sub">
            <span className="inline-flex items-center gap-1"><MapPin size={14} /> {trip.destination}</span>
            <span>{prettyDate(trip.start_date)} ~ {prettyDate(trip.end_date)} · {days.length}일</span>
            {trip.purpose && <span>{trip.purpose}</span>}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          busy={busy === "delete"}
          onClick={async () => {
            if (!confirm("이 여행을 삭제할까요? 옷장의 옷은 그대로 남아요.")) return;
            setBusy("delete");
            const r = await deleteTrip(trip.id);
            setBusy(null);
            if (!r.ok) return toast(r.error, "error");
            router.replace("/stylist/travel");
          }}
        >
          {busy !== "delete" && <Trash2 size={14} />} 삭제
        </Button>
      </div>

      {/* 날씨 */}
      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">여행지 날씨</h2>
          <Button
            variant="line"
            size="sm"
            busy={busy === "weather"}
            onClick={async () => {
              setBusy("weather");
              const r = await refreshWeather(trip);
              setBusy(null);
              if (!r.ok) return toast(r.error, "error");
              setTrip({ ...trip, weather: r.value });
              toast("최신 예보로 바꿨어요");
            }}
          >
            {busy !== "weather" && <RefreshCw size={14} />} 예보 새로고침
          </Button>
        </div>
        <ul className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-7 md:px-0">
          {days.map((d) => (
            <li key={d.date} className="w-28 shrink-0 rounded-2xl bg-mist p-3 text-center md:w-auto">
              <p className="text-xs font-bold">{prettyDate(d.date)}</p>
              {d.source === "none" ? (
                <p className="mt-3 text-xs text-mute">예보 전</p>
              ) : (
                <>
                  <p className="mt-2 text-sm">{d.label}</p>
                  <p className="mt-1 font-display text-[15px] font-bold">{Math.round(d.min!)}° / {Math.round(d.max!)}°</p>
                  {d.rain !== null && <p className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] text-sub"><CloudRain size={11} /> {d.rain}%</p>}
                  <p className={`mt-1.5 text-[10px] ${d.source === "manual" ? "font-bold" : "text-mute"}`}>{d.source === "manual" ? "직접 입력" : "Open-Meteo 예보"}</p>
                </>
              )}
            </li>
          ))}
        </ul>
        {days.some((d) => d.source === "none") && <ManualWeather trip={trip} onSaved={(w) => setTrip({ ...trip, weather: w })} />}
      </section>

      {/* AI 계획 */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">날짜별 코디</h2>
          {aiReady && (
            <Button
              size="sm"
              busy={busy === "ai"}
              disabled={clothes.length < 2}
              onClick={async () => {
                setBusy("ai");
                setAiError(null);
                const r = await generatePlan(trip.id);
                setBusy(null);
                if (!r.ok) return setAiError(r.error);
                setTrip({ ...trip, plan: r.value });
                await load();
                toast("여행 코디를 만들었어요");
              }}
            >
              {busy !== "ai" && <Sparkles size={14} />} {busy === "ai" ? "날씨와 옷장을 보는 중…" : trip.plan ? "다시 짜기" : "AI로 여행 코디 짜기"}
            </Button>
          )}
        </div>
        {!aiReady && <div className="mt-4"><Banner><b>AI 연결 필요</b> · AI 여행 코디는 운영자가 AI 키를 연결하면 켜져요. 아래 짐 체크리스트는 지금도 쓸 수 있어요.</Banner></div>}
        {clothes.length < 2 && <p className="mt-3 text-sm text-sub">옷장에 옷이 2벌 이상 있어야 코디를 짤 수 있어요. <Link href="/closet/new" className="font-bold text-ink underline">옷 등록하기</Link></p>}
        {aiError && <div className="mt-4"><Banner tone="error">{aiError}</Banner></div>}
        {trip.plan ? (
          <div className="mt-5 space-y-6">
            <div className="rounded-3xl bg-mist p-5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-sub"><Sparkles size={13} /> AI 요약</p>
              <p className="mt-2 text-[15px] leading-relaxed">{trip.plan.summary}</p>
              {trip.plan.extras.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="text-sub">옷 말고 챙길 것</span>
                  {trip.plan.extras.map((x) => <span key={x} className="rounded-full bg-white px-3 py-1 text-xs font-bold ring-1 ring-line">{x}</span>)}
                </div>
              )}
              {trip.plan.missing && <p className="mt-3 text-sm text-sub">아쉬운 점 · {trip.plan.missing}</p>}
            </div>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {trip.plan.days.map((d) => {
                const its = d.itemIds.flatMap((x) => (byId.get(x) ? [byId.get(x)!] : []));
                const w = days.find((x) => x.date === d.date);
                return (
                  <li key={d.date}>
                    <OutfitCard title={`${prettyDate(d.date)} · ${d.title}`} occasion={w && w.source !== "none" ? `${w.label} ${Math.round(w.min!)}°/${Math.round(w.max!)}°` : "예보 전"} note={d.note} items={its} ai linkItems />
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          aiReady && clothes.length >= 2 && <p className="mt-3 text-sm text-sub">버튼을 누르면 날씨와 옷장을 보고 날짜별 코디를 짜 드려요.</p>
        )}
      </section>

      {/* 짐 체크리스트 */}
      <Packing
        trip={trip}
        items={items}
        byId={byId}
        clothes={clothes}
        reasonOf={reasonOf}
        packedCount={packedCount}
        onChange={setItems}
        extraDone={checks.items.filter((c) => c.checked).length}
        extraTotal={checks.items.length}
      >
        <Checklist tripId={trip.id} state={checks} onChange={setChecks} suggestions={trip.plan?.extras ?? []} />
      </Packing>
    </Container>
  );
}

function ManualWeather({ trip, onSaved }: { trip: Trip; onSaved: (w: NonNullable<Trip["weather"]>) => void }) {
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [rainy, setRainy] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl p-4 ring-1 ring-line"
      onSubmit={async (e) => {
        e.preventDefault();
        const lo = Number(min), hi = Number(max);
        if (min === "" || max === "" || Number.isNaN(lo) || Number.isNaN(hi) || lo > hi || lo < -40 || hi > 50) return toast("최저·최고 기온을 올바르게 입력해 주세요", "error");
        setBusy(true);
        const days: DayWeather[] = (trip.weather?.days ?? []).map((d) =>
          d.source === "none" ? { ...d, min: lo, max: hi, rain: null, label: rainy ? "비 예상" : "예상", source: "manual" } : d,
        );
        const r = await saveWeather(trip.id, { fetchedAt: trip.weather?.fetchedAt ?? new Date().toISOString(), days });
        setBusy(false);
        if (!r.ok) return toast(r.error, "error");
        onSaved(r.value);
        toast("예상 날씨를 저장했어요");
      }}
    >
      <p className="w-full text-sm"><b>예보 전 날짜의 예상 날씨</b> <span className="text-sub">— 여행지 평년 기온을 참고해 직접 입력해 주세요. 화면에 &apos;직접 입력&apos;으로 표시돼요.</span></p>
      <label className="text-xs font-bold">최저 °C<input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d-]/g, ""))} className={`${inputClass} mt-1 h-10 w-24`} /></label>
      <label className="text-xs font-bold">최고 °C<input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d-]/g, ""))} className={`${inputClass} mt-1 h-10 w-24`} /></label>
      <Chip active={rainy} onClick={() => setRainy((v) => !v)} className="h-10">비 올 수도</Chip>
      <Button type="submit" size="sm" busy={busy} className="h-10">저장</Button>
    </form>
  );
}

function Packing({ trip, items, byId, clothes, reasonOf, packedCount, onChange, extraDone, extraTotal, children }: {
  trip: Trip;
  items: Item[];
  byId: Map<string, Cloth>;
  clothes: Cloth[];
  reasonOf: Map<string, string>;
  packedCount: number;
  onChange: (items: Item[]) => void;
  extraDone: number;
  extraTotal: number;
  children: React.ReactNode;
}) {
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const inList = new Set(items.map((i) => i.item_id));
  const listed = items.filter((i) => byId.has(i.item_id));
  const total = listed.length + extraTotal;
  const done = packedCount + extraDone;

  return (
    <section className="mt-10">
      <h2 className="font-bold">
        짐 체크리스트 <span className="ml-1 text-sm font-normal text-sub">{done}/{total} 챙김{total > 0 && done === total ? " · 다 챙겼어요!" : ""}</span>
      </h2>
      {total > 0 && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full bg-ink transition-[width]" style={{ width: `${(done / total) * 100}%` }} /></div>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[15px] font-bold">옷 <span className="ml-1 text-sm font-normal text-sub">{packedCount}/{listed.length}</span></h3>
        <Button variant="line" size="sm" onClick={() => { setPicking((v) => !v); setPicked([]); }}>{picking ? <X size={14} /> : <Plus size={14} />} {picking ? "닫기" : "옷장에서 추가"}</Button>
      </div>

      {picking && (
        <div className="mt-4 rounded-3xl p-4 ring-1 ring-ink">
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
            {clothes.filter((c) => !inList.has(c.id)).map((c) => {
              const on = picked.includes(c.id);
              return (
                <li key={c.id}>
                  <button type="button" aria-pressed={on} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))} className="relative block w-full text-left">
                    <ClothImage path={c.image_path} alt={c.name} className={`rounded-xl ${on ? "ring-[3px] ring-ink" : ""}`} />
                    {on && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-ink text-white"><Check size={12} /></span>}
                    <span className="mt-1 block truncate text-[11px]">{c.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {clothes.every((c) => inList.has(c.id)) && <p className="text-sm text-sub">옷장의 옷이 모두 목록에 있어요.</p>}
          <Button
            size="sm"
            className="mt-4"
            busy={busy}
            disabled={!picked.length}
            onClick={async () => {
              setBusy(true);
              const r = await addTripItems(trip.id, picked);
              setBusy(false);
              if (!r.ok) return toast(r.error, "error");
              onChange([...items, ...picked.map((item_id) => ({ item_id, packed: false }))]);
              setPicked([]);
              setPicking(false);
            }}
          >
            {picked.length}개 넣기
          </Button>
        </div>
      )}

      {listed.length === 0 ? (
        <p className="mt-4 text-sm text-sub">아직 챙길 옷이 없어요. AI 코디를 짜면 자동으로 채워지고, 옷장에서 직접 추가할 수도 있어요.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-3xl ring-1 ring-line">
          {listed.map((i) => {
            const c = byId.get(i.item_id)!;
            return (
              <li key={i.item_id} className="flex items-center gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label={`${c.name} 챙김`}
                  checked={i.packed}
                  onChange={async (e) => {
                    const packed = e.target.checked;
                    onChange(items.map((x) => (x.item_id === i.item_id ? { ...x, packed } : x)));
                    const r = await setPacked(trip.id, i.item_id, packed);
                    if (!r.ok) toast(r.error, "error");
                  }}
                  className="h-5 w-5 shrink-0 accent-black"
                />
                <ClothImage path={c.image_path} alt={c.name} className="w-12 shrink-0 rounded-lg" />
                <span className={`min-w-0 flex-1 ${i.packed ? "text-mute line-through" : ""}`}>
                  <span className="block truncate text-sm font-bold">{c.name} <span className="font-normal text-sub">· {categoryLabel(c.category)}</span></span>
                  {reasonOf.get(c.id) && <span className="block truncate text-xs text-sub">{reasonOf.get(c.id)}</span>}
                </span>
                <button
                  type="button"
                  aria-label={`${c.name} 빼기`}
                  onClick={async () => {
                    const r = await removeTripItem(trip.id, i.item_id);
                    if (!r.ok) return toast(r.error, "error");
                    onChange(items.filter((x) => x.item_id !== i.item_id));
                  }}
                  className="rounded-full p-1.5 text-sub hover:bg-mist hover:text-ink"
                >
                  <X size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {children}
    </section>
  );
}

const COMMON = ["여권", "신분증", "충전기", "보조배터리", "세면도구", "상비약", "우산", "선크림", "지갑", "이어폰"];

/** 옷 말고 챙길 물건 — 직접 적거나, AI 추천·자주 챙기는 물건을 눌러 추가 */
function Checklist({ tripId, state, onChange, suggestions }: {
  tripId: string;
  state: { ready: boolean; items: CheckItem[] };
  onChange: (s: { ready: boolean; items: CheckItem[] }) => void;
  suggestions: string[];
}) {
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const have = new Set(state.items.map((i) => i.label));
  const aiChips = suggestions.filter((s) => !have.has(s));
  const commonChips = COMMON.filter((s) => !have.has(s) && !aiChips.includes(s));
  const done = state.items.filter((i) => i.checked).length;

  const add = async (labels: string[]) => {
    setBusy(true);
    const r = await addChecklist(tripId, labels.filter((l) => !have.has(l.trim())));
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    onChange({ ...state, items: [...state.items, ...r.value] });
  };

  if (!state.ready) {
    return (
      <div className="mt-8">
        <h3 className="text-[15px] font-bold">물건</h3>
        <div className="mt-3"><Banner>물건 체크리스트를 쓰려면 운영자가 DB 설정(SQL)을 한 번 더 실행해야 해요.</Banner></div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <h3 className="text-[15px] font-bold">물건 <span className="ml-1 text-sm font-normal text-sub">{done}/{state.items.length}</span></h3>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          add([label]).then(() => setLabel(""));
        }}
      >
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder="챙길 물건 적기 (예: 여권, 카메라)" className={inputClass} />
        <Button type="submit" variant="line" busy={busy} disabled={!label.trim()} className="shrink-0"><Plus size={16} /> 추가</Button>
      </form>

      {(aiChips.length > 0 || commonChips.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {aiChips.map((s) => (
            <button key={`ai-${s}`} type="button" disabled={busy} onClick={() => add([s])} className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
              <Sparkles size={11} /> {s}
            </button>
          ))}
          {commonChips.map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => add([s])} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs ring-1 ring-line hover:ring-ink disabled:opacity-50">
              <Plus size={11} /> {s}
            </button>
          ))}
        </div>
      )}

      {state.items.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-3xl ring-1 ring-line">
          {state.items.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <input
                type="checkbox"
                aria-label={`${c.label} 챙김`}
                checked={c.checked}
                onChange={async (e) => {
                  const checked = e.target.checked;
                  onChange({ ...state, items: state.items.map((x) => (x.id === c.id ? { ...x, checked } : x)) });
                  const r = await toggleChecklist(c.id, checked);
                  if (!r.ok) toast(r.error, "error");
                }}
                className="h-5 w-5 shrink-0 accent-black"
              />
              <span className={`min-w-0 flex-1 truncate text-sm font-bold ${c.checked ? "text-mute line-through" : ""}`}>{c.label}</span>
              <button
                type="button"
                aria-label={`${c.label} 지우기`}
                onClick={async () => {
                  const r = await removeChecklist(c.id);
                  if (!r.ok) return toast(r.error, "error");
                  onChange({ ...state, items: state.items.filter((x) => x.id !== c.id) });
                }}
                className="rounded-full p-1.5 text-sub hover:bg-mist hover:text-ink"
              >
                <X size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
