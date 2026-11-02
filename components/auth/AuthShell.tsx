import { Capsule } from "@/components/art/Capsule";
import { ProductArt } from "@/components/art/ProductArt";

/** 로그인 · 회원가입 · 비밀번호 찾기 공통 틀 — 왼쪽 브랜드 패널 + 오른쪽 폼 */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1080px] gap-6 px-4 pt-8 md:px-8 md:pt-12 lg:grid-cols-[1fr_1fr] lg:gap-10">
      <aside className="relative hidden max-h-[720px] overflow-hidden rounded-[28px] bg-ivory p-10 lg:flex lg:flex-col" aria-hidden>
        <p className="font-display text-sm font-semibold tracking-wide text-butter-deep">CAPSULE POP</p>
        <p className="mt-3 text-[28px] font-bold leading-snug tracking-tight">
          작은 캡슐 속,
          <br />
          특별한 설렘을 모아 보세요.
        </p>
        <ul className="mt-6 space-y-2 text-sm text-ink/70">
          <li>· 캡슐을 직접 돌려 뽑는 온라인 가챠</li>
          <li>· 뽑은 상품이 쌓이는 나만의 컬렉션</li>
          <li>· 다른 팬과 교환하고 활동 기록을 한눈에</li>
        </ul>
        <div className="relative mt-auto h-64">
          <div className="absolute bottom-0 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-butter/40" />
          <ProductArt art={{ kind: "bear", color: "#E9C9A4", accent: "#FFD76A" }} className="absolute bottom-2 left-1/2 h-44 w-44 -translate-x-1/2" />
          <Capsule className="absolute bottom-0 left-[14%] h-20" open />
          <Capsule className="absolute bottom-24 right-[12%] h-14 rotate-12" tint="#FFF1C2" />
        </div>
      </aside>
      <section className="mx-auto w-full max-w-md py-2 lg:py-8">
        <h1 className="text-[28px] font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-sub">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </section>
    </div>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl bg-ivory px-4 text-[15px] outline-none ring-butter-deep placeholder:text-sub focus:ring-2";

type FieldProps = {
  label: string;
  error?: string | null;
  success?: string | null;
  hint?: string;
  action?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>;

export function Field({ label, error, success, hint, action, ...props }: FieldProps) {
  return (
    <label className="block">
      <span className="text-sm font-bold">
        {label}
        {props.required && <span className="ml-0.5 text-butter-deep">*</span>}
      </span>
      <span className="mt-2 flex gap-2">
        <input {...props} aria-invalid={!!error} className={`${inputClass} ${error ? "ring-2 ring-ink/60" : ""}`} />
        {action}
      </span>
      {error ? (
        <span role="alert" className="mt-1.5 block text-xs font-medium text-ink">⚠ {error}</span>
      ) : success ? (
        <span className="mt-1.5 block text-xs font-medium text-[#8A6A1C]">✓ {success}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-sub">{hint}</span>
      ) : null}
    </label>
  );
}

export function SideButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="h-12 shrink-0 rounded-xl bg-white px-4 text-sm font-bold ring-1 ring-line transition-colors hover:bg-butter-soft disabled:opacity-50"
    />
  );
}

export function Banner({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: React.ReactNode }) {
  const style = tone === "error" ? "bg-ink text-white" : tone === "success" ? "bg-butter text-ink" : "bg-butter-soft text-ink";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-medium leading-relaxed ${style}`}>
      {children}
    </div>
  );
}

export function PrimaryButton({ busy, children, ...props }: { busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      disabled={busy || props.disabled}
      {...props}
      className="h-12 w-full rounded-full bg-butter text-[15px] font-bold transition-colors hover:bg-butter-deep disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export function NotConfigured() {
  return (
    <Banner>
      회원 서버가 아직 연결되지 않았어요. 운영자가 Supabase 환경 변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)를 설정하면
      회원가입과 로그인을 이용할 수 있어요.
    </Banner>
  );
}
