import { NextResponse, type NextRequest } from "next/server";
import { AiError, askJson, consumeAiQuota, isAiConfigured } from "@/lib/ai";
import { loadClosetForAi } from "@/lib/closet-ai";
import { describeDay, type Trip, type TripPlan } from "@/lib/travel-meta";
import { supabaseServer } from "@/lib/supabase/server";

export const maxDuration = 60; // AI 모델 2개를 차례로 시도할 수 있게 넉넉히

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "days", "packing", "extras", "missing"],
  properties: {
    summary: { type: "string", description: "여행 날씨를 반영한 짐 싸기 요약 2~3문장, 친근한 존댓말" },
    days: {
      type: "array",
      description: "여행 날짜마다 하나씩, 주어진 날짜 순서대로",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["date", "title", "refs", "note"],
        properties: {
          date: { type: "string", description: "YYYY-MM-DD (주어진 날짜 중 하나)" },
          title: { type: "string", description: "그날 코디 이름, 15자 이내" },
          refs: { type: "array", items: { type: "string" }, description: "옷장 번호(c1, c2 …) 2~5개" },
          note: { type: "string", description: "그날 날씨·일정과 연결한 한 문장" },
        },
      },
    },
    packing: {
      type: "array",
      description: "챙길 옷 목록 (날짜별 코디에 쓴 옷 + 날씨 대비 여벌). 겹쳐 입기로 가짓수를 줄인다",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["ref", "reason"],
        properties: { ref: { type: "string" }, reason: { type: "string", description: "한 문장" } },
      },
    },
    extras: { type: "array", items: { type: "string" }, description: "옷장에 없지만 날씨상 챙기면 좋은 것 0~5개 (예: 우산, 선글라스, 핫팩). 짧은 명사" },
    missing: { type: "string", description: "옷장이 부족해 아쉬운 점 한 문장, 없으면 빈 문자열" },
  },
};

type Raw = { summary: string; days: { date: string; title: string; refs: string[]; note: string }[]; packing: { ref: string; reason: string }[]; extras: string[]; missing: string };

export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { tripId } = (await request.json().catch(() => ({}))) as { tripId?: string };
  if (!tripId) return NextResponse.json({ error: "여행을 찾을 수 없어요." }, { status: 400 });
  const { data: tripRow } = await supabase.from("trips").select("*").eq("id", tripId).eq("owner_id", user.id).maybeSingle();
  if (!tripRow) return NextResponse.json({ error: "여행을 찾을 수 없어요." }, { status: 404 });
  const trip = tripRow as Trip;

  const closet = await loadClosetForAi(supabase, user.id);
  if (!closet) return NextResponse.json({ error: "옷장을 불러오지 못했어요." }, { status: 500 });
  if (closet.clothes.length < 2) return NextResponse.json({ error: "여행 코디를 짜려면 옷장에 옷이 2벌 이상 있어야 해요." }, { status: 400 });

  const days = trip.weather?.days ?? [];
  const known = days.filter((d) => d.source !== "none").length;
  const system = `너는 CLOSET POP의 여행 스타일리스트다. 여행지 날씨와 사용자의 옷장만으로 날짜별 코디와 짐 목록을 짠다.
규칙:
- 코디와 짐에는 아래 옷장 목록의 번호(c1, c2 …)만 쓴다. 목록에 없는 옷을 지어내지 않는다.
- 날씨가 주어진 날은 기온·비를 반드시 반영한다. "날씨 정보 없음"인 날은 날씨를 추측해 단정하지 말고, 계절과 여행지를 고려해 무난하게 짠다.
- 짐은 적게: 같은 하의·아우터·신발을 여러 날 돌려 입고, 겹쳐 입기로 일교차에 대비한다.
- 한 코디에 같은 카테고리를 겹치지 않는다(아우터·액세서리는 예외). 원피스는 상의·하의를 대신한다.

사용자의 옷장 (${closet.clothes.length}벌):
${closet.text}`;

  const ask = [
    `여행지: ${trip.destination}`,
    `기간: ${trip.start_date} ~ ${trip.end_date} (${days.length}일)`,
    trip.purpose ? `목적·일정: ${trip.purpose}` : "",
    `날짜별 날씨${known < days.length ? " (일부 날짜는 예보 전)" : ""}:`,
    ...days.map((d) => `- ${d.date}: ${describeDay(d)}`),
    "날짜별 코디와 챙길 옷 목록을 짜 줘.",
  ].filter(Boolean).join("\n");

  let raw: Raw;
  try {
    if (!isAiConfigured()) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
    await consumeAiQuota(supabase);
    raw = await askJson<Raw>({ system, schema: SCHEMA, turns: [{ role: "user", text: ask }], maxTokens: 8192 });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 계획을 만들지 못했어요." }, { status: 500 });
  }

  const validDates = new Set(days.map((d) => d.date));
  const seenDates = new Set<string>();
  const planDays = raw.days
    .filter((d) => validDates.has(d.date) && !seenDates.has(d.date) && (seenDates.add(d.date), true))
    .map((d) => ({ date: d.date, title: d.title.slice(0, 40), itemIds: closet.refsToIds(d.refs).slice(0, 5), note: d.note.slice(0, 200) }))
    .filter((d) => d.itemIds.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const packing = raw.packing
    .flatMap((p) => {
      const [id] = closet.refsToIds([p.ref]);
      return id ? [{ id, reason: p.reason.slice(0, 200) }] : [];
    })
    .filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i);
  // 날짜별 코디에 쓴 옷은 짐에서 빠지지 않게 보탠다
  for (const d of planDays) for (const id of d.itemIds) if (!packing.some((p) => p.id === id)) packing.push({ id, reason: `${d.date} 코디` });

  const plan: TripPlan = {
    summary: raw.summary.slice(0, 600),
    days: planDays,
    packing: packing.slice(0, 30),
    extras: raw.extras.map((x) => x.slice(0, 20)).filter(Boolean).slice(0, 5),
    missing: raw.missing.slice(0, 200),
    generatedAt: new Date().toISOString(),
  };

  const { error } = await supabase.from("trips").update({ plan }).eq("id", trip.id);
  if (error) return NextResponse.json({ error: "계획을 저장하지 못했어요." }, { status: 500 });
  if (plan.packing.length) {
    await supabase.from("trip_items").upsert(plan.packing.map((p) => ({ trip_id: trip.id, item_id: p.id })), { onConflict: "trip_id,item_id", ignoreDuplicates: true });
  }
  return NextResponse.json({ plan });
}
