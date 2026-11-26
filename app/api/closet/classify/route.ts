import { NextResponse, type NextRequest } from "next/server";
import { AiError, askJson, isAiConfigured, consumeAiQuota } from "@/lib/ai";
import { CATEGORIES, COLORS, publicImageUrl, SEASONS, STYLES, type ClothDraft } from "@/lib/closet-meta";
import { supabaseServer } from "@/lib/supabase/server";

const keys = (list: readonly { key: string }[]) => list.map((x) => x.key);

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["is_clothing", "name", "category", "colors", "seasons", "styles", "material"],
  properties: {
    is_clothing: { type: "boolean", description: "사진의 주된 대상이 옷·신발·가방·액세서리인지" },
    name: { type: "string", description: "옷장에 표시할 짧은 한국어 이름 (예: 네이비 울 니트, 화이트 스니커즈). 20자 이내" },
    category: { type: "string", enum: keys(CATEGORIES) },
    colors: { type: "array", items: { type: "string", enum: keys(COLORS) }, description: "주요 색 1~3개, 많이 차지하는 순" },
    seasons: { type: "array", items: { type: "string", enum: keys(SEASONS) }, description: "입기 좋은 계절" },
    styles: { type: "array", items: { type: "string", enum: keys(STYLES) }, description: "어울리는 스타일 1~3개" },
    material: { type: "string", description: "추정 소재 (예: 면, 데님, 울, 니트, 가죽). 모르면 빈 문자열" },
  },
};

const SYSTEM = `너는 옷장 정리 앱의 의류 분류 담당이다. 사진 한 장을 보고 옷장 항목 정보를 채운다.
- 사진 속 주된 아이템 하나만 분류한다. 사람이 입고 있으면 가장 눈에 띄는 아이템을 고른다.
- 색은 실제 원단 색 기준으로, 조명 때문에 생긴 색감은 무시한다. 무늬가 뚜렷하면 pattern을 포함한다.
- 계절은 두께·소재·소매 길이로 판단한다. 사계절 아이템이면 네 계절 모두 넣는다.
- 옷이 아닌 사진이면 is_clothing을 false로 하고 나머지는 가장 그럴듯한 값으로 채운다.`;

export const maxDuration = 60; // AI 모델 2개를 차례로 시도할 수 있게 넉넉히

export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { imagePath } = (await request.json().catch(() => ({}))) as { imagePath?: string };
  // 본인 폴더의 사진만 분석한다
  if (!imagePath || !imagePath.startsWith(`${user.id}/`) || imagePath.includes("..")) {
    return NextResponse.json({ error: "사진을 먼저 올려 주세요." }, { status: 400 });
  }

  try {
    if (!isAiConfigured()) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
    await consumeAiQuota(supabase);
    const r = await askJson<{ is_clothing: boolean } & Pick<ClothDraft, "name" | "category" | "colors" | "seasons" | "styles" | "material">>({
      system: SYSTEM,
      schema: SCHEMA,
      imageUrl: publicImageUrl("closet", imagePath)!,
      turns: [{ role: "user", text: "이 사진의 아이템을 분류해 줘." }],
    });
    if (!r.is_clothing) return NextResponse.json({ error: "옷 사진이 아닌 것 같아요. 옷이 잘 보이는 사진으로 다시 시도해 주세요." }, { status: 422 });
    const result: Partial<ClothDraft> = {
      name: r.name.slice(0, 40),
      category: r.category,
      colors: [...new Set(r.colors)].slice(0, 3),
      seasons: [...new Set(r.seasons)],
      styles: [...new Set(r.styles)].slice(0, 3),
      material: r.material.slice(0, 30),
      ai_tagged: true,
    };
    return NextResponse.json({ result });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "AI 분석에 실패했어요." }, { status: 500 });
  }
}
