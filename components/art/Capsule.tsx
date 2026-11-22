// 반투명 플라스틱 가챠 캡슐. 위쪽은 투명 뚜껑, 아래쪽은 버터 옐로 베이스.
import { useId } from "react";

/** 뽑기 연출용 파스텔 캡슐 베이스 색 (밝은색, 중간색, 진한색) */
export const CAPSULE_COLORS: [string, string, string][] = [
  ["#FFD3DC", "#F7A8B8", "#E88A9D"],
  ["#CDEFE3", "#9EDCC8", "#76C4AC"],
  ["#D4E7FA", "#9CC8F0", "#77ABDD"],
  ["#FFE0C2", "#FFC08A", "#F0A066"],
  ["#FFE9A8", "#FFD76A", "#E9B93A"],
  ["#E6DCFA", "#C8B6F2", "#A993DE"],
];

export function CapsuleDefs({ id, tint = "#FFFFFF", base = CAPSULE_COLORS[4] }: { id: string; tint?: string; base?: [string, string, string] }) {
  return (
    <defs>
      <radialGradient id={`${id}-top`} cx="35%" cy="25%" r="85%">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="0.55" stopColor={tint} stopOpacity="0.55" />
        <stop offset="1" stopColor="#D9D2C3" stopOpacity="0.7" />
      </radialGradient>
      <radialGradient id={`${id}-bot`} cx="40%" cy="10%" r="90%">
        <stop offset="0" stopColor={base[0]} />
        <stop offset="0.55" stopColor={base[1]} />
        <stop offset="1" stopColor={base[2]} />
      </radialGradient>
    </defs>
  );
}

/** 캡슐 상·하 반구. cx/cy 중심, r 반지름. lidOffset으로 뚜껑을 들어 올린다. */
export function CapsuleShape({ id, cx, cy, r, lidOffset = 0, lidRotate = 0, children }: {
  id: string; cx: number; cy: number; r: number; lidOffset?: number; lidRotate?: number; children?: React.ReactNode;
}) {
  return (
    <g>
      {/* 하단 (불투명 버터 옐로) */}
      <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy}Z`} fill={`url(#${id}-bot)`} />
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.16} fill="#E9B93A" opacity={lidOffset ? 1 : 0} />
      {children}
      {/* 상단 (투명 뚜껑) */}
      <g transform={`translate(0 ${-lidOffset}) rotate(${lidRotate} ${cx + r} ${cy})`}>
        <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}Z`} fill={`url(#${id}-top)`} stroke="#CFC6B4" strokeOpacity="0.6" strokeWidth={Math.max(0.8, r * 0.035)} />
        <ellipse cx={cx - r * 0.38} cy={cy - r * 0.5} rx={r * 0.22} ry={r * 0.12} fill="#FFFFFF" opacity="0.85" transform={`rotate(-35 ${cx - r * 0.38} ${cy - r * 0.5})`} />
        <rect x={cx - r} y={cy - r * 0.07} width={r * 2} height={r * 0.12} rx={r * 0.06} fill="#FFFFFF" opacity="0.7" />
      </g>
    </g>
  );
}

export function Capsule({ className, tint, open = false }: { className?: string; tint?: string; open?: boolean }) {
  const id = `cap${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 100 110" className={className} aria-hidden>
      <CapsuleDefs id={id} tint={tint} />
      <ellipse cx="50" cy="100" rx="30" ry="5" fill="#292B30" opacity="0.08" />
      <CapsuleShape id={id} cx={50} cy={55} r={40} lidOffset={open ? 26 : 0} lidRotate={open ? -18 : 0} />
    </svg>
  );
}
