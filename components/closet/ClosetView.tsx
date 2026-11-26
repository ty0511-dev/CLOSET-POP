"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BarChart3, Check, Footprints, Plus, Search, Shirt, X } from "lucide-react";
import { fetchClothes } from "@/lib/closet";
import { CATEGORIES, COLORS, SEASONS, type Cloth } from "@/lib/closet-meta";
import { toast } from "@/lib/toast";
import { logWear, fetchWearLogs, type WearLog } from "@/lib/wear";
import { todayYmd } from "@/lib/weather";
import { Banner, Button, Chip, Container, Empty, LinkButton, PageHead, Spinner, btnClass } from "@/components/ui";
import { ClothCard, ColorDot } from "./ClothBits";

const SALE_FILTERS = [
  { key: "all", label: "전체" },
  { key: "owned", label: "보유 중" },
  { key: "market", label: "판매·예약 중" },
  { key: "sold", label: "판매 완료" },
] as const;
type SaleFilter = (typeof SALE_FILTERS)[number]["key"];

const matchSale = (c: Cloth, f: SaleFilter) =>
  f === "all" || (f === "owned" && c.sale_status === "none") || (f === "market" && (c.sale_status === "selling" || c.sale_status === "reserved")) || (f === "sold" && c.sale_status === "sold");

