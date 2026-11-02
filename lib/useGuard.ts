"use client";
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import { useSession } from "./session";
import { useStore } from "./store";
import { toast } from "./toast";
import type { User } from "./types";

/** 로그인이 필요한 동작을 감싼다. 비로그인 시 로그인 페이지로 보낸다. */
export function useGuard() {
  const session = useSession();
  const { user } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    (action: (user: User) => void) => {
      if (session.status === "loading") return toast("로그인 정보를 확인하고 있어요. 잠시 후 다시 시도해 주세요");
      if (!session.user) {
        toast("로그인 후 이용할 수 있어요");
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      if (!user || user.id !== session.user.id) return toast("회원 정보를 불러오고 있어요. 잠시 후 다시 시도해 주세요");
      action(user);
    },
    [session, user, router, pathname],
  );
}
