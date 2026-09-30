"use client";

import { Gowun_Batang, Noto_Sans_KR } from "next/font/google";
import { useEffect, useRef, useState } from "react";

/* 제목: 고풍스러운 명조 · 본문: 가독성 높은 한글 산세리프 */
const serif = Gowun_Batang({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});
const sans = Noto_Sans_KR({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-kr",
});

const BRAND = "운명서재";
const BRAND_HANJA = "運命書齋";

/* 십이지시 (十二支時) */
const HOURS = [
  { key: "unknown", label: "시간 모름", sub: "" },
  { key: "子", label: "자시 (子時)", sub: "23:30 – 01:30" },
  { key: "丑", label: "축시 (丑時)", sub: "01:30 – 03:30" },
  { key: "寅", label: "인시 (寅時)", sub: "03:30 – 05:30" },
  { key: "卯", label: "묘시 (卯時)", sub: "05:30 – 07:30" },
  { key: "辰", label: "진시 (辰時)", sub: "07:30 – 09:30" },
  { key: "巳", label: "사시 (巳時)", sub: "09:30 – 11:30" },
  { key: "午", label: "오시 (午時)", sub: "11:30 – 13:30" },
  { key: "未", label: "미시 (未時)", sub: "13:30 – 15:30" },
  { key: "申", label: "신시 (申時)", sub: "15:30 – 17:30" },
  { key: "酉", label: "유시 (酉時)", sub: "17:30 – 19:30" },
  { key: "戌", label: "술시 (戌時)", sub: "19:30 – 21:30" },
  { key: "亥", label: "해시 (亥時)", sub: "21:30 – 23:30" },
];

/* 팔괘 — 3효(위→아래), true=양(연결), false=음(끊김) */
const TRIGRAMS = [
  [true, true, true],
  [false, true, true],
  [true, false, true],
  [true, true, false],
  [false, false, true],
  [false, true, false],
  [true, false, false],
  [false, false, false],
];

const CARDS = [
  {
    tag: "올해의 대박 운세",
    title: "평생 일복 터진\n프로 야근러 사주?",
    lines: [
      ["재물운", "우상향 · 단, 통장 스침"],
      ["직업운", "일이 나를 찾아옴 (도망 불가)"],
      ["한 줄 팩폭", "쉴 팔자는 아니지만 벌 팔자는 맞음"],
    ],
    seal: "財",
  },
  {
    tag: "궁합 & 팩폭 진단",
    title: "2026년 나에게\n꼬일 인연의 유형",
    lines: [
      ["끌리는 상", "다정한 척 무심한 사람"],
      ["피할 상", "연락 텀 긴 '읽씹' 장인"],
      ["한 줄 팩폭", "너를 좋아하는 사람은 이미 있음"],
    ],
    seal: "緣",
  },
  {
    tag: "행운의 부적",
    title: "오늘의 액땜\n럭키 아이템 & 컬러",
    lines: [
      ["행운 컬러", "먹빛 그리고 주(朱)"],
      ["럭키 아이템", "따뜻한 차 한 잔"],
      ["한 줄 처방", "오후 3시, 하늘 한 번 볼 것"],
    ],
    seal: "福",
  },
];