export function ClosetView() {
  const [clothes, setClothes] = useState<Cloth[] | null>(null);
  const [logs, setLogs] = useState<WearLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cat, setCat] = useState<string>("all");
  const [colors, setColors] = useState<string[]>([]);
  const [season, setSeason] = useState<string | null>(null);
  const [sale, setSale] = useState<SaleFilter>("all");
  const [q, setQ] = useState("");
  // 오늘 입은 옷 기록 모드
  const [wearMode, setWearMode] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [wornOn, setWornOn] = useState(todayYmd());
  const [saving, setSaving] = useState(false);

  const loadLogs = () => fetchWearLogs().then((r) => r.ok && setLogs(r.value));
  useEffect(() => {
    fetchClothes().then((r) => (r.ok ? setClothes(r.value) : setError(r.error)));
    fetchWearLogs().then((r) => r.ok && setLogs(r.value));
  }, []);

  const wearCount = useMemo(() => {
    const m = new Map<string, number>();
    logs.forEach((l) => m.set(l.cloth_id, (m.get(l.cloth_id) ?? 0) + 1));
    return m;
  }, [logs]);

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: clothes?.length ?? 0 };
    clothes?.forEach((c) => (m[c.category] = (m[c.category] ?? 0) + 1));
    return m;
  }, [clothes]);

  const list = useMemo(() => {
    const word = q.trim().toLowerCase();
    return (clothes ?? []).filter(
      (c) =>
        (cat === "all" || c.category === cat) &&
        (colors.length === 0 || colors.some((k) => c.colors.includes(k))) &&
        (!season || c.seasons.includes(season)) &&
        (wearMode ? c.sale_status !== "sold" : matchSale(c, sale)) &&
        (!word || `${c.name} ${c.brand} ${c.material} ${c.memo}`.toLowerCase().includes(word)),
    );
  }, [clothes, cat, colors, season, sale, q, wearMode]);

  const filtered = colors.length > 0 || season || q.trim() || sale !== "all";
  const reset = () => {
    setColors([]);
    setSeason(null);
    setSale("all");
    setQ("");
  };

  const startWear = () => {
    setWearMode(true);
    setPicked([]);
    setWornOn(todayYmd());
  };

  const saveWear = async () => {
    setSaving(true);
    const r = await logWear(picked, wornOn);
    setSaving(false);
    if (!r.ok) return toast(r.error, "error");
    const skipped = picked.length - r.value;
    toast(r.value ? `${r.value}벌 착용 기록했어요${skipped ? ` (${skipped}벌은 이미 기록됨)` : ""}` : "이미 그날 기록한 옷이에요");
    setWearMode(false);
    setPicked([]);
    loadLogs();
  };

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead
        eyebrow="MY CLOSET"
        title="내 옷장"
        desc={clothes ? `총 ${clothes.length}벌 · 착용 기록 ${logs.length}회` : undefined}
        action={
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/closet/report" variant="line">
              <BarChart3 size={18} /> 옷장 분석
            </LinkButton>
            <LinkButton href="/closet/new">
              <Plus size={18} /> 옷 등록
            </LinkButton>
          </div>
        }
      />

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!clothes && !error && <Spinner />}

      {clothes && clothes.length === 0 && (
        <Empty
          icon={<Shirt size={24} />}
          title="옷장이 비어 있어요"
          desc="가진 옷을 사진으로 등록하면 AI 스타일리스트가 그 옷들로 코디를 추천해 드려요."
          action={<LinkButton href="/closet/new"><Plus size={18} /> 첫 옷 등록하기</LinkButton>}
        />
      )}

      {clothes && clothes.length > 0 && (
        <>
          {/* 착용 기록 안내 */}
          {!wearMode ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-4 text-white">
              <p className="text-sm">
                <b>오늘 뭐 입었나요?</b> <span className="text-white/70">입은 옷을 기록하면 옷장 분석이 정확해져요.</span>
              </p>
              <button type="button" onClick={startWear} className={btnClass("line", "sm", "ring-white")}>
                <Footprints size={15} /> 오늘 입은 옷 기록
              </button>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl bg-ink px-5 py-4 text-white">
              <p className="text-sm font-bold">입은 옷을 모두 눌러 고르세요</p>
              <p className="mt-0.5 text-xs text-white/70">옷 하나는 하루에 한 번만 기록돼요. 판매 완료된 옷은 보이지 않아요.</p>
            </div>
          )}

          {/* 카테고리 */}
          <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
            {[{ key: "all", label: "전체" }, ...CATEGORIES].map((c) => (
              <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>
                {c.label} <span className={cat === c.key ? "text-white/60" : "text-mute"}>{counts[c.key] ?? 0}</span>
              </Chip>
            ))}
          </div>

          {/* 색 · 계절 · 판매 · 검색 */}
          <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-mist p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold">색</span>
              {COLORS.map((c) => {
                const on = colors.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={on}
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => setColors((p) => (on ? p.filter((x) => x !== c.key) : [...p, c.key]))}
                    className={`grid h-8 w-8 place-items-center rounded-full transition-shadow ${on ? "ring-2 ring-ink ring-offset-2 ring-offset-mist" : ""}`}
                  >
                    <ColorDot k={c.key} size={22} />
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold">계절</span>
              {SEASONS.map((s) => (
                <Chip key={s.key} active={season === s.key} onClick={() => setSeason(season === s.key ? null : s.key)} className="h-8 px-3">
                  {s.label}
                </Chip>
              ))}
              {!wearMode && (
                <>
                  <span className="ml-2 mr-1 text-xs font-bold">판매</span>
                  {SALE_FILTERS.map((s) => (
                    <Chip key={s.key} active={sale === s.key} onClick={() => setSale(s.key)} className="h-8 px-3">
                      {s.label}
                    </Chip>
                  ))}
                </>
              )}
              <label className="relative ml-auto w-full sm:w-52">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·브랜드 검색" className="h-9 w-full rounded-full bg-white pl-9 pr-3 text-[13px] outline-none ring-1 ring-line focus:ring-ink" />
              </label>
            </div>
          </div>

          {filtered && (
            <div className="mt-4 flex items-center gap-3 text-sm">
              <span className="text-sub">{list.length}벌 찾음</span>
              <button type="button" onClick={reset} className="inline-flex items-center gap-1 font-bold underline-offset-4 hover:underline">
                <X size={14} /> 필터 초기화
              </button>
            </div>
          )}

          {list.length === 0 ? (
            <Empty title="조건에 맞는 옷이 없어요" desc="필터를 바꾸거나 초기화해 보세요." />
          ) : (
            <ul className={`mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5 ${wearMode ? "pb-28" : ""}`}>
              {list.map((c) => {
                const n = wearCount.get(c.id) ?? 0;
                const on = picked.includes(c.id);
                const card = (
                  <ClothCard
                    c={c}
                    extra={
                      wearMode ? (
                        <span className={`absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full ${on ? "bg-ink text-white" : "bg-white/90 ring-1 ring-line"}`}>{on && <Check size={16} />}</span>
                      ) : (
                        <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium">{n ? `${n}회 착용` : "안 입음"}</span>
                      )
                    }
                  />
                );
                return (
                  <li key={c.id}>
                    {wearMode ? (
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${c.name} 입음`}
                        onClick={() => setPicked((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                        className={`block w-full rounded-2xl text-left ${on ? "ring-2 ring-ink ring-offset-4" : ""}`}
                      >
                        {card}
                      </button>
                    ) : (
                      <Link href={`/closet/${c.id}`}>{card}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {wearMode && (
        <div className="fixed inset-x-0 bottom-14 z-30 border-t border-ink bg-white md:bottom-0">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-3 px-4 py-3 md:px-8">
            <span className="text-sm font-bold">{picked.length}벌 선택</span>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-sub">입은 날</span>
              <input type="date" value={wornOn} max={todayYmd()} onChange={(e) => setWornOn(e.target.value)} className="h-9 rounded-full bg-white px-3 text-[13px] ring-1 ring-line" />
            </label>
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setWearMode(false)}>취소</Button>
              <Button size="sm" busy={saving} disabled={!picked.length || !wornOn} onClick={saveWear}>
                착용 기록 저장
              </Button>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
}
