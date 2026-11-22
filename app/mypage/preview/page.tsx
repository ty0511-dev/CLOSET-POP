import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MyItemsPreview } from "./MyItemsPreview";

export const metadata: Metadata = {
  title: "마이페이지 목록 미리보기 — CAPSULE POP",
  robots: { index: false },
};

/** 로그인 없이 마이페이지 뽑은 굿즈 목록을 예시 데이터로 보는 개발용 페이지. 실제 사이트에서는 열리지 않는다. */
export default function MyItemsPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <MyItemsPreview />;
}
