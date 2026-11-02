import Link from "next/link";

export function CapsuleMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M8 32a24 24 0 0 1 48 0Z" fill="#FFD76A" opacity="0.5" />
      <path d="M8 32a24 24 0 0 0 48 0Z" fill="#FFD76A" />
      <rect x="8" y="30" width="48" height="4" rx="2" fill="#F5C84C" />
      <ellipse cx="22" cy="20" rx="6" ry="3.5" fill="#FFFFFF" transform="rotate(-35 22 20)" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="CAPSULE POP 홈" className={`flex shrink-0 items-center gap-1.5 ${className}`}>
      <CapsuleMark className="h-7 w-7" />
      <span className="font-display text-[22px] font-semibold leading-none tracking-tight">
        <span className="text-ink">CAPSULE</span> <span className="text-butter-deep">POP</span>
      </span>
    </Link>
  );
}
