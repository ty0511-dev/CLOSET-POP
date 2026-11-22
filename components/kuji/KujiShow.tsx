"use client";
// 쿠지 추첨 결과 연출: 반으로 접힌 종이의 봉인 띠를 직접 뜯고, 펼쳐진 종이에서 등급과 경품을 확인한다.
// 결과는 결제 승인 시 서버에서 이미 정해져 있고, 이 화면은 그 결과를 보여 주기만 한다.
import Link from "next/link";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Crown, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ProductArt } from "@/components/art/ProductArt";
import { productById } from "@/lib/catalog";
import { GRADE_STYLE, gradeLabel, isTopGrade } from "@/lib/kuji";
import type { Machine } from "@/lib/types";
import { GradeChip } from "./KujiBits";

export interface KujiResult {
  idx: number;
  product_id: string;
  grade: string;
}

const BG = "radial-gradient(120% 70% at 50% 0%, #FFFFFF 0%, #FFF7E2 50%, #FCEBD2 100%)";
const plain = (name?: string) => name?.replace(/^\[[^\]]+\]\s*/, "") ?? "";

export function KujiShow({ machineId, machine, results, startOpened = false, onDone }: {
  machineId: string;
  machine?: Machine;
  results: KujiResult[];
  startOpened?: boolean;
  onDone?: () => void;
}) {
  const normal = results.filter((r) => r.grade !== "LAST");
  const lastOne = results.find((r) => r.grade === "LAST");
  const [opened, setOpened] = useState<Set<number>>(() => new Set(startOpened ? results.map((r) => r.idx) : []));
  const [spotlight, setSpotlight] = useState<KujiResult | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const allNormalOpen = normal.every((r) => opened.has(r.idx));
  const lastOpen = !lastOne || opened.has(lastOne.idx);
  const done = allNormalOpen && lastOpen;

  useEffect(() => {
    if (done) onDone?.();
  }, [done, onDone]);

  const open = (r: KujiResult) => {
    setOpened((s) => (s.has(r.idx) ? s : new Set(s).add(r.idx)));
    if (isTopGrade(r.grade)) {
      timers.current.push(window.setTimeout(() => setSpotlight(r), 1250));
      timers.current.push(window.setTimeout(() => setSpotlight((cur) => (cur?.idx === r.idx ? null : cur)), 3800));
    }
  };
  const openAll = () => {
    normal.filter((r) => !opened.has(r.idx)).forEach((r, i) => timers.current.push(window.setTimeout(() => open(r), i * 220)));
  };

  const counts = normal.reduce<Record<string, number>>((m, r) => ({ ...m, [r.grade]: (m[r.grade] ?? 0) + 1 }), {});

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] overflow-hidden px-4 pb-14 pt-8" style={{ background: BG }}>
      <div className="mx-auto max-w-[980px]">
        <p className="text-center font-display text-sm font-semibold tracking-[0.2em] text-butter-deep">CAPSULE POP KUJI</p>
        <h1 className="mt-1 text-center text-[22px] font-bold tracking-tight md:text-[26px]">{machine?.name ?? "쿠지"}</h1>
        <p className="mt-1 text-center text-sm text-sub">
          {done ? `티켓 ${normal.length}장을 모두 열었어요. 경품은 내 컬렉션에 보관되었어요.` : "티켓 가운데 띠를 옆으로 당겨서 뜯어 보세요."}
        </p>

        <ul className={`mx-auto mt-8 grid justify-center gap-3 ${normal.length === 1 ? "max-w-[240px] grid-cols-1" : normal.length <= 3 ? "max-w-[620px] grid-cols-3" : "grid-cols-3 sm:grid-cols-5"}`}>
          {normal.map((r, i) => (
            <li key={r.idx}>
              <TicketCard result={r} no={i + 1} opened={opened.has(r.idx)} onOpen={() => open(r)} />
            </li>
          ))}
        </ul>

        {!allNormalOpen && normal.length > 1 && (
          <div className="mt-6 text-center">
            <button type="button" onClick={openAll} className="inline-flex h-12 items-center gap-1.5 rounded-full bg-ink px-6 text-[15px] font-bold text-white hover:bg-ink/85">
              <Sparkles size={17} /> 모두 뜯기
            </button>
          </div>
        )}

        {/* 라스트원상 */}
        <AnimatePresence>
          {lastOne && allNormalOpen && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mx-auto mt-10 max-w-[420px] text-center">
              <p className="flex items-center justify-center gap-1.5 font-display text-lg font-bold"><Crown size={20} className="text-butter-deep" /> 마지막 티켓을 뽑았어요!</p>
              <p className="mt-1 text-sm text-sub">라스트원상을 함께 드려요.</p>
              <div className="mx-auto mt-4 w-[220px]">
                <TicketCard result={lastOne} no={0} opened={opened.has(lastOne.idx)} onOpen={() => open(lastOne)} special />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 결과 요약 + 버튼 */}
        {done && (
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mx-auto mt-12 max-w-[560px] rounded-[28px] bg-white p-6 ring-1 ring-line">
            <h2 className="text-center text-lg font-bold">추첨 결과</h2>
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {Object.keys(GRADE_STYLE).filter((g) => counts[g] || (g === "LAST" && lastOne)).map((g) => (
                <li key={g} className="flex items-center gap-1.5 rounded-full bg-ivory py-1 pl-1 pr-3 text-sm font-bold">
                  <GradeChip grade={g} /> {g === "LAST" ? 1 : counts[g]}장
                </li>
              ))}
            </ul>
            <ul className="mt-5 divide-y divide-line">
              {[...normal, ...(lastOne ? [lastOne] : [])].map((r) => {
                const p = productById(r.product_id);
                return (
                  <li key={r.idx} className="flex items-center gap-3 py-2.5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ivory">{p && <ProductArt art={p.art} title={p.name} className="h-[78%] w-[78%]" />}</span>
                    <GradeChip grade={r.grade} />
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{plain(p?.name) || r.product_id}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 grid gap-2">
              <Link href={`/kuji/${machineId}`} className="grid h-14 place-items-center rounded-full bg-butter text-[16px] font-bold hover:bg-butter-deep">다시 추첨하기</Link>
              <div className="grid grid-cols-2 gap-2">
                <Link href="/mypage?tab=kuji" className="grid h-12 place-items-center rounded-full bg-ivory text-[14px] font-bold hover:bg-butter-soft">내 컬렉션 확인하기</Link>
                <Link href="/kuji" className="grid h-12 place-items-center rounded-full bg-ivory text-[14px] font-bold hover:bg-butter-soft">쿠지 목록으로</Link>
              </div>
            </div>
          </motion.section>
        )}
      </div>

      {/* A상 · 라스트원상 특별 연출 */}
      <AnimatePresence>{spotlight && <Spotlight result={spotlight} onClose={() => setSpotlight(null)} />}</AnimatePresence>
    </div>
  );
}

/**
 * 반으로 접힌 쿠지 종이.
 * 가운데 봉인 띠를 옆으로 당기면 그만큼 찢어지고, 다 뜯기면 위아래 날개가 펼쳐지며 안쪽의 등급·경품이 보인다.
 * 띠를 톡 누르거나 '모두 뜯기'를 누르면 자동으로 뜯긴다.
 */
function TicketCard({ result, no, opened, onOpen, special = false }: { result: KujiResult; no: number; opened: boolean; onOpen: () => void; special?: boolean }) {
  const p = productById(result.product_id);
  const top = isTopGrade(result.grade);
  const [phase, setPhase] = useState<"sealed" | "open">(opened ? "open" : "sealed");
  const tear = useMotionValue(opened ? 1 : 0);
  const busy = useRef(false);
  const drag = useRef<{ left: number; width: number; lastX: number; moved: number } | null>(null);
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  // 찢긴 조각(왼쪽)은 위로 말려 올라가고, 남은 띠(오른쪽)는 점점 짧아진다
  const restClip = useTransform(tear, (v) => `inset(0 0 0 ${v * 100}%)`);
  const pieceClip = useTransform(tear, (v) => `inset(0 ${100 - v * 100}% 0 0)`);
  const pieceY = useTransform(tear, [0, 1], [0, -18]);
  const pieceRotate = useTransform(tear, [0, 1], [0, -10]);
  const pieceOpacity = useTransform(tear, [0, 0.9, 1], [1, 1, 0]);

  const finish = (notify: boolean) => {
    if (busy.current) return;
    busy.current = true;
    animate(tear, 1, {
      duration: 0.4,
      ease: "easeOut",
      onComplete: () => {
        setPhase("open");
        if (notify) onOpenRef.current();
      },
    });
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  // '모두 뜯기' 등 바깥에서 열라고 하면 자동으로 뜯는다
  useEffect(() => {
    if (opened && phase === "sealed") finishRef.current(false);
  }, [opened, phase]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "sealed" || busy.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { left: r.left, width: r.width, lastX: e.clientX, moved: 0 };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.moved += Math.abs(e.clientX - d.lastX);
    d.lastX = e.clientX;
    const v = Math.min(1, Math.max(0, (e.clientX - d.left) / d.width));
    if (v > tear.get()) tear.set(v); // 한 방향으로만 찢어진다
    if (v >= 0.98) {
      drag.current = null;
      finish(true);
    }
  };
  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.moved < 6 || tear.get() > 0.6) return finish(true); // 톡 누르거나 절반 넘게 당겼으면 마저 뜯기
    animate(tear, 0, { type: "spring", stiffness: 300, damping: 26 });
  };

  const outer = special ? "bg-ink" : "bg-butter";
  const dots = { backgroundImage: `radial-gradient(${special ? "rgba(255,215,106,0.25)" : "rgba(255,255,255,0.45)"} 1.5px, transparent 1.5px)`, backgroundSize: "12px 12px" };
  const flapFace = "absolute inset-0 [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  const flip = { duration: 0.75, ease: [0.4, 0, 0.2, 1] as const };

  return (
    <div className="relative aspect-[3/4] w-full [perspective:1100px]" aria-label={phase === "open" ? `${gradeLabel(result.grade)} ${plain(p?.name)}` : "쿠지 티켓"}>
      {/* 안쪽 종이: 펼쳐지면 보이는 결과 */}
      <motion.div
        className={`absolute inset-0 flex flex-col items-center overflow-hidden rounded-[16px] bg-white p-2 ring-2 ${GRADE_STYLE[result.grade]?.ring ?? "ring-line"} ${top && phase === "open" ? "shadow-[0_0_0_5px_rgba(245,200,76,0.35)]" : "shadow-[0_6px_16px_rgba(168,116,0,0.12)]"}`}
        style={{ backgroundImage: "linear-gradient(transparent calc(50% - 0.5px), rgba(41,43,48,0.035) calc(50% - 0.5px), rgba(41,43,48,0.035) calc(50% + 0.5px), transparent calc(50% + 0.5px))" }}
        initial={false}
        animate={phase === "open" ? { scale: [0.94, 1.03, 1] } : { scale: 0.94 }}
        transition={{ duration: 0.6, delay: phase === "open" ? 0.35 : 0 }}
      >
        <span className={`mt-2 rounded-full px-3 py-1 font-display text-[15px] font-bold ${GRADE_STYLE[result.grade]?.chip ?? "bg-ivory"}`}>{gradeLabel(result.grade)}</span>
        <span className="grid w-full flex-1 place-items-center">{p && <ProductArt art={p.art} title={p.name} className="h-[78%] w-[78%]" />}</span>
        <span className="mb-1.5 line-clamp-2 px-1 text-center text-[12px] font-bold leading-tight">{plain(p?.name) || result.product_id}</span>
      </motion.div>

      {/* 위 날개: 위쪽 가장자리를 축으로 펼쳐진다 */}
      <motion.div
        className="absolute inset-x-0 top-0 h-1/2 [transform-style:preserve-3d]"
        style={{ transformOrigin: "50% 0%" }}
        initial={false}
        animate={phase === "open" ? { rotateX: 178, opacity: [1, 1, 0] } : { rotateX: 0, opacity: 1 }}
        transition={phase === "open" ? { ...flip, opacity: { duration: 0.75, times: [0, 0.75, 1] } } : { duration: 0 }}
      >
        <div className={`${flapFace} ${outer} flex flex-col items-center justify-center rounded-t-[16px]`} style={dots}>
          {special ? <Crown size={22} className="text-butter" /> : <span className="font-display text-[11px] font-bold tracking-[0.18em] text-ink/55">No.{String(no).padStart(2, "0")}</span>}
          <span className={`font-display text-[20px] font-bold tracking-wide ${special ? "text-butter" : "text-ink"}`}>KUJI</span>
        </div>
        <div className={`${flapFace} rounded-t-[16px] bg-[#FFFDF6] [transform:rotateX(180deg)]`} />
      </motion.div>

      {/* 아래 날개: 아래쪽 가장자리를 축으로 펼쳐진다 */}
      <motion.div
        className="absolute inset-x-0 bottom-0 h-1/2 [transform-style:preserve-3d]"
        style={{ transformOrigin: "50% 100%" }}
        initial={false}
        animate={phase === "open" ? { rotateX: -178, opacity: [1, 1, 0] } : { rotateX: 0, opacity: 1 }}
        transition={phase === "open" ? { ...flip, delay: 0.08, opacity: { duration: 0.75, delay: 0.08, times: [0, 0.75, 1] } } : { duration: 0 }}
      >
        <div className={`${flapFace} ${outer} flex items-end justify-center rounded-b-[16px] pb-3`} style={dots}>
          <span className={`text-[11px] font-bold ${special ? "text-white/70" : "text-ink/55"}`}>{special ? "LAST ONE" : "CAPSULE POP"}</span>
        </div>
        <div className={`${flapFace} rounded-b-[16px] bg-[#FFFDF6] [transform:rotateX(-180deg)]`} />
      </motion.div>

      {/* 가운데 봉인 띠: 옆으로 당겨서 뜯는다 */}
      {phase === "sealed" && (
        <div
          role="button"
          tabIndex={0}
          aria-label="봉인 띠를 옆으로 당겨 뜯기"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              finish(true);
            }
          }}
          className="absolute inset-x-0 top-1/2 z-10 h-[20%] -translate-y-1/2 cursor-grab touch-none select-none active:cursor-grabbing"
        >
          {/* 남은 띠 */}
          <motion.div style={{ clipPath: restClip }} className={`absolute inset-0 ${special ? "bg-[#F5C84C]" : "bg-[#F7A58F]"}`}>
            <span className="absolute inset-x-0 top-[3px] border-t-2 border-dashed border-white/80" />
            <span className="absolute inset-x-0 bottom-[3px] border-b-2 border-dashed border-white/80" />
            <span className="absolute inset-0 flex items-center justify-center gap-1 text-[11px] font-bold text-white">
              <motion.span animate={{ x: [0, 5, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>→</motion.span> 당겨서 뜯기
            </span>
          </motion.div>
          {/* 찢긴 조각 */}
          <motion.div style={{ clipPath: pieceClip, y: pieceY, rotate: pieceRotate, opacity: pieceOpacity, transformOrigin: "0% 50%" }} className={`absolute inset-0 ${special ? "bg-[#F5C84C]" : "bg-[#F7A58F]"}`}>
            <span className="absolute inset-x-0 top-[3px] border-t-2 border-dashed border-white/80" />
            <span className="absolute inset-x-0 bottom-[3px] border-b-2 border-dashed border-white/80" />
          </motion.div>
          {/* 손잡이 */}
          <span className="pointer-events-none absolute -left-1.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white shadow-sm ring-2 ring-[#F7A58F]" />
        </div>
      )}
    </div>
  );
}

const PIECES = ["#FFD76A", "#F5C84C", "#F7A58F", "#FFFFFF", "#292B30", "#FFE9A8"];

/** 높은 등급 당첨 연출: 화면 가운데 큰 카드 + 빛 + 색종이 */
function Spotlight({ result, onClose }: { result: KujiResult; onClose: () => void }) {
  const p = productById(result.product_id);
  const isLast = result.grade === "LAST";
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/55 px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-label={`${gradeLabel(result.grade)} 당첨`}>
      <motion.div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2"
        style={{ background: "repeating-conic-gradient(from 0deg, rgba(255,215,106,0.22) 0deg 6deg, transparent 6deg 18deg)", maskImage: "radial-gradient(circle, #000 0%, transparent 45%)", WebkitMaskImage: "radial-gradient(circle, #000 0%, transparent 45%)" }}
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
      />
      <span className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const d = 170 + (i % 4) * 40;
          return (
            <motion.span
              key={i}
              className={`absolute block ${i % 3 ? "h-4 w-2 rounded-[2px]" : "h-3 w-3 rounded-full"}`}
              style={{ background: PIECES[i % PIECES.length] }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: Math.cos(a) * d, y: [0, Math.sin(a) * d, Math.sin(a) * d + 80], opacity: [0, 1, 0], rotate: (i % 2 ? 1 : -1) * 260 }}
              transition={{ duration: 1.6, ease: "easeOut" }}
            />
          );
        })}
      </span>
      <motion.div initial={{ scale: 0.6, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", stiffness: 220, damping: 16 }} className={`relative w-[min(320px,80vw)] rounded-[28px] p-6 text-center ${isLast ? "bg-ink text-white" : "bg-white"}`}>
        <p className={`font-display text-[13px] font-bold tracking-[0.2em] ${isLast ? "text-butter" : "text-butter-deep"}`}>{isLast ? "LAST ONE" : "BIG WIN"}</p>
        <p className="mt-1 text-[28px] font-bold">{gradeLabel(result.grade)} 당첨!</p>
        <span className={`mx-auto mt-4 grid aspect-square w-[70%] place-items-center rounded-[24px] ${isLast ? "bg-white/10" : "bg-butter-soft"}`}>
          {p && <ProductArt art={p.art} title={p.name} className="h-[78%] w-[78%]" />}
        </span>
        <p className="mt-4 font-bold">{plain(p?.name)}</p>
        <p className={`mt-1 text-[12px] ${isLast ? "text-white/60" : "text-sub"}`}>화면을 누르면 닫혀요</p>
      </motion.div>
    </motion.div>
  );
}
