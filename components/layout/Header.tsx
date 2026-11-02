"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Heart, Menu, Search, User, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { won } from "@/lib/format";
import { Logo } from "./Logo";

export const NAV = [
  { href: "/gacha", label: "가챠" },
  { href: "/kuji", label: "쿠지" },
  { href: "/brands", label: "브랜드" },
  { href: "/market", label: "교환마켓" },
  { href: "/events", label: "이벤트" },
];

function SearchForm({ className = "", autoFocus = false, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={`relative ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/gacha?q=${encodeURIComponent(q.trim())}` : "/gacha");
        onDone?.();
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        placeholder="원하는 가챠를 검색해 보세요"
        aria-label="가챠 검색"
        className="h-10 w-full rounded-full bg-ivory pl-4 pr-10 text-sm outline-none ring-butter-deep placeholder:text-sub focus:ring-2"
      />
      <button type="submit" aria-label="검색" className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full text-ink hover:bg-butter">
        <Search size={17} />
      </button>
    </form>
  );
}

export function Header() {
  const pathname = usePathname();
  const { db, user } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const unread = user ? db.notices.filter((n) => n.userId === user.id && !n.read).length : 0;
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const iconBtn = "relative grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-ivory";

  return (
    <>
      <div className="bg-ink px-4 py-1.5 text-center text-[11px] text-white/80">
        <span className="font-display font-semibold text-butter">DEMO</span> · 실제 결제와 배송이 이루어지지 않는 체험 버전이에요
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-4 px-4 md:px-8 lg:gap-8">
          <Logo />
          <nav aria-label="주요 메뉴" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors ${active(n.href) ? "bg-butter text-ink" : "text-ink hover:bg-ivory"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <SearchForm className="ml-auto hidden w-full max-w-[280px] lg:block" />
          <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
            <button className={`${iconBtn} lg:hidden`} aria-label="검색 열기" onClick={() => setSearchOpen((v) => !v)}>
              <Search size={20} />
            </button>
            {user ? (
              <Link href="/points" className="mr-1 hidden h-9 items-center gap-1.5 rounded-full bg-butter-soft px-3.5 text-sm font-bold sm:flex" aria-label="보유 포인트">
                <span className="grid h-4.5 w-4.5 place-items-center rounded-full bg-butter-deep font-display text-[10px] text-white">P</span>
                {won(user.points)}
              </Link>
            ) : (
              <Link href="/login" className="mr-1 hidden h-9 items-center rounded-full bg-butter px-4 text-sm font-bold sm:flex">
                로그인
              </Link>
            )}
            <Link href="/wishlist" className={`${iconBtn} hidden sm:grid`} aria-label="찜 목록">
              <Heart size={20} />
            </Link>
            <Link href="/notifications" className={iconBtn} aria-label={`알림 ${unread}개`}>
              <Bell size={20} />
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-butter-deep px-1 text-[10px] font-bold text-ink">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <Link href={user ? "/mypage" : "/login"} className={`${iconBtn} hidden sm:grid`} aria-label="마이페이지">
              <User size={20} />
            </Link>
            <button className={`${iconBtn} lg:hidden`} aria-label="메뉴 열기" onClick={() => setMenuOpen(true)}>
              <Menu size={21} />
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="border-t border-line px-4 py-3 lg:hidden">
            <SearchForm autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        )}
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="전체 메뉴">
          <button className="absolute inset-0 bg-ink/30" aria-label="메뉴 닫기" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-[82%] max-w-sm flex-col bg-white p-6">
            <div className="flex items-center justify-between">
              <Logo />
              <button className={iconBtn} aria-label="메뉴 닫기" onClick={() => setMenuOpen(false)}>
                <X size={22} />
              </button>
            </div>
            <div className="mt-6 rounded-2xl bg-ivory p-4">
              {user ? (
                <Link href="/points" onClick={() => setMenuOpen(false)} className="flex items-center justify-between">
                  <span className="text-sm text-sub">{user.nickname}님의 포인트</span>
                  <span className="font-bold">{won(user.points)}</span>
                </Link>
              ) : (
                <Link href="/login" onClick={() => setMenuOpen(false)} className="block rounded-full bg-butter py-2.5 text-center text-sm font-bold">
                  로그인 / 회원가입
                </Link>
              )}
            </div>
            <nav className="mt-4 flex flex-col" aria-label="모바일 메뉴">
              {[...NAV, { href: "/collection", label: "내 컬렉션" }, { href: "/wishlist", label: "찜 목록" }, { href: "/shipping", label: "배송 현황" }, { href: "/mypage", label: "마이페이지" }].map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  className={`border-b border-line py-3.5 text-[15px] font-medium ${active(n.href) ? "text-butter-deep" : ""}`}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
