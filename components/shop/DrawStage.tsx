"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CAPSULE_COLORS, Capsule } from "@/components/art/Capsule";
import { ProductArt } from "@/components/art/ProductArt";
import { brandById, productById } from "@/lib/catalog";
import { useLiveMachines } from "@/lib/machines-client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";
import type { Machine, Product } from "@/lib/types";
import { CapsuleGrad, DrawMachine, OUTLET_ORIGIN, type DrawMachinePhase, type MachineThemeId } from "./DrawMachine";
import { KujiShow } from "@/components/kuji/KujiShow";

export interface DrawResult {
  idx: number;
  product_id: string;
}

interface DrawData {
  id: string;
  machine_id: string;
  created_at: string;
  draw_results: (DrawResult & { grade: string })[];
}

/**
 * ready: 손잡이 대기 → shuffle: 캡슐이 섞임 → drop: 배출구로 캡슐이 떨어짐 → zoom: 배출구 줌인
 * → capsule: 큰 캡슐이 나와 누르기를 기다림 → open: 뚜껑이 날아가고 굿즈가 솟아오름 → reveal: 컬렉션 카드
 */
type Phase = DrawMachinePhase | "capsule" | "open" | "reveal" | "summary";

const BG = "radial-gradient(120% 80% at 50% 0%, #FFFDF7 0%, #FBF4E4 55%, #F3E9D2 100%)";
const doneKey = (id: string) => `cp-draw-done-${id}`;
const SKIP_KEY = "cp-skip-effect";
const today = () => new Date().toLocaleDateString("sv");

function readSkip() {
  try {
    return localStorage.getItem(SKIP_KEY) === today();
  } catch {
    return false;
  }
}
function writeSkip(on: boolean) {
  try {
    if (on) localStorage.setItem(SKIP_KEY, today());
    else localStorage.removeItem(SKIP_KEY);
  } catch {
    // 무시
  }
}

/** 결과는 결제 승인 시 서버에서 이미 정해져 있다. 이 화면은 정해진 결과를 순서대로 보여 주는 연출이다. */
export function DrawStage({ drawId }: { drawId: string }) {
  const machines = useLiveMachines();
  const [draw, setDraw] = useState<DrawData | null | "missing">(null);
  const [done, setDone] = useState(false);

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
        try {
          setDone(!!sessionStorage.getItem(doneKey(drawId)));
        } catch {
          // 무시
        }
        setDraw(d);
      });
    return () => {
      alive = false;
    };
  }, [drawId]);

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

  const machine = machines.find((m) => m.id === draw.machine_id);
  const markDone = () => {
    try {
      sessionStorage.setItem(doneKey(drawId), "1");
    } catch {
      // 무시
    }
  };

  // 쿠지는 티켓을 뜯는 전용 연출로 보여 준다
  if (machine?.type === "kuji") {
    return <KujiShow machineId={draw.machine_id} machine={machine} results={draw.draw_results} startOpened={done} onDone={markDone} />;
  }

  return <DrawShow machineId={draw.machine_id} machine={machine} results={draw.draw_results} startAtSummary={done} onSummary={markDone} />;
}


