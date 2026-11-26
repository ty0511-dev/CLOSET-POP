"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Lock } from "lucide-react";
import { useSession } from "@/lib/session";
import { Empty, LinkButton, Spinner } from "@/components/ui";

/**
 * 가입을 마친 회원에게만 children을 보여 준다.
 * 간편 로그인 후 닉네임·약관 동의를 아직 안 했다면 /welcome 으로 보낸다.
 */
export function RequireLogin({ feature, children }: { feature: string; children: React.ReactNode }) {
  const session = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const needsWelcome = Boolean(session.user && session.profile && !session.profile.onboarded);
  useEffect(() => {
    if (needsWelcome) router.replace(`/welcome?next=${encodeURIComponent(pathname)}`);
  }, [needsWelcome, router, pathname]);

  if (session.status === "loading" || needsWelcome) return <Spinner />;
  if (session.user) return <>{children}</>;

  const next = encodeURIComponent(pathname);
  return (
    <Empty
      icon={<Lock size={22} />}
      title="로그인이 필요해요"
      desc={session.status === "disabled" ? "회원 서버 연결이 완료되면 이용할 수 있어요." : `${feature}은(는) 로그인한 회원만 이용할 수 있어요.`}
      action={session.status !== "disabled" && <LinkButton href={`/login?next=${next}`}>로그인 / 가입</LinkButton>}
    />
  );
}
