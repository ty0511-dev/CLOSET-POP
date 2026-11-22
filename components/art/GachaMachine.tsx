"use client";
// 3D 느낌의 가챠 머신. phase에 따라 손잡이 회전 · 내부 캡슐 흔들림 · 배출구 캡슐을 연출한다.
import { motion } from "framer-motion";
import { useId } from "react";
import { CAPSULE_COLORS, CapsuleDefs, CapsuleShape } from "./Capsule";

export type MachinePhase = "idle" | "turning" | "dropping" | "dropped";

// 돔 안의 캡슐 (x, y, r, 틴트)
const INNER: [number, number, number, string][] = [
  [62, 160, 17, "#FFFFFF"], [96, 164, 16, "#FFF1C2"], [130, 162, 17, "#FFFFFF"], [164, 160, 16, "#F4EDE1"], [190, 158, 12, "#FFFFFF"],
  [50, 130, 15, "#F4EDE1"], [80, 134, 16, "#FFFFFF"], [114, 132, 16, "#FFE8A3"], [148, 130, 17, "#FFFFFF"], [180, 128, 15, "#FFF1C2"],
  [66, 102, 15, "#FFFFFF"], [100, 104, 16, "#F4EDE1"], [134, 100, 15, "#FFFFFF"], [166, 98, 16, "#FFE8A3"],
  [86, 74, 14, "#FFF1C2"], [122, 72, 15, "#FFFFFF"], [154, 70, 13, "#F4EDE1"],
];

/** colorful이면 돔 안 캡슐을 파스텔 색으로 칠하고, 배출구 캡슐은 dropColor(CAPSULE_COLORS 순번) 색이 된다 */
export function GachaMachine({ className, phase = "idle", onHandle, colorful = false, dropColor = 0 }: {
  className?: string; phase?: MachinePhase; onHandle?: () => void; colorful?: boolean; dropColor?: number;
}) {
  const id = `gm${useId().replace(/:/g, "")}`;
  const turning = phase === "turning";
  return (
    <svg viewBox="0 0 240 344" className={className} role="img" aria-label="CAPSULE POP 가챠 머신">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFE39A" />
          <stop offset="0.45" stopColor="#FFD76A" />
          <stop offset="1" stopColor="#EDBE45" />
        </linearGradient>
        <linearGradient id={`${id}-cap`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFE39A" />
          <stop offset="1" stopColor="#F5C84C" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.25" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${id}-knob`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E8E4DB" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <rect x="34" y="34" width="172" height="146" rx="30" />
        </clipPath>
      </defs>
      <CapsuleDefs id={`${id}-c0`} tint="#FFFFFF" />
      <CapsuleDefs id={`${id}-c1`} tint="#FFF1C2" />
      <CapsuleDefs id={`${id}-c2`} tint="#F4EDE1" />
      <CapsuleDefs id={`${id}-c3`} tint="#FFE8A3" />
      {colorful && CAPSULE_COLORS.map((c, i) => <CapsuleDefs key={i} id={`${id}-p${i}`} base={c} />)}

      <ellipse cx="120" cy="334" rx="96" ry="8" fill="#292B30" opacity="0.08" />

      {/* 돔 */}
      <rect x="34" y="30" width="172" height="154" rx="32" fill="#F7F3EA" />
      <g clipPath={`url(#${id}-clip)`}>
        {INNER.map(([x, y, r, tint], i) => {
          const variant = ["#FFFFFF", "#FFF1C2", "#F4EDE1", "#FFE8A3"].indexOf(tint);
          return (
            <motion.g
              key={i}
              animate={turning ? { x: [0, (i % 2 ? 4 : -4), (i % 3) - 1, 0], y: [0, -6 - (i % 4) * 2, 2, 0] } : { x: 0, y: 0 }}
              transition={turning ? { duration: 0.45, repeat: Infinity, delay: (i % 5) * 0.05 } : { duration: 0.3 }}
            >
              <g transform={`rotate(${(i * 37) % 60 - 30} ${x} ${y})`}>
                <CapsuleShape id={colorful ? `${id}-p${i % CAPSULE_COLORS.length}` : `${id}-c${variant}`} cx={x} cy={y} r={r} />
              </g>
            </motion.g>
          );
        })}
      </g>
      <rect x="34" y="30" width="172" height="154" rx="32" fill={`url(#${id}-glass)`} stroke="#FFFFFF" strokeWidth="3" />
      <path d="M52 60 Q50 46 66 42" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.9" />
      <path d="M48 80 L48 140" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.6" />

      {/* 상단 캡 */}
      <rect x="24" y="14" width="192" height="26" rx="13" fill={`url(#${id}-cap)`} />
      <rect x="38" y="19" width="80" height="5" rx="2.5" fill="#FFFFFF" opacity="0.55" />

      {/* 본체 */}
      <rect x="28" y="178" width="184" height="130" rx="24" fill={`url(#${id}-body)`} />
      <rect x="38" y="190" width="9" height="104" rx="4.5" fill="#FFFFFF" opacity="0.4" />
      <rect x="72" y="192" width="96" height="18" rx="9" fill="#FFFFFF" />
      <text x="120" y="204.5" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="1.5" fill="#292B30" fontFamily="var(--font-display), sans-serif">
        CAPSULE POP
      </text>

      {/* 코인 슬롯 */}
      <rect x="174" y="230" width="18" height="34" rx="6" fill="#FFFFFF" opacity="0.7" />
      <rect x="181" y="236" width="4" height="22" rx="2" fill="#292B30" opacity="0.65" />

      {/* 손잡이 */}
      <g onClick={onHandle} style={{ cursor: onHandle ? "pointer" : undefined }}>
        <circle cx="120" cy="246" r="27" fill="#E9B93A" />
        <circle cx="120" cy="244" r="25" fill={`url(#${id}-knob)`} />
        <motion.g
          style={{ originX: "120px", originY: "244px" }}
          animate={{ rotate: turning ? 360 : phase === "idle" ? 0 : 360 }}
          transition={{ duration: turning ? 1.1 : 0, ease: "easeInOut" }}
        >
          <rect x="99" y="239" width="42" height="10" rx="5" fill="#F5C84C" />
          <rect x="99" y="239" width="42" height="4" rx="2" fill="#FFFFFF" opacity="0.45" />
        </motion.g>
        <circle cx="120" cy="244" r="5" fill="#FFFFFF" stroke="#E9B93A" strokeWidth="2" />
      </g>

      {/* 배출구 */}
      <rect x="84" y="276" width="72" height="26" rx="10" fill="#3A3C42" />
      <rect x="84" y="276" width="72" height="9" rx="4.5" fill="#FFFFFF" opacity="0.12" />
      {(phase === "dropping" || phase === "dropped") && (
        <motion.g initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, ease: "easeIn" }}>
          <CapsuleShape id={colorful ? `${id}-p${dropColor % CAPSULE_COLORS.length}` : `${id}-c0`} cx={120} cy={294} r={11} />
        </motion.g>
      )}

      {/* 받침 */}
      <rect x="40" y="304" width="160" height="22" rx="9" fill="#E9B93A" />
      <rect x="52" y="326" width="22" height="8" rx="3" fill="#D5A836" />
      <rect x="166" y="326" width="22" height="8" rx="3" fill="#D5A836" />
    </svg>
  );
}
