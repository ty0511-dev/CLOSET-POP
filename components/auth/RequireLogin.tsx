"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { useSession } from "@/lib/session";

/**
 * 로그인한 회원에게만 children을 보여 준다.
 * 서버(proxy.ts)에서도 같은 경로를 막지만, 세션이 만료된 경우를 대비해 화면에서도 한 번 더 확인한다.
 */
export function RequireLogin({ feature, children }: { feature: string; children: React.ReactNode }) {
  const session = useSession();
  const pathname = usePathname();

  if (session.status === "loading") return <div className="mx-auto h-[50vh] max-w-[1320px]" aria-busy="true" />;
  if (session.user) return <>{children}</>;

  const next = encodeURIComponent(pathname);
  return (
    <div className="mx-auto max-w-md px-4 pt-20 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-butter-soft">
        <Lock size={26} />
      </span>
      <h1 className="mt-5 text-2xl font-bold">로그인이 필요해요</h1>
      <p className="mt-2 text-sm text-sub">{feature}은(는) 로그인한 회원만 이용할 수 있어요.</p>
      {session.status === "disabled" ? (
        <p className="mt-6 text-sm text-sub">회원 서버 연결이 완료되면 이용할 수 있어요.</p>
      ) : (
        <div className="mt-7 flex justify-center gap-2">
          <Link href={`/login?next=${next}`} className="inline-flex h-12 items-center rounded-full bg-butter px-7 text-[15px] font-bold hover:bg-butter-deep">
            로그인
          </Link>
          <Link href={`/signup?next=${next}`} className="inline-flex h-12 items-center rounded-full bg-ivory px-7 text-[15px] font-medium hover:bg-butter-soft">
            회원가입
          </Link>
        </div>
      )}
    </div>
  );
}
