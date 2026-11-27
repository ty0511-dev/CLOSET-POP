import { NextResponse, type NextRequest } from "next/server";
import { AiError, askJson, isAiConfigured, consumeAiQuota, type Turn } from "@/lib/ai";
import { loadClosetForAi } from "@/lib/closet-ai";
import { supabaseServer } from "@/lib/supabase/server";

export const maxDuration = 60; // AI 모델 2개를 차례로 시도할 수 있게 넉넉히

type AiOutfit = { title: string; occasion: string; item_refs: string[]; reason: string; missing: string };

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reply", "outfits"],
  properties: {
    reply: { type: "string", description: "사용자에게 하는 한국어 답변. 2~4문장, 친근한 존댓말" },
    outfits: {
      type: "array",
      description: "추천 코디 0~3개. 코디 추천이 필요 없는 질문이면 빈 배열",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "occasion", "item_refs", "reason", "missing"],
        properties: {
          title: { type: "string", description: "코디 이름, 15자 이내" },
          occasion: { type: "string", description: "어울리는 상황, 20자 이내" },
          item_refs: { type: "array", items: { type: "string" }, description: "옷장 목록의 번호(c1, c2 …)만 사용. 2~5개" },
          reason: { type: "string", description: "이 조합을 고른 이유. 색·핏·날씨 관점으로 1~2문장" },
          missing: { type: "string", description: "옷장에 없어서 아쉬운 아이템이 있으면 한 줄로, 없으면 빈 문자열" },
        },
      },
    },
  },
};

export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { turns?: Turn[]; weather?: string; focusId?: string };
  const turns = (body.turns ?? [])
    .filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.text === "string" && t.text.trim())
    .slice(-12)
    .map((t) => ({ role: t.role, text: t.text.slice(0, 800) }));
  while (turns.length && turns[0].role !== "user") turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== "user") return NextResponse.json({ error: "질문을 입력해 주세요." }, { status: 400 });

  const closet = await loadClosetForAi(supabase, user.id);
  if (!closet) return NextResponse.json({ error: "옷장을 불러오지 못했어요." }, { status: 500 });
  const { clothes } = closet;
  if (clothes.length < 2) return NextResponse.json({ error: "코디를 추천하려면 옷장에 옷이 2벌 이상 있어야 해요." }, { status: 400 });
  const focus = body.focusId ? clothes.findIndex((c) => c.id === body.focusId) : -1;

  const system = `너는 CLOSET POP의 퍼스널 스타일리스트다. 사용자가 이미 가진 옷만으로 코디를 짠다.
규칙:
- 코디에는 아래 옷장 목록의 번호(c1, c2 …)만 쓴다. 목록에 없는 옷을 지어내지 않는다.
- 한 코디에 같은 카테고리를 겹치지 않는다(아우터·액세서리는 상의와 함께 가능). 원피스는 상의·하의를 대신한다.
- 기본 구성은 (상의+하의) 또는 원피스, 가능하면 신발. 날씨가 추우면 아우터를 넣는다.
- 날씨 정보가 주어지면 기온·비를 반드시 반영하고, 주어지지 않았으면 날씨를 추측해서 단정하지 않는다.
- 옷장이 부족해 좋은 조합이 안 나오면 솔직하게 말하고 missing에 필요한 아이템을 적는다. 구매를 강요하지 않는다.
- 패션과 상관없는 요청에는 정중히 옷장·코디 이야기로 돌린다.

사용자의 옷장 (${clothes.length}벌):
${closet.text}`;

  const context = [
    body.weather ? `[오늘 날씨: ${body.weather.slice(0, 120)}]` : "",
    focus >= 0 ? `[이 옷을 꼭 포함해서 추천: c${focus + 1}. ${clothes[focus].name}]` : "",
  ].filter(Boolean).join("\n");

  const aiTurns: Turn[] = turns.map((t, i) => ({ role: t.role, text: i === turns.length - 1 && context ? `${context}\n${t.text}` : t.text }));

  try {
    if (!isAiConfigured()) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
    await consumeAiQuota(supabase);
    const r = await askJson<{ reply: string; outfits: AiOutfit[] }>({ system, turns: aiTurns, schema: SCHEMA });
    const outfits = r.outfits
      .map((o) => ({
        title: o.title.slice(0, 40),
        occasion: o.occasion.slice(0, 60),
        reason: o.reason.slice(0, 500),
        missing: o.missing.slice(0, 200),
        itemIds: closet.refsToIds(o.item_refs),
      }))
      .filter((o) => o.itemIds.length >= 2)
      .slice(0, 3);
    return NextResponse.json({ reply: r.reply, outfits });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 추천에 실패했어요." }, { status: 500 });
  }
}
