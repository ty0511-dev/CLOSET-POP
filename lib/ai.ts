import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * AI 연결 — 키가 있는 쪽을 쓴다.
 *  - GEMINI_API_KEY    → Google Gemini API (무료 등급 가능)
 *  - ANTHROPIC_API_KEY → Claude API (유료)
 * 둘 다 없으면 화면에 'AI 연결 필요'를 보여 주고, 가짜 답을 만들지 않는다.
 */
export type AiProvider = "gemini" | "claude";
export function aiProvider(): AiProvider | null {
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  return null;
}
export const isAiConfigured = () => aiProvider() !== null;

/**
 * 앞 모델이 혼잡(503)·한도(429)·시간 초과면 다음 모델로 넘어간다.
 * '-latest' 별칭을 써서 Google이 버전을 바꿔도 계속 동작하게 한다. GEMINI_MODEL로 첫 모델을 바꿀 수 있다.
 */
// 무료 등급에서는 Flash가 자주 혼잡해서, 빠르고 안정적인 Flash-Lite를 먼저 쓴다 (2026-11-26 측정: Lite 2~3초, Flash 혼잡 시 20초+)
const GEMINI_MODELS = () => [...new Set([process.env.GEMINI_MODEL || "gemini-flash-lite-latest", "gemini-flash-latest"])];
const CLAUDE_MODEL = "claude-opus-5-5";
/** Gemini 재시도·대체 모델까지 포함한 최대 대기 시간 (API 라우트 maxDuration 60초보다 짧게) */
const GEMINI_BUDGET_MS = 52000;

/** 개발 중에만 AI 호출 경과를 .next/ai-debug.log에 남긴다 (키·사진 내용은 기록하지 않음) */
function debug(...parts: unknown[]) {
  console.error("[ai]", ...parts);
  if (process.env.NODE_ENV === "production") return;
  import("node:fs").then((fs) => fs.appendFileSync(".next/ai-debug.log", `${new Date().toISOString()} ${parts.map(String).join(" ")}\n`)).catch(() => {});
}

export class AiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export type Turn = { role: "user" | "assistant"; text: string };

/** 정해진 JSON 형식으로 답을 받는다. imageUrl은 마지막 질문에 붙는 사진. */
export async function askJson<T>(input: { system: string; turns: Turn[]; imageUrl?: string; schema: Record<string, unknown>; maxTokens?: number }): Promise<T> {
  const provider = aiProvider();
  if (!provider) throw new AiError("AI가 아직 연결되지 않았어요.", 503);
  debug("start", provider, provider === "gemini" ? GEMINI_MODELS().join(",") : CLAUDE_MODEL, input.imageUrl ? "with image" : "");
  const text = await (provider === "gemini" ? askGemini(input) : askClaude(input)).catch((e) => {
    debug("error", e instanceof AiError ? `${e.status} ${e.message}` : String(e).slice(0, 300));
    throw e;
  });
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AiError("AI 답변을 읽지 못했어요. 다시 시도해 주세요.", 502);
  }
}

// ---------------------------------------------------------------------------
// Google Gemini (REST: generateContent, 정해진 JSON 형식으로 답하게 함)
// ---------------------------------------------------------------------------

/** JSON Schema → Gemini responseSchema (대문자 타입, additionalProperties 미지원) */
function toGeminiSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(toGeminiSchema);
  if (!s || typeof s !== "object") return s;
  const outObj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s as Record<string, unknown>)) {
    if (k === "additionalProperties") continue;
    if (k === "type" && typeof v === "string") outObj.type = v.toUpperCase();
    else if (k === "properties" && v && typeof v === "object") outObj.properties = Object.fromEntries(Object.entries(v).map(([pk, pv]) => [pk, toGeminiSchema(pv)]));
    else outObj[k] = toGeminiSchema(v);
  }
  return outObj;
}

async function imagePart(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!res?.ok) throw new AiError("사진을 불러오지 못했어요.", 400);
  const mime = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  const data = Buffer.from(await res.arrayBuffer()).toString("base64");
  return { inline_data: { mime_type: mime, data } };
}

