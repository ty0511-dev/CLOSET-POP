// 예시 옷장 AI 코디 체험 — 로그인 없이, 고정된 예시 옷장(lib/demo-closet.ts)으로만 코디를 추천한다.
// 회원 데이터에 접근하거나 저장하지 않는다. 남용을 막으려고 방문자별·전체 하루 횟수를 제한한다.
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { AiError, askJson, isAiConfigured, type Turn } from "@/lib/ai";
import { categoryLabel, colorLabel, seasonLabel, styleLabel } from "@/lib/closet-meta";
import { DEMO_CLOTHES, DEMO_DAILY_LIMIT } from "@/lib/demo-closet";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60;

/** 전체 하루 체험 횟수 (방문자당 한도는 DEMO_DAILY_LIMIT) */
const DEMO_TOTAL_LIMIT = 200;

type AiOutfit = { title: string; occasion: string; item_refs: string[]; reason: string; missing: string };

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reply", "outfits"],
  properties: {
    reply: { type: "string", description: "사용자에게 하는 한국어 답변. 2~4문장, 친근한 존댓말" },
    outfits: {
      type: "array",
      description: "추천 코디 1~3개",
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

const closetText = DEMO_CLOTHES.map((c, i) =>
  [`c${i + 1}.`, categoryLabel(c.category), c.name, `색: ${c.colors.map(colorLabel).join("/")}`, `계절: ${c.seasons.map(seasonLabel).join("/")}`, `스타일: ${c.styles.map(styleLabel).join("/")}`, c.material ? `소재: ${c.material}` : ""].filter(Boolean).join(" | "),
).join("\n");

function visitorKey(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return "ip:" + createHash("sha256").update(`closetpop-demo:${ip}`).digest("hex").slice(0, 32);
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { turns?: Turn[] };
  const turns = (body.turns ?? [])
    .filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.text === "string" && t.text.trim())
    .slice(-6)
    .map((t) => ({ role: t.role, text: t.text.slice(0, 300) }));
  while (turns.length && turns[0].role !== "user") turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== "user") return NextResponse.json({ error: "어떤 코디가 필요한지 입력해 주세요." }, { status: 400 });

  if (!isAiConfigured()) return NextResponse.json({ error: "AI가 아직 연결되지 않았어요." }, { status: 503 });

  // 체험 횟수 확인 (DB 설정 전이거나 오류면 안전하게 막는다)
  try {
    const { data, error } = await supabaseAdmin().rpc("consume_demo_quota", { p_key: visitorKey(request), p_limit: DEMO_DAILY_LIMIT, p_total_limit: DEMO_TOTAL_LIMIT });
    if (error) return NextResponse.json({ error: "체험 기능을 준비 중이에요. 잠시 후 다시 시도해 주세요." }, { status: 503 });
    if (data !== true) return NextResponse.json({ error: `오늘 체험 횟수(${DEMO_DAILY_LIMIT}회)를 모두 썼어요. 가입하면 내 옷장으로 계속 이용할 수 있어요.`, limit: true }, { status: 429 });
  } catch {
    return NextResponse.json({ error: "체험 기능을 준비 중이에요. 잠시 후 다시 시도해 주세요." }, { status: 503 });
  }

  const system = `너는 CLOSET POP의 퍼스널 스타일리스트다. 지금은 로그인하지 않은 방문자가 '예시 옷장'으로 AI 코디를 체험하는 중이다.
규칙:
- 코디에는 아래 예시 옷장 목록의 번호(c1, c2 …)만 쓴다. 목록에 없는 옷을 지어내지 않는다.
- 한 코디에 같은 카테고리를 겹치지 않는다(아우터·가방은 상의와 함께 가능). 원피스는 상의·하의를 대신한다.
- 기본 구성은 (상의+하의) 또는 원피스, 가능하면 신발. 추우면 아우터를 넣는다.
- 날씨 정보가 주어지지 않았으면 날씨를 추측해서 단정하지 않는다.
- 패션과 상관없는 요청에는 정중히 코디 이야기로 돌린다.

예시 옷장 (${DEMO_CLOTHES.length}벌):
${closetText}`;

  try {
    const r = await askJson<{ reply: string; outfits: AiOutfit[] }>({ system, turns, schema: SCHEMA, maxTokens: 4096 });
    const outfits = r.outfits
      .map((o) => ({
        title: o.title.slice(0, 40),
        occasion: o.occasion.slice(0, 60),
        reason: o.reason.slice(0, 500),
        missing: o.missing.slice(0, 200),
        itemIds: [...new Set(o.item_refs.map((ref) => DEMO_CLOTHES[Number(ref.trim().replace(/^c/, "")) - 1]?.id).filter((x): x is string => Boolean(x)))],
      }))
      .filter((o) => o.itemIds.length >= 2)
      .slice(0, 3);
    return NextResponse.json({ reply: r.reply, outfits });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 추천에 실패했어요." }, { status: 500 });
  }
}
