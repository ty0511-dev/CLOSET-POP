// 이용약관 · 개인정보처리방침 같은 문서형 페이지의 공통 틀
export function DocPage({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-12 md:px-8 md:pt-16">
      <p className="font-display text-xs font-semibold tracking-[0.3em] text-sub">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
      {intro && <p className="mt-4 text-[15px] leading-relaxed text-sub">{intro}</p>}
      <div className="mt-10 space-y-10 border-t border-ink pt-10 text-[15px] leading-relaxed text-ink/80 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        {children}
      </div>
    </article>
  );
}
