import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";

// 개인 화면·API는 검색 수집에서 뺀다 (각 페이지도 noindex)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", "/closet", "/stylist", "/me", "/welcome", "/login", "/signup", "/forgot-password", "/reset-password", "/community/new", "/market/new", "/market/me", "/market/chats", "/admin"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
