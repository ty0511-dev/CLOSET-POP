"use client";

import { useEffect, useRef, useState } from "react";

const SITES = [
  { name: "원클릭에이아이", href: "https://oneclickai.co.kr" },
  { name: "TripDart", href: "http://tripdart.kr" },
];

// 푸터 오른쪽 FAMILY SITE 버튼 — 누르면 목록이 위쪽으로 펼쳐진다
export function FamilySite() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative w-full sm:w-52">
      {open && (
        <ul
          id="family-site-list"
          className="absolute bottom-full left-0 right-0 mb-1 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-lg"
        >
          {SITES.map((s) => (
            <li key={s.href}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-4 py-2.5 text-[13px] text-ink hover:bg-ivory"
                onClick={() => setOpen(false)}
              >
                {s.name}
              </a>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="family-site-list"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg border border-line bg-white px-4 py-2.5 font-display text-[13px] font-semibold tracking-wide text-ink hover:border-sub"
      >
        FAMILY SITE
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className={`size-3 transition-transform ${open ? "" : "rotate-180"}`}
        >
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
