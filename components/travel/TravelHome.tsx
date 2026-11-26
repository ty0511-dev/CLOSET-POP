"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Luggage, MapPin, Search } from "lucide-react";
import { createTrip, fetchTrips } from "@/lib/travel";
import { MAX_TRIP_DAYS, prettyDate, type Trip } from "@/lib/travel-meta";
import { addDays, FORECAST_DAYS, searchPlaces, todayYmd, type Place } from "@/lib/weather";
import { toast } from "@/lib/toast";
import { Banner, Button, Container, Field, PageHead, Spinner, inputClass } from "@/components/ui";

function dday(start: string, end: string) {
  const today = todayYmd();
  if (today > end) return "다녀옴";
  if (today >= start) return "여행 중";
  const diff = Math.round((new Date(`${start}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000);
  return `D-${diff}`;
}

export function TravelHome({ aiReady }: { aiReady: boolean }) {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchTrips().then((r) => (r.ok ? setTrips(r.value) : setError(r.error)));
  }, []);

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/stylist" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> AI 스타일리스트</Link>
      <div className="mt-4">
        <PageHead eyebrow="TRAVEL" title="여행 코디" desc="여행지 날씨에 맞춰 내 옷으로 날짜별 코디와 짐 목록을 만들어요." />
      </div>
      <div className="mt-8 grid gap-10 lg:grid-cols-[420px_1fr]">
        <NewTrip aiReady={aiReady} />
        <section>
          <h2 className="font-bold">내 여행</h2>
          {error && <div className="mt-4"><Banner tone="error">{error}</Banner></div>}
          {!trips && !error && <Spinner />}
          {trips && trips.length === 0 && <p className="mt-3 text-sm text-sub">아직 만든 여행이 없어요. 왼쪽에서 첫 여행을 만들어 보세요.</p>}
          {trips && trips.length > 0 && (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {trips.map((t) => (
                <li key={t.id}>
                  <Link href={`/stylist/travel/${t.id}`} className="block rounded-3xl p-5 ring-1 ring-line transition-colors hover:ring-ink">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-bold">{t.title}</p>
                      <span className="shrink-0 rounded-full bg-mist px-2.5 py-0.5 text-xs font-bold">{dday(t.start_date, t.end_date)}</span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-sm text-sub"><MapPin size={13} /> {t.destination}</p>
                    <p className="mt-0.5 text-sm text-sub">{prettyDate(t.start_date)} ~ {prettyDate(t.end_date)}</p>
                    <p className="mt-3 text-xs">{t.plan ? <span className="inline-flex items-center gap-1 font-bold"><Check size={13} /> 코디 계획 있음</span> : <span className="text-mute">코디 계획 전</span>}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Container>
  );
}

function NewTrip({ aiReady }: { aiReady: boolean }) {
  const router = useRouter();
  const today = todayYmd();
  const [q, setQ] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [start, setStart] = useState(addDays(today, 3));
  const [end, setEnd] = useState(addDays(today, 5));
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    if (!q.trim()) return;
    setSearching(true);
    setPlace(null);
    try {
      setPlaces(await searchPlaces(q));
    } catch {
      toast("여행지를 검색하지 못했어요. 잠시 후 다시 시도해 주세요", "error");
    }
    setSearching(false);
  };
  const lastForecast = addDays(today, FORECAST_DAYS - 1);
  const beyond = end > lastForecast;

  return (
    <form
      noValidate
      className="space-y-5 rounded-3xl bg-mist p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!place) return setError("여행지를 검색해서 골라 주세요.");
        setBusy(true);
        setError(null);
        const r = await createTrip({ title, destination: [place.name, place.country].filter(Boolean).join(", "), lat: place.lat, lon: place.lon, start, end, purpose });
        setBusy(false);
        if (!r.ok) return setError(r.error);
        toast("여행을 만들었어요");
        router.push(`/stylist/travel/${r.value}`);
      }}
    >
      <p className="font-bold">새 여행</p>
      <div>
        <span className="text-[13px] font-bold">여행지 *</span>
        <div className="mt-2 flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                search();
              }
            }}
            placeholder="예: 제주, 도쿄, 파리"
            className={inputClass}
          />
          <Button variant="line" onClick={search} busy={searching} className="shrink-0 px-4"><Search size={16} /> 검색</Button>
        </div>
        {places && !place && (
          <ul className="mt-2 overflow-hidden rounded-xl bg-white ring-1 ring-line">
            {places.length === 0 && <li className="px-4 py-3 text-sm text-sub">찾는 곳이 없어요. 도시 이름이나 영어 이름으로 검색해 보세요.</li>}
            {places.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => { setPlace(p); setError(null); }} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm hover:bg-mist">
                  <MapPin size={14} className="shrink-0 text-sub" /> <b>{p.name}</b> <span className="truncate text-sub">{[p.region, p.country].filter(Boolean).join(", ")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {place && (
          <p className="mt-2 flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-ink">
            <span><b>{place.name}</b> <span className="text-sub">{[place.region, place.country].filter(Boolean).join(", ")}</span></span>
            <button type="button" onClick={() => setPlace(null)} className="text-xs text-sub underline">다시 고르기</button>
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="떠나는 날" type="date" min={today} value={start} onChange={(e) => { setStart(e.target.value); if (end < e.target.value) setEnd(e.target.value); }} />
        <Field label="돌아오는 날" type="date" min={start} max={addDays(start, MAX_TRIP_DAYS - 1)} value={end} onChange={(e) => setEnd(e.target.value)} />
      </div>
      {beyond && <p className="text-xs leading-relaxed text-sub">{prettyDate(addDays(lastForecast, 1))} 이후 날짜는 아직 예보가 없어요. 만든 뒤 예상 날씨를 직접 입력할 수 있고, 예보가 나오면 새로고침으로 받아올 수 있어요.</p>}
      <Field label="여행 이름" maxLength={40} placeholder="비우면 '여행지 여행'으로 저장돼요" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Field label="목적·일정" maxLength={100} placeholder="예: 친구 결혼식 + 바닷가 산책" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
      {error && <Banner tone="error">{error}</Banner>}
      <Button type="submit" busy={busy} className="w-full"><Luggage size={17} /> 여행 만들기</Button>
      {!aiReady && <p className="text-xs text-sub">AI 연결 전에도 날씨 확인과 짐 체크리스트는 쓸 수 있어요.</p>}
    </form>
  );
}
