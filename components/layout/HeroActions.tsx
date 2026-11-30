"use client";
// 홈 첫 화면 버튼 — 운영자는 회원용 시작 버튼 대신 관리자 콘솔
import Link from "next/link";
import { ArrowRight, Shield } from "lucide-react";
import { useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { LinkButton } from "@/components/ui";

export function HeroActions() {
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null);
  if (admin) {
    return (
      <div className="mt-8 flex flex-wrap gap-2">
        <LinkButton href="/admin"><Shield size={17} /> 관리자 콘솔</LinkButton>
        <LinkButton href="/admin/support" variant="line">문의 관리</LinkButton>
      </div>
    );
  }
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2">
        <LinkButton href="/closet/new">옷 등록하고 시작하기</LinkButton>
        <LinkButton href="/market" variant="line">중고마켓 둘러보기</LinkButton>
      </div>
      {!session.user && (
        <Link href="/demo" className="mt-4 inline-flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline">
          로그인 없이 내 옷 사진으로 AI 코디 체험하기 <ArrowRight size={15} />
        </Link>
      )}
    </>
  );
}
