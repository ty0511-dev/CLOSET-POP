import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MACHINE_THEMES, type MachineThemeId } from "@/components/shop/DrawMachine";
import { DrawPreview, KujiPreview, ThemeCompare } from "./DrawPreview";

export const metadata: Metadata = {
  title: "뽑기 연출 미리보기 — CAPSULE POP",
  robots: { index: false },
};

/**
 * 결제 없이 뽑기 연출을 확인하는 개발용 페이지. 실제 사이트(production)에서는 열리지 않는다.
 * ?n=3 여러 개 뽑기 · ?theme=sky 뽑기통 색 · ?compare=1 색 후보 비교 · ?kuji=1&n=5&last=1 쿠지 결과 연출
 */
export default async function DrawPreviewPage({ searchParams }: PageProps<"/draw/preview">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { n, theme, compare, kuji, last } = await searchParams;
  if (compare) return <ThemeCompare />;
  if (kuji) return <KujiPreview count={Math.min(Math.max(Number(n) || 5, 1), 10)} last={last === "1"} />;
  const count = Math.min(Math.max(Number(n) || 1, 1), 10);
  const themeId = typeof theme === "string" && theme in MACHINE_THEMES ? (theme as MachineThemeId) : undefined;
  return <DrawPreview count={count} theme={themeId} />;
}
