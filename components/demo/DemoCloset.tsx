"use client";
// 로그인 없이 AI 코디 체험 — 방문자가 직접 옷 사진을 올려(최대 10벌) AI 코디를 받아 본다.
// 사진은 이 브라우저 안에서만 보여 주고 서버로 보내지 않는다. 저장하려면 로그인해야 한다.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ImagePlus, Info, Send, Sparkles, X } from "lucide-react";
import { CATEGORIES, COLORS, categoryLabel, colorLabel } from "@/lib/closet-meta";
import { DEMO_DAILY_LIMIT, DEMO_MAX_CLOTHES } from "@/lib/demo-closet";
import { useSession } from "@/lib/session";
import { Banner, Button, Container, LinkButton, PageHead } from "@/components/ui";

const QUICK = ["오늘 출근룩 추천해 줘", "주말 데이트 코디", "비 오는 날 편한 코디", "격식 있는 저녁 약속"];

type Item = { id: string; url: string; category: string; color: string; name: string };
type Outfit = { title: string; occasion: string; reason: string; missing: string; items: Item[] };
type Turn = { role: "user" | "assistant"; text: string };

const itemTitle = (c: Item) => c.name || [c.color && colorLabel(c.color), c.category && categoryLabel(c.category)].filter(Boolean).join(" ") || "내 옷";

