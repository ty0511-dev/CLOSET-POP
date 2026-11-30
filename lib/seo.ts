// 검색엔진·SNS 공유용 메타데이터 — 공개 페이지마다 고유한 제목·설명·canonical·OG를 만든다
import type { Metadata } from "next";
import { SITE_NAME, SITE_TITLE } from "@/app/site";

export const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: "CLOSET POP — AI 옷장 관리 및 코디 추천 서비스" };

/** 공통 Open Graph 값 (페이지에서 openGraph를 쓰면 부모 값이 통째로 바뀌므로 매번 함께 넣는다) */
const OG_BASE = { siteName: SITE_NAME, locale: "ko_KR", type: "website" as const };

/**
 * 공개(색인 대상) 페이지 메타데이터.
 * title은 레이아웃 템플릿으로 "제목 | CLOSET POP"이 되고, home은 SITE_TITLE을 그대로 쓴다.
 */
export function pageMetadata(input: { title: string; description: string; path: string; image?: string | null; home?: boolean }): Metadata {
  const fullTitle = input.home ? SITE_TITLE : `${input.title} | ${SITE_NAME}`;
  const images = input.image ? [{ url: input.image, alt: input.title }] : [OG_IMAGE];
  return {
    title: input.home ? { absolute: SITE_TITLE } : input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: { ...OG_BASE, title: fullTitle, description: input.description, url: input.path, images },
    twitter: { card: "summary_large_image", title: fullTitle, description: input.description, images: images.map((i) => i.url) },
  };
}

/** 로그인이 필요한 개인 화면 — 검색에 노출하지 않는다 */
export function privateMetadata(title: string): Metadata {
  return { title, robots: { index: false, follow: false } };
}

/** 긴 글을 설명문 길이(약 150자)로 자른다 */
export function snippet(text: string, max = 150) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}
