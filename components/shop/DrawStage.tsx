"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Capsule } from "@/components/art/Capsule";
import { GachaMachine, type MachinePhase } from "@/components/art/GachaMachine";
import { ProductArt } from "@/components/art/ProductArt";
import { productById } from "@/lib/catalog";
import { useLiveMachines } from "@/lib/machines-client";
import { supabaseBrowser } from "@/lib/supabase/client";

interface DrawData {
  id: string;
  machine_id: string;
  created_at: string;
  draw_results: { idx: number; product_id: string; grade: string }[];
}

const GRADE_STYLE: Record<string, string> = { SECRET: "bg-ink text-butter", RARE: "bg-butter text-ink", NORMAL: "bg-ivory text-ink/70" };
const doneKey = (id: string) => `cp-draw-done-${id}`;

/** 결과는 결제 승인 시 서버에서 이미 정해져 있다. 이 화면은 정해진 결과를 순서대로 보여 주는 연출이다. */
export function DrawStage({ drawId }: { drawId: string }) {
  const machines = useLiveMachines();
  const [draw, setDraw] = useState<DrawData | null | "missing">(null);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<MachinePhase | "open" | "summary">("idle");

  useEffect(() => {
    let alive = true;
    supabaseBrowser()
      .from("draws")
      .select("id, machine_id, created_at, draw_results(idx, product_id, grade)")
      .eq("id", drawId)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        if (!data) return setDraw("missing");
        const d = data as DrawData;
        d.draw_results.sort((a, b) => a.idx - b.idx);
        setDraw(d);
        try {
          if (sessionStorage.getItem(doneKey(drawId))) setPhase("summary");
        } catch {
          // 무시
        }
      });
    return () => {
      alive = false;
    };
  }, [drawId]);

  useEffect(() => {
    if (phase === "summary") {
      try {
        sessionStorage.setItem(doneKey(drawId), "1");
      } catch {
        // 무시
      }
    }
  }, [phase, drawId]);

  if (draw === null) return <div className="mx-auto h-[70vh] max-w-lg animate-pulse rounded-[32px] bg-ivory" aria-busy="true" />;
  if (draw === "missing") {
    return (
      <div className="mx-auto max-w-md px-4 pt-20 text-center">
        <h1 className="text-xl font-bold">뽑기 기록을 찾을 수 없어요</h1>
        <p className="mt-2 text-sm text-sub">본인의 뽑기 기록만 볼 수 있어요.</p>
        <Link href="/gacha" className="mt-6 inline-flex h-12 items-center rounded-full bg-butter px-6 text-sm font-bold">가챠샵으로</Link>
      </div>
    );
  }

  const results = draw.draw_results;
  const machine = machines.find((m) => m.id === draw.machine_id);
  const current = results[index];
  const product = current ? productById(current.product_id) : null;
  const last = index >= results.length - 1;

  const turn = () => {
    if (phase !== "idle") return;
    setPhase("turning");
    window.setTimeout(() => setPhase("dropping"), 1100);
    window.setTimeout(() => setPhase("dropped"), 1500);
  };
  const next = () => {
    if (last) return setPhase("summary");
    setIndex(index + 1);
    setPhase("idle");
  };

  if (phase === "summary") {
    return (
      <div className="mx-auto max-w-[920px] px-4 pb-16 pt-8 md:px-8 md:pt-12">
        <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">RESULT</p>
        <h1 className="mt-1 text-[26px] font-bold tracking-tight md:text-[30px]">{machine?.name ?? "뽑기"} 결과</h1>
        <p className="mt-2 text-sm text-sub">총 {results.length}개를 획득했어요. 모두 내 컬렉션에 보관되었어요.</p>
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {results.map((r) => {
            const p = productById(r.product_id);
            return (
              <li key={r.idx}>
                <span className="relative grid aspect-square place-items-center rounded-[22px] bg-ivory">
                  {p && <ProductArt art={p.art} title={p.name} className="h-[70%] w-[70%]" />}
                  <span className={`absolute left-2.5 top-2.5 rounded-md px-1.5 py-0.5 font-display text-[10px] font-semibold ${GRADE_STYLE[r.grade] ?? "bg-ivory"}`}>{r.grade}</span>
                </span>
                <p className="mt-2 line-clamp-1 text-sm font-bold">{p?.name ?? r.product_id}</p>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 flex flex-wrap justify-center gap-2.5">
          <Link href="/mypage?tab=collection" className="inline-flex h-12 items-center rounded-full bg-butter px-6 text-[15px] font-bold hover:bg-butter-deep">내 컬렉션 보기</Link>
          <Link href={`/gacha/${draw.machine_id}`} className="inline-flex h-12 items-center rounded-full bg-ivory px-6 text-[15px] font-medium hover:bg-butter-soft">한 번 더 뽑기</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col items-center bg-butter-soft px-4 pb-10 pt-8">
      <p className="font-display text-sm font-semibold tracking-wider text-ink/50">
        {index + 1} / {results.length}
      </p>
      <h1 className="mt-1 text-center text-lg font-bold">{machine?.name ?? "가챠"}</h1>

      <div className="relative mt-6 flex w-full max-w-sm flex-1 items-center justify-center">
        <AnimatePresence mode="wait">
          {phase !== "open" ? (
            <motion.div key="machine" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-[240px] md:w-[280px]">
              <GachaMachine phase={phase as MachinePhase} onHandle={turn} className="w-full" />
            </motion.div>
          ) : (
            <motion.div key={`result-${index}`} initial={{ opacity: 0, scale: 0.6, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18 }} className="w-full text-center">
              <div className="relative mx-auto aspect-square w-[260px] rounded-full bg-white">
                <Capsule open className="absolute -top-6 left-1/2 h-[30%] -translate-x-1/2" />
                {product && <ProductArt art={product.art} title={product.name} className="absolute inset-[18%] h-[64%] w-[64%]" />}
              </div>
              <span className={`mt-6 inline-block rounded-md px-2 py-0.5 font-display text-xs font-semibold ${GRADE_STYLE[current.grade] ?? "bg-white"}`}>{current.grade}</span>
              <p className="mt-2 text-xl font-bold">{product?.name ?? current.product_id}</p>
              {current.grade === "SECRET" && <p className="mt-1 text-sm font-bold text-butter-deep">시크릿 등급을 뽑았어요!</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
        {phase === "idle" && (
          <button type="button" onClick={turn} className="h-14 rounded-full bg-ink text-[16px] font-bold text-white hover:bg-ink/90">손잡이 돌리기</button>
        )}
        {(phase === "turning" || phase === "dropping") && (
          <p className="h-14 text-center text-sm leading-[3.5rem] text-ink/60" aria-live="polite">캡슐이 나오고 있어요…</p>
        )}
        {phase === "dropped" && (
          <button type="button" onClick={() => setPhase("open")} className="h-14 rounded-full bg-ink text-[16px] font-bold text-white hover:bg-ink/90">캡슐 열기</button>
        )}
        {phase === "open" && (
          <button type="button" onClick={next} className="h-14 rounded-full bg-ink text-[16px] font-bold text-white hover:bg-ink/90">
            {last ? "결과 모아 보기" : "다음 캡슐"}
          </button>
        )}
        {results.length > 1 && (
          <button type="button" onClick={() => setPhase("summary")} className="h-11 text-sm text-ink/60 underline underline-offset-4 hover:text-ink">
            건너뛰고 결과 보기
          </button>
        )}
      </div>
    </div>
  );
}
