import { Banner } from "@/components/ui";

/** 로그인 · 회원가입 · 비밀번호 찾기 공통 틀 */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1080px] gap-10 px-4 pt-10 md:px-8 md:pt-16 lg:grid-cols-2">
      <aside className="hidden flex-col justify-between rounded-[28px] bg-ink p-10 text-white lg:flex lg:min-h-[560px]" aria-hidden>
        <p className="font-display text-sm font-bold tracking-[0.25em]">CLOSET POP</p>
        <div>
          <p className="text-[30px] font-bold leading-snug tracking-tight">
            옷은 많은데
            <br />
            입을 옷이 없을 때.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-white/70">
            <li>— 사진 한 장으로 정리하는 내 옷장</li>
            <li>— 입은 날을 기록하고, 90일 넘게 안 입은 옷 찾기</li>
            <li>— 안 입는 옷은 바로 중고 판매, 팔리면 옷장 자동 정리</li>
          </ul>
        </div>
        <p className="font-display text-[11px] tracking-[0.3em] text-white/40">WEAR IT OR SELL IT</p>
      </aside>
      <section className="mx-auto w-full max-w-md lg:py-6">
        <h1 className="text-[28px] font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-sub">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </section>
    </div>
  );
}

export function NotConfigured() {
  return <Banner>회원 서버가 아직 연결되지 않았어요. 환경 변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)를 설정하면 이용할 수 있어요.</Banner>;
}
