"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Home, Package, Sparkles, User } from "lucide-react";

const ITEMS = [
  { href: "/", label: "홈", icon: Home },
  { href: "/gacha", label: "가챠", icon: Sparkles },
  { href: "/market", label: "교환", icon: ArrowLeftRight },
  { href: "/mypage?tab=collection", label: "컬렉션", icon: Package },
  { href: "/mypage", label: "MY", icon: User },
];

export function MobileNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/draw/")) return null; // 뽑기 화면은 몰입형
  if (/^\/gacha\/[^/]+$/.test(pathname)) return null; // 가챠 상세는 하단에 뽑기 버튼 바를 쓴다
  return (
    <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const on = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className="flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium">
                <span className={`grid h-7 w-12 place-items-center rounded-full ${on ? "bg-butter" : ""}`}>
                  <Icon size={19} strokeWidth={on ? 2.4 : 1.9} />
                </span>
                <span className={on ? "text-ink" : "text-sub"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
