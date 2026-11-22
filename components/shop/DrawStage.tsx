"use client";
import Link from "next/link";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Check, ChevronsRight, Share2, Sparkle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CAPSULE_COLORS } from "@/components/art/Capsule";
import { GachaMachine, type MachinePhase } from "@/components/art/GachaMachine";
import { ProductArt } from "@/components/art/ProductArt";
import { productById } from "@/lib/catalog";
import { useLiveMachines } from "@/lib/machines-client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";

interface DrawData {
  id: string;
  machine_id: string;
  created_at: string;
  draw_results: { idx: number; product_id: string; grade: string }[];
}

/** ready: 밀기 대기 → turning: 손잡이 회전 → dropping: 캡슐 배출 → zoom: 캡슐 확대 → open: 캡슐 열림 → reveal: 결과 */
type Phase = "ready" | "turning" | "dropping" | "zoom" | "open" | "reveal" | "summary";

const BG = "linear-gradient(165deg, #FFF4D1 0%, #FFE6EC 50%, #E7E2FF 100%)";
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
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [skip, setSkip] = useState(false);
  const timers = useRef<number[]>([]);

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
        const skipped = readSkip();
        setSkip(skipped);
        let done = false;
        try {
          done = !!sessionStorage.getItem(doneKey(drawId));
        } catch {
          // 무시
        }
        if (done) setPhase("summary");
        else if (skipped) setPhase("reveal");
      });
    return () => {
      alive = false;
    };
  }, [drawId]);

  useEffect(() => {
    if (phase !== "summary") return;
    try {
      sessionStorage.setItem(doneKey(drawId), "1");
    } catch {
      // 무시
    }
  }, [phase, drawId]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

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
  const color = CAPSULE_COLORS[(index * 2 + 1) % CAPSULE_COLORS.length];

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const start = () => {
    if (phase !== "ready") return;
    setPhase("turning");
    later(1000, () => setPhase("dropping"));
    later(1500, () => setPhase("zoom"));
    later(2400, () => setPhase("open"));
    later(3000, () => setPhase("reveal"));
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
    const url = machine ? `${location.origin}/gacha/${machine.id}` : location.origin;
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
            {results.map((r) => {
              const p = productById(r.product_id);
              return (
                <li key={r.idx}>
                  <span className="relative grid aspect-square place-items-center rounded-[22px] bg-white/80 shadow-[0_8px_24px_rgba(41,43,48,0.06)]">
                    {p && <ProductArt art={p.art} title={p.name} className="h-[70%] w-[70%]" />}
                  </span>
                  <p className="mt-2 line-clamp-1 text-sm font-bold">{p?.name ?? r.product_id}</p>
                </li>
              );
            })}
          </ul>
          <div className="mx-auto mt-10 flex max-w-sm flex-col gap-2.5">
            <Link href={`/gacha/${draw.machine_id}`} className="grid h-14 place-items-center rounded-full bg-ink text-[16px] font-bold text-white hover:bg-ink/90">한 번 더 뽑기</Link>
            <Link href="/mypage?tab=gacha" className="grid h-12 place-items-center rounded-full bg-white/70 text-[15px] font-medium hover:bg-white">내 컬렉션 보기</Link>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "reveal") {
    return (
      <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center overflow-hidden px-4 pb-8 pt-10" style={{ background: "linear-gradient(180deg, #FFE7A0 0%, #FFD9E2 60%, #FFFFFF 100%)" }}>
        <Rays />
        {results.length > 1 && (
          <p className="relative font-display text-sm font-semibold tracking-wider text-ink/50">{index + 1} / {results.length}</p>
        )}
        <motion.div
          key={`reveal-${index}`}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 18 }}
          className="relative mt-[8vh] flex flex-col items-center text-center"
        >
          <p className="font-display text-[52px] font-bold leading-none tracking-tight text-white [-webkit-text-stroke:2px_#F5A3B5] [paint-order:stroke_fill] drop-shadow-[0_4px_0_rgba(245,163,181,0.45)] md:text-[64px]">
            POP!
          </p>
          <div className="mt-6 grid h-[220px] w-[220px] place-items-center rounded-[32px] bg-white/85 shadow-[0_16px_40px_rgba(41,43,48,0.10)] md:h-[260px] md:w-[260px]">
            {product && <ProductArt art={product.art} title={product.name} className="h-[72%] w-[72%]" />}
          </div>
          <p className="mt-6 max-w-xs text-lg font-bold">{product?.name ?? current.product_id}</p>
          <p className="mt-1 text-sm text-ink/55">내 컬렉션에 보관되었어요</p>
        </motion.div>

        <div className="relative mt-auto flex w-full max-w-sm flex-col items-center gap-3 pt-10">
          {last && results.length === 1 && <p className="text-[15px] font-medium">다른 것도 뽑아볼까요?</p>}
          {last && results.length === 1 ? (
            <Link href={`/gacha/${draw.machine_id}`} className="grid h-14 w-full place-items-center rounded-full bg-ink text-[16px] font-bold text-white hover:bg-ink/90">한 번 더 뽑기</Link>
          ) : (
            <button type="button" onClick={next} className="h-14 w-full rounded-full bg-ink text-[16px] font-bold text-white hover:bg-ink/90">
              {last ? "결과 모아 보기" : "다음 캡슐 열기"}
            </button>
          )}
          <div className="flex items-center gap-1 text-sm text-ink/70">
            <button type="button" onClick={share} className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-white/60">
              <Share2 size={16} /> 결과 공유
            </button>
            <span className="h-3.5 w-px bg-ink/15" />
            {!last && results.length > 1 ? (
              <button type="button" onClick={() => setPhase("summary")} className="rounded-full px-3 py-2 hover:bg-white/60">건너뛰고 결과 보기</button>
            ) : (
              <Link href="/mypage?tab=gacha" className="rounded-full px-3 py-2 hover:bg-white/60">내 컬렉션 보기</Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const machinePhase: MachinePhase = phase === "ready" ? "idle" : phase === "turning" ? "turning" : phase === "dropping" ? "dropping" : "dropped";

  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center overflow-hidden px-4 pb-8 pt-5" style={{ background: BG }}>
      <div className="flex w-full max-w-md items-center gap-3 rounded-2xl bg-white/60 p-2 pr-4 backdrop-blur">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white">
          {machine && <ProductArt art={machine.cover} title={machine.name} className="h-[78%] w-[78%]" />}
        </span>
        <p className="line-clamp-1 flex-1 text-sm font-medium text-ink/80">{machine?.name ?? "가챠"}</p>
        {results.length > 1 && <span className="shrink-0 font-display text-sm font-semibold text-ink/50">{index + 1} / {results.length}</span>}
      </div>

      <div className="flex w-full flex-1 items-center justify-center py-6">
        <motion.div
          animate={phase === "turning" ? { rotate: [0, -2, 2, -1.5, 1.5, 0] } : { rotate: 0 }}
          transition={phase === "turning" ? { duration: 0.5, repeat: 1 } : { duration: 0.2 }}
          className="w-[250px] md:w-[300px]"
        >
          <GachaMachine phase={machinePhase} colorful dropColor={(index * 2 + 1) % CAPSULE_COLORS.length} className="w-full" />
        </motion.div>
      </div>

      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <button type="button" onClick={toggleSkip} className="flex items-center gap-2 text-[13px] text-ink/60" aria-pressed={skip}>
          <span className={`grid h-5 w-5 place-items-center rounded-full transition-colors ${skip ? "bg-ink text-white" : "bg-white/70 text-ink/30"}`}>
            <Check size={13} strokeWidth={3} />
          </span>
          오늘 하루 연출 보지 않기
        </button>
        <SwipeToReveal disabled={phase !== "ready"} onDone={start} />
        {results.length > 1 && (
          <button type="button" onClick={() => setPhase("summary")} className="text-sm text-ink/55 underline underline-offset-4 hover:text-ink">
            건너뛰고 결과 보기
          </button>
        )}
      </div>

      <AnimatePresence>
        {(phase === "zoom" || phase === "open") && (
          <motion.div
            key="zoom"
            className="absolute inset-0 z-10 grid place-items-center"
            style={{ background: BG }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <BigCapsule base={color} open={phase === "open"} />
            {phase === "open" && (
              <motion.span
                className="absolute inset-0 bg-white"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.9, 1] }}
                transition={{ duration: 0.6, times: [0, 0.5, 1] }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 손잡이를 오른쪽 끝까지 밀면 onDone. 키보드는 Enter/Space로 바로 실행 */
function SwipeToReveal({ onDone, disabled }: { onDone: () => void; disabled: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(0);
  const x = useMotionValue(0);
  const textOpacity = useTransform(x, [0, Math.max(max, 1) * 0.7], [1, 0]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setMax(el.clientWidth - 56 - 12);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!disabled) animate(x, 0, { duration: 0.2 });
  }, [disabled, x]);

  const finish = () => {
    animate(x, max, { duration: 0.15 });
    onDone();
  };

  return (
    <div ref={track} className="relative h-[68px] w-full rounded-full bg-white/65 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur">
      <motion.span style={{ opacity: textOpacity }} className="pointer-events-none absolute inset-0 grid place-items-center pl-12 text-[16px] font-bold text-ink/75">
        밀어서 결과 확인
      </motion.span>
      <motion.button
        type="button"
        aria-label="밀어서 결과 확인"
        disabled={disabled}
        drag={disabled ? false : "x"}
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          if (x.get() >= max * 0.8) finish();
          else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) finish();
          }
        }}
        className="relative grid h-14 w-14 cursor-grab touch-none place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_rgba(41,43,48,0.12)] active:cursor-grabbing"
      >
        <ChevronsRight size={24} />
      </motion.button>
    </div>
  );
}

/** 화면 가득 커지는 캡슐. open이면 뚜껑과 바닥이 위아래로 갈라진다 */
function BigCapsule({ base, open }: { base: [string, string, string]; open: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 200 200"
      className="w-[78vw] max-w-[420px]"
      initial={{ scale: 0.25, y: 160, rotate: -30 }}
      animate={open ? { scale: 1.15, y: 0, rotate: 0 } : { scale: [0.25, 1, 1, 1, 1], y: [160, 0, 0, 0, 0], rotate: [-30, 0, -6, 6, 0] }}
      transition={open ? { duration: 0.3 } : { duration: 0.9, times: [0, 0.45, 0.65, 0.82, 1] }}
      aria-hidden
    >
      <defs>
        <radialGradient id="big-top" cx="35%" cy="25%" r="85%">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.6" stopColor={base[0]} stopOpacity="0.75" />
          <stop offset="1" stopColor={base[1]} stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id="big-bot" cx="40%" cy="10%" r="90%">
          <stop offset="0" stopColor={base[0]} />
          <stop offset="0.55" stopColor={base[1]} />
          <stop offset="1" stopColor={base[2]} />
        </radialGradient>
      </defs>
      <motion.g animate={open ? { y: 60, rotate: 12, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }} transition={{ duration: 0.5, ease: "easeIn" }} style={{ originX: "100px", originY: "100px" }}>
        <path d="M20 100 A80 80 0 0 0 180 100Z" fill="url(#big-bot)" />
      </motion.g>
      <motion.g animate={open ? { y: -70, rotate: -18, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }} transition={{ duration: 0.5, ease: "easeIn" }} style={{ originX: "100px", originY: "100px" }}>
        <path d="M20 100 A80 80 0 0 1 180 100Z" fill="url(#big-top)" />
        <ellipse cx="70" cy="60" rx="18" ry="9" fill="#FFFFFF" opacity="0.8" transform="rotate(-35 70 60)" />
        <rect x="20" y="95" width="160" height="9" rx="4.5" fill="#FFFFFF" opacity="0.7" />
      </motion.g>
    </motion.svg>
  );
}

/** 결과 화면 뒤에서 천천히 도는 빛줄기와 반짝이 */
function Rays() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <motion.div
        className="absolute left-1/2 top-[34%] h-[180vmax] w-[180vmax] -translate-x-1/2 -translate-y-1/2"
        style={{
          background: "repeating-conic-gradient(from 0deg, rgba(255,255,255,0.55) 0deg 5deg, rgba(255,255,255,0) 5deg 15deg)",
          maskImage: "radial-gradient(circle, #000 0%, #000 18%, transparent 55%)",
          WebkitMaskImage: "radial-gradient(circle, #000 0%, #000 18%, transparent 55%)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
      />
      {[
        ["12%", "22%", 18, 0],
        ["82%", "18%", 14, 0.4],
        ["20%", "52%", 12, 0.8],
        ["78%", "48%", 20, 0.2],
        ["50%", "12%", 10, 0.6],
      ].map(([left, top, size, delay], i) => (
        <motion.span
          key={i}
          className="absolute text-white"
          style={{ left: left as string, top: top as string }}
          animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.15, 0.8] }}
          transition={{ duration: 2, repeat: Infinity, delay: delay as number }}
        >
          <Sparkle size={size as number} fill="currentColor" />
        </motion.span>
      ))}
    </div>
  );
}
