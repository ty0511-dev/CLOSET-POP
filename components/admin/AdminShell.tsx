"use client";
// 관리자 콘솔 공통 틀 — 운영자 확인 + 탭. (데이터 권한은 DB 함수가 다시 확인한다)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Headphones, Receipt, ShieldAlert, Trophy, Users } from "lucide-react";
import { useSession } from "@/lib/session";
import { useAdminStatus } from "@/lib/support";
import { Container, Empty, PageHead, Spinner } from "@/components/ui";

const TABS = [
  { href: "/admin", label: "대시보드", icon: BarChart3 },
  { href: "/admin/members", label: "회원·등급", icon: Users },
  { href: "/admin/trades", label: "거래 내역", icon: Receipt },
  { href: "/admin/support", label: "문의 관리", icon: Headphones },
  { href: "/admin/best", label: "베스트 선정", icon: Trophy },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const session = useSession();
  const uid = session.user?.id ?? null;
  const admin = useAdminStatus(uid);

  if (session.status === "loading" || admin === null) return <Spinner />;
  if (!admin) return <Empty icon={<ShieldAlert size={22} />} title="운영자만 볼 수 있어요" desc="운영자 계정으로 로그인해 주세요." />;

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead eyebrow="ADMIN" title="관리자 콘솔" desc="회원·등급, 거래, 문의, 베스트 선정을 한곳에서 관리해요." />
      <nav className="no-scrollbar -mx-4 mt-6 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0" aria-label="관리자 메뉴">
        {TABS.map(({ href, label, icon: Icon }) => {
          const on = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${on ? "bg-ink text-white" : "text-sub hover:bg-mist hover:text-ink"}`}>
              <Icon size={16} /> {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6">{children}</div>
    </Container>
  );
}