async function askGemini({ system, turns, imageUrl, schema, maxTokens = 8192 }: Parameters<typeof askJson>[0]): Promise<string> {
  const contents = await Promise.all(
    turns.map(async (t, i) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [...(imageUrl && i === turns.length - 1 ? [await imagePart(imageUrl)] : []), { text: t.text }],
    })),
  );
  const body = JSON.stringify({
    system_instruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { responseMimeType: "application/json", responseSchema: toGeminiSchema(schema), maxOutputTokens: maxTokens },
  });
  const models = GEMINI_MODELS();
  // 서버 함수 제한(60초) 안에서 끝나도록 전체 마감 시간을 둔다
  const deadline = Date.now() + GEMINI_BUDGET_MS;
  let res: Response | null = null;
  for (const [i, model] of models.entries()) {
    const last = i === models.length - 1;
    // 첫 모델이 잠깐 혼잡(빠른 429·500·503)하면 1.5초 쉬고 같은 모델로 한 번 더 — 시간 초과면 바로 다음 모델로
    for (let attempt = 0; attempt < (i === 0 ? 2 : 1); attempt++) {
      const left = deadline - Date.now();
      if (left < 5000) break;
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
          body,
          signal: AbortSignal.timeout(Math.min(last ? 30000 : 22000, left)),
        });
      } catch {
        debug("gemini", model, "timeout");
        res = null;
        break;
      }
      if (res.ok || ![429, 500, 503].includes(res.status)) break;
      if (attempt === 0 && i === 0) {
        debug("gemini", model, res.status, "→ 잠시 후 다시 시도");
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    if (res && (res.ok || ![429, 500, 503].includes(res.status))) break;
    if (!last) debug("gemini", model, res?.status ?? "timeout", "→ 다음 모델로");
  }
  if (!res) throw new AiError("AI 서버가 바빠요. 잠시 후 다시 시도해 주세요.", 502);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; status?: string } };
    const msg = body.error?.message ?? "";
    debug("gemini fail", res.status, body.error?.status, msg.slice(0, 300));
    if (res.status === 429) throw new AiError("AI 무료 사용 한도에 잠시 걸렸어요. 1분쯤 뒤에 다시 시도해 주세요.", 429);
    if (msg.includes("API key") || res.status === 401 || res.status === 403) throw new AiError("AI 키가 올바르지 않아요. 운영자에게 알려 주세요.", 503);
    if (res.status === 404) throw new AiError("AI 모델 설정이 올바르지 않아요. 운영자에게 알려 주세요.", 503);
    if (res.status === 400) throw new AiError("사진이나 입력을 AI가 읽지 못했어요.", 400);
    throw new AiError("AI 서버가 바빠요. 잠시 후 다시 시도해 주세요.", 502);
  }
  const j = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (j.promptFeedback?.blockReason) throw new AiError("AI가 이 요청에 답하지 않았어요. 다른 사진이나 질문으로 시도해 주세요.", 422);
  const c = j.candidates?.[0];
  if (c?.finishReason === "MAX_TOKENS") throw new AiError("AI 답변이 너무 길어 중간에 끊겼어요. 다시 시도해 주세요.", 502);
  if (c?.finishReason && !["STOP", "FINISH_REASON_UNSPECIFIED"].includes(c.finishReason)) throw new AiError("AI가 이 요청에 답하지 않았어요. 다른 사진이나 질문으로 시도해 주세요.", 422);
  const text = (c?.content?.parts ?? []).filter((p) => !p.thought && p.text).map((p) => p.text).join("");
  if (!text) throw new AiError("AI가 빈 답을 보냈어요. 다시 시도해 주세요.", 502);
  return text;
}

// ---------------------------------------------------------------------------
// Claude (Anthropic SDK, structured outputs + 서버 측 대체 모델 fallbacks)
// ---------------------------------------------------------------------------

let claude: Anthropic | null = null;

async function askClaude({ system, turns, imageUrl, schema, maxTokens = 6000 }: Parameters<typeof askJson>[0]): Promise<string> {
  claude ??= new Anthropic();
  const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((t, i) => ({
    role: t.role,
    content: imageUrl && i === turns.length - 1 ? [{ type: "image", source: { type: "url", url: imageUrl } }, { type: "text", text: t.text }] : t.text,
  }));
  let res: Anthropic.Beta.BetaMessage;
  try {
    res = await claude.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system,
      messages,
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new AiError("AI 키가 올바르지 않아요. 운영자에게 알려 주세요.", 503);
    if (e instanceof Anthropic.RateLimitError) throw new AiError("AI 요청이 많아요. 잠시 후 다시 시도해 주세요.", 429);
    if (e instanceof Anthropic.BadRequestError) throw new AiError("사진이나 입력을 AI가 읽지 못했어요.", 400);
    if (e instanceof Anthropic.APIError) throw new AiError("AI 서버에 문제가 있어요. 잠시 후 다시 시도해 주세요.", 502);
    throw new AiError("AI 서버에 연결하지 못했어요.", 502);
  }
  if (res.stop_reason === "refusal") throw new AiError("AI가 이 요청에 답하지 않았어요. 다른 사진이나 질문으로 시도해 주세요.", 422);
  if (res.stop_reason === "max_tokens") throw new AiError("AI 답변이 너무 길어 중간에 끊겼어요. 다시 시도해 주세요.", 502);
  return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
}

// ---------------------------------------------------------------------------
// 1인당 하루 AI 사용 횟수 제한 (DB 함수 consume_ai_quota, 한국 시간 기준)
// ---------------------------------------------------------------------------

export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 30);

/** 1회 사용을 기록한다. 한도를 넘었으면 AiError(429). */
export async function consumeAiQuota(supabase: { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> }) {
  const { data, error } = await supabase.rpc("consume_ai_quota", { p_limit: AI_DAILY_LIMIT });
  if (error) {
    // 한도 표를 아직 만들지 않았으면(마이그레이션 전) 제한 없이 진행
    console.error("[ai quota]", error.message);
    return;
  }
  if (typeof data === "number" && data < 0) throw new AiError(`오늘 AI 사용 횟수(${AI_DAILY_LIMIT}회)를 모두 썼어요. 내일 다시 이용해 주세요.`, 429);
}
