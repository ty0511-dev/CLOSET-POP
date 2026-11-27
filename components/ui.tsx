// CLOSET POP 공통 UI — 흑백 미니멀
import Link from "next/link";
import { Loader2 } from "lucide-react";

type Variant = "solid" | "line" | "ghost";
const VARIANT: Record<Variant, string> = {
  solid: "bg-ink text-white hover:bg-black/80",
  line: "bg-white text-ink ring-1 ring-ink hover:bg-ink hover:text-white",
  ghost: "bg-mist text-ink hover:bg-line",
};
const SIZE = { md: "h-12 px-6 text-[15px]", sm: "h-9 px-4 text-[13px]" };

export function btnClass(variant: Variant = "solid", size: keyof typeof SIZE = "md", extra = "") {
  return `inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT[variant]} ${SIZE[size]} ${extra}`;
}

export function Button({
  variant = "solid", size = "md", busy, className = "", children, ...props
}: { variant?: Variant; size?: keyof typeof SIZE; busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...props} disabled={busy || props.disabled} className={btnClass(variant, size, className)}>
      {busy && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "solid", size = "md", className = "", children }: { href: string; variant?: Variant; size?: keyof typeof SIZE; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={btnClass(variant, size, className)}>
      {children}
    </Link>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl bg-white px-4 text-[15px] outline-none ring-1 ring-line placeholder:text-mute focus:ring-2 focus:ring-ink";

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
      <span className="text-[13px] font-bold">
        {label}
        {props.required && <span className="ml-0.5">*</span>}
      </span>
      <span className="mt-2 flex gap-2">
        <input {...props} aria-invalid={!!error} className={`${inputClass} ${error ? "ring-2 ring-ink" : ""}`} />
        {action}
      </span>
      <FieldNote error={error} success={success} hint={hint} />
    </label>
  );
}

export function FieldNote({ error, success, hint }: { error?: string | null; success?: string | null; hint?: string }) {
  if (error) return <span role="alert" className="mt-1.5 block text-xs font-bold">⚠ {error}</span>;
  if (success) return <span className="mt-1.5 block text-xs text-sub">✓ {success}</span>;
  if (hint) return <span className="mt-1.5 block text-xs text-mute">{hint}</span>;
  return null;
}

export function SideButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className="h-12 shrink-0 rounded-xl bg-white px-4 text-[13px] font-bold ring-1 ring-line transition-colors hover:ring-ink disabled:opacity-40" />;
}

export function Banner({ tone = "info", children }: { tone?: "info" | "error"; children: React.ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${tone === "error" ? "bg-ink text-white" : "bg-mist text-ink"}`}>
      {children}
    </div>
  );
}

/** 선택 칩 (필터·태그) */
export function Chip({ active, children, ...props }: { active?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...props}
      className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-medium transition-colors ${active ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line hover:ring-ink"} ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

/** 페이지 제목 — 영문 라벨 + 한글 제목 */
export function PageHead({ eyebrow, title, desc, action }: { eyebrow: string; title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
      <div>
        <p className="font-display text-xs font-semibold tracking-[0.25em] text-sub">{eyebrow}</p>
        <h1 className="mt-2 text-[28px] font-bold tracking-tight md:text-[34px]">{title}</h1>
        {desc && <p className="mt-2 text-sm text-sub">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ icon, title, desc, action }: { icon?: React.ReactNode; title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-20 text-center">
      {icon && <span className="grid h-14 w-14 place-items-center rounded-full bg-mist">{icon}</span>}
      <p className="mt-4 text-lg font-bold">{title}</p>
      {desc && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-sub">{desc}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Spinner({ label = "불러오는 중" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-20 text-sm text-sub" aria-busy="true">
      <Loader2 size={18} className="animate-spin" />
      {label}
    </div>
  );
}

/** 페이지 공통 폭 */
export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-4 md:px-8 ${className}`}>{children}</div>;
}
