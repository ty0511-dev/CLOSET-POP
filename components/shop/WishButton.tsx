"use client";
import { Heart } from "lucide-react";
import { toggleWish } from "@/lib/engine";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { useGuard } from "@/lib/useGuard";

export function WishButton({ machineId, className = "" }: { machineId: string; className?: string }) {
  const { user, run } = useStore();
  const guard = useGuard();
  const on = !!user?.wishlist.includes(machineId);
  return (
    <button
      type="button"
      aria-label={on ? "찜 해제" : "찜하기"}
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        guard(() => {
          const res = run((db) => toggleWish(db, machineId));
          if (res.ok) toast(on ? "찜 목록에서 뺐어요" : "찜 목록에 담았어요");
        });
      }}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 transition-colors hover:bg-white ${className}`}
    >
      <Heart size={17} className={on ? "fill-butter-deep text-butter-deep" : "text-ink"} />
    </button>
  );
}
