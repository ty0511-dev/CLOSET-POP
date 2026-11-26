"use client";
// 옷 상세 화면의 착용 기록 · 중고 판매 연결
import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarPlus, Check, Store, X } from "lucide-react";
import type { Cloth } from "@/lib/closet-meta";
import { fetchListingOfCloth } from "@/lib/market";
import { statusLabel, won, type Listing } from "@/lib/market-meta";
import { toast } from "@/lib/toast";
import { fetchClothWear, logWear, removeWear, type WearLog } from "@/lib/wear";
import { todayYmd } from "@/lib/weather";
import { Button, LinkButton } from "@/components/ui";

const pretty = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" });

export function WearSection({ cloth }: { cloth: Cloth }) {
  const [logs, setLogs] = useState<WearLog[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState(todayYmd());
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);

  const load = () => fetchClothWear(cloth.id).then((r) => (r.ok ? setLogs(r.value) : setError(r.error)));
  useEffect(() => {
    fetchClothWear(cloth.id).then((r) => (r.ok ? setLogs(r.value) : setError(r.error)));
  }, [cloth.id]);

  const today = todayYmd();
  const todayLog = logs?.find((l) => l.worn_on === today);
  const add = async (d: string) => {
    if (logs?.some((l) => l.worn_on === d)) return toast("그날은 이미 기록했어요");
    setBusy(true);
    const r = await logWear([cloth.id], d);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast(d === today ? "오늘 입은 옷으로 기록했어요" : "착용 기록을 추가했어요");
    load();
  };
  const remove = async (l: WearLog) => {
    const r = await removeWear(l.id);
    if (!r.ok) return toast(r.error, "error");
    load();
  };

  const shown = all ? logs ?? [] : (logs ?? []).slice(0, 5);

  return (
    <section className="mt-10 rounded-3xl bg-mist p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">착용 기록</h2>
          <p className="mt-1 text-sm text-sub">
            {error ? error : logs === null ? "불러오는 중" : logs.length ? `${logs.length}회 입었어요 · 마지막 ${pretty(logs[0].worn_on)}` : "아직 입은 기록이 없어요"}
          </p>
        </div>
        {cloth.sale_status !== "sold" &&
          (todayLog ? (
            <Button size="sm" variant="line" onClick={() => remove(todayLog)}>
              <Check size={15} /> 오늘 입음 · 취소
            </Button>
          ) : (
            <Button size="sm" busy={busy} onClick={() => add(today)} disabled={logs === null}>
              오늘 입었어요
            </Button>
          ))}
      </div>

      {cloth.sale_status !== "sold" && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-sub">다른 날 입었다면</span>
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} aria-label="입은 날" className="h-9 rounded-full bg-white px-3 text-[13px] ring-1 ring-line" />
          <Button size="sm" variant="ghost" className="bg-white" disabled={!date || busy || logs === null} onClick={() => add(date)}>
            <CalendarPlus size={15} /> 기록
          </Button>
        </div>
      )}

      {!!logs?.length && (
        <ul className="mt-4 divide-y divide-line border-t border-line text-sm">
          {shown.map((l) => (
            <li key={l.id} className="flex items-center justify-between py-2.5">
              <span>
                {pretty(l.worn_on)}
                {l.outfit_id && <span className="ml-2 text-xs text-sub">코디로 기록</span>}
              </span>
              <button type="button" onClick={() => remove(l)} aria-label={`${l.worn_on} 기록 지우기`} className="grid h-7 w-7 place-items-center rounded-full text-mute hover:bg-white hover:text-ink">
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {(logs?.length ?? 0) > 5 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 text-sm font-bold underline-offset-4 hover:underline">
          {all ? "접기" : `전체 ${logs!.length}개 보기`}
        </button>
      )}
    </section>
  );
}

/** 이 옷의 판매글 — 없으면 '중고로 판매하기' */
export function SaleSection({ cloth }: { cloth: Cloth }) {
  const [listing, setListing] = useState<Listing | null | undefined>(undefined);
  useEffect(() => {
    fetchListingOfCloth(cloth.id).then(setListing);
  }, [cloth.id]);
  if (listing === undefined) return null;

  return (
    <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 ring-1 ring-line">
      {listing ? (
        <>
          <div>
            <p className="text-xs font-bold tracking-wider text-sub">중고마켓 · {statusLabel(listing.status)}</p>
            <p className="mt-1 font-bold">
              {listing.title} · {won(listing.price)}
            </p>
            <p className="mt-0.5 text-xs text-sub">찜 {listing.like_count} · 채팅 {listing.chat_count}</p>
          </div>
          <LinkButton href={`/market/${listing.id}`} size="sm" variant="line">
            <Store size={15} /> 판매글 보기
          </LinkButton>
        </>
      ) : (
        <>
          <div>
            <p className="font-bold">잘 안 입는 옷인가요?</p>
            <p className="mt-0.5 text-sm text-sub">옷장 사진과 정보를 그대로 불러와 중고마켓에 올릴 수 있어요.</p>
          </div>
          <LinkButton href={`/market/new?cloth=${cloth.id}`} size="sm">
            <Store size={15} /> 중고로 판매하기
          </LinkButton>
        </>
      )}
    </section>
  );
}

export function SoldNote({ cloth }: { cloth: Cloth }) {
  if (cloth.sale_status !== "sold") return null;
  return (
    <p className="mt-3 rounded-xl bg-mist px-4 py-3 text-sm">
      판매 완료된 옷이에요. 코디 추천·여행 짐에서는 빠져요. <Link href="/market/me" className="font-bold underline">내 거래 보기</Link>
    </p>
  );
}
