import { NextResponse, type NextRequest } from "next/server";
import { AiError, askJson, consumeAiQuota, isAiConfigured } from "@/lib/ai";
import { loadClosetForAi } from "@/lib/closet-ai";
import { CATEGORIES, publicImageUrl } from "@/lib/closet-meta";
import type { BuyResult } from "@/lib/buy-meta";
import { supabaseServer } from "@/lib/supabase/server";

export const maxDuration = 60; // AI 모델 2개를 차례로 시도할 수 있게 넉넉히

const REF_REASON = {
  type: "object",
  additionalProperties: false,
  required: ["ref", "reason"],
  properties: {
    ref: { type: "string", description: "옷장 목록 번호 (c1, c2 …)" },
    reason: { type: "string", description: "한 문장" },
  },
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["is_clothing", "item_summary", "category", "verdict", "score", "summary", "pairs", "similar", "outfits", "caution"],
  properties: {
    is_clothing: { type: "boolean", description: "사진의 주된 대상이 옷·신발·가방·액세서리인지" },
    item_summary: { type: "string", description: "사려는 아이템 설명 (종류·색·핏·스타일), 30자 이내" },
    category: { type: "string", enum: CATEGORIES.map((c) => c.key) },
    verdict: { type: "string", enum: ["buy", "think", "skip"], description: "buy=사도 좋음, think=고민 필요, skip=다시 생각" },
    score: { type: "integer", description: "내 옷장 기준 활용도 0~100" },
    summary: { type: "string", description: "결론과 근거 2~3문장, 친근한 존댓말" },
    pairs: { type: "array", items: REF_REASON, description: "함께 입기 좋은 내 옷 0~5개" },
    similar: { type: "array", items: REF_REASON, description: "이미 가진 비슷한 옷 0~3개 (겹치면 구매 필요성이 낮아짐)" },
    outfits: {
      type: "array",
      description: "이 아이템 + 내 옷으로 만든 코디 0~2개",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "refs", "reason"],
        properties: {
          title: { type: "string", description: "코디 이름, 15자 이내" },
          refs: { type: "array", items: { type: "string" }, description: "함께 입을 내 옷 번호 1~4개 (사려는 아이템은 제외)" },
          reason: { type: "string", description: "한 문장" },
        },
      },
    },
    caution: { type: "string", description: "사기 전에 확인할 점 (소재·관리·사이즈 등) 한 문장, 없으면 빈 문자열" },
  },
};

type Raw = {
  is_clothing: boolean;
  item_summary: string;
  category: string;
  verdict: "buy" | "think" | "skip";
  score: number;
  summary: string;
  pairs: { ref: string; reason: string }[];
  similar: { ref: string; reason: string }[];
  outfits: { title: string; refs: string[]; reason: string }[];
  caution: string;
};

export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { imagePath?: string; name?: string; price?: number | null; link?: string; memo?: string };
  const name = (body.name ?? "").trim().slice(0, 60);
  const price = typeof body.price === "number" && body.price >= 0 && body.price < 100_000_000 ? Math.round(body.price) : null;
  const link = (body.link ?? "").trim().slice(0, 500);
  const memo = (body.memo ?? "").trim().slice(0, 300);
  if (!body.imagePath || !body.imagePath.startsWith(`${user.id}/`) || body.imagePath.includes("..")) {
    return NextResponse.json({ error: "사려는 옷 사진을 먼저 올려 주세요." }, { status: 400 });
  }
  if (!name) return NextResponse.json({ error: "상품 이름을 입력해 주세요." }, { status: 400 });

  const closet = await loadClosetForAi(supabase, user.id);
  if (!closet) return NextResponse.json({ error: "옷장을 불러오지 못했어요." }, { status: 500 });

  const system = `너는 CLOSET POP의 쇼핑 상담가다. 사용자가 사려는 옷 사진을 보고, 이미 가진 옷장과 비교해 살지 말지 솔직하게 조언한다.
판단 기준:
- 가진 옷과 몇 가지 코디가 나오는지 (많을수록 활용도가 높다)
- 이미 비슷한 옷(같은 종류·비슷한 색·비슷한 스타일)이 있는지 (있으면 구매 필요성이 낮다)
- 가격이 주어지면 활용도 대비 가격도 고려한다
규칙:
- pairs·similar·outfits에는 아래 옷장 목록의 번호(c1, c2 …)만 쓴다. 목록에 없는 옷을 지어내지 않는다.
- 옷장이 비어 있거나 적으면 그 사실을 말하고, 아이템 자체의 범용성으로 판단한다.
- 구매를 부추기지도, 무조건 말리지도 않는다. 근거를 들어 균형 있게 말한다.
- 사진이 옷이 아니면 is_clothing을 false로 한다.

사용자의 옷장 (${closet.clothes.length}벌):
${closet.text || "(아직 등록한 옷이 없음)"}`;

  const ask = [
    `사려는 아이템: ${name}`,
    price !== null ? `가격: ${price.toLocaleString()}원` : "",
    memo ? `고민 메모: ${memo}` : "",
    "이 옷, 살까요 말까요?",
  ].filter(Boolean).join("\n");

  let raw: Raw;
  try {
    if (!isAiConfigured()) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
    await consumeAiQuota(supabase);
    raw = await askJson<Raw>({ system, schema: SCHEMA, imageUrl: publicImageUrl("community", body.imagePath)!, turns: [{ role: "user", text: ask }] });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 분석에 실패했어요." }, { status: 500 });
  }
  if (!raw.is_clothing) return NextResponse.json({ error: "옷 사진이 아닌 것 같아요. 상품이 잘 보이는 사진으로 다시 시도해 주세요." }, { status: 422 });

  const mapRefs = (xs: { ref: string; reason: string }[], max: number) =>
    xs.flatMap((x) => {
      const [id] = closet.refsToIds([x.ref]);
      return id ? [{ id, reason: x.reason.slice(0, 200) }] : [];
    }).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i).slice(0, max);

  const result: BuyResult = {
    itemSummary: raw.item_summary.slice(0, 60),
    category: raw.category,
    verdict: (["buy", "think", "skip"] as const).includes(raw.verdict) ? raw.verdict : "think",
    score: Math.max(0, Math.min(100, Math.round(raw.score))),
    summary: raw.summary.slice(0, 600),
    pairs: mapRefs(raw.pairs, 5),
    similar: mapRefs(raw.similar, 3),
    outfits: raw.outfits.slice(0, 2).map((o) => ({ title: o.title.slice(0, 40), itemIds: closet.refsToIds(o.refs).slice(0, 4), reason: o.reason.slice(0, 200) })).filter((o) => o.itemIds.length > 0),
    caution: raw.caution.slice(0, 200),
    closetSize: closet.clothes.length,
  };

  // 결과 저장 (RLS: 본인 기록만)
  const { data, error } = await supabase
    .from("purchase_checks")
    .insert({ owner_id: user.id, image_path: body.imagePath, product_name: name, price, link, ai_result: result })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: "분석 결과를 저장하지 못했어요." }, { status: 500 });
  return NextResponse.json({ id: data.id, result });
}
