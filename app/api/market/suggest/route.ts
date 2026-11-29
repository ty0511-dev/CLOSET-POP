// 판매글 AI 추천 — 옷 사진·옷장 정보로 제목·설명·추천 가격(AI 추정)을 만든다. 저장은 하지 않는다.
import { NextResponse, type NextRequest } from "next/server";
import { AiError, askJson, consumeAiQuota, isAiConfigured } from "@/lib/ai";
import { categoryLabel, colorLabel, publicImageUrl, seasonLabel, styleLabel, type Cloth } from "@/lib/closet-meta";
import { conditionLabel, MAX_PRICE } from "@/lib/market-meta";
import { supabaseServer } from "@/lib/supabase/server";

export const maxDuration = 60;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["is_clothing", "title", "description", "price_low", "price_high", "price", "price_reason"],
  properties: {
    is_clothing: { type: "boolean", description: "사진의 주된 대상이 옷·신발·가방·액세서리인지" },
    title: { type: "string", description: "판매글 제목, 40자 이내. 브랜드·종류·색 위주, 과장 금지" },
    description: { type: "string", description: "판매글 본문 3~6줄, 줄마다 줄바꿈(\n)으로 나눈다. 상품 특징(색·소재·핏·계절), 착용감, 코디 팁, 거래 안내 문장. 사용자가 알려 주지 않은 하자·구매처·구매 가격은 지어내지 않는다" },
    price_low: { type: "integer", description: "예상 중고 판매가 범위 하한(원), 1,000원 단위" },
    price_high: { type: "integer", description: "예상 중고 판매가 범위 상한(원), 1,000원 단위" },
    price: { type: "integer", description: "추천 판매가(원), 범위 안, 1,000원 단위" },
    price_reason: { type: "string", description: "가격을 이렇게 본 이유 한두 문장 (브랜드·종류·상태·사용 기간 근거)" },
  },
};

type Raw = { is_clothing: boolean; title: string; description: string; price_low: number; price_high: number; price: number; price_reason: string };

const round = (n: number) => Math.max(0, Math.min(MAX_PRICE, Math.round(Number(n) / 1000) * 1000 || 0));

export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { clothId?: string; imagePath?: string; title?: string; category?: string; condition?: string; size?: string };

  // 옷장 옷이면 서버에서 본인 옷인지 확인하고 정보를 읽는다
  let cloth: Cloth | null = null;
  let wearCount = 0;
  if (body.clothId) {
    const { data } = await supabase.from("clothes").select("*").eq("id", body.clothId).eq("owner_id", user.id).maybeSingle();
    if (!data) return NextResponse.json({ error: "옷을 찾을 수 없어요." }, { status: 404 });
    cloth = data as Cloth;
    const { count } = await supabase.from("wear_logs").select("cloth_id", { count: "exact", head: true }).eq("cloth_id", cloth.id);
    wearCount = count ?? 0;
  }
  const imageUrl = cloth?.image_path
    ? publicImageUrl("closet", cloth.image_path)
    : body.imagePath && body.imagePath.startsWith(`${user.id}/`) && !body.imagePath.includes("..")
      ? publicImageUrl("community", body.imagePath)
      : null;
  if (!imageUrl) return NextResponse.json({ error: "상품 사진을 먼저 올려 주세요." }, { status: 400 });

  const category = cloth?.category ?? body.category ?? "";
  // CLOSET POP 마켓에서 같은 종류가 실제로 팔린 가격 (3건 이상일 때만 참고)
  let market: { count: number; avg: number } | null = null;
  if (category) {
    const { data: sold } = await supabase.from("listings").select("price").eq("category", category).eq("status", "sold").gt("price", 0).order("sold_at", { ascending: false }).limit(50);
    const prices = (sold ?? []).map((x: { price: number }) => x.price);
    if (prices.length >= 3) market = { count: prices.length, avg: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length / 1000) * 1000 };
  }

  const months = cloth ? Math.max(0, Math.floor((Date.now() - new Date(cloth.created_at).getTime()) / (30 * 86400000))) : null;
  const facts = [
    cloth ? `옷장 등록 이름: ${cloth.name}` : body.title ? `사용자가 적은 상품명: ${body.title.slice(0, 40)}` : "",
    cloth?.brand ? `브랜드: ${cloth.brand}` : "",
    category ? `종류: ${categoryLabel(category)}` : "",
    cloth?.colors.length ? `색: ${cloth.colors.map(colorLabel).join("/")}` : "",
    cloth?.material ? `소재: ${cloth.material}` : "",
    cloth?.seasons.length ? `계절: ${cloth.seasons.map(seasonLabel).join("/")}` : "",
    cloth?.styles.length ? `스타일: ${cloth.styles.map(styleLabel).join("/")}` : "",
    body.condition ? `판매자가 고른 상품 상태: ${conditionLabel(body.condition)}` : "",
    body.size ? `사이즈: ${body.size.slice(0, 20)}` : "",
    cloth ? `옷장에 등록한 지 약 ${months}개월, 기록된 착용 ${wearCount}회` : "",
    market ? `참고: 이 서비스 중고마켓에서 같은 종류가 최근 ${market.count}건 평균 ${market.avg.toLocaleString()}원에 판매됨` : "",
  ].filter(Boolean).join("\n");

  const system = `너는 CLOSET POP 중고마켓의 판매글 작성 도우미다. 판매자가 자기 옷을 팔 수 있게 판매글 초안과 예상 중고 가격을 제안한다.
규칙:
- 사진과 아래 정보에 있는 사실만 쓴다. 하자·구매처·구매 가격·정품 여부처럼 모르는 내용은 지어내지 않는다.
- 상품 상태는 판매자가 고른 값을 그대로 쓰고, 사진만으로 상태를 단정하지 않는다.
- 가격은 한국 중고 의류 거래 기준의 '예상치'다. 브랜드·종류·상태·사용 기간을 근거로 보수적으로 잡는다. 모르는 브랜드면 일반 의류 기준으로 잡는다.
- 제목은 검색이 잘 되게 브랜드·종류·색 위주로 담백하게, 과장 표현(최저가, 급처, 무조건 등) 금지.
- 본문은 친근한 존댓말로 한 줄에 한 문장씩 쓰고(줄바꿈으로 구분), 마지막 줄에 '궁금한 점은 채팅으로 편하게 물어봐 주세요.' 같은 안내를 넣는다.`;

  try {
    if (!isAiConfigured()) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
    await consumeAiQuota(supabase);
    const r = await askJson<Raw>({ system, schema: SCHEMA, imageUrl, maxTokens: 2048, turns: [{ role: "user", text: `이 상품의 판매글 초안과 예상 가격을 만들어 줘.\n${facts}` }] });
    if (!r.is_clothing) return NextResponse.json({ error: "사진에서 옷을 찾지 못했어요. 옷이 잘 보이는 사진으로 다시 시도해 주세요." }, { status: 422 });
    let low = round(r.price_low), high = round(r.price_high);
    if (low > high) [low, high] = [high, low];
    const price = Math.min(high, Math.max(low, round(r.price)));
    return NextResponse.json({
      title: r.title.trim().slice(0, 40),
      description: r.description.trim().slice(0, 1000),
      priceLow: low,
      priceHigh: high,
      price,
      priceReason: r.price_reason.trim().slice(0, 300),
      market,
    });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 추천에 실패했어요." }, { status: 500 });
  }
}
