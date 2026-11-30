// 모든 페이지 <head>에 들어가는 외부 스크립트 (광고·분석 등)
export function HeadScripts() {
  return (
    <>
      {/* Google 태그 (GTM-WSB6G7JZ) */}
      <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WSB6G7JZ" />
      {/* suppressHydrationWarning: 광고·태그 스크립트가 <head>에 노드를 끼워 넣어 hydration 비교가 어긋나는 것을 무시한다.
          인라인 스크립트는 서버 HTML에서 이미 실행되므로 동작에는 영향이 없다. */}
      <script
        suppressHydrationWarning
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
