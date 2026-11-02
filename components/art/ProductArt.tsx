// 상품 이미지 대체용 SVG 피규어. 방사형 그라데이션으로 PVC 피규어 같은 입체감을 낸다.
import { useId } from "react";
import type { Art } from "@/lib/types";

const INK = "#292B30";

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function Face({ x = 60, y = 56, gap = 11, blush = true, dark = false }: { x?: number; y?: number; gap?: number; blush?: boolean; dark?: boolean }) {
  const c = dark ? "#FFFFFF" : INK;
  return (
    <g>
      <circle cx={x - gap} cy={y} r={2.8} fill={c} />
      <circle cx={x + gap} cy={y} r={2.8} fill={c} />
      <circle cx={x - gap + 0.9} cy={y - 0.9} r={0.9} fill={dark ? INK : "#fff"} />
      <circle cx={x + gap + 0.9} cy={y - 0.9} r={0.9} fill={dark ? INK : "#fff"} />
      <path d={`M${x - 3} ${y + 5} Q${x} ${y + 8} ${x + 3} ${y + 5}`} stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      {blush && (
        <>
          <ellipse cx={x - gap - 6} cy={y + 6} rx={4.5} ry={2.6} fill="#F28B82" opacity={0.35} />
          <ellipse cx={x + gap + 6} cy={y + 6} rx={4.5} ry={2.6} fill="#F28B82" opacity={0.35} />
        </>
      )}
    </g>
  );
}

export function ProductArt({ art, className, title }: { art: Art; className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  const g = `g${id}`;
  const a = `a${id}`;
  const fill = `url(#${g})`;
  const accent = art.accent ?? shade(art.color, -0.25);
  const accentFill = `url(#${a})`;
  const dark = parseInt(art.color.slice(1, 3), 16) < 120;

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={title ?? "상품 이미지"}>
      <defs>
        <radialGradient id={g} cx="36%" cy="30%" r="75%">
          <stop offset="0" stopColor={shade(art.color, 0.45)} />
          <stop offset="0.55" stopColor={art.color} />
          <stop offset="1" stopColor={shade(art.color, -0.18)} />
        </radialGradient>
        <radialGradient id={a} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={shade(accent, 0.4)} />
          <stop offset="1" stopColor={shade(accent, -0.12)} />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="108" rx="32" ry="5" fill={INK} opacity="0.08" />
      {renderKind(art, fill, accentFill, accent, dark)}
    </svg>
  );
}

