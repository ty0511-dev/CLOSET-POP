import { NextResponse } from "next/server";
import { AiError, askJson, consumeAiQuota, isAiConfigured } from "@/lib/ai";
import { categoryLabel, colorLabel, type Cloth } from "@/lib/closet-meta";
import { computeReport, INSIGHT_MIN, WELL_USED_MIN, type ClosetInsight, type ReportItem } from "@/lib/report";
import { supabaseServer } from "@/lib/supabase/server";

export const maxDuration = 60;

type AiAnswer = {
  summary: string;
  habits: string[];
  well_used: { ref: string; reason: string }[];
  under_used: { ref: string; reason: string; action: "style" | "sell" | "keep" }[];
  tips: string[];
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "habits", "well_used", "under_used", "tips"],
  properties: {
    summary: { type: "string", description: "옷장 활용 습관 한 줄 요약. 2문장 이내, 친근한 존댓말" },
    habits: { type: "array", items: { type: "string" }, description: "통계에서 읽히는 소비·착용 습관 2~4개. 각 1문장, 숫자 근거 포함" },
    well_used: {
      type: "array",
      description: "잘 활용하는 옷 최대 3개",
      items: { type: "object", additionalProperties: false, required: ["ref", "reason"], properties: { ref: { type: "string", description: "옷 번호 (c1 …)" }, reason: { type: "string", description: "왜 잘 입는지 1문장" } } },
    },
    under_used: {
      type: "array",
      description: "활용도가 낮은 옷 최대 5개",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["ref", "reason", "action"],
        properties: {
          ref: { type: "string", description: "옷 번호 (c1 …)" },
          reason: { type: "string", description: "왜 안 입는 것 같은지와 제안 1~2문장" },
          action: { type: "string", enum: ["style", "sell", "keep"], description: "style: 다른 옷과 매치해 살려 보기, sell: 중고 판매 추천, keep: 계절·행사용이라 두기" },
        },
      },
    },
    tips: { type: "array", items: { type: "string" }, description: "다음 쇼핑·옷장 관리 조언 1~3개" },
  },
};

const line = (ref: string, i: ReportItem) =>
  `${ref}. ${categoryLabel(i.cloth.category)} ${i.cloth.name}${i.cloth.colors.length ? ` (${i.cloth.colors.map(colorLabel).join("/")})` : ""} | 착용 ${i.count}회 | 마지막 착용 ${i.last ?? "없음"} | 등록 ${i.days}일 전${i.cloth.sale_status !== "none" ? " | 중고마켓에 올림" : ""}`;

export async function POST() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const [{ data: cs, error: e1 }, { data: ls, error: e2 }] = await Promise.all([
    supabase.from("clothes").select("id, name, category, colors, seasons, styles, sale_status, created_at").eq("owner_id", user.id).limit(500),
    supabase.from("wear_logs").select("cloth_id, worn_on").eq("owner_id", user.id).limit(5000),
  ]);
  if (e1 || e2) return NextResponse.json({ error: "옷장과 착용 기록을 불러오지 못했어요." }, { status: 500 });

  const clothes = (cs ?? []) as Cloth[];
  const logs = (ls ?? []) as { cloth_id: string; worn_on: string }[];
  const all = computeReport(clothes, logs, "all");
  const recent = computeReport(clothes, logs, "30");
  if (all.total < INSIGHT_MIN.clothes || all.logCount < INSIGHT_MIN.logs) {
    return NextResponse.json({ error: `AI 분석은 옷 ${INSIGHT_MIN.clothes}벌 이상, 착용 기록 ${INSIGHT_MIN.logs}회 이상부터 받을 수 있어요.` }, { status: 400 });
  }

  // 옷 번호 — AI가 없는 옷을 지어내면 매칭되지 않아 빠진다
  const items = [...all.ranking, ...all.never];
  const refOf = new Map(items.map((i, n) => [`c${n + 1}`, i.cloth.id]));
  const list = items.map((i, n) => line(`c${n + 1}`, i)).join("\n");
  const share = (s: { key: string; count: number; pct: number }[]) => s.slice(0, 6).map((x) => `${colorLabel(x.key)} ${x.pct}%`).join(", ") || "없음";

  const system = `너는 CLOSET POP의 옷장 관리 코치다. 아래 실제 통계와 옷 목록만 근거로 사용자의 착용·소비 습관을 분석한다.
규칙:
- 숫자는 주어진 통계만 인용하고, 없는 수치(가격, 구매 횟수 등)를 지어내지 않는다.
- 옷은 목록의 번호(c1 …)로만 가리킨다.
- 등록한 지 14일이 안 된 옷은 아직 판단하기 이르다고 보고 판매를 권하지 않는다.
- 계절 옷(예: 패딩, 수영복)은 계절이 안 맞아 안 입었을 수 있음을 고려한다.
- 판매(sell)는 오래 안 입었고 비슷한 옷이 이미 있는 경우에만 권한다. 단정하지 말고 부드럽게 제안한다.
- 모두 한국어.`;

  const stats = `[통계 · 판매 완료한 옷 제외]
- 옷 ${all.total}벌, 착용 기록 ${all.logCount}회, 한 번 이상 입은 옷 ${all.wornCount}벌 → 옷장 활용률 ${all.rate}%
- 최근 30일: 착용 기록 ${recent.logCount}회, 활용률 ${recent.rate}%
- 잘 입는 옷(${WELL_USED_MIN}회 이상) ${all.well.length}벌, 적게 입은 옷(1~${WELL_USED_MIN - 1}회) ${all.low.length}벌, 한 번도 안 입은 옷 ${all.never.length}벌
- 카테고리별 활용률: ${all.categories.map((c) => `${categoryLabel(c.key)} ${c.worn}/${c.total}벌`).join(", ")}
- 보유 색 비율: ${share(all.colorsOwned)}
- 착용 색 비율: ${share(all.colorsWorn)}
- 오늘: ${new Date().toISOString().slice(0, 10)}

[옷 목록 · 많이 입은 순]
${list}`;

  try {
    if (!isAiConfigured()) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
    await consumeAiQuota(supabase);
    const r = await askJson<AiAnswer>({ system, turns: [{ role: "user", text: `${stats}\n\n내 옷장 활용 습관을 분석해 줘.` }], schema: SCHEMA });
    const insight: ClosetInsight = {
      summary: r.summary.slice(0, 300),
      habits: r.habits.slice(0, 4).map((h) => h.slice(0, 200)),
      well: r.well_used.flatMap((w) => (refOf.get(w.ref.trim()) ? [{ id: refOf.get(w.ref.trim())!, reason: w.reason.slice(0, 200) }] : [])).slice(0, 3),
      under: r.under_used
        .flatMap((u) => (refOf.get(u.ref.trim()) ? [{ id: refOf.get(u.ref.trim())!, reason: u.reason.slice(0, 300), action: (["style", "sell", "keep"].includes(u.action) ? u.action : "style") as "style" | "sell" | "keep" }] : []))
        .slice(0, 5),
      tips: r.tips.slice(0, 3).map((t) => t.slice(0, 200)),
      generatedAt: new Date().toISOString(),
      basis: { clothes: all.total, logs: all.logCount, rate: all.rate },
    };
    const { error } = await supabase.from("closet_insights").upsert({ owner_id: user.id, result: insight, created_at: insight.generatedAt });
    if (error) return NextResponse.json({ error: "분석 결과를 저장하지 못했어요." }, { status: 500 });
    return NextResponse.json({ insight });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 분석에 실패했어요." }, { status: 500 });
  }
}
