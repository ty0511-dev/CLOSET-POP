"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bookmark, Check, CloudSun, RotateCcw, Sparkles, X } from "lucide-react";
import type { Cloth } from "@/lib/closet-meta";
import { saveOutfit } from "@/lib/outfits";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { currentPosition, describeToday, fetchToday } from "@/lib/weather";
import { Banner, Button } from "@/components/ui";
import { ColorDot } from "@/components/closet/ClothBits";
import { OutfitCard } from "./OutfitCard";

type Rec = { title: string; occasion: string; reason: string; missing: string; itemIds: string[]; saved?: boolean };
type Msg = { role: "user" | "assistant"; text: string; outfits?: Rec[] };

const QUICK = ["오늘 출근룩 추천해 줘", "주말 데이트 코디", "비 오는 날 편한 코디", "격식 있는 저녁 약속", "편한 주말 나들이 코디"];

export function ChatPanel({ aiReady, byId, focus, onSaved }: { aiReady: boolean; byId: Map<string, Cloth>; focus: Cloth | null; onSaved: () => void }) {
  const uid = useSession().user?.id;
  const storeKey = uid ? `ac-stylist-chat-${uid}` : null;
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    if (!storeKey) return [];
    try {
      return JSON.parse(sessionStorage.getItem(storeKey) ?? "[]") as Msg[];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weather, setWeather] = useState<string | null>(null);
  const [weatherBusy, setWeatherBusy] = useState(false);
  const [focusItem, setFocusItem] = useState<Cloth | null>(focus);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!storeKey) return;
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(msgs.slice(-30)));
    } catch {
      // 저장 공간이 없으면 기록만 남기지 않는다
    }
  }, [msgs, storeKey]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs.length, busy]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy || !aiReady) return;
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs(next);
    setInput("");
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/stylist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          turns: next.map((m) => ({ role: m.role, text: m.outfits?.length ? `${m.text}\n(추천한 코디: ${m.outfits.map((o) => o.title).join(", ")})` : m.text })),
          weather: weather ?? undefined,
          focusId: focusItem?.id,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { reply?: string; outfits?: Rec[]; error?: string };
      if (!res.ok || !body.reply) throw new Error(body.error ?? "AI 추천에 실패했어요.");
      setMsgs((m) => [...m, { role: "assistant", text: body.reply!, outfits: body.outfits ?? [] }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI 추천에 실패했어요.");
      setMsgs((m) => m.slice(0, -1));
      setInput(q);
    } finally {
      setBusy(false);
    }
  };

  const addWeather = async () => {
    setWeatherBusy(true);
    try {
      const pos = await currentPosition();
      setWeather(describeToday(await fetchToday(pos.lat, pos.lon)));
    } catch (e) {
      const denied = typeof e === "object" && e !== null && "code" in e && (e as GeolocationPositionError).code === 1;
      toast(denied ? "위치 권한을 허용해야 날씨를 가져올 수 있어요" : "날씨를 가져오지 못했어요. 잠시 후 다시 시도해 주세요", "error");
    } finally {
      setWeatherBusy(false);
    }
  };

  const save = async (mi: number, oi: number) => {
    const o = msgs[mi].outfits![oi];
    const r = await saveOutfit({ title: o.title, occasion: o.occasion, note: [o.reason, o.missing && `아쉬운 점: ${o.missing}`].filter(Boolean).join("\n"), source: "ai", itemIds: o.itemIds });
    if (!r.ok) return toast(r.error, "error");
    setMsgs((m) => m.map((msg, i) => (i !== mi ? msg : { ...msg, outfits: msg.outfits!.map((x, j) => (j === oi ? { ...x, saved: true } : x)) })));
    toast("코디를 저장했어요");
    onSaved();
  };

  return (
    <div className="mx-auto max-w-3xl">
      {!aiReady && (
        <Banner>
          <b>AI 연결 필요</b> · AI 코디 추천은 운영자가 AI 키를 연결하면 켜져요. 지금은 <b>직접 만들기</b> 탭에서 내 옷으로 코디를 만들어 저장할 수 있어요.
        </Banner>
      )}

      {/* 대화 */}
      <div className="space-y-6 pb-6">
        {msgs.length === 0 && aiReady && (
          <div className="rounded-3xl bg-mist p-8 text-center">
            <Sparkles className="mx-auto" size={28} />
            <p className="mt-3 text-lg font-bold">어떤 코디가 필요하세요?</p>
            <p className="mt-1 text-sm text-sub">상황·날씨·기분을 말해 주면 옷장 {byId.size}벌 중에서 골라 드려요.</p>
          </div>
        )}
        {msgs.map((m, mi) =>
          m.role === "user" ? (
            <div key={mi} className="flex justify-end">
              <p className="max-w-[80%] whitespace-pre-line rounded-3xl rounded-br-md bg-ink px-5 py-3 text-[15px] text-white">{m.text}</p>
            </div>
          ) : (
            <div key={mi} className="space-y-4">
              <div className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mist"><Sparkles size={15} /></span>
                <p className="whitespace-pre-line pt-1 text-[15px] leading-relaxed">{m.text}</p>
              </div>
              {m.outfits && m.outfits.length > 0 && (
                <div className="grid gap-4 sm:pl-11 md:grid-cols-2">
                  {m.outfits.map((o, oi) => {
                    const items = o.itemIds.flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []));
                    return (
                      <OutfitCard
                        key={oi}
                        title={o.title}
                        occasion={o.occasion}
                        note={[o.reason, o.missing && `아쉬운 점: ${o.missing}`].filter(Boolean).join("\n")}
                        items={items}
                        ai
                        linkItems
                        footer={
                          o.saved ? (
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold"><Check size={16} /> 저장됨</span>
                          ) : (
                            <Button size="sm" variant="line" onClick={() => save(mi, oi)} disabled={items.length < 2}>
                              <Bookmark size={14} /> 코디 저장
                            </Button>
                          )
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          ),
        )}
        {busy && (
          <div className="flex items-center gap-3 text-sm text-sub">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-mist"><Sparkles size={15} className="animate-pulse" /></span>
            옷장을 살펴보며 코디를 고르는 중…
          </div>
        )}
        {error && <Banner tone="error">{error}</Banner>}
        <div ref={endRef} />
      </div>

      {/* 입력 */}
      <div className="sticky bottom-16 z-10 -mx-4 bg-white/95 px-4 pb-4 pt-2 backdrop-blur md:bottom-0 md:mx-0 md:px-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {weather ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mist py-1.5 pl-3 pr-2 text-xs">
              <CloudSun size={14} /> {weather}
              <button type="button" aria-label="날씨 빼기" onClick={() => setWeather(null)} className="rounded-full p-0.5 hover:bg-line"><X size={12} /></button>
            </span>
          ) : (
            <button type="button" onClick={addWeather} disabled={weatherBusy || !aiReady} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ring-1 ring-line hover:ring-ink disabled:opacity-40">
              <CloudSun size={14} /> {weatherBusy ? "날씨 가져오는 중…" : "내 위치 날씨 반영"}
            </button>
          )}
          {focusItem && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mist py-1.5 pl-3 pr-2 text-xs">
              {focusItem.colors[0] && <ColorDot k={focusItem.colors[0]} size={10} />} 꼭 넣기: {focusItem.name}
              <button type="button" aria-label="선택 해제" onClick={() => setFocusItem(null)} className="rounded-full p-0.5 hover:bg-line"><X size={12} /></button>
            </span>
          )}
          {msgs.length > 0 && (
            <button type="button" onClick={() => { setMsgs([]); setError(null); }} disabled={busy} className="ml-auto inline-flex items-center gap-1 text-xs text-sub hover:text-ink">
              <RotateCcw size={12} /> 새 대화
            </button>
          )}
        </div>
        {aiReady && msgs.length === 0 && (
          <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => send(q)} disabled={busy} className="shrink-0 rounded-full bg-mist px-3 py-1.5 text-xs hover:bg-line">
                {q}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-end gap-2 rounded-3xl bg-white p-2 ring-1 ring-line focus-within:ring-ink"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            maxLength={500}
            disabled={!aiReady}
            placeholder={aiReady ? "예: 내일 비 오는데 출근룩 추천해 줘" : "AI 연결 후 이용할 수 있어요"}
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[15px] outline-none placeholder:text-mute disabled:cursor-not-allowed"
          />
          <button type="submit" aria-label="보내기" disabled={!aiReady || busy || !input.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-30">
            <ArrowUp size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
