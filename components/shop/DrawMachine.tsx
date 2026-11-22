"use client";
// 뽑기 연출 전용 대형 가챠 머신. 손잡이를 실제로 잡고 한 바퀴 돌리면 onTurn이 호출된다.
import { animate, motion, useMotionValue } from "framer-motion";
import { useId, useRef, useState } from "react";
import { CAPSULE_COLORS } from "@/components/art/Capsule";

/** 캡슐 바닥 색 (파스텔 핑크·민트·하늘·피치·버터·라일락) */
const COLORS = CAPSULE_COLORS;

export type DrawMachinePhase = "ready" | "shuffle" | "drop" | "zoom";

/** 뽑기통 색 후보. 꼭지·테두리·손잡이 바는 모두 노란색 포인트로 고정 */
export const MACHINE_THEMES = {
  coral: { label: "코랄 피치", dome: ["#FFEDE6", "#FFCBBB", "#F2A28C"], body: ["#FFD9CE", "#F7A58F"], hole: ["#DE7C66", "#EC957F", "#F7B6A4"], frame: "#FFE8E0" },
  sky: { label: "하늘색", dome: ["#EEF7FF", "#C2E1FA", "#95C6EE"], body: ["#D8EDFD", "#98C8F0"], hole: ["#6FA4D4", "#8DBBE5", "#B6D6F2"], frame: "#EAF4FD" },
  lilac: { label: "라일락", dome: ["#F6F1FF", "#DACEF7", "#B9A7EC"], body: ["#E8DFFB", "#BBA8EE"], hole: ["#927ED4", "#AC9BE2", "#CEC2F2"], frame: "#F1ECFD" },
  mint: { label: "민트", dome: ["#EDFBF5", "#BFEBDA", "#8FD5BC"], body: ["#D4F2E7", "#95D7BF"], hole: ["#5CB69B", "#7ECBB2", "#A9E0CE"], frame: "#E6F7F0" },
  pink: { label: "베이비 핑크", dome: ["#FFF1F4", "#FFCFDA", "#F4A8BB"], body: ["#FFDDE5", "#F4ABBE"], hole: ["#DD8399", "#EB9DB0", "#F6C0CE"], frame: "#FFEBF0" },
} satisfies Record<string, { label: string; dome: string[]; body: string[]; hole: string[]; frame: string }>;
export type MachineThemeId = keyof typeof MACHINE_THEMES;

const W = 300;
const H = 470;
const HX = 150; // 손잡이 중심
const HY = 368;
const OUT_Y = 428; // 배출구 캡슐 중심
/** 배출구 캡슐 위치 — 줌인 기준점으로도 쓴다 */
export const OUTLET_ORIGIN = `${(150 / W) * 100}% ${(OUT_Y / H) * 100}%`;

// 몸통 — 위는 유리통 폭, 아래 받침은 둥글게 넓어진다
const BODY =
  "M58 328 L242 328 Q264 328 264 350 L264 410 Q264 428 272 436 Q280 444 280 452 Q280 458 272 458 L28 458 Q20 458 20 452 Q20 444 28 436 Q36 428 36 410 L36 350 Q36 328 58 328 Z";

// 유리통 안 캡슐 (x, y, 이음새 기울기, 색)
const R = 42;
const INNER: [number, number, number, number][] = [
  [28, 184, 20, 0], [104, 184, -28, 4], [186, 184, 24, 1], [266, 184, -12, 3],
  [70, 254, 18, 5], [150, 254, -24, 2], [232, 254, 30, 0],
  [30, 322, -16, 1], [110, 320, 26, 3], [192, 320, -20, 4], [268, 322, 14, 5],
];

