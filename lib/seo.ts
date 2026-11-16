import type { Metadata } from "next";
import { SITE_NAME } from "@/app/site";

/**
 * 공개 페이지의 메타데이터를 한 번에 만든다.
 * openGraph는 상위 레이아웃 값을 통째로 덮어쓰므로, 페이지마다 제목·설명·주소를 함께 넣어야
 * 링크 미리보기에 해당 페이지 정보가 나온다. 대표 이미지(app/opengraph-image)도 함께 덮어써지므로 여기서 다시 넣는다.
 */
const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "캡슐팝(CAPSULE POP) - 온라인 가챠·랜덤 굿즈 뽑기 체험" };

export function pageMetadata({ title, description, path, type = "website" }: { title: string; description: string; path: string; type?: "website" | "article" }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: "ko_KR", type, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
