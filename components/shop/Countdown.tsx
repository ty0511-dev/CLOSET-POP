"use client";
import { useClock } from "@/lib/clock";
import { splitDuration } from "@/lib/format";

/** 1초마다 갱신되는 현재 시각. 서버 렌더링 중에는 null */
export function useNow(): number | null {
  return useClock(1000) || null;
}

/** 남은 시간을 1초마다 갱신. 서버 렌더링 시에는 자리만 차지한다. */
export function Countdown({ target, size = "md" }: { target: number; size?: "md" | "lg" }) {
  const now = useNow();
  const t = now === null ? null : splitDuration(target - now);
  const cells: [string, number | undefined][] = [["일", t?.d], ["시간", t?.h], ["분", t?.m], ["초", t?.s]];
  const big = size === "lg";
  return (
    <div className="flex gap-2" role="timer" aria-live="off">
      {cells.map(([label, v]) => (
        <div key={label} className={`flex flex-col items-center rounded-2xl bg-white ${big ? "w-[4.5rem] py-3" : "w-14 py-2"}`}>
          <span className={`font-display font-semibold tabular-nums ${big ? "text-3xl" : "text-xl"}`}>
            {v === undefined ? "--" : String(v).padStart(2, "0")}
          </span>
          <span className="text-[11px] text-sub">{label}</span>
        </div>
      ))}
    </div>
  );
}
