// 실제 날씨 — Open-Meteo (무료·키 불필요). 가져오지 못하면 지어내지 않고 실패로 알린다.

/** WMO 날씨 코드 → 한국어 */
export function weatherLabel(code: number) {
  if (code === 0) return "맑음";
  if (code <= 2) return "구름 조금";
  if (code === 3) return "흐림";
  if (code === 45 || code === 48) return "안개";
  if (code >= 51 && code <= 57) return "이슬비";
  if (code >= 61 && code <= 67) return "비";
  if (code >= 71 && code <= 77) return "눈";
  if (code >= 80 && code <= 82) return "소나기";
  if (code === 85 || code === 86) return "눈 소나기";
  if (code >= 95) return "뇌우";
  return "알 수 없음";
}

export interface TodayWeather {
  temp: number;
  min: number;
  max: number;
  rainChance: number;
  label: string;
}

export function describeToday(w: TodayWeather) {
  return `현재 ${Math.round(w.temp)}°C, 최저 ${Math.round(w.min)}° / 최고 ${Math.round(w.max)}°, ${w.label}, 강수확률 ${w.rainChance}%`;
}

/** 오늘 날씨 (현재 기온 + 최저·최고 + 강수확률) */
export async function fetchToday(lat: number, lon: number): Promise<TodayWeather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
    "&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1";
  const res = await fetch(url);
  if (!res.ok) throw new Error("weather");
  const j = (await res.json()) as {
    current: { temperature_2m: number; weather_code: number };
    daily: { temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[] };
  };
  return {
    temp: j.current.temperature_2m,
    min: j.daily.temperature_2m_min[0],
    max: j.daily.temperature_2m_max[0],
    rainChance: j.daily.precipitation_probability_max[0] ?? 0,
    label: weatherLabel(j.current.weather_code),
  };
}

/** 브라우저 위치 → 좌표 (권한 거부 시 실패) */
export function currentPosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(e),
      { timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

// ---------------------------------------------------------------------------
// 여행 — 지역 검색과 기간 예보 (Open-Meteo)
// ---------------------------------------------------------------------------

/** Open-Meteo 예보는 오늘부터 16일까지만 나온다 */
export const FORECAST_DAYS = 16;

export interface Place {
  id: number;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
}

// 한국어 검색이 잘 안 되는 주요 여행지 — 영어 이름으로도 함께 찾는다
const ALIAS: Record<string, string> = {
  서울: "Seoul", 부산: "Busan", 제주: "Jeju", 제주도: "Jeju", 강릉: "Gangneung", 속초: "Sokcho", 경주: "Gyeongju", 여수: "Yeosu",
  전주: "Jeonju", 대구: "Daegu", 인천: "Incheon", 대전: "Daejeon", 광주: "Gwangju", 울산: "Ulsan", 춘천: "Chuncheon", 통영: "Tongyeong",
  포항: "Pohang", 양양: "Yangyang", 가평: "Gapyeong", 수원: "Suwon", 도쿄: "Tokyo", 오사카: "Osaka", 교토: "Kyoto", 후쿠오카: "Fukuoka",
  삿포로: "Sapporo", 오키나와: "Okinawa", 나고야: "Nagoya", 방콕: "Bangkok", 다낭: "Da Nang", 하노이: "Hanoi", 호치민: "Ho Chi Minh City",
  나트랑: "Nha Trang", 세부: "Cebu", 보라카이: "Boracay", 타이베이: "Taipei", 홍콩: "Hong Kong", 마카오: "Macau", 상하이: "Shanghai",
  베이징: "Beijing", 싱가포르: "Singapore", 발리: "Bali", 괌: "Guam", 사이판: "Saipan", 하와이: "Honolulu", 뉴욕: "New York",
  로스앤젤레스: "Los Angeles", 엘에이: "Los Angeles", 런던: "London", 파리: "Paris", 로마: "Rome", 바르셀로나: "Barcelona", 시드니: "Sydney",
};

type GeoResult = { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number; population?: number };

async function geocode(name: string): Promise<GeoResult[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=ko&format=json`);
  if (!res.ok) throw new Error("geocode");
  return ((await res.json()) as { results?: GeoResult[] }).results ?? [];
}

export async function searchPlaces(q: string): Promise<Place[]> {
  const query = q.trim();
  if (!query) return [];
  const names = [query, ALIAS[query.replace(/(시|도|특별시|광역시)$/, "")] ?? ALIAS[query]].filter(Boolean) as string[];
  const lists = await Promise.all([...new Set(names)].map(geocode));
  const seen = new Set<number>();
  return lists
    .flat()
    .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    // 한글로 검색했으면 한글 이름이 있는 곳을 먼저, 그다음 인구가 많은 순
    .sort((a, b) => {
      const ko = /[가-힣]/.test(query);
      const ha = ko && /[가-힣]/.test(a.name) ? 1 : 0;
      const hb = ko && /[가-힣]/.test(b.name) ? 1 : 0;
      return hb - ha || (b.population ?? 0) - (a.population ?? 0);
    })
    .slice(0, 6)
    .map((r) => ({ id: r.id, name: r.name, region: r.admin1 ?? "", country: r.country ?? "", lat: r.latitude, lon: r.longitude }));
}

export interface DayWeather {
  date: string; // YYYY-MM-DD
  max: number | null;
  min: number | null;
  rain: number | null; // 강수확률 %
  label: string;
  source: "forecast" | "manual" | "none";
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayYmd = () => ymd(new Date());
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
export function dateRange(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end && out.length < 31; d = addDays(d, 1)) out.push(d);
  return out;
}

/** 여행 기간 날씨 — 예보 범위 안의 날짜만 실제 예보, 나머지는 source "none" (화면에서 직접 입력) */
export async function fetchTripWeather(lat: number, lon: number, start: string, end: string): Promise<DayWeather[]> {
  const days = dateRange(start, end);
  const lastForecast = addDays(todayYmd(), FORECAST_DAYS - 1);
  const inRange = days.filter((d) => d <= lastForecast);
  const map = new Map<string, DayWeather>();
  if (inRange.length) {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${inRange[0]}&end_date=${inRange[inRange.length - 1]}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("weather");
    const j = (await res.json()) as { daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[] } };
    j.daily.time.forEach((t, i) =>
      map.set(t, {
        date: t,
        max: j.daily.temperature_2m_max[i],
        min: j.daily.temperature_2m_min[i],
        rain: j.daily.precipitation_probability_max[i] ?? null,
        label: weatherLabel(j.daily.weather_code[i]),
        source: "forecast",
      }),
    );
  }
  return days.map((d) => map.get(d) ?? { date: d, max: null, min: null, rain: null, label: "예보 전", source: "none" });
}