/** 캡슐 그라데이션 — `${id}-top`(색이 살짝 비치는 투명 뚜껑), `${id}-bot`(불투명 바닥) */
export function CapsuleGrad({ id, base }: { id: string; base: [string, string, string] }) {
  const [light, mid, dark] = base;
  return (
    <defs>
      <radialGradient id={`${id}-top`} cx="36%" cy="26%" r="85%">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="0.55" stopColor={light} stopOpacity="0.6" />
        <stop offset="1" stopColor={mid} stopOpacity="0.75" />
      </radialGradient>
      <radialGradient id={`${id}-bot`} cx="38%" cy="10%" r="100%">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={mid} />
        <stop offset="1" stopColor={dark} />
      </radialGradient>
    </defs>
  );
}

/** 위는 투명 뚜껑, 아래는 색 바닥인 캡슐. 얇은 이음새와 부드러운 반사광만 얹어 깔끔하게 그린다 */
export function Ball({ gid, cx, cy, r, tilt }: { gid: string; cx: number; cy: number; r: number; tilt: number }) {
  return (
    <g transform={`rotate(${tilt} ${cx} ${cy})`}>
      <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy}Z`} fill={`url(#${gid}-bot)`} />
      <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}Z`} fill={`url(#${gid}-top)`} />
      {/* 이음새 */}
      <path d={`M${cx - r * 0.99} ${cy} L${cx + r * 0.99} ${cy}`} stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth={r * 0.05} />
      <path d={`M${cx - r * 0.98} ${cy + r * 0.06} L${cx + r * 0.98} ${cy + r * 0.06}`} stroke="#000000" strokeOpacity="0.08" strokeWidth={r * 0.04} />
      {/* 뚜껑 반사광 */}
      <path
        d={`M${cx - r * 0.66} ${cy - r * 0.3} A${r * 0.72} ${r * 0.72} 0 0 1 ${cx - r * 0.12} ${cy - r * 0.72}`}
        stroke="#FFFFFF"
        strokeWidth={r * 0.11}
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
      <circle cx={cx + r * 0.1} cy={cy - r * 0.76} r={r * 0.05} fill="#FFFFFF" opacity="0.9" />
      {/* 바닥 테두리 빛 */}
      <path
        d={`M${cx + r * 0.18} ${cy + r * 0.84} A${r * 0.86} ${r * 0.86} 0 0 0 ${cx + r * 0.8} ${cy + r * 0.32}`}
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth={r * 0.06}
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#000000" strokeOpacity="0.05" strokeWidth={r * 0.03} />
    </g>
  );
}