export default function Saju() {
  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [hour, setHour] = useState("unknown");
  const [gender, setGender] = useState<"남" | "여" | "">("");
  const [calType, setCalType] = useState<"solar" | "lunar">("solar");
  const [leapMonth, setLeapMonth] = useState(false);

  const [stamping, setStamping] = useState(false);
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  /* 스크롤 등장 애니메이션 */
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.18 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const handleStamp = () => {
    if (stamping) return;
    setDone(false);
    setStamping(true);
    setShake(true);
    window.setTimeout(() => setShake(false), 650);
    window.setTimeout(() => {
      setStamping(false);
      setDone(true);
    }, 1350);
  };

  return (
    <div
      className={`${sans.variable} ${serif.variable} sj-root`}
      style={{ fontFamily: "var(--font-sans-kr), system-ui, sans-serif" }}
    >
      <StyleBlock />

      {/* 한지/먹 질감 오버레이 */}
      <div className="sj-grain" aria-hidden />
      <div className="sj-vignette" aria-hidden />

      {/* ── 헤더 ── */}
      <header className="sj-header">
        <a href="#top" className="sj-brand">
          <span className="sj-brand-seal">印</span>
          <span className="sj-brand-name">
            {BRAND} <span className="sj-brand-hanja">{BRAND_HANJA}</span>
          </span>
        </a>
        <nav className="sj-nav">
          <a href="#reading">진단</a>
          <a href="#preview">미리보기</a>
          <a href="#reading" className="sj-nav-cta">
            무료로 보기
          </a>
        </nav>
      </header>

      <main
        id="top"
        ref={stageRef}
        className={shake ? "sj-shake" : undefined}
      >
        {/* ── 히어로 ── */}
        <section className="sj-hero">
          <BaguaGraphic />
          <div className="sj-hero-copy">
            <p className="sj-eyebrow" data-reveal>
              <span className="sj-dot" /> 東洋 命理 · 2026 리딩
            </p>
            <h1 className="sj-title" data-reveal>
              운명을 읽는
              <br />
              가장 트렌디한 시선,
              <br />
              <em>{BRAND}</em>
            </h1>
            <p className="sj-sub" data-reveal>
              생년월일시에 담긴 당신의 사주팔자,
              <br className="sj-br-m" /> 1초 만에{" "}
              <span className="sj-hl">팩폭 진단서</span>로 확인하세요.
            </p>
            <div className="sj-hero-actions" data-reveal>
              <a href="#reading" className="sj-btn-ghost">
                내 사주 보러가기 ↓
              </a>
              <span className="sj-meta">회원가입 없이 · 무료</span>
            </div>
          </div>
        </section>

        {/* ── 입력 폼 ── */}
        <section id="reading" className="sj-form-wrap">
          <div className="sj-panel" data-reveal>
            <div className="sj-panel-head">
              <span className="sj-kicker">四柱 INPUT</span>
              <h2 className="sj-panel-title">사주 진단서 발급</h2>
              <p className="sj-panel-desc">
                네 기둥(연·월·일·시)을 세우기 위한 정보예요. 정확할수록 리딩이
                깊어집니다.
              </p>
            </div>

            <form
              className="sj-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleStamp();
              }}
            >
              {/* 이름 */}
              <label className="sj-field">
                <span className="sj-label">
                  이름 <span className="sj-opt">선택</span>
                </span>
                <input
                  className="sj-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="예) 홍길동"
                  autoComplete="off"
                />
              </label>

              {/* 생년월일 */}
              <label className="sj-field">
                <span className="sj-label">출생년월일</span>
                <input
                  className="sj-input sj-date"
                  type="date"
                  value={birth}
                  min="1920-01-01"
                  max="2025-12-31"
                  onChange={(e) => setBirth(e.target.value)}
                />
              </label>

              {/* 출생 시간 */}
              <label className="sj-field">
                <span className="sj-label">출생 시간</span>
                <div className="sj-select-wrap">
                  <select
                    className="sj-input sj-select"
                    value={hour}
                    onChange={(e) => setHour(e.target.value)}
                  >
                    {HOURS.map((h) => (
                      <option key={h.key} value={h.key}>
                        {h.label}
                        {h.sub ? ` · ${h.sub}` : ""}
                      </option>
                    ))}
                  </select>
                  <span className="sj-caret" aria-hidden>
                    ▾
                  </span>
                </div>
              </label>

              {/* 성별 */}
              <div className="sj-field">
                <span className="sj-label">성별</span>
                <div className="sj-seg" role="group" aria-label="성별 선택">
                  {(["남", "여"] as const).map((g) => (
                    <button
                      type="button"
                      key={g}
                      className={`sj-seg-btn ${
                        gender === g ? "is-active" : ""
                      }`}
                      onClick={() => setGender(g)}
                      aria-pressed={gender === g}
                    >
                      {g === "남" ? "乾 남자" : "坤 여자"}
                    </button>
                  ))}
                </div>
              </div>

              {/* 양력 / 음력 / 윤달 */}
              <div className="sj-field sj-field-wide">
                <span className="sj-label">달력 기준</span>
                <div className="sj-cal">
                  <div className="sj-seg" role="group" aria-label="달력 기준">
                    {([
                      ["solar", "양력"],
                      ["lunar", "음력"],
                    ] as const).map(([v, t]) => (
                      <button
                        type="button"
                        key={v}
                        className={`sj-seg-btn ${
                          calType === v ? "is-active" : ""
                        }`}
                        onClick={() => {
                          setCalType(v);
                          if (v === "solar") setLeapMonth(false);
                        }}
                        aria-pressed={calType === v}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`sj-leap ${leapMonth ? "is-on" : ""} ${
                      calType === "lunar" ? "" : "is-disabled"
                    }`}
                    onClick={() =>
                      calType === "lunar" && setLeapMonth((v) => !v)
                    }
                    disabled={calType !== "lunar"}
                    aria-pressed={leapMonth}
                    title={
                      calType === "lunar"
                        ? "윤달로 태어났다면 선택"
                        : "음력 선택 시 사용 가능"
                    }
                  >
                    <span className="sj-leap-box">{leapMonth ? "✓" : ""}</span>
                    윤달
                  </button>
                </div>
              </div>

              {/* CTA */}
              <button type="submit" className="sj-cta" disabled={stamping}>
                <span className="sj-cta-ink" aria-hidden />
                <span className="sj-cta-text">
                  {stamping
                    ? "기운을 모으는 중…"
                    : "내 사주 진단서 출력하기"}
                </span>
                <span className="sj-cta-seal" aria-hidden>
                  印
                </span>
              </button>

              {done && (
                <div className="sj-done" role="status">
                  <strong>印 기운이 모였습니다.</strong>
                  <span>
                    {name ? `${name} 님의 ` : ""}진단서 초안이 준비됐어요 ·{" "}
                    <span className="sj-done-muted">
                      (데모 — 실제 리딩은 백엔드 연동 예정)
                    </span>
                  </span>
                </div>
              )}
            </form>
          </div>
        </section>

        {/* ── 미리보기 카드 ── */}
        <section id="preview" className="sj-preview">
          <div className="sj-preview-head" data-reveal>
            <span className="sj-kicker">PREVIEW · 진단서 미리보기</span>
            <h2 className="sj-h2">
              당신이 받게 될 <em>‘갓생 진단서’</em>
            </h2>
            <p className="sj-preview-desc">
              영수증처럼 툭 — 받아보는 나의 기운. 아래는 예시 카드입니다.
            </p>
          </div>

          <div className="sj-cards">
            {CARDS.map((c, i) => (
              <article
                className="sj-card"
                key={c.tag}
                data-reveal
                style={{ transitionDelay: `${i * 90}ms` }}
              >
                <div className="sj-card-seal" aria-hidden>
                  {c.seal}
                </div>
                <div className="sj-card-tag">{c.tag}</div>
                <h3 className="sj-card-title">
                  {c.title.split("\n").map((t, k) => (
                    <span key={k}>
                      {t}
                      <br />
                    </span>
                  ))}
                </h3>
                <div className="sj-perf" aria-hidden>
                  ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄
                </div>
                <dl className="sj-card-lines">
                  {c.lines.map(([k, v]) => (
                    <div className="sj-card-row" key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="sj-card-foot">
                  <span>NO. 2026-{String(i + 1).padStart(3, "0")}</span>
                  <span>{BRAND_HANJA}</span>
                </div>
              </article>
            ))}
          </div>

          <div className="sj-preview-cta" data-reveal>
            <a href="#reading" className="sj-btn-ghost">
              나도 진단서 받기 ↑
            </a>
          </div>
        </section>
      </main>

      {/* ── 푸터 ── */}
      <footer className="sj-footer">
        <div className="sj-footer-inner">
          <div className="sj-footer-brand">
            <span className="sj-brand-seal sm">印</span>
            <div>
              <div className="sj-footer-name">
                {BRAND} <span className="sj-brand-hanja">{BRAND_HANJA}</span>
              </div>
              <p className="sj-footer-desc">
                운명을 읽는 가장 트렌디한 시선
              </p>
            </div>
          </div>

          <div className="sj-share" aria-label="공유하기">
            <SocialButton label="X (트위터) 공유" href="#">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                <path
                  fill="currentColor"
                  d="M18.244 2H21.5l-7.5 8.57L23 22h-6.938l-4.83-6.32L5.7 22H2.44l8.02-9.17L1.5 2h7.11l4.37 5.78L18.244 2Zm-1.22 18h1.92L7.06 4h-2.06l12.024 16Z"
                />
              </svg>
            </SocialButton>
            <SocialButton label="카카오톡 공유" href="#">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                <path
                  fill="currentColor"
                  d="M12 3C6.9 3 2.75 6.26 2.75 10.28c0 2.6 1.74 4.88 4.35 6.17-.19.68-.69 2.48-.79 2.86-.12.48.18.47.37.34.15-.1 2.36-1.6 3.32-2.26.66.09 1.34.14 2 .14 5.1 0 9.25-3.26 9.25-7.29S17.1 3 12 3Z"
                />
              </svg>
            </SocialButton>
            <SocialButton label="인스타그램 공유" href="#">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                <path
                  fill="currentColor"
                  d="M12 7.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 0 0 12 7.2Zm0 7.92A3.12 3.12 0 1 1 12 8.88a3.12 3.12 0 0 1 0 6.24ZM17.05 5.6a1.12 1.12 0 1 0 0 2.24 1.12 1.12 0 0 0 0-2.24ZM21 7.05c-.05-1.02-.28-1.93-1.03-2.68-.75-.75-1.66-.98-2.68-1.03C16.24 3.28 15.86 3.27 12 3.27s-4.24.01-5.29.07c-1.02.05-1.93.28-2.68 1.03-.75.75-.98 1.66-1.03 2.68C2.94 8.1 2.93 8.48 2.93 12s.01 3.9.07 4.95c.05 1.02.28 1.93 1.03 2.68.75.75 1.66.98 2.68 1.03 1.05.06 1.43.07 5.29.07s4.24-.01 5.29-.07c1.02-.05 1.93-.28 2.68-1.03.75-.75.98-1.66 1.03-2.68.06-1.05.07-1.43.07-4.95s-.01-3.9-.07-4.95Zm-1.8 9.82c-.12.32-.27.55-.5.78-.23.23-.46.38-.78.5-.24.1-.6.2-1.27.24-.72.03-.94.04-2.87.04h-.16c-1.93 0-2.15-.01-2.87-.04-.67-.04-1.03-.14-1.27-.24a2.1 2.1 0 0 1-.78-.5 2.1 2.1 0 0 1-.5-.78c-.1-.24-.2-.6-.24-1.27-.03-.72-.04-.94-.04-2.87v-.16c0-1.93.01-2.15.04-2.87.04-.67.14-1.03.24-1.27.12-.32.27-.55.5-.78.23-.23.46-.38.78-.5.24-.1.6-.2 1.27-.24.72-.03.94-.04 2.87-.04h.16c1.93 0 2.15.01 2.87.04.67.04 1.03.14 1.27.24.32.12.55.27.78.5.23.23.38.46.5.78.1.24.2.6.24 1.27.03.72.04.94.04 2.87v.16c0 1.93-.01 2.15-.04 2.87-.04.67-.14 1.03-.24 1.27Z"
                />
              </svg>
            </SocialButton>
          </div>
        </div>

        <div className="sj-copy">
          <span>© 2026 {BRAND}. Capstone Project.</span>
          <span className="sj-copy-note">
            본 서비스는 오락·연구 목적의 캡스톤 결과물입니다.
          </span>
        </div>
      </footer>

      {/* ── 인장 스탬프 오버레이 ── */}
      {stamping && (
        <div className="sj-stamp-layer" aria-hidden>
          <span className="sj-shockwave" />
          <span className="sj-shockwave sj-shockwave-2" />
          <span className="sj-stamp">命</span>
        </div>
      )}
    </div>
  );
}

/* ───────── 팔괘 · 인장 그래픽 ───────── */
function BaguaGraphic() {
  const R = 128;
  const cx = 160;
  const cy = 160;
  return (
    <div className="sj-bagua" aria-hidden>
      <div className="sj-bagua-glow" />
      <svg viewBox="0 0 320 320" className="sj-bagua-svg">
        <defs>
          <radialGradient id="sjGold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e7cf94" />
            <stop offset="100%" stopColor="#a67c33" />
          </radialGradient>
        </defs>

        {/* 회전 링 */}
        <g className="sj-ring-spin">
          <circle
            cx={cx}
            cy={cy}
            r={R + 18}
            fill="none"
            stroke="rgba(201,162,75,.28)"
            strokeWidth="1"
          />
          <circle
            cx={cx}
            cy={cy}
            r={R + 8}
            fill="none"
            stroke="rgba(201,162,75,.5)"
            strokeWidth="1.5"
            strokeDasharray="2 8"
          />
          {/* 팔괘 */}
          {TRIGRAMS.map((tri, i) => {
            const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const tx = cx + Math.cos(ang) * R;
            const ty = cy + Math.sin(ang) * R;
            const deg = (i / 8) * 360;
            return (
              <g
                key={i}
                transform={`translate(${tx} ${ty}) rotate(${deg + 90})`}
              >
                {tri.map((solid, r) => {
                  const yy = (r - 1) * 9;
                  if (solid) {
                    return (
                      <rect
                        key={r}
                        x={-16}
                        y={yy - 2.2}
                        width={32}
                        height={4.4}
                        rx={2.2}
                        fill="url(#sjGold)"
                      />
                    );
                  }
                  return (
                    <g key={r}>
                      <rect
                        x={-16}
                        y={yy - 2.2}
                        width={13}
                        height={4.4}
                        rx={2.2}
                        fill="url(#sjGold)"
                      />
                      <rect
                        x={3}
                        y={yy - 2.2}
                        width={13}
                        height={4.4}
                        rx={2.2}
                        fill="url(#sjGold)"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* 역회전 안쪽 링 */}
        <g className="sj-ring-spin-rev">
          <circle
            cx={cx}
            cy={cy}
            r={78}
            fill="none"
            stroke="rgba(200,50,50,.35)"
            strokeWidth="1"
            strokeDasharray="1 6"
          />
        </g>

        {/* 중앙 인장 */}
        <g className="sj-core">
          <circle cx={cx} cy={cy} r={58} fill="rgba(200,50,50,.10)" />
          <rect
            x={cx - 46}
            y={cy - 46}
            width={92}
            height={92}
            rx={14}
            fill="none"
            stroke="#C83232"
            strokeWidth="3"
          />
          <text
            x={cx}
            y={cy + 1}
            textAnchor="middle"
            dominantBaseline="central"
            className="sj-core-char"
          >
            命
          </text>
        </g>
      </svg>
    </div>
  );
}

function SocialButton({
  children,
  label,
  href,
}: {
  children: React.ReactNode;
  label: string;
  href: string;
}) {
  return (
    <a className="sj-social" href={href} aria-label={label} title={label}>
      {children}
    </a>
  );
}

/* ───────── 스타일 ───────── */
function StyleBlock() {
  return (
    <style>{`
.sj-root{
  --ink:#121212;
  --ink-2:#17171b;
  --ink-3:#1f1f25;
  --line:rgba(201,162,75,.16);
  --line-2:rgba(255,255,255,.08);
  --scarlet:#C83232;
  --scarlet-glow:rgba(200,50,50,.55);
  --gold:#C9A24B;
  --gold-soft:#d8bd80;
  --pearl:#e9e4d6;
  --fg:#ece7db;
  --muted:#9a938a;
  position:relative;
  min-height:100vh;
  background:
    radial-gradient(120% 80% at 50% -10%, #1c1c22 0%, var(--ink) 55%, #0d0d10 100%);
  color:var(--fg);
  overflow-x:hidden;
  letter-spacing:-.01em;
}
.sj-root em{font-style:normal;color:var(--gold-soft);}

/* 질감 오버레이 */
.sj-grain{
  position:fixed; inset:0; z-index:0; pointer-events:none; opacity:.05;
  mix-blend-mode:soft-light;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
}
.sj-vignette{
  position:fixed; inset:0; z-index:0; pointer-events:none;
  background:radial-gradient(70% 55% at 50% 22%, rgba(200,50,50,.12), transparent 60%);
}
.sj-root > *:not(.sj-grain):not(.sj-vignette){position:relative; z-index:1;}

/* 헤더 */
.sj-header{
  position:sticky; top:0; z-index:20;
  display:flex; align-items:center; justify-content:space-between;
  padding:14px clamp(18px,5vw,56px);
  backdrop-filter:blur(10px);
  background:linear-gradient(180deg, rgba(18,18,18,.82), rgba(18,18,18,.35));
  border-bottom:1px solid var(--line);
}
.sj-brand{display:flex; align-items:center; gap:10px; text-decoration:none; color:var(--fg);}
.sj-brand-seal{
  display:grid; place-items:center; width:34px; height:34px; border-radius:9px;
  font-family:var(--font-serif),serif; font-size:18px; color:#fff;
  background:linear-gradient(160deg,#d23b36,#9e2420);
  box-shadow:0 4px 14px rgba(200,50,50,.35), inset 0 0 0 1px rgba(255,255,255,.14);
}
.sj-brand-seal.sm{width:40px;height:40px;font-size:20px;}
.sj-brand-name{font-family:var(--font-serif),serif; font-size:19px; font-weight:700; letter-spacing:0;}
.sj-brand-hanja{color:var(--muted); font-weight:400; font-size:.85em; margin-left:2px;}
.sj-nav{display:flex; align-items:center; gap:clamp(12px,3vw,26px);}
.sj-nav a{color:var(--muted); text-decoration:none; font-size:14px; transition:color .2s;}
.sj-nav a:hover{color:var(--fg);}
.sj-nav-cta{
  color:var(--gold-soft)!important; border:1px solid var(--line);
  padding:8px 14px; border-radius:999px; transition:all .25s;
}
.sj-nav-cta:hover{border-color:var(--gold); background:rgba(201,162,75,.08);}
@media (max-width:560px){ .sj-nav a:not(.sj-nav-cta){display:none;} }

/* 히어로 */
.sj-hero{
  position:relative;
  display:grid; place-items:center;
  padding:clamp(56px,12vw,120px) clamp(20px,6vw,56px) clamp(30px,7vw,70px);
  text-align:center;
}
.sj-hero-copy{max-width:720px;}
.sj-eyebrow{
  display:inline-flex; align-items:center; gap:8px;
  font-size:12.5px; letter-spacing:.28em; color:var(--gold-soft);
  text-transform:uppercase; margin:0 0 22px;
}
.sj-dot{width:6px;height:6px;border-radius:50%;background:var(--scarlet);
  box-shadow:0 0 10px var(--scarlet-glow); animation:sjPulse 2.4s ease-in-out infinite;}
.sj-title{
  font-family:var(--font-serif),serif; font-weight:700;
  font-size:clamp(34px,7.4vw,64px); line-height:1.24; margin:0;
  letter-spacing:-.02em;
  text-shadow:0 2px 30px rgba(0,0,0,.5);
}
.sj-sub{
  margin:26px auto 0; max-width:520px;
  font-size:clamp(15px,2.6vw,18px); line-height:1.85; color:#c7c1b6; font-weight:300;
}
.sj-hl{color:var(--fg); font-weight:500; border-bottom:1.5px solid var(--scarlet); padding-bottom:1px;}
.sj-hero-actions{
  margin-top:34px; display:flex; flex-direction:column; align-items:center; gap:14px;
}
.sj-meta{font-size:12.5px; color:var(--muted); letter-spacing:.02em;}
.sj-btn-ghost{
  display:inline-flex; align-items:center; gap:8px;
  padding:13px 26px; border-radius:999px; text-decoration:none;
  color:var(--fg); font-size:14.5px; letter-spacing:.02em;
  border:1px solid var(--line); background:rgba(255,255,255,.02);
  transition:transform .25s, border-color .25s, background .25s;
}
.sj-btn-ghost:hover{transform:translateY(-2px); border-color:var(--gold); background:rgba(201,162,75,.07);}
.sj-br-m{display:none;}
@media (max-width:520px){ .sj-br-m{display:inline;} }

/* 팔괘 그래픽 */
.sj-bagua{
  position:relative; width:min(66vw,300px); aspect-ratio:1; margin-bottom:clamp(10px,4vw,26px);
}
.sj-bagua-glow{
  position:absolute; inset:-14%; border-radius:50%;
  background:radial-gradient(circle, rgba(200,50,50,.28), transparent 62%);
  filter:blur(6px); animation:sjGlow 5s ease-in-out infinite;
}
.sj-bagua-svg{width:100%; height:100%; overflow:visible; filter:drop-shadow(0 6px 30px rgba(0,0,0,.5));}
.sj-ring-spin{transform-origin:160px 160px; animation:sjSpin 60s linear infinite;}
.sj-ring-spin-rev{transform-origin:160px 160px; animation:sjSpin 42s linear infinite reverse;}
.sj-core{transform-origin:160px 160px; animation:sjFloat 6s ease-in-out infinite;}
.sj-core-char{
  font-family:var(--font-serif),serif; font-size:52px; fill:#f3ede0;
  text-shadow:0 2px 8px rgba(0,0,0,.6);
}
@media (prefers-reduced-motion:reduce){
  .sj-ring-spin,.sj-ring-spin-rev,.sj-core,.sj-bagua-glow,.sj-dot{animation:none;}
}

/* 폼 패널 */
.sj-form-wrap{
  display:grid; place-items:center;
  padding:clamp(20px,5vw,40px) clamp(18px,5vw,56px) clamp(50px,9vw,90px);
}
.sj-panel{
  width:100%; max-width:620px;
  background:linear-gradient(180deg, rgba(31,31,37,.9), rgba(20,20,24,.9));
  border:1px solid var(--line); border-radius:22px;
  padding:clamp(26px,5vw,44px);
  box-shadow:0 26px 70px -30px rgba(0,0,0,.85), inset 0 1px 0 rgba(255,255,255,.04);
}
.sj-panel-head{margin-bottom:28px; text-align:center;}
.sj-kicker{
  font-size:11.5px; letter-spacing:.32em; color:var(--gold); text-transform:uppercase;
}
.sj-panel-title{
  font-family:var(--font-serif),serif; font-weight:700;
  font-size:clamp(24px,5vw,32px); margin:12px 0 10px;
}
.sj-panel-desc{color:var(--muted); font-size:14px; line-height:1.7; margin:0; font-weight:300;}

.sj-form{display:grid; grid-template-columns:1fr 1fr; gap:20px 18px;}
.sj-field{display:flex; flex-direction:column; gap:9px; min-width:0;}
.sj-field-wide{grid-column:1 / -1;}
@media (max-width:520px){
  .sj-form{grid-template-columns:1fr;}
}
.sj-label{font-size:13px; color:#cfc9be; letter-spacing:.02em; font-weight:500;}
.sj-opt{font-size:11px; color:var(--muted); margin-left:6px; font-weight:300;}
.sj-input{
  width:100%; box-sizing:border-box;
  background:rgba(12,12,14,.7); color:var(--fg);
  border:1px solid var(--line-2); border-radius:12px;
  padding:13px 14px; font-size:15px; font-family:inherit;
  transition:border-color .2s, box-shadow .2s, background .2s;
  outline:none; color-scheme:dark;
}
.sj-input::placeholder{color:#6c655c;}
.sj-input:focus{
  border-color:var(--gold);
  box-shadow:0 0 0 3px rgba(201,162,75,.14);
  background:rgba(12,12,14,.95);
}
.sj-date::-webkit-calendar-picker-indicator{filter:invert(.7) sepia(1) saturate(3) hue-rotate(3deg); cursor:pointer;}
.sj-select-wrap{position:relative;}
.sj-select{appearance:none; -webkit-appearance:none; padding-right:38px; cursor:pointer;}
.sj-caret{position:absolute; right:14px; top:50%; transform:translateY(-50%); color:var(--gold); pointer-events:none; font-size:12px;}

/* 세그먼트 */
.sj-seg{
  display:inline-flex; padding:4px; gap:4px;
  background:rgba(12,12,14,.7); border:1px solid var(--line-2); border-radius:12px;
}
.sj-seg-btn{
  flex:1; min-width:64px; padding:10px 12px; border:none; border-radius:9px;
  background:transparent; color:var(--muted); font-family:inherit; font-size:14px;
  cursor:pointer; transition:all .22s; letter-spacing:.01em;
}
.sj-seg-btn:hover{color:var(--fg);}
.sj-seg-btn.is-active{
  color:#fff;
  background:linear-gradient(160deg,#d23b36,#a5261f);
  box-shadow:0 6px 16px -6px rgba(200,50,50,.6), inset 0 0 0 1px rgba(255,255,255,.12);
}
.sj-cal{display:flex; flex-wrap:wrap; gap:12px; align-items:center;}
.sj-cal .sj-seg{flex:1; min-width:180px;}
.sj-leap{
  display:inline-flex; align-items:center; gap:9px;
  padding:11px 16px; border-radius:12px; cursor:pointer;
  background:rgba(12,12,14,.7); border:1px solid var(--line-2);
  color:var(--muted); font-family:inherit; font-size:14px; transition:all .22s;
}
.sj-leap-box{
  width:18px; height:18px; border-radius:5px; display:grid; place-items:center;
  border:1px solid var(--line); font-size:12px; color:#fff; transition:all .2s;
}
.sj-leap.is-on{color:var(--fg); border-color:var(--gold);}
.sj-leap.is-on .sj-leap-box{background:var(--gold); border-color:var(--gold); color:#1a1a1a;}
.sj-leap.is-disabled{opacity:.4; cursor:not-allowed;}

/* CTA */
.sj-cta{
  grid-column:1 / -1; position:relative; overflow:hidden;
  margin-top:8px; width:100%; border:none; cursor:pointer;
  padding:18px 22px; border-radius:14px;
  font-family:var(--font-serif),serif; font-size:clamp(16px,3.4vw,19px); font-weight:700; letter-spacing:.02em;
  color:#fff;
  background:linear-gradient(150deg,#d23b36 0%,#b52a24 45%,#8f1f1a 100%);
  box-shadow:0 16px 34px -14px rgba(200,50,50,.75), inset 0 0 0 1px rgba(255,255,255,.14);
  display:flex; align-items:center; justify-content:center; gap:10px;
  transition:transform .18s, box-shadow .25s, filter .2s;
}
.sj-cta:hover:not(:disabled){transform:translateY(-2px); box-shadow:0 22px 44px -14px rgba(200,50,50,.9);}
.sj-cta:active:not(:disabled){transform:translateY(1px) scale(.995);}
.sj-cta:disabled{filter:saturate(.85) brightness(.95); cursor:progress;}
.sj-cta-ink{
  position:absolute; inset:0; opacity:0;
  background:radial-gradient(circle at 50% 120%, rgba(255,220,180,.4), transparent 55%);
}
.sj-cta:hover .sj-cta-ink{opacity:1; transition:opacity .4s;}
.sj-cta-seal{
  font-family:var(--font-serif),serif; font-size:1.05em;
  display:grid; place-items:center; width:1.7em; height:1.7em; border-radius:8px;
  border:1.5px solid rgba(255,255,255,.5); color:#fff;
  animation:sjSealBeat 3.2s ease-in-out infinite;
}
.sj-cta-text{position:relative;}

.sj-done{
  grid-column:1 / -1; display:flex; flex-direction:column; gap:4px;
  padding:16px 18px; border-radius:12px; margin-top:2px;
  border:1px solid rgba(201,162,75,.35); background:rgba(201,162,75,.07);
  animation:sjReveal .5s ease both;
}
.sj-done strong{color:var(--gold-soft); font-size:15px;}
.sj-done span{font-size:13.5px; color:#cfc9be; line-height:1.6;}
.sj-done-muted{color:var(--muted);}

/* 미리보기 */
.sj-preview{padding:clamp(30px,7vw,80px) clamp(18px,5vw,56px) clamp(40px,8vw,90px);}
.sj-preview-head{text-align:center; max-width:640px; margin:0 auto clamp(30px,6vw,54px);}
.sj-h2{
  font-family:var(--font-serif),serif; font-weight:700;
  font-size:clamp(26px,5.5vw,40px); margin:14px 0 12px; line-height:1.3;
}
.sj-preview-desc{color:var(--muted); font-size:14.5px; line-height:1.7; margin:0; font-weight:300;}

.sj-cards{
  display:grid; gap:clamp(16px,2.5vw,22px);
  grid-template-columns:repeat(3,1fr); max-width:1080px; margin:0 auto;
}
@media (max-width:860px){ .sj-cards{grid-template-columns:1fr; max-width:440px;} }

.sj-card{
  position:relative; overflow:hidden;
  background:
    linear-gradient(180deg, rgba(244,240,230,.035), rgba(244,240,230,.01)),
    var(--ink-3);
  border:1px solid var(--line); border-radius:18px;
  padding:26px 24px 20px;
  transition:transform .35s cubic-bezier(.2,.7,.3,1), border-color .35s, box-shadow .35s;
}
.sj-card::before{
  content:""; position:absolute; left:0; right:0; top:0; height:3px;
  background:linear-gradient(90deg, transparent, var(--scarlet), var(--gold), transparent);
  opacity:.6;
}
.sj-card:hover{
  transform:translateY(-8px);
  border-color:rgba(201,162,75,.4);
  box-shadow:0 30px 60px -30px rgba(0,0,0,.9);
}
.sj-card-seal{
  position:absolute; right:16px; bottom:10px;
  font-family:var(--font-serif),serif; font-size:88px; line-height:1;
  color:rgba(200,50,50,.1); user-select:none; pointer-events:none;
  transition:color .35s, transform .5s;
}
.sj-card:hover .sj-card-seal{color:rgba(200,50,50,.2); transform:rotate(-6deg) scale(1.05);}
.sj-card-tag{
  display:inline-block; font-size:11.5px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--gold); padding:5px 11px; border:1px solid var(--line); border-radius:999px;
}
.sj-card-title{
  font-family:var(--font-serif),serif; font-weight:700;
  font-size:clamp(19px,4.4vw,22px); line-height:1.42; margin:16px 0 4px;
}
.sj-perf{color:rgba(201,162,75,.35); font-size:11px; letter-spacing:2px; overflow:hidden; white-space:nowrap; margin:8px 0 12px;}
.sj-card-lines{margin:0; display:flex; flex-direction:column; gap:11px;}
.sj-card-row{display:flex; justify-content:space-between; gap:14px; align-items:baseline;}
.sj-card-row dt{color:var(--muted); font-size:12.5px; flex:none;}
.sj-card-row dd{margin:0; text-align:right; font-size:14px; color:var(--fg); font-weight:500;}
.sj-card-foot{
  display:flex; justify-content:space-between; margin-top:20px; padding-top:14px;
  border-top:1px dashed var(--line-2); font-size:11px; color:var(--muted); letter-spacing:.05em;
}
.sj-card-foot span:last-child{font-family:var(--font-serif),serif;}
.sj-preview-cta{text-align:center; margin-top:clamp(30px,6vw,50px);}

/* 푸터 */
.sj-footer{
  border-top:1px solid var(--line);
  background:linear-gradient(180deg, transparent, rgba(0,0,0,.4));
  padding:clamp(34px,6vw,52px) clamp(20px,6vw,56px) 30px;
}
.sj-footer-inner{
  max-width:1080px; margin:0 auto; display:flex; flex-wrap:wrap; gap:24px;
  align-items:center; justify-content:space-between;
}
.sj-footer-brand{display:flex; align-items:center; gap:14px;}
.sj-footer-name{font-family:var(--font-serif),serif; font-size:18px; font-weight:700;}
.sj-footer-desc{margin:3px 0 0; color:var(--muted); font-size:13px; font-weight:300;}
.sj-share{display:flex; gap:12px;}
.sj-social{
  display:grid; place-items:center; width:42px; height:42px; border-radius:12px;
  color:var(--muted); border:1px solid var(--line-2); background:rgba(255,255,255,.02);
  transition:all .25s;
}
.sj-social:hover{color:#fff; border-color:var(--gold); background:rgba(201,162,75,.1); transform:translateY(-3px);}
.sj-copy{
  max-width:1080px; margin:26px auto 0; padding-top:20px; border-top:1px solid var(--line-2);
  display:flex; flex-wrap:wrap; gap:6px 18px; justify-content:space-between;
  font-size:12px; color:var(--muted);
}

/* 인장 스탬프 오버레이 */
.sj-stamp-layer{position:fixed; inset:0; z-index:80; pointer-events:none; display:grid; place-items:center;}
.sj-stamp{
  position:absolute; left:50%; top:50%;
  font-family:var(--font-serif),serif; font-weight:700;
  font-size:clamp(120px,32vw,240px); color:#fff;
  width:1.3em; height:1.3em; display:grid; place-items:center; border-radius:24px;
  background:linear-gradient(150deg,#d5382f,#8f1a15);
  box-shadow:0 30px 80px -20px rgba(200,50,50,.7), inset 0 0 0 6px rgba(255,255,255,.22);
  animation:sjStamp 1.35s cubic-bezier(.2,.9,.25,1) both;
}
.sj-shockwave{
  position:absolute; left:50%; top:50%; width:min(60vw,340px); aspect-ratio:1; border-radius:50%;
  border:2px solid rgba(200,50,50,.6);
  animation:sjShock 1.1s ease-out .18s both;
}
.sj-shockwave-2{border-color:rgba(201,162,75,.5); animation-delay:.32s;}

/* 스크롤 리빌 */
[data-reveal]{opacity:0; transform:translateY(26px); transition:opacity .8s ease, transform .8s cubic-bezier(.2,.7,.3,1);}
[data-reveal].is-in{opacity:1; transform:none;}
@media (prefers-reduced-motion:reduce){
  [data-reveal]{opacity:1; transform:none; transition:none;}
}

/* 키프레임 */
@keyframes sjSpin{to{transform:rotate(360deg);}}
@keyframes sjFloat{0%,100%{transform:translateY(0);}50%{transform:translateY(-6px);}}
@keyframes sjGlow{0%,100%{opacity:.55; transform:scale(1);}50%{opacity:1; transform:scale(1.06);}}
@keyframes sjPulse{0%,100%{opacity:1; transform:scale(1);}50%{opacity:.4; transform:scale(.8);}}
@keyframes sjSealBeat{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.0);}50%{box-shadow:0 0 0 3px rgba(255,255,255,.12);}}
@keyframes sjReveal{from{opacity:0; transform:translateY(10px);}to{opacity:1; transform:none;}}
@keyframes sjStamp{
  0%{transform:translate(-50%,-50%) scale(2.6) rotate(-13deg); opacity:0; filter:blur(5px);}
  50%{opacity:1;}
  66%{transform:translate(-50%,-50%) scale(.9) rotate(0deg); opacity:1; filter:blur(0);}
  78%{transform:translate(-50%,-50%) scale(1.05) rotate(0deg);}
  100%{transform:translate(-50%,-50%) scale(1) rotate(0deg); opacity:1;}
}
@keyframes sjShock{
  0%{transform:translate(-50%,-50%) scale(.15); opacity:.8;}
  100%{transform:translate(-50%,-50%) scale(2.6); opacity:0;}
}
.sj-shake{animation:sjShake .6s cubic-bezier(.36,.07,.19,.97) both;}
@keyframes sjShake{
  10%,90%{transform:translate3d(-1px,0,0);}
  20%,80%{transform:translate3d(2px,0,0);}
  30%,50%,70%{transform:translate3d(-4px,0,0);}
  40%,60%{transform:translate3d(4px,0,0);}
}
@media (prefers-reduced-motion:reduce){
  .sj-shake,.sj-stamp,.sj-shockwave{animation-duration:.01s;}
}
`}</style>
  );
}
