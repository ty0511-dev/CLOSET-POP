"use client";
import { useState } from "react";
import { ItemList, type Item } from "@/components/member/MyPage";
import { buildMachines } from "@/lib/catalog";

const machines = buildMachines(0).filter((m) => m.type === "gacha");
const BASE = Date.UTC(2026, 10, 22, 13, 24); // 2026.11.22 22:24 (KST)

// 예시: 3회 뽑기 1건 + 1회 뽑기 4건
const SAMPLE: Item[] = [
  ...[0, 1, 2].map((i) => ({ m: machines[0], i, at: BASE, count: 3, no: "8D0BBAA6" })),
  { m: machines[0], i: 3, at: BASE - 49 * 60_000, count: 1, no: "D0243077" },
  { m: machines[1] ?? machines[0], i: 0, at: BASE - 50 * 60_000, count: 1, no: "0424E185" },
  { m: machines[2] ?? machines[0], i: 1, at: BASE - 4 * 3_600_000, count: 1, no: "47C0EC30" },
  { m: machines[0], i: 2, at: BASE - 5 * 3_600_000, count: 1, no: "BEAF22D0" },
].map(({ m, i, at, no }, k) => ({
  key: `${no}-${k}`,
  productId: m.lineup[i % m.lineup.length].productId,
  machineId: m.id,
  kind: "gacha" as const,
  via: "draw" as const,
  grade: "NORMAL",
  at,
  price: m.price,
  isTest: true,
  orderNo: no,
}));

const TABS = [
  { id: "all", label: "전체", n: SAMPLE.length },
  { id: "gacha", label: "가챠", n: SAMPLE.length },
  { id: "kuji", label: "쿠지", n: 0 },
  { id: "trades", label: "교환", n: 0 },
];

export function MyItemsPreview() {
  const [tab, setTab] = useState("all");
  const machineName = (id: string) => machines.find((m) => m.id === id)?.name ?? id;
  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-16 pt-8 md:px-8">
      <p className="mb-6 rounded-xl bg-butter-soft px-4 py-3 text-sm">미리보기 화면이에요. 예시 데이터로 마이페이지 목록 모양만 보여 줘요.</p>
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${tab === t.id ? "bg-ink text-white" : "bg-ivory text-ink/70 hover:text-ink"}`}
          >
            {t.label}
            <span className={`font-display text-xs ${tab === t.id ? "text-butter" : "text-sub"}`}>{t.n}</span>
          </button>
        ))}
      </div>
      <div className="pt-5">
        {tab === "all" || tab === "gacha" ? (
          <ItemList items={SAMPLE} machineName={machineName} />
        ) : (
          <p className="rounded-[22px] bg-ivory px-6 py-14 text-center text-sm text-sub">{tab === "kuji" ? "쿠지 이용 내역은 로그인한 마이페이지에서 볼 수 있어요." : "교환 활동은 로그인한 마이페이지에서 볼 수 있어요."}</p>
        )}
      </div>
    </div>
  );
}