/** 뽑기 연출 화면. 미리보기 페이지에서도 그대로 쓴다. */
export function DrawShow({ machineId, machine, results, startAtSummary = false, onSummary, theme }: {
  machineId: string;
  machine?: Machine;
  results: DrawResult[];
  startAtSummary?: boolean;
  onSummary?: () => void;
  theme?: MachineThemeId;
}) {
  const [index, setIndex] = useState(0);
  // 브라우저에서만 그려지는 화면이라(DrawStage는 데이터 로드 후, 미리보기는 ssr:false) 첫 렌더에서 저장소를 읽어도 된다
  const [skip, setSkip] = useState(readSkip);
  const [phase, setPhase] = useState<Phase>(() => (startAtSummary ? "summary" : readSkip() ? "reveal" : "ready"));
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (phase === "summary") onSummary?.();
  }, [phase, onSummary]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const current = results[index];
  const product = current ? productById(current.product_id) : null;
  const brand = product ? brandById(product.brandId) : null;
  const last = index >= results.length - 1;

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const start = () => {
    setPhase("shuffle");
    later(1400, () => setPhase("drop"));
    later(2100, () => setPhase("zoom"));
    later(3000, () => setPhase("capsule"));
  };
  const openCapsule = () => {
    if (phase !== "capsule") return;
    setPhase("open");
    later(1500, () => setPhase("reveal"));
  };
  const next = () => {
    if (last) return setPhase("summary");
    setIndex(index + 1);
    setPhase(skip ? "reveal" : "ready");
  };
  const toggleSkip = () => {
    writeSkip(!skip);
    setSkip(!skip);
  };
  const share = async () => {
    const text = `CAPSULE POP에서 '${product?.name ?? "굿즈"}'를 뽑았어요!`;
    const url = `${location.origin}/gacha/${machineId}`;
    try {
      if (navigator.share) await navigator.share({ title: "CAPSULE POP", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast("공유 문구를 복사했어요");
      }
    } catch {
      // 공유 창을 닫은 경우
    }
  };

  if (phase === "summary") {
    return (
      <div className="min-h-[calc(100dvh-4rem)]" style={{ background: BG }}>
        <div className="mx-auto max-w-[920px] px-4 pb-16 pt-8 md:px-8 md:pt-12">
          <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">RESULT</p>
          <h1 className="mt-1 text-[26px] font-bold tracking-tight md:text-[30px]">{machine?.name ?? "뽑기"} 결과</h1>
          <p className="mt-2 text-sm text-ink/60">총 {results.length}개를 뽑았어요. 모두 내 컬렉션에 보관되었어요.</p>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {results.map((r, i) => {
              const p = productById(r.product_id);
              return (
                <motion.li key={r.idx} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                  <span className="relative grid aspect-square place-items-center rounded-[22px] bg-white shadow-[0_8px_24px_rgba(41,43,48,0.06)]">
                    {p && <ProductArt art={p.art} title={p.name} className="h-[70%] w-[70%]" />}
                  </span>
                  <p className="mt-2 line-clamp-1 text-sm font-bold">{p?.name ?? r.product_id}</p>
                </motion.li>
              );
            })}
          </ul>
          <div className="mx-auto mt-10 flex max-w-sm flex-col gap-2.5">
            <Link href={`/gacha/${machineId}`} className="grid h-14 place-items-center rounded-full bg-butter text-[16px] font-bold hover:bg-butter-deep">한 번 더 뽑기</Link>
            <Link href="/mypage?tab=gacha" className="grid h-12 place-items-center rounded-full bg-white text-[15px] font-medium hover:bg-ivory">내 컬렉션 보기</Link>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "reveal") {
    return (
      <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-8" style={{ background: BG }}>
        <Confetti key={`confetti-${index}`} />
        <motion.p
          key={`eyebrow-${index}`}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="relative font-display text-sm font-semibold tracking-wider text-butter-deep"
        >
          NEW ITEM{results.length > 1 && ` · ${index + 1} / ${results.length}`}
        </motion.p>
        <motion.h1
          key={`title-${index}`}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="relative mt-1 text-center text-[22px] font-bold tracking-tight md:text-[26px]"
        >
          새 굿즈가 컬렉션에 들어왔어요
        </motion.h1>

        <FlipCard key={`card-${index}`} product={product} brandName={brand?.name} fallback={current.product_id} no={index + 1} machineName={machine?.name} />

        <div className="relative mt-8 flex w-full max-w-sm flex-col items-center gap-3">
          {last && results.length === 1 ? (
            <Link href={`/gacha/${machineId}`} className="grid h-14 w-full place-items-center rounded-full bg-butter text-[16px] font-bold hover:bg-butter-deep">한 번 더 뽑기</Link>
          ) : (
            <button type="button" onClick={next} className="h-14 w-full rounded-full bg-butter text-[16px] font-bold hover:bg-butter-deep">
              {last ? "결과 모아 보기" : "다음 캡슐 뽑기"}
            </button>
          )}
          <div className="flex items-center gap-1 text-sm text-ink/70">
            <button type="button" onClick={share} className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-white/70">
              <Share2 size={16} /> 결과 공유
            </button>
            <span className="h-3.5 w-px bg-ink/15" />
            {!last && results.length > 1 ? (
              <button type="button" onClick={() => setPhase("summary")} className="rounded-full px-3 py-2 hover:bg-white/70">건너뛰고 결과 보기</button>
            ) : (
              <Link href="/mypage?tab=gacha" className="rounded-full px-3 py-2 hover:bg-white/70">내 컬렉션 보기</Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const machinePhase: DrawMachinePhase = phase === "ready" || phase === "shuffle" || phase === "drop" ? phase : "zoom";
  const zooming = phase === "zoom" || phase === "capsule" || phase === "open";

  return (
    <div className="relative flex h-[calc(100dvh-4rem)] min-h-[560px] flex-col items-center overflow-hidden px-4 pb-6 pt-4" style={{ background: BG }}>
      <motion.div
        animate={{ opacity: zooming ? 0 : 1 }}
        className="relative z-10 flex w-full max-w-md items-center gap-3 rounded-2xl bg-white/70 p-2 pr-4 backdrop-blur"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ivory">
          {machine && <ProductArt art={machine.cover} title={machine.name} className="h-[78%] w-[78%]" />}
        </span>
        <p className="line-clamp-1 flex-1 text-sm font-medium text-ink/80">{machine?.name ?? "가챠"}</p>
        {results.length > 1 && <span className="shrink-0 font-display text-sm font-semibold text-ink/50">{index + 1} / {results.length}</span>}
      </motion.div>

      <div className="flex min-h-0 w-full flex-1 items-center justify-center py-3">
        <motion.div
          className="h-full max-h-[640px]"
          style={{ transformOrigin: OUTLET_ORIGIN }}
          animate={zooming ? { scale: 4.2 } : phase === "shuffle" ? { scale: 1, rotate: [0, -0.6, 0.6, 0] } : { scale: 1, rotate: 0 }}
          transition={zooming ? { duration: 0.9, ease: [0.6, 0, 0.3, 1] } : phase === "shuffle" ? { duration: 0.7, repeat: 1, ease: "easeInOut" } : { duration: 0.3 }}
        >
          <DrawMachine key={index} phase={machinePhase} dropColor={index} onTurn={start} theme={theme} className="h-full w-auto max-w-[92vw]" />
        </motion.div>
      </div>

      <motion.div animate={{ opacity: phase === "ready" ? 1 : 0 }} className="relative z-10 flex w-full max-w-sm flex-col items-center gap-3">
        <p className="text-[15px] font-bold text-ink/80">손잡이를 잡고 한 바퀴 돌려 보세요</p>
        <div className="flex items-center gap-4">
          <button type="button" onClick={toggleSkip} className="flex items-center gap-2 text-[13px] text-ink/60" aria-pressed={skip}>
            <span className={`grid h-5 w-5 place-items-center rounded-full transition-colors ${skip ? "bg-ink text-white" : "bg-white text-ink/30"}`}>
              <Check size={13} strokeWidth={3} />
            </span>
            오늘 하루 연출 보지 않기
          </button>
          {results.length > 1 && (
            <button type="button" onClick={() => setPhase("summary")} className="text-[13px] text-ink/60 underline underline-offset-4 hover:text-ink">
              건너뛰기
            </button>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {(phase === "capsule" || phase === "open") && (
          <motion.div
            key="capsule"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden"
            style={{ background: BG }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <OpenCapsule open={phase === "open"} product={product} base={CAPSULE_COLORS[index % CAPSULE_COLORS.length]} onOpen={openCapsule} />
            <motion.p
              animate={{ opacity: phase === "capsule" ? [0.4, 1, 0.4] : 0 }}
              transition={phase === "capsule" ? { duration: 1.6, repeat: Infinity, delay: 0.8 } : { duration: 0.2 }}
              className="mt-6 text-[15px] font-bold text-ink/70"
            >
              캡슐을 눌러서 열어 보세요
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 큰 캡슐. 누르면 뚜껑이 돌면서 날아가고, 안에서 굿즈가 솟아오른다 */
function OpenCapsule({ open, product, base, onOpen }: { open: boolean; product: Product | null | undefined; base: [string, string, string]; onOpen: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      disabled={open}
      aria-label="캡슐 열기"
      className="relative w-[min(86vw,58dvh)] cursor-pointer"
      initial={{ scale: 0.3, y: 260, rotate: -40 }}
      animate={open ? { scale: 1, y: 0, rotate: 0 } : { scale: [0.3, 1.04, 1], y: [260, -10, 0], rotate: [-40, 6, 0] }}
      transition={open ? { duration: 0.2 } : { duration: 0.8, times: [0, 0.7, 1], ease: "easeOut" }}
    >
      {/* 기다리는 동안 살짝 들썩인다 */}
      <motion.div
        animate={open ? { rotate: 0, y: 0 } : { rotate: [0, -4, 4, -2, 0, 0], y: [0, -6, 0, 0, 0, 0] }}
        transition={open ? { duration: 0.1 } : { duration: 1.4, repeat: Infinity, delay: 0.9 }}
      >
        <svg viewBox="0 0 200 200" className="w-full overflow-visible" aria-hidden>
          <CapsuleGrad id="big-cap" base={base} />
          <ellipse cx="100" cy="194" rx="62" ry="6" fill="#292B30" opacity="0.07" />
          {/* 바닥 반쪽 */}
          <motion.g animate={open ? { y: 40, opacity: 0 } : { y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: 0.35, ease: "easeIn" }}>
            <path d="M14 100 A86 86 0 0 0 186 100Z" fill="url(#big-cap-bot)" />
            <path d="M118 172 A74 74 0 0 0 168 128" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" fill="none" />
            <ellipse cx="100" cy="100" rx="86" ry="12" fill={base[2]} opacity={open ? 1 : 0} />
          </motion.g>
          {/* 뚜껑 반쪽 */}
          <motion.g
            animate={open ? { y: [0, -14, -260], x: [0, 0, 90], rotate: [0, -8, 160], opacity: [1, 1, 0] } : { y: 0, x: 0, rotate: 0, opacity: 1 }}
            transition={open ? { duration: 0.7, times: [0, 0.25, 1], ease: "easeOut" } : { duration: 0.2 }}
          >
            <path d="M14 100 A86 86 0 0 1 186 100Z" fill="url(#big-cap-top)" />
            <path d="M43 74 A62 62 0 0 1 90 38" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.9" />
            <circle cx="108" cy="34" r="4" fill="#FFFFFF" opacity="0.9" />
            <path d="M15 100 L185 100" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="4" />
          </motion.g>
        </svg>
      </motion.div>
      {/* 안에서 솟아오르는 굿즈 */}
      {product && (
        <motion.div
          className="pointer-events-none absolute inset-[18%]"
          initial={{ y: "20%", scale: 0.3, opacity: 0 }}
          animate={open ? { y: ["20%", "-18%", "-10%"], scale: [0.3, 1.1, 1], opacity: 1 } : { y: "20%", scale: 0.3, opacity: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
        >
          <ProductArt art={product.art} title={product.name} className="h-full w-full drop-shadow-[0_12px_20px_rgba(41,43,48,0.15)]" />
        </motion.div>
      )}
      {open && <Burst />}
    </motion.button>
  );
}

const PIECE_COLORS = ["#FFD76A", "#F7A8B8", "#9EDCC8", "#9CC8F0", "#FFC08A", "#C8B6F2"];

/** 캡슐이 열릴 때 사방으로 튀는 조각 */
function Burst() {
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.12;
        const d = 150 + (i % 5) * 34;
        const round = i % 3 === 0;
        return (
          <motion.span
            key={i}
            className={`absolute block ${round ? "h-3 w-3 rounded-full" : "h-4 w-2 rounded-[2px]"}`}
            style={{ background: PIECE_COLORS[i % PIECE_COLORS.length], boxShadow: "0 0 0 1px rgba(41,43,48,0.06)" }}
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
            animate={{ x: Math.cos(a) * d, y: [0, Math.sin(a) * d, Math.sin(a) * d + 60], opacity: [0, 1, 0], rotate: (i % 2 ? 1 : -1) * 220 }}
            transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}

/** 결과 화면 위에서 한 번 흩날리는 색종이 */
function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 26 }, (_, i) => {
        const left = (i * 37) % 100;
        const round = i % 4 === 0;
        return (
          <motion.span
            key={i}
            className={`absolute top-0 block ${round ? "h-2.5 w-2.5 rounded-full" : "h-3.5 w-1.5 rounded-[2px]"}`}
            style={{ left: `${left}%`, background: PIECE_COLORS[i % PIECE_COLORS.length], boxShadow: "0 0 0 1px rgba(41,43,48,0.06)" }}
            initial={{ y: -20, opacity: 0, rotate: 0 }}
            animate={{ y: ["-2vh", "85vh"], opacity: [0, 1, 1, 0], rotate: (i % 2 ? 1 : -1) * 360, x: [0, (i % 3) * 14 - 14, 0] }}
            transition={{ duration: 2.6 + (i % 5) * 0.3, delay: 0.6 + (i % 7) * 0.08, ease: "easeIn" }}
          />
        );
      })}
    </div>
  );
}

/** 뒷면(캡슐팝 카드)에서 앞면(굿즈)으로 뒤집히는 컬렉션 카드 */
function FlipCard({ product, brandName, fallback, no, machineName }: {
  product: Product | null | undefined;
  brandName?: string;
  fallback: string;
  no: number;
  machineName?: string;
}) {
  const face = "absolute inset-0 overflow-hidden rounded-[28px] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  return (
    <div className="relative mt-7 aspect-[5/7] h-[min(500px,58dvh)] [perspective:1200px]">
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={{ rotateY: 180, scale: 0.85, y: 30 }}
        animate={{ rotateY: [180, 180, 0], scale: [0.85, 1, 1], y: [30, 0, 0] }}
        transition={{ duration: 1.3, times: [0, 0.35, 1], ease: "easeInOut" }}
      >
        {/* 앞면 */}
        <div className={`${face} flex flex-col bg-white shadow-[0_20px_50px_rgba(168,116,0,0.18)] ring-1 ring-black/5`}>
          <div
            className="relative m-3 mb-0 grid flex-1 place-items-center rounded-[20px] bg-butter-soft"
            style={{ backgroundImage: "radial-gradient(rgba(245,200,76,0.35) 1.5px, transparent 1.5px)", backgroundSize: "14px 14px" }}
          >
            <span className="absolute left-3.5 top-3.5 rounded-full bg-white px-3 py-1 font-display text-[12px] font-bold text-ink/70">No.{String(no).padStart(2, "0")}</span>
            {product && <ProductArt art={product.art} title={product.name} className="h-[72%] w-[72%]" />}
          </div>
          <div className="px-5 pb-5 pt-4 text-center">
            {brandName && <p className="font-display text-[12px] font-semibold text-butter-deep">{brandName}</p>}
            <p className="mt-0.5 line-clamp-2 text-[19px] font-bold leading-snug">{product?.name ?? fallback}</p>
            {machineName && <p className="mt-1 line-clamp-1 text-xs text-sub">{machineName}</p>}
          </div>
        </div>
        {/* 뒷면 */}
        <div
          className={`${face} grid place-items-center bg-butter [transform:rotateY(180deg)]`}
          style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.45) 2px, transparent 2px)", backgroundSize: "18px 18px" }}
        >
          <div className="flex flex-col items-center gap-3">
            <Capsule className="h-24" />
            <p className="font-display text-lg font-bold tracking-wide">CAPSULE POP</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
