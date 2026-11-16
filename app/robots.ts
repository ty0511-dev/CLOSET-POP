import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";

// 공개 페이지는 모두 허용하고, 결제·인증 처리용 주소(API, 이메일 인증 콜백)만 크롤링에서 제외한다.
// 로그인·마이페이지·뽑기 결과 화면은 페이지 자체에 noindex가 있으므로 막지 않는다
// (robots.txt로 막으면 검색엔진이 noindex를 읽지 못해 주소만 노출될 수 있다).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
