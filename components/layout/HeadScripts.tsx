// 모든 페이지 <head>에 들어가는 외부 스크립트 (광고·분석 등)
export function HeadScripts() {
  return (
    <>
      {/* Google 태그 (GTM-MZNTMMH3) */}
      <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MZNTMMH3" />
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
        }}
      />

      {/* Google AdSense */}
      <script
        async
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6171923698887374"
        crossOrigin="anonymous"
      />
    </>
  );
}
//
