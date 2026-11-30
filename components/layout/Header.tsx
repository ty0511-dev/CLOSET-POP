"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BarChart3, Bookmark, Headphones, LogOut, MessageCircle, Shield, Store, User } from "lucide-react";
import { ADMIN_NAV, NAV } from "@/app/site";
import { signOut } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { useMyEarned } from "@/lib/grade";
import { GradeBadge } from "@/components/community/GradeBadge";
import { NotificationBell } from "./NotificationBell";

/** 로그인한 계정에 맞는 메인 메뉴 (운영자는 문의 관리 메뉴) */
export function useNav() {
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null);
  return admin ? ADMIN_NAV : NAV;
}
import { toast } from "@/lib/toast";

export function Logo() {
  return (
    <Link href="/" className="font-display text-[19px] font-bold tracking-[0.18em]" aria-label="CLOSET POP 홈">
      CLOSET POP
    </Link>
  );
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** 메뉴 중 지금 주소에 가장 길게 맞는 것 하나 */
export function activeHref(pathname: string, hrefs: readonly string[]) {
  return hrefs.filter((h) => isActive(pathname, h)).sort((a, b) => b.length - a.length)[0] ?? null;
}

export function Header() {
  const pathname = usePathname();
  const nav = useNav();
  const current = activeHref(pathname, nav.map((n) => n.href));
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-4 md:px-8">
        <Logo />
        <nav className="hidden items-center gap-4 md:flex lg:gap-7" aria-label="메인 메뉴">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={current === n.href ? "page" : undefined}
              className={`font-display text-[13px] font-semibold tracking-[0.14em] transition-colors ${current === n.href ? "text-ink underline decoration-2 underline-offset-[10px]" : "text-sub hover:text-ink"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <UserMenu />
      </div>
    </header>
  );
}

function UserMenu() {
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null);
  const earned = useMyEarned(session.user?.id ?? null);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  if (session.status === "loading") return <span className="h-9 w-20" />;
  if (!session.user) {
    if (session.status === "disabled") return <span className="w-20" />;
    return (
      <Link href="/login" className="rounded-full bg-ink px-4 py-2 text-[13px] font-bold text-white hover:bg-black/80">
        로그인
      </Link>
    );
  }
  const p = session.profile;
  return (
    <div className="flex items-center gap-2">
    {p?.onboarded && <NotificationBell userId={session.user.id} />}
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ring-1 ring-line hover:ring-ink">
        <Avatar url={p?.avatar_url ?? null} size={28} />
        <span className="max-w-[90px] truncate text-[13px] font-bold">{p?.nickname ?? "가입 마무리"}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-56 overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_rgba(0,0,0,0.12)] ring-1 ring-line">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-bold">{p?.nickname ?? "닉네임 미설정"}</p>
            {admin ? (
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white"><Shield size={11} /> 운영자</p>
            ) : (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-sub">{(p?.points ?? 0).toLocaleString()} P <GradeBadge points={earned} /></p>
            )}
          </div>
          {!p?.onboarded ? (
            <Link href="/welcome" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm font-bold hover:bg-mist">
              <User size={16} /> 가입 마무리하기
            </Link>
          ) : admin ? (
            <>
              <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm font-bold hover:bg-mist">
                <Shield size={16} /> 관리자 콘솔
              </Link>
              <Link href="/admin/support" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <Headphones size={16} /> 문의 관리
              </Link>
              <Link href="/me" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <User size={16} /> 내 정보
              </Link>
            </>
          ) : (
            <>
              <Link href="/me" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <User size={16} /> 내 정보
              </Link>
              <Link href="/stylist" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <Bookmark size={16} /> 저장한 코디
              </Link>
              <Link href="/closet/report" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <BarChart3 size={16} /> 옷장 분석
              </Link>
              <Link href="/market/me" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <Store size={16} /> 내 거래
              </Link>
              <Link href="/market/chats" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-mist">
                <MessageCircle size={16} /> 채팅
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await signOut();
              toast("로그아웃했어요");
              router.replace("/");
            }}
            className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm hover:bg-mist"
          >
            <LogOut size={16} /> 로그아웃
          </button>
        </div>
      )}
    </div>
    </div>
  );
}

export function Avatar({ url, size = 32 }: { url: string | null; size?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- 외부(Supabase·Google·카카오) 프로필 이미지
    <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} referrerPolicy="no-referrer" />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-mist" style={{ width: size, height: size }}>
      <User size={size * 0.55} className="text-mute" />
    </span>
  );
}