function Photo({ c, className = "" }: { c: Item; className?: string }) {
  return (
    <div className={`relative aspect-square overflow-hidden bg-mist ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 방문자 브라우저 안의 사진 (서버로 보내지 않음) */}
      <img src={c.url} alt={itemTitle(c)} className="h-full w-full object-cover" />
    </div>
  );
}

export function DemoCloset() {
  const session = useSession();
  const loggedIn = Boolean(session.user);
  const [items, setItems] = useState<Item[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [results, setResults] = useState<{ ask: string; reply: string; outfits: Outfit[] }[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  // 페이지를 떠나면 브라우저 안의 사진 주소를 정리한다 (지난 코디 결과에서도 쓰므로 그때까지 유지)
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const ready = items.filter((c) => c.category);
  const left = DEMO_MAX_CLOTHES - items.length;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const imgs = [...files].filter((f) => f.type.startsWith("image/"));
    const take = imgs.slice(0, Math.max(0, left));
    setNotice(imgs.length > take.length ? `체험은 ${DEMO_MAX_CLOTHES}벌까지만 올릴 수 있어요. ${take.length}벌만 추가했어요.` : null);
    const added = take.map((f) => {
      const url = URL.createObjectURL(f);
      urls.current.push(url);
      return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, url, category: "", color: "", name: "" };
    });
    setItems((v) => [...v, ...added]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const update = (id: string, patch: Partial<Item>) => setItems((v) => v.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const remove = (id: string) => {
    setItems((v) => v.filter((c) => c.id !== id));
    setNotice(null);
  };

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    if (ready.length < 2) return setError("옷 사진을 2벌 이상 올리고 종류를 골라 주세요.");
    setBusy(true);
    setError(null);
    const sent = ready;
    const next: Turn[] = [...turns, { role: "user", text: q }];
    const res = await fetch("/api/demo/stylist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      // 사진은 보내지 않고 종류·색·이름만 보낸다
      body: JSON.stringify({ turns: next, clothes: sent.map((c) => ({ category: c.category, color: c.color, name: c.name })) }),
    }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(j.error ?? "AI 추천에 실패했어요. 잠시 후 다시 시도해 주세요.");
    setInput("");
    setTurns([...next, { role: "assistant", text: j.reply }]);
    const outfits: Outfit[] = (j.outfits ?? []).map((o: Omit<Outfit, "items"> & { items: number[] }) => ({ ...o, items: o.items.map((n) => sent[n]).filter(Boolean) }));
    setResults((r) => [...r, { ask: q, reply: j.reply, outfits }]);
  };

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead eyebrow="TRY CLOSET POP" title="내 옷으로 AI 코디 체험" desc={`로그인하지 않아도 가진 옷 사진을 최대 ${DEMO_MAX_CLOTHES}벌까지 올려 AI 코디를 받아 볼 수 있어요.`} />

      {/* 체험이라는 것을 분명하게 */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-4 text-white">
        <p className="flex items-start gap-2 text-sm leading-relaxed">
          <Info size={17} className="mt-0.5 shrink-0" />
          <span>
            <b>체험 모드예요.</b> 올린 사진은 이 브라우저에서만 보이고 <b>서버에 올라가거나 저장되지 않아요.</b> 페이지를 나가면 사라지니, 저장하려면 로그인해 주세요.
          </span>
        </p>
        <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">옷 {DEMO_MAX_CLOTHES}벌 · AI 하루 {DEMO_DAILY_LIMIT}회</span>
      </div>

      {/* 내 옷 올리기 */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-bold">
              내 옷 <span className="text-sub">{items.length}/{DEMO_MAX_CLOTHES}벌</span>
            </h2>
            <p className="mt-0.5 text-xs text-sub">사진을 올리고 옷마다 <b className="text-ink">종류</b>를 골라 주세요. 색과 이름은 적을수록 코디가 정확해져요.</p>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} aria-label="옷 사진 고르기" />
        {notice && <div className="mt-3"><Banner tone="info">{notice}</Banner></div>}

        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((c, i) => (
            <li key={c.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              <div className="relative">
                <Photo c={c} />
                <button type="button" onClick={() => remove(c.id)} aria-label={`${i + 1}번째 옷 빼기`} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 ring-1 ring-line hover:ring-ink">
                  <X size={14} />
                </button>
              </div>
              <div className="space-y-1.5 p-2.5">
                <select
                  value={c.category}
                  onChange={(e) => update(c.id, { category: e.target.value })}
                  aria-label={`${i + 1}번째 옷 종류`}
                  className={`h-9 w-full rounded-lg bg-mist px-2 text-sm outline-none focus:ring-2 focus:ring-ink ${c.category ? "" : "text-sub ring-1 ring-ink/40"}`}
                >
                  <option value="">종류 선택 (필수)</option>
                  {CATEGORIES.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                </select>
                <select value={c.color} onChange={(e) => update(c.id, { color: e.target.value })} aria-label={`${i + 1}번째 옷 색`} className={`h-9 w-full rounded-lg bg-mist px-2 text-sm outline-none focus:ring-2 focus:ring-ink ${c.color ? "" : "text-sub"}`}>
                  <option value="">색 선택</option>
                  {COLORS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                </select>
                <input value={c.name} onChange={(e) => update(c.id, { name: e.target.value.slice(0, 30) })} placeholder="이름 (예: 오버핏 니트)" aria-label={`${i + 1}번째 옷 이름`} className="h-9 w-full rounded-lg bg-mist px-2 text-sm outline-none focus:ring-2 focus:ring-ink" />
              </div>
            </li>
          ))}
          {left > 0 && (
            <li>
              <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-mist text-sm font-bold hover:border-ink">
                <ImagePlus size={26} />
                옷 사진 올리기
                <span className="text-xs font-normal text-sub">{left}벌 더 올릴 수 있어요</span>
              </button>
            </li>
          )}
        </ul>
      </section>

      {/* AI 코디 체험 */}
      <section className="mt-10 rounded-3xl bg-mist p-5 md:p-8">
        <p className="inline-flex items-center gap-1.5 text-sm font-bold"><Sparkles size={16} /> 올린 옷으로 AI 코디 받아 보기</p>
        <p className="mt-1 text-xs text-sub">{ready.length < 2 ? "종류를 고른 옷이 2벌 이상이면 시작할 수 있어요. 상의·하의·신발을 섞어 올리면 좋아요." : `종류를 고른 옷 ${ready.length}벌로 코디해요.`}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q} type="button" disabled={busy || ready.length < 2} onClick={() => ask(q)} className="rounded-full bg-white px-3.5 py-2 text-[13px] ring-1 ring-line hover:ring-ink disabled:opacity-50">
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
          <Button type="submit" busy={busy} disabled={!input.trim() || ready.length < 2} className="shrink-0" aria-label="보내기">
            {!busy && <Send size={17} />}
          </Button>
        </form>
        {busy && <p className="mt-3 text-sm text-sub">AI가 올린 옷 중에서 코디를 고르는 중이에요…</p>}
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
                      <ul className={`grid gap-px bg-line ${o.items.length <= 2 ? "grid-cols-2" : o.items.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
                        {o.items.map((c) => (
                          <li key={c.id} className="bg-white">
                            <Photo c={c} />
                            <p className="truncate px-2 py-1.5 text-[11px]"><b>{categoryLabel(c.category)}</b> <span className="text-sub">{itemTitle(c)}</span></p>
                          </li>
                        ))}
                      </ul>
                      <div className="p-4">
                        <p className="flex items-center gap-2 font-bold">{o.title} <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] font-bold">체험 · AI</span></p>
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

      {/* 저장은 로그인 후 */}
      <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 ring-1 ring-line md:p-8">
        <div>
          <p className="text-lg font-bold">마음에 들면 내 옷장에 저장하세요</p>
          <p className="mt-1 text-sm text-sub">체험에서 올린 옷과 코디는 저장되지 않아요. 로그인하면 옷장에 저장하고, 착용 기록·옷장 분석·중고 판매까지 이어서 쓸 수 있어요.</p>
        </div>
        {loggedIn ? (
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/closet/new">옷 등록하기</LinkButton>
            <LinkButton href="/stylist" variant="line">내 옷장으로 AI 코디 <ArrowRight size={16} /></LinkButton>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/signup?next=/closet/new">가입하고 저장하기</LinkButton>
            <LinkButton href="/login?next=/closet/new" variant="line">로그인</LinkButton>
          </div>
        )}
      </section>
      <p className="mt-4 text-xs text-mute">
        사진은 서버로 보내지 않아요. AI 추천을 위해 옷의 종류·색·이름과 입력한 요청만 AI 제공사(Google Gemini)로 전송되며 저장하지 않아요. AI 추천은 참고용이에요. <Link href="/privacy" className="underline">개인정보처리방침</Link>
      </p>
    </Container>
  );
}
