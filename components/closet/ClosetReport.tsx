"use client";
// 옷장 분석 리포트 — 등록한 옷과 착용 기록만으로 계산 (임의 통계 없음)
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BarChart3, Footprints, RefreshCw, Sparkles, Store } from "lucide-react";
import { fetchClothes } from "@/lib/closet";
import { categoryLabel, colorLabel, type Cloth } from "@/lib/closet-meta";
import { ACTION_LABEL, computeReport, IDLE_DAYS, idleClothes, INSIGHT_MIN, PERIODS, WELL_USED_MIN, type ClosetInsight, type Period, type ReportItem, type Share } from "@/lib/report";
import { toast } from "@/lib/toast";
import { fetchInsight, fetchWearLogs, requestInsight, type WearLog } from "@/lib/wear";
import { Banner, Button, Chip, Container, Empty, LinkButton, PageHead, Spinner } from "@/components/ui";
import { ClothImage, ColorDot, SaleBadge } from "./ClothBits";

const md = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

export function ClosetReport({ aiReady }: { aiReady: boolean }) {
  const [clothes, setClothes] = useState<Cloth[] | null>(null);
  const [logs, setLogs] = useState<WearLog[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("all");

  useEffect(() => {
    Promise.all([fetchClothes(), fetchWearLogs()]).then(([c, l]) => {
      if (!c.ok) return setError(c.error);
      if (!l.ok) return setError(l.error);
      setClothes(c.value);
      setLogs(l.value);
    });
  }, []);

  const r = useMemo(() => (clothes && logs ? computeReport(clothes, logs, period) : null), [clothes, logs, period]);
  const periodLabel = PERIODS.find((p) => p.key === period)!.label;

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/closet" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink">
        <ArrowLeft size={16} /> 내 옷장
      </Link>
      <div className="mt-4">
        <PageHead eyebrow="CLOSET REPORT" title="옷장 분석" desc="내가 등록한 옷과 착용 기록으로 계산했어요. 판매 완료한 옷은 빼고 봐요." />
      </div>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!r && !error && <Spinner />}

      {r && clothes!.length === 0 && (
        <Empty icon={<BarChart3 size={22} />} title="분석할 옷이 없어요" desc="옷을 등록하고 입은 날을 기록하면 옷장 활용도를 분석해 드려요." action={<LinkButton href="/closet/new">옷 등록하기</LinkButton>} />
      )}

      {r && clothes!.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {PERIODS.map((p) => (
              <Chip key={p.key} active={period === p.key} onClick={() => setPeriod(p.key)}>{p.label}</Chip>
            ))}
          </div>

          {logs!.length === 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist px-5 py-4">
              <p className="text-sm">
                <b>아직 착용 기록이 없어요.</b> 옷을 입은 날 기록하면 많이 입은 옷·활용률이 채워져요.
              </p>
              <LinkButton href="/closet" size="sm"><Footprints size={15} /> 입은 옷 기록하러 가기</LinkButton>
            </div>
          )}

          {/* 핵심 숫자 */}
          <section className="mt-6 grid gap-4 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div className="rounded-3xl bg-ink p-6 text-white">
              <p className="text-sm text-white/70">옷장 활용률 · {periodLabel}</p>
              <p className="mt-2 font-display text-5xl font-bold">{r.rate}<span className="text-2xl">%</span></p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20" role="meter" aria-valuenow={r.rate} aria-valuemin={0} aria-valuemax={100} aria-label="옷장 활용률">
                <div className="h-full rounded-full bg-white" style={{ width: `${r.rate}%` }} />
              </div>
              <p className="mt-3 text-xs text-white/70">옷 {r.total}벌 중 {r.wornCount}벌을 한 번 이상 입었어요</p>
            </div>
            <Stat label="착용 기록" value={`${r.logCount}회`} note={r.since ? `${md(r.since)}부터` : "전체 기간"} />
            <Stat label="한 번도 안 입은 옷" value={`${r.never.length}벌`} note={`전체의 ${r.total ? Math.round((r.never.length / r.total) * 100) : 0}%`} />
            <Stat label="판매 완료" value={`${r.soldExcluded}벌`} note="분석에서 제외" />
          </section>

          <IdleCard clothes={clothes!} logs={logs!} />

          {/* 많이 입은 옷 */}
          <Section title="가장 많이 입은 옷" desc={`${periodLabel} 착용 횟수 순위`}>
            {r.ranking.length === 0 ? (
              <p className="text-sm text-sub">이 기간에 입은 기록이 없어요.</p>
            ) : (
              <ol className="space-y-3">
                {r.ranking.slice(0, 5).map((i, n) => (
                  <li key={i.cloth.id}>
                    <Link href={`/closet/${i.cloth.id}`} className="flex items-center gap-4 rounded-2xl p-2 hover:bg-mist">
                      <span className="w-6 text-center font-display text-lg font-bold">{n + 1}</span>
                      <ClothImage path={i.cloth.image_path} alt={i.cloth.name} className="w-14 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{i.cloth.name}</p>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist">
                          <div className="h-full rounded-full bg-ink" style={{ width: `${(i.count / r.ranking[0].count) * 100}%` }} />
                        </div>
                      </div>
                      <span className="w-28 shrink-0 text-right text-sm">
                        <b>{i.count}회</b>
                        <span className="block text-[11px] text-sub">마지막 {md(i.last!)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          {/* 활용도 구분 */}
          <Section title="잘 입는 옷 · 안 입는 옷" desc={`${periodLabel} 기준 — 잘 입는 옷은 ${WELL_USED_MIN}회 이상, 적게 입은 옷은 1~${WELL_USED_MIN - 1}회`}>
            <div className="grid gap-6 lg:grid-cols-3">
              <Group title="잘 입는 옷" count={r.well.length} items={r.well} empty={`${WELL_USED_MIN}회 이상 입은 옷이 아직 없어요.`} />
              <Group title="적게 입은 옷" count={r.low.length} items={r.low} empty="해당하는 옷이 없어요." sell />
              <Group title="한 번도 안 입은 옷" count={r.never.length} items={r.never} empty="모든 옷을 한 번 이상 입었어요!" sell />
            </div>
          </Section>

          {/* 색 */}
          <Section title="자주 활용하는 색" desc="가진 옷의 색과 실제로 입은 옷의 색을 비교해요 (여러 색인 옷은 색마다 셉니다)">
            <div className="grid gap-8 md:grid-cols-2">
              <Bars title="가진 옷의 색" rows={r.colorsOwned} unit="벌" />
              <Bars title={`입은 옷의 색 · ${periodLabel}`} rows={r.colorsWorn} unit="회" empty="착용 기록이 쌓이면 보여 드려요." />
            </div>
          </Section>

          {/* 카테고리 */}
          <Section title="종류별 활용률" desc="한 번 이상 입은 옷 / 가진 옷">
            <ul className="grid gap-3 md:grid-cols-2">
              {r.categories.map((c) => (
                <li key={c.key} className="flex items-center gap-3 text-sm">
                  <span className="w-16 shrink-0 font-bold">{categoryLabel(c.key)}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${c.rate}%` }} />
                  </div>
                  <span className="w-24 shrink-0 text-right text-sub">{c.worn}/{c.total}벌 · {c.rate}%</span>
                </li>
              ))}
            </ul>
          </Section>

          <AiInsight aiReady={aiReady} clothes={clothes!} canAsk={r.total >= INSIGHT_MIN.clothes && logs!.filter((l) => clothes!.some((c) => c.id === l.cloth_id && c.sale_status !== "sold")).length >= INSIGHT_MIN.logs} />
        </>
      )}
    </Container>
  );
}

/** 오래 안 입은 옷 → 바로 판매글로 */
function IdleCard({ clothes, logs }: { clothes: Cloth[]; logs: WearLog[] }) {
  const items = useMemo(() => idleClothes(clothes, logs), [clothes, logs]);
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 4);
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
              ? "다시 입어 볼 게 아니라면 옷장 사진 그대로 중고마켓에 올려 보세요. 팔리면 옷장과 코디 추천에서 알아서 빠져요."
              : `마지막으로 입은 지(안 입었다면 등록한 지) ${IDLE_DAYS}일이 지난 옷이 생기면 여기에 알려 드려요.`}
          </p>
        </div>
      </div>
      {items.length > 0 && (
        <>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((i) => (
              <li key={i.cloth.id} className="flex flex-col rounded-2xl bg-mist p-3">
                <Link href={`/closet/${i.cloth.id}`} className="flex items-center gap-3">
                  <ClothImage path={i.cloth.image_path} alt={i.cloth.name} className="w-14 shrink-0 rounded-xl" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{i.cloth.name}</span>
                    <span className="block text-[11px] text-sub">{i.last ? `마지막 ${md(i.last)} · ${i.idle}일 전` : `등록 후 ${i.idle}일 · 안 입음`}</span>
                  </span>
                </Link>
                <div className="mt-3 flex gap-2">
                  <Link href={`/market/new?cloth=${i.cloth.id}`} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-ink text-xs font-bold text-white hover:opacity-90">
                    <Store size={13} /> 판매하기
                  </Link>
                  <Link href={`/stylist?item=${i.cloth.id}`} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-white text-xs font-bold ring-1 ring-line hover:ring-ink">
                    <Sparkles size={13} /> 코디로 살리기
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          {items.length > 4 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 text-sm font-bold underline-offset-4 hover:underline">
              {all ? "접기" : `${items.length - 4}벌 더 보기`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl bg-mist p-6">
      <p className="text-sm text-sub">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      <p className="mt-2 text-xs text-sub">{note}</p>
    </div>
  );
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 border-t border-line pt-8">
      <h2 className="text-xl font-bold">{title}</h2>
      {desc && <p className="mt-1 text-sm text-sub">{desc}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Group({ title, count, items, empty, sell }: { title: string; count: number; items: ReportItem[]; empty: string; sell?: boolean }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 6);
  return (
    <div className="rounded-3xl p-5 ring-1 ring-line">
      <p className="font-bold">
        {title} <span className="text-sub">{count}벌</span>
      </p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-sub">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((i) => (
            <li key={i.cloth.id} className="flex items-center gap-3">
              <Link href={`/closet/${i.cloth.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <ClothImage path={i.cloth.image_path} alt={i.cloth.name} className="w-12 shrink-0 rounded-lg" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{i.cloth.name}</span>
                  <span className="block text-[11px] text-sub">{i.count ? `${i.count}회 · 마지막 ${md(i.last!)}` : `등록 ${i.days}일째`}</span>
                </span>
              </Link>
              {sell &&
                (i.cloth.sale_status === "none" ? (
                  <Link href={`/market/new?cloth=${i.cloth.id}`} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold ring-1 ring-ink hover:bg-ink hover:text-white">
                    <Store size={13} /> 판매
                  </Link>
                ) : (
                  <SaleBadge status={i.cloth.sale_status} className="shrink-0" />
                ))}
            </li>
          ))}
        </ul>
      )}
      {items.length > 6 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 text-sm font-bold underline-offset-4 hover:underline">
          {all ? "접기" : `${items.length - 6}벌 더 보기`}
        </button>
      )}
    </div>
  );
}

function Bars({ title, rows, unit, empty = "데이터가 없어요." }: { title: string; rows: Share[]; unit: string; empty?: string }) {
  const max = rows[0]?.count ?? 1;
  return (
    <div>
      <p className="text-sm font-bold">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-sub">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {rows.slice(0, 8).map((x) => (
            <li key={x.key} className="flex items-center gap-3 text-sm">
              <ColorDot k={x.key} size={16} />
              <span className="w-16 shrink-0">{colorLabel(x.key)}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-mist">
                <div className="h-full rounded-full bg-ink" style={{ width: `${(x.count / max) * 100}%` }} />
              </div>
              <span className="w-20 shrink-0 text-right text-sub">{x.count}{unit} · {x.pct}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AiInsight({ aiReady, clothes, canAsk }: { aiReady: boolean; clothes: Cloth[]; canAsk: boolean }) {
  const [insight, setInsight] = useState<ClosetInsight | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const byId = useMemo(() => new Map(clothes.map((c) => [c.id, c])), [clothes]);

  useEffect(() => {
    fetchInsight().then(setInsight);
  }, []);

  const run = async () => {
    setBusy(true);
    setError(null);
    const r = await requestInsight();
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setInsight(r.value);
    toast("AI 분석을 저장했어요");
  };

  const ItemRow = ({ id, text, badge }: { id: string; text: string; badge?: string }) => {
    const c = byId.get(id);
    if (!c) return null;
    return (
      <li className="flex gap-3">
        <Link href={`/closet/${c.id}`} className="shrink-0">
          <ClothImage path={c.image_path} alt={c.name} className="w-14 rounded-xl" />
        </Link>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-bold">
            {c.name} {badge && <span className="ml-1 rounded-full bg-mist px-2 py-0.5 text-[11px] font-medium">{badge}</span>}
          </p>
          <p className="mt-1 leading-relaxed text-sub">{text}</p>
          {badge === ACTION_LABEL.sell && c.sale_status === "none" && (
            <Link href={`/market/new?cloth=${c.id}`} className="mt-2 inline-flex items-center gap-1 text-xs font-bold underline underline-offset-4">
              <Store size={13} /> 중고마켓에 올리기
            </Link>
          )}
        </div>
      </li>
    );
  };

  return (
    <section className="mt-10 rounded-3xl bg-mist p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider"><Sparkles size={14} /> AI 소비 습관 분석</p>
          <h2 className="mt-1 text-xl font-bold">내 옷장, 어떻게 쓰고 있을까?</h2>
          <p className="mt-1 text-sm text-sub">
            {!aiReady
              ? "AI가 아직 연결되지 않아 분석할 수 없어요. 위 통계는 그대로 볼 수 있어요."
              : canAsk
                ? "위 통계(전체 기간 기준)를 AI가 읽고 습관과 정리할 옷을 짚어 드려요."
                : `옷 ${INSIGHT_MIN.clothes}벌 이상, 착용 기록 ${INSIGHT_MIN.logs}회 이상이 쌓이면 분석할 수 있어요.`}
          </p>
        </div>
        {aiReady && (
          <Button onClick={run} busy={busy} disabled={!canAsk}>
            {!busy && (insight ? <RefreshCw size={16} /> : <Sparkles size={16} />)} {insight ? "다시 분석" : "AI 분석 받기"}
          </Button>
        )}
      </div>
      {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}

      {insight && (
        <div className="mt-6 space-y-6">
          <p className="rounded-2xl bg-white p-5 text-[15px] font-medium leading-relaxed">{insight.summary}</p>
          {insight.habits.length > 0 && (
            <div>
              <p className="text-sm font-bold">눈에 띄는 습관</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {insight.habits.map((h) => <li key={h}>{h}</li>)}
              </ul>
            </div>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-sm font-bold">잘 활용하는 옷</p>
              <ul className="mt-3 space-y-4">{insight.well.map((w) => <ItemRow key={w.id} id={w.id} text={w.reason} />)}</ul>
              {insight.well.every((w) => !byId.has(w.id)) && <p className="mt-2 text-sm text-sub">—</p>}
            </div>
            <div>
              <p className="text-sm font-bold">활용도가 낮은 옷</p>
              <ul className="mt-3 space-y-4">{insight.under.map((u) => <ItemRow key={u.id} id={u.id} text={u.reason} badge={ACTION_LABEL[u.action]} />)}</ul>
              {insight.under.every((u) => !byId.has(u.id)) && <p className="mt-2 text-sm text-sub">—</p>}
            </div>
          </div>
          {insight.tips.length > 0 && (
            <div>
              <p className="text-sm font-bold">다음엔 이렇게</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {insight.tips.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          )}
          <p className="text-xs text-sub">
            {new Date(insight.generatedAt).toLocaleString("ko-KR")} 분석 · 옷 {insight.basis.clothes}벌, 착용 기록 {insight.basis.logs}회, 활용률 {insight.basis.rate}% 기준 · AI 의견은 참고용이에요
          </p>
        </div>
      )}
    </section>
  );
}
