import "server-only";
import { categoryLabel, colorLabel, seasonLabel, styleLabel, type Cloth } from "./closet-meta";

type Db = Awaited<ReturnType<typeof import("./supabase/server").supabaseServer>>;

function closetLine(ref: string, c: Cloth) {
  const parts = [
    categoryLabel(c.category),
    c.name,
    c.colors.length ? `색: ${c.colors.map(colorLabel).join("/")}` : "",
    c.seasons.length ? `계절: ${c.seasons.map(seasonLabel).join("/")}` : "",
    c.styles.length ? `스타일: ${c.styles.map(styleLabel).join("/")}` : "",
    c.material ? `소재: ${c.material}` : "",
    c.memo ? `메모: ${c.memo}` : "",
  ].filter(Boolean);
  return `${ref}. ${parts.join(" | ")}`;
}

/**
 * AI에게 줄 내 옷장 목록. 옷 id 대신 짧은 번호(c1, c2 …)를 쓰고, 답을 받은 뒤 refsToIds로 되돌린다.
 * (AI가 목록에 없는 옷을 지어내면 번호가 매칭되지 않아 자동으로 빠진다)
 */
export async function loadClosetForAi(supabase: Db, userId: string) {
  const { data, error } = await supabase
    .from("clothes")
    .select("id, name, category, colors, seasons, styles, material, memo")
    .eq("owner_id", userId)
    .neq("sale_status", "sold") // 판매 완료된 옷은 코디·여행·구매 판단에서 뺀다
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) return null;
  const clothes = (data ?? []) as Cloth[];
  const refToId = new Map<string, string>();
  const lines = clothes.map((c, i) => {
    const ref = `c${i + 1}`;
    refToId.set(ref, c.id);
    return closetLine(ref, c);
  });
  const refsToIds = (refs: string[]) => [...new Set(refs.map((r) => refToId.get(r.trim())).filter((id): id is string => Boolean(id)))];
  const refOf = (id: string) => {
    const i = clothes.findIndex((c) => c.id === id);
    return i >= 0 ? `c${i + 1}` : null;
  };
  return { clothes, text: lines.join("\n"), refsToIds, refOf };
}
