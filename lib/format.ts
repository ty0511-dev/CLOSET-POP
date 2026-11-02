export const won = (n: number) => `${n.toLocaleString("ko-KR")}P`;
export const krw = (n: number) => `${n.toLocaleString("ko-KR")}원`;

// 서버(UTC)와 브라우저의 시간대가 달라도 같은 문자열이 나오도록 한국 시간으로 고정
const KST = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function kstParts(ts: number) {
  const parts = Object.fromEntries(KST.formatToParts(ts).map((p) => [p.type, p.value]));
  return parts as Record<"year" | "month" | "day" | "hour" | "minute", string>;
}

export function dateTime(ts: number) {
  const p = kstParts(ts);
  return `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}`;
}

export function shortDate(ts: number) {
  const p = kstParts(ts);
  return `${Number(p.month)}월 ${Number(p.day)}일`;
}

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function timeAgo(ts: number, now = Date.now()) {
  const diff = Math.max(0, now - ts) / 1000;
  if (diff < 60) return "방금 전";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  return `${Math.floor(diff / 86400)}일 전`;
}
