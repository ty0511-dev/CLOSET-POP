"use client";
// 모바일 하단 탭 · 토스트
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Headphones, Home, MessageCircle, Shirt, Sparkles, Store } from "lucide-react";
import { useToasts } from "@/lib/toast";
import { activeHref, useNav } from "./Header";

const ICONS = { "/": Home, "/closet": Shirt, "/closet/report": BarChart3, "/stylist": Sparkles, "/market": Store, "/community": MessageCircle, "/admin": Headphones } as const;

const COLS: Record<number, string> = { 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6" };

export function MobileNav() {
  const pathname = usePathname();
  const nav = useNav();
  const current = activeHref(pathname, nav.map((n) => n.href));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="하단 메뉴">
      <ul className={`grid ${COLS[nav.length as number] ?? "grid-cols-5"}`}>
        {nav.map((n) => {
          const Icon = ICONS[n.href];
          const on = current === n.href;
          return (
            <li key={n.href}>
              <Link href={n.href} aria-current={on ? "page" : undefined} className={`flex h-14 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[11px] ${on ? "font-bold text-ink" : "text-mute"}`}>
                <Icon size={20} strokeWidth={on ? 2.4 : 1.8} />
                {n.ko}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Toaster() {
  const toasts = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-8">
      {toasts.map((t) => (
        <div key={t.id} className={`rounded-full px-5 py-3 text-sm font-medium shadow-[0_8px_24px_rgba(0,0,0,0.15)] ${t.tone === "error" ? "bg-white text-ink ring-2 ring-ink" : "bg-ink text-white"}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