export function DrawMachine({ phase, dropColor, onTurn, className, theme = "coral" }: {
  phase: DrawMachinePhase;
  dropColor: number;
  onTurn: () => void;
  className?: string;
  theme?: MachineThemeId;
}) {
  const id = `dm${useId().replace(/:/g, "")}`;
  const t = MACHINE_THEMES[theme];
  const svg = useRef<SVGSVGElement>(null);
  const rot = useMotionValue(0);
  const drag = useRef<{ last: number; total: number; moved: number } | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const ready = phase === "ready";
  const shuffling = phase === "shuffle";

  const angleOf = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const cx = r.left + (r.width * HX) / W;
    const cy = r.top + (r.height * HY) / H;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };
  const autoSpin = () => {
    setGrabbing(false);
    animate(rot, 360, { duration: 0.9, ease: "easeInOut", onComplete: onTurn });
  };

  const onDown = (e: React.PointerEvent) => {
    if (!ready) return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { last: angleOf(e), total: rot.get(), moved: 0 };
    setGrabbing(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const a = angleOf(e);
    let delta = a - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    d.moved += Math.abs(delta);
    d.total = Math.max(0, d.total + delta); // 시계 방향으로만 돈다
    rot.set(d.total);
    if (d.total >= 360) {
      rot.set(360);
      drag.current = null;
      setGrabbing(false);
      onTurn();
    }
  };
  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.moved < 8) return autoSpin(); // 그냥 누르기만 하면 자동으로 한 바퀴
    setGrabbing(false);
    animate(rot, 0, { type: "spring", stiffness: 180, damping: 18 });
  };

  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={className} style={{ touchAction: "none" }} role="img" aria-label="가챠 머신">
      {COLORS.map((c, i) => <CapsuleGrad key={i} id={`${id}-b${i}`} base={c} />)}
      <defs>
        <linearGradient id={`${id}-body`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={t.body[0]} />
          <stop offset="1" stopColor={t.body[1]} />
        </linearGradient>
        {/* 좌우 입체감 (왼쪽 빛, 오른쪽 그늘) */}
        <linearGradient id={`${id}-side`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="0.25" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.75" stopColor="#6B5E48" stopOpacity="0" />
          <stop offset="1" stopColor="#6B5E48" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id={`${id}-dome`} cx="55%" cy="15%" r="95%">
          <stop offset="0" stopColor={t.dome[0]} />
          <stop offset="0.55" stopColor={t.dome[1]} />
          <stop offset="1" stopColor={t.dome[2]} />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFEDB0" />
          <stop offset="1" stopColor="#EFBC45" />
        </linearGradient>
        <radialGradient id={`${id}-top`} cx="60%" cy="25%" r="80%">
          <stop offset="0" stopColor="#FFEDB0" />
          <stop offset="1" stopColor="#F2BD3E" />
        </radialGradient>
        <linearGradient id={`${id}-inside`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FDFBF7" />
          <stop offset="1" stopColor="#F2EDE3" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="0.12" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="0.88" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${id}-under`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6B5E48" stopOpacity="0.22" />
          <stop offset="1" stopColor="#6B5E48" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-knob`} cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EFE6D3" />
        </radialGradient>
        <linearGradient id={`${id}-grip`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFE491" />
          <stop offset="1" stopColor="#F2BD3E" />
        </linearGradient>
        <linearGradient id={`${id}-hole`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={t.hole[0]} />
          <stop offset="0.55" stopColor={t.hole[1]} />
          <stop offset="1" stopColor={t.hole[2]} />
        </linearGradient>
        <radialGradient id={`${id}-floor`}>
          <stop offset="0" stopColor="#6B5E48" stopOpacity="0.25" />
          <stop offset="1" stopColor="#6B5E48" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-soft`} x="-10%" y="-20%" width="120%" height="160%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#6B5E48" floodOpacity="0.16" />
        </filter>
        <clipPath id={`${id}-clip`}>
          <rect x="30" y="130" width="240" height="210" rx="26" />
        </clipPath>
      </defs>

      <ellipse cx="150" cy="462" rx="150" ry="9" fill={`url(#${id}-floor)`} />

      {/* 유리통 + 캡슐 */}
      <rect x="30" y="130" width="240" height="210" rx="26" fill={`url(#${id}-inside)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {INNER.map(([x, y, tilt, c], i) => (
          <motion.g
            key={i}
            animate={
              shuffling
                ? { x: [0, i % 2 ? 5 : -5, 0], y: [0, -6 - (i % 3) * 2, 0], rotate: [0, i % 2 ? 10 : -10, 0] }
                : grabbing
                  ? { x: [0, i % 2 ? 1 : -1, 0], y: [0, -1.5, 0] }
                  : { x: 0, y: 0, rotate: 0 }
            }
            transition={shuffling ? { duration: 0.7, repeat: Infinity, ease: "easeInOut", delay: (i % 4) * 0.12 } : grabbing ? { duration: 0.5, repeat: Infinity, ease: "easeInOut" } : { duration: 0.4 }}
          >
            <Ball gid={`${id}-b${c}`} cx={x} cy={y} r={R} tilt={tilt} />
          </motion.g>
        ))}
        <rect x="30" y="140" width="240" height="26" fill={`url(#${id}-under)`} />
      </g>
      <rect x="30" y="130" width="240" height="210" rx="26" fill={`url(#${id}-glass)`} stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.5" />
      <path d="M42 170 L42 312" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
      <path d="M258 176 L258 300" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.35" />

      {/* 몸통 */}
      <g filter={`url(#${id}-soft)`}>
        <path d={BODY} fill={`url(#${id}-body)`} />
      </g>
      <path d={BODY} fill={`url(#${id}-side)`} />
      <path d="M56 336 L242 336" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.4" />

      {/* 꼭지 + 돔 뚜껑 + 테두리 */}
      <rect x="131" y="4" width="38" height="50" rx="19" fill={`url(#${id}-top)`} />
      <ellipse cx="158" cy="18" rx="5" ry="7" fill="#FFFFFF" opacity="0.7" />
      <g filter={`url(#${id}-soft)`}>
        <path d="M40 120 C40 62 74 42 150 40 C226 42 260 62 260 120 Z" fill={`url(#${id}-dome)`} />
      </g>
      <path d="M40 120 C40 62 74 42 150 40 C226 42 260 62 260 120 Z" fill={`url(#${id}-side)`} />
      <path d="M188 58 C214 64 234 80 240 100" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.45" />
      <g filter={`url(#${id}-soft)`}>
        <rect x="12" y="112" width="276" height="34" rx="16" fill={`url(#${id}-rim)`} />
      </g>
      <rect x="12" y="112" width="276" height="34" rx="16" fill={`url(#${id}-side)`} />
      <rect x="28" y="117" width="244" height="5" rx="2.5" fill="#FFFFFF" opacity="0.45" />

      {/* 손잡이 */}
      {ready && !grabbing && (
        <motion.g animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <path d={`M${HX - 50} ${HY - 4} A51 51 0 0 1 ${HX + 42} ${HY - 28}`} stroke="#F5C84C" strokeWidth="4" strokeLinecap="round" fill="none" strokeDasharray="2 8" />
          <path d={`M${HX + 31} ${HY - 37} L${HX + 44} ${HY - 27} L${HX + 31} ${HY - 18}`} stroke="#F5C84C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </motion.g>
      )}
      <g filter={`url(#${id}-soft)`}>
        <circle cx={HX} cy={HY} r="36" fill={`url(#${id}-knob)`} />
      </g>
      <motion.g style={{ rotate: rot }}>
        <circle cx={HX} cy={HY} r="36" fill="transparent" />
        <g transform={`rotate(30 ${HX} ${HY})`}>
          <rect x={HX - 10} y={HY - 27} width="20" height="58" rx="10" fill="#C99520" opacity="0.35" />
          <rect x={HX - 10} y={HY - 30} width="20" height="58" rx="10" fill={`url(#${id}-grip)`} />
        </g>
      </motion.g>
      {/* 잡기 쉬운 넓은 터치 영역 */}
      <circle
        cx={HX}
        cy={HY}
        r="52"
        fill="transparent"
        style={{ cursor: ready ? (grabbing ? "grabbing" : "grab") : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        tabIndex={ready ? 0 : -1}
        role="button"
        aria-label="손잡이 돌리기"
        onKeyDown={(e) => {
          if (ready && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            autoSpin();
          }
        }}
      />

      {/* 배출구 (밝은 테두리 + 움푹 들어간 홈) */}
      <rect x="108" y="408" width="84" height="42" rx="12" fill={t.frame} />
      <rect x="116" y="414" width="68" height="30" rx="8" fill={`url(#${id}-hole)`} />
      {(phase === "drop" || phase === "zoom") && (
        <motion.g
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: [-24, 0, -4, 0], opacity: 1 }}
          transition={{ duration: 0.55, times: [0, 0.6, 0.8, 1], ease: "easeIn" }}
        >
          <Ball gid={`${id}-b${dropColor % COLORS.length}`} cx={150} cy={OUT_Y + 2} r={12} tilt={-15} />
        </motion.g>
      )}
    </svg>
  );
}
