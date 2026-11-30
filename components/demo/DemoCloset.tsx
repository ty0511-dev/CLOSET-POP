"use client";
// 예시 옷장 체험 — 로그인 없이 고정된 예시 옷으로 AI 코디를 받아 본다. 아무것도 저장하지 않는다.
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Info, Send, Sparkles } from "lucide-react";
import { categoryLabel } from "@/lib/closet-meta";
import { DEMO_CLOTHES, DEMO_DAILY_LIMIT, type DemoCloth } from "@/lib/demo-closet";
import { useSession } from "@/lib/session";
import { Banner, Button, Container, LinkButton, PageHead } from "@/components/ui";

const QUICK = ["오늘 출근룩 추천해 줘", "주말 데이트 코디", "비 오는 날 편한 코디", "격식 있는 저녁 약속"];

type Outfit = { title: string; occasion: string; reason: string; missing: string; itemIds: string[] };
type Turn = { role: "user" | "assistant"; text: string };

const byId = new Map(DEMO_CLOTHES.map((c) => [c.id, c]));

function DemoImage({ c, className = "" }: { c: DemoCloth; className?: string }) {
  return (
    <div className={`relative aspect-square overflow-hidden bg-mist ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 사이트에 포함된 작은 예시 이미지 */}
      <img src={c.image} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
    </div>
  );
}

export function DemoCloset() {
  const session = useSession();
  const loggedIn = Boolean(session.user);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [results, setResults] = useState<{ ask: string; reply: string; outfits: Outfit[] }[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    setError(null);
    const next: Turn[] = [...turns, { role: "user", text: q }];
    const res = await fetch("/api/demo/stylist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns: next }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(j.error ?? "AI 추천에 실패했어요. 잠시 후 다시 시도해 주세요.");
    setInput("");
    setTurns([...next, { role: "assistant", text: j.reply }]);
    setResults((r) => [...r, { ask: q, reply: j.reply, outfits: j.outfits ?? [] }]);
  };

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead eyebrow="DEMO CLOSET" title="예시 옷장으로 AI 코디 체험" desc="로그인하지 않아도 미리 준비된 예시 옷으로 AI 코디를 받아 볼 수 있어요." />

      {/* 예시라는 것을 분명하게 */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-4 text-white">
        <p className="flex items-start gap-2 text-sm leading-relaxed">
          <Info size={17} className="mt-0.5 shrink-0" />
          <span>
            <b>예시 옷장이에요.</b> 실제 회원의 옷장과 별개이고, 여기서 받은 코디는 <b>어디에도 저장되지 않아요.</b>
          </span>
        </p>
        <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">하루 {DEMO_DAILY_LIMIT}회 체험</span>
      </div>

      {/* 예시 옷 */}
      <section className="mt-8">
        <h2 className="font-bold">예시 옷장 <span className="text-sub">{DEMO_CLOTHES.length}벌</span></h2>
        <ul className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-7 md:overflow-visible md:px-0 lg:grid-cols-[repeat(13,minmax(0,1fr))]">
          {DEMO_CLOTHES.map((c) => (
            <li key={c.id} className="w-24 shrink-0 md:w-auto">
              <DemoImage c={c} className="rounded-xl" />
              <p className="mt-1 truncate text-[11px] font-bold">{c.name}</p>
              <p className="text-[10px] text-sub">{categoryLabel(c.category)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* AI 코디 체험 */}
      <section className="mt-10 rounded-3xl bg-mist p-5 md:p-8">
        <p className="inline-flex items-center gap-1.5 text-sm font-bold"><Sparkles size={16} /> 이 옷장으로 AI 코디 받아 보기</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q} type="button" disabled={busy} onClick={() => ask(q)} className="rounded-full bg-white px-3.5 py-2 text-[13px] ring-1 ring-line hover:ring-ink disabled:opacity-50">
              {q}
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={300} placeholder="예: 내일 면접인데 단정한 코디" aria-label="코디 요청" className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[15px] outline-none ring-1 ring-line focus:ring-2 focus:ring-ink" />
          <Button type="submit" busy={busy} disabled={!input.trim()} className="shrink-0" aria-label="보내기">
            {!busy && <Send size={17} />}
          </Button>
        </form>
        {busy && <p className="mt-3 text-sm text-sub">AI가 예시 옷장에서 코디를 고르는 중이에요…</p>}
        {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}

        {results.length > 0 && (
          <div className="mt-6 space-y-8">
            {results.map((r, k) => (
              <div key={k}>
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-sm text-white">{r.ask}</p>
                <p className="mt-3 max-w-[92%] rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[15px] leading-relaxed">{r.reply}</p>
                <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {r.outfits.map((o) => (
                    <article key={o.title} className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
                      <ul className={`grid gap-px bg-line ${o.itemIds.length <= 2 ? "grid-cols-2" : o.itemIds.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
                        {o.itemIds.map((id) => {
                          const c = byId.get(id);
                          return c ? (
                            <li key={id} className="bg-white">
                              <DemoImage c={c} />
                              <p className="truncate px-2 py-1.5 text-[11px]"><b>{categoryLabel(c.category)}</b> <span className="text-sub">{c.name}</span></p>
                            </li>
                          ) : null;
                        })}
                      </ul>
                      <div className="p-4">
                        <p className="flex items-center gap-2 font-bold">{o.title} <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] font-bold">예시 · AI</span></p>
                        {o.occasion && <p className="text-xs text-sub">{o.occasion}</p>}
                        <p className="mt-2 text-sm leading-relaxed text-sub">{o.reason}</p>
                        {o.missing && <p className="mt-1.5 text-xs text-mute">아쉬운 점: {o.missing}</p>}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 내 옷장으로 이어지기 */}
      <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 ring-1 ring-line md:p-8">
        <div>
          <p className="text-lg font-bold">내 옷으로 해 보고 싶다면</p>
          <p className="mt-1 text-sm text-sub">처음부터 다 등록할 필요 없어요. <b>자주 입는 옷 3~5벌</b>만 올려도 바로 AI 코디를 받을 수 있어요.</p>
        </div>
        {loggedIn ? (
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/closet/new">옷 등록하기</LinkButton>
            <LinkButton href="/stylist" variant="line">내 옷장으로 AI 코디 <ArrowRight size={16} /></LinkButton>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/signup?next=/closet/new">가입하고 내 옷장 만들기</LinkButton>
            <LinkButton href="/login?next=/closet/new" variant="line">로그인</LinkButton>
          </div>
        )}
      </section>
      <p className="mt-4 text-xs text-mute">
        예시 옷은 체험용 그림이에요. AI 추천은 참고용이며, 입력한 내용은 답변 생성을 위해 AI 제공사(Google Gemini)로 전송돼요. <Link href="/privacy" className="underline">개인정보처리방침</Link>
      </p>
    </Container>
  );
}