function renderKind(art: Art, fill: string, accentFill: string, accent: string, dark: boolean) {
  const edge = shade(art.color, -0.22);
  switch (art.kind) {
    case "bear":
      return (
        <g>
          <ellipse cx="60" cy="88" rx="27" ry="20" fill={fill} />
          <circle cx="36" cy="28" r="11" fill={fill} />
          <circle cx="84" cy="28" r="11" fill={fill} />
          <circle cx="36" cy="28" r="5.5" fill={edge} opacity="0.55" />
          <circle cx="84" cy="28" r="5.5" fill={edge} opacity="0.55" />
          <circle cx="60" cy="52" r="30" fill={fill} />
          <ellipse cx="60" cy="63" rx="11" ry="8" fill={shade(art.color, 0.55)} />
          <ellipse cx="60" cy="60" rx="3.6" ry="2.6" fill={INK} />
          <Face y={52} gap={13} />
          <path d="M38 80 Q60 92 82 80 L80 88 Q60 98 40 88Z" fill={accentFill} />
        </g>
      );
    case "cat":
      return (
        <g>
          <ellipse cx="60" cy="90" rx="25" ry="18" fill={fill} />
          <path d="M30 40 L34 14 L52 30Z" fill={fill} />
          <path d="M90 40 L86 14 L68 30Z" fill={fill} />
          <path d="M35 32 L36 21 L45 29Z" fill="#F7C5BE" opacity="0.8" />
          <path d="M85 32 L84 21 L75 29Z" fill="#F7C5BE" opacity="0.8" />
          <ellipse cx="60" cy="52" rx="32" ry="27" fill={fill} />
          <Face y={52} gap={13} dark={dark} />
          <path d="M57 58 L63 58 L60 61Z" fill="#F28B82" />
          <g stroke={dark ? "#fff" : INK} strokeWidth="1.2" opacity="0.4" strokeLinecap="round">
            <path d="M24 56 L38 58" /><path d="M24 63 L38 62" /><path d="M96 56 L82 58" /><path d="M96 63 L82 62" />
          </g>
          <rect x="40" y="74" width="40" height="7" rx="3.5" fill={accentFill} />
          <circle cx="60" cy="83" r="4" fill="#FFD76A" />
        </g>
      );
    case "bunny":
      return (
        <g>
          <ellipse cx="46" cy="26" rx="8" ry="22" fill={fill} transform="rotate(-10 46 26)" />
          <ellipse cx="74" cy="26" rx="8" ry="22" fill={fill} transform="rotate(10 74 26)" />
          <ellipse cx="46" cy="28" rx="3.5" ry="14" fill={accent} opacity="0.6" transform="rotate(-10 46 28)" />
          <ellipse cx="74" cy="28" rx="3.5" ry="14" fill={accent} opacity="0.6" transform="rotate(10 74 28)" />
          <ellipse cx="60" cy="90" rx="24" ry="18" fill={fill} />
          <circle cx="60" cy="60" r="27" fill={fill} />
          <Face y={60} gap={11} />
          <circle cx="82" cy="92" r="7" fill={accentFill} />
          <circle cx="38" cy="92" r="7" fill={accentFill} />
        </g>
      );
    case "duck":
      return (
        <g>
          <ellipse cx="60" cy="80" rx="34" ry="26" fill={fill} />
          <circle cx="58" cy="44" r="24" fill={fill} />
          <ellipse cx="80" cy="50" rx="11" ry="6" fill="#F0A04B" />
          <Face x={56} y={42} gap={8} />
          <ellipse cx="44" cy="82" rx="14" ry="9" fill={edge} opacity="0.35" transform="rotate(-20 44 82)" />
          <path d="M28 98 Q60 112 92 98 L90 104 Q60 114 30 104Z" fill={accentFill} />
        </g>
      );
    case "frog":
      return (
        <g>
          <ellipse cx="60" cy="86" rx="30" ry="20" fill={fill} />
          <ellipse cx="60" cy="56" rx="36" ry="25" fill={fill} />
          <circle cx="38" cy="34" r="12" fill={fill} />
          <circle cx="82" cy="34" r="12" fill={fill} />
          <circle cx="38" cy="34" r="6" fill="#fff" />
          <circle cx="82" cy="34" r="6" fill="#fff" />
          <circle cx="38" cy="35" r="3.4" fill={INK} />
          <circle cx="82" cy="35" r="3.4" fill={INK} />
          <path d="M44 62 Q60 72 76 62" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
          <ellipse cx="32" cy="64" rx="5" ry="3" fill="#F28B82" opacity="0.35" />
          <ellipse cx="88" cy="64" rx="5" ry="3" fill="#F28B82" opacity="0.35" />
          <path d="M30 78 Q60 70 90 78 L88 92 Q60 86 32 92Z" fill={accentFill} opacity="0.95" />
        </g>
      );
    case "penguin":
      return (
        <g>
          <ellipse cx="60" cy="68" rx="32" ry="40" fill={fill} />
          <ellipse cx="60" cy="76" rx="22" ry="28" fill="#FAF8F3" />
          <ellipse cx="60" cy="48" rx="20" ry="14" fill="#FAF8F3" />
          <Face y={46} gap={8} />
          <path d="M55 52 L65 52 L60 58Z" fill="#F5A64B" />
          <ellipse cx="30" cy="74" rx="6" ry="16" fill={fill} transform="rotate(18 30 74)" />
          <ellipse cx="90" cy="74" rx="6" ry="16" fill={fill} transform="rotate(-18 90 74)" />
          <path d="M50 66 L60 70 L70 66 L70 74 L60 70 L50 74Z" fill={accentFill} />
          <ellipse cx="48" cy="106" rx="9" ry="4" fill="#F5A64B" />
          <ellipse cx="72" cy="106" rx="9" ry="4" fill="#F5A64B" />
        </g>
      );
    case "dino":
      return (
        <g>
          <path d="M84 84 Q106 84 110 70 Q100 92 80 96Z" fill={fill} />
          <ellipse cx="62" cy="82" rx="28" ry="22" fill={fill} />
          <ellipse cx="54" cy="46" rx="26" ry="22" fill={fill} />
          {[[70, 26], [80, 40], [86, 58], [88, 74]].map(([x, y], i) => (
            <path key={i} d={`M${x - 6} ${y + 4} L${x + 4} ${y - 4} L${x + 4} ${y + 8}Z`} fill={accentFill} />
          ))}
          <Face x={48} y={46} gap={9} />
          <ellipse cx="62" cy="88" rx="16" ry="12" fill={shade(art.color, 0.45)} />
        </g>
      );
    case "ghost":
      return (
        <g>
          <path d="M28 98 L28 52 Q28 18 60 18 Q92 18 92 52 L92 98 Q85 92 78 98 Q71 104 64 98 Q57 92 50 98 Q43 104 36 98 Q32 94 28 98Z" fill={fill} stroke={edge} strokeWidth="0.8" strokeOpacity="0.4" />
          <Face y={54} gap={11} dark={dark} />
          <ellipse cx="22" cy="70" rx="7" ry="5" fill={fill} transform="rotate(-30 22 70)" />
          <ellipse cx="98" cy="66" rx="7" ry="5" fill={fill} transform="rotate(30 98 66)" />
          <circle cx="60" cy="14" r="5" fill="none" stroke="#C9C9C9" strokeWidth="2" />
          <circle cx="78" cy="80" r="5" fill={accentFill} />
        </g>
      );
    case "mushroom":
      return (
        <g>
          <path d="M42 62 Q40 98 46 102 L74 102 Q80 98 78 62Z" fill="#F4EDE1" />
          <Face y={80} gap={8} />
          <path d="M14 62 Q14 20 60 18 Q106 20 106 62 Q60 70 14 62Z" fill={fill} />
          <circle cx="40" cy="40" r="6" fill={accent} opacity="0.9" />
          <circle cx="64" cy="30" r="5" fill={accent} opacity="0.9" />
          <circle cx="84" cy="46" r="7" fill={accent} opacity="0.9" />
          <circle cx="58" cy="52" r="3.5" fill={accent} opacity="0.9" />
        </g>
      );
    case "cake":
      return (
        <g>
          <ellipse cx="60" cy="96" rx="40" ry="8" fill="#FFFFFF" stroke="#EEEEEE" />
          <path d="M26 58 L26 92 Q60 102 94 92 L94 58Z" fill={fill} />
          <path d="M26 72 Q60 82 94 72 L94 78 Q60 88 26 78Z" fill={accentFill} opacity="0.85" />
          <ellipse cx="60" cy="58" rx="34" ry="10" fill={shade(art.color, 0.5)} />
          <path d="M28 60 Q34 68 38 62 Q44 70 50 63 Q56 70 62 63 Q68 70 74 63 Q80 70 86 62 Q90 68 92 60" fill="#FFFFFF" />
          <path d="M60 34 Q48 44 56 54 Q60 58 64 54 Q72 44 60 34Z" fill={accentFill} />
          <path d="M56 36 Q60 30 64 36" stroke="#8FB98A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "cup":
      return (
        <g>
          <path d="M84 52 Q104 52 102 70 Q100 86 82 84" stroke={shade(art.color, -0.12)} strokeWidth="8" fill="none" />
          <path d="M28 40 L32 94 Q34 104 46 104 L74 104 Q86 104 88 94 L92 40Z" fill={fill} />
          <ellipse cx="60" cy="40" rx="32" ry="8" fill={shade(art.color, -0.08)} />
          <ellipse cx="60" cy="41" rx="27" ry="5.5" fill={accentFill} />
          <Face y={70} gap={10} />
          <g stroke="#D9D4CB" strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M50 28 Q46 20 52 14" /><path d="M66 28 Q62 20 68 12" />
          </g>
        </g>
      );
    case "plant":
      return (
        <g>
          <path d="M60 64 Q38 50 30 26 Q54 30 60 60Z" fill={fill} />
          <path d="M60 64 Q82 48 92 22 Q66 28 60 60Z" fill={fill} />
          <path d="M60 64 Q56 36 60 14 Q66 36 60 64Z" fill={shade(art.color, 0.2)} />
          <path d="M34 64 L40 102 Q42 106 48 106 L72 106 Q78 106 80 102 L86 64Z" fill={accentFill} />
          <rect x="30" y="60" width="60" height="10" rx="4" fill={accent} />
          <Face y={84} gap={9} />
        </g>
      );
    case "camera":
      return (
        <g>
          <rect x="22" y="38" width="76" height="56" rx="12" fill={fill} />
          <rect x="38" y="28" width="24" height="14" rx="4" fill={fill} />
          <circle cx="60" cy="66" r="20" fill={accentFill} />
          <circle cx="60" cy="66" r="13" fill="#3B3F47" />
          <circle cx="55" cy="61" r="4" fill="#FFFFFF" opacity="0.6" />
          <circle cx="86" cy="48" r="4" fill="#FFD76A" />
        </g>
      );
    case "burger":
      return (
        <g>
          <path d="M24 82 Q24 98 60 98 Q96 98 96 82Z" fill={fill} />
          <rect x="22" y="70" width="76" height="12" rx="6" fill="#6B4A3A" />
          <path d="M20 68 Q30 76 40 68 Q50 76 60 68 Q70 76 80 68 Q90 76 100 68 L98 72 L22 72Z" fill="#A9C79A" />
          <path d="M26 66 L94 66 L88 74 L32 74Z" fill={accentFill} />
          <path d="M22 62 Q22 28 60 28 Q98 28 98 62Z" fill={fill} />
          {[[44, 40], [60, 36], [74, 42], [52, 48], [68, 50]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="2.2" ry="1.3" fill="#FFF6E8" />
          ))}
        </g>
      );
    case "star":
      return (
        <g>
          <path
            d="M60 12 Q64 12 66 18 L74 38 Q75 41 79 41 L100 43 Q107 44 102 50 L86 64 Q83 67 84 70 L89 92 Q90 99 84 96 L64 84 Q60 82 56 84 L36 96 Q30 99 31 92 L36 70 Q37 67 34 64 L18 50 Q13 44 20 43 L41 41 Q45 41 46 38 L54 18 Q56 12 60 12Z"
            fill={fill}
            stroke={shade(art.color, -0.15)}
            strokeWidth="1"
          />
          <Face y={56} gap={9} />
          {art.accent && <circle cx="60" cy="102" r="4" fill="none" stroke={art.accent} strokeWidth="2" />}
        </g>
      );
  }
}
