"use client";
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import { useStore } from "./store";
import { toast } from "./toast";
import type { User } from "./types";

/** 로그인이 필요한 동작을 감싼다. 비로그인 시 로그인 페이지로 보낸다. */
export function useGuard() {
  const { user } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    (action: (user: User) => void) => {
      if (!user) {
        toast("로그인 후 이용할 수 있어요");
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      action(user);
    },
    [user, router, pathname],
  );
}
