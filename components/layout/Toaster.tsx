"use client";
import { useToasts } from "@/lib/toast";

export function Toaster() {
  const toasts = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-8">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-full px-5 py-3 text-sm font-medium shadow-[0_8px_24px_rgba(41,43,48,0.12)] ${t.tone === "error" ? "bg-ink text-white" : "bg-butter text-ink"}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
