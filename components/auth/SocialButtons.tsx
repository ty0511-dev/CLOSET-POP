"use client";
import { useEffect, useState } from "react";
import { fetchEnabledProviders, signInWithProvider, type SocialProvider } from "@/lib/auth";
import { toast } from "@/lib/toast";

const LABEL: Record<SocialProvider, string> = { kakao: "카카오로 시작하기", google: "Google로 시작하기" };

function Mark({ p }: { p: SocialProvider }) {
  if (p === "kakao")
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        <path fill="currentColor" d="M12 3.5C6.75 3.5 2.5 6.86 2.5 11c0 2.66 1.76 5 4.4 6.33l-.9 3.3c-.08.3.26.54.52.37l3.93-2.6c.5.06 1.02.1 1.55.1 5.25 0 9.5-3.36 9.5-7.5S17.25 3.5 12 3.5Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path fill="#4285F4" d="M22.5 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.9a5.04 5.04 0 0 1-2.2 3.3v2.75h3.56c2.08-1.92 3.24-4.74 3.24-8.06Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.15-4.53H2.17v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.85 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.17a11 11 0 0 0 0 9.86l3.68-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.17 7.07l3.68 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

/**
 * Supabase 대시보드에서 켜 둔 간편 로그인만 보여 준다.
 * 아무것도 켜져 있지 않으면 버튼을 만들지 않는다 (누르면 실패하는 버튼을 두지 않기 위해).
 */
export function SocialButtons({ next }: { next: string }) {
  const [providers, setProviders] = useState<SocialProvider[] | null>(null);
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  useEffect(() => {
    fetchEnabledProviders().then(setProviders);
  }, []);

  if (providers === null) return <div className="h-12" aria-busy="true" />;
  if (providers.length === 0) return null;
  const order: SocialProvider[] = ["kakao", "google"];
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 pb-1 text-xs text-mute">
        <span className="h-px flex-1 bg-line" /> 또는 <span className="h-px flex-1 bg-line" />
      </div>
      {order.filter((p) => providers.includes(p)).map((p) => (
        <button
          key={p}
          type="button"
          disabled={busy !== null}
          onClick={async () => {
            setBusy(p);
            const r = await signInWithProvider(p, next);
            if (!r.ok) {
              setBusy(null);
              toast(r.error, "error");
            }
          }}
          className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-bold transition-opacity disabled:opacity-50 ${p === "kakao" ? "bg-[#FEE500] text-black/85" : "bg-white ring-1 ring-line hover:ring-ink"}`}
        >
          <Mark p={p} />
          {busy === p ? "이동 중…" : LABEL[p]}
        </button>
      ))}
    </div>
  );
}
