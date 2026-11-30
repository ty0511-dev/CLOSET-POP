// 모든 페이지 <head>에 들어가는 외부 스크립트 (광고·분석 등)
const GA_ID = "G-P33TBC8NCD"; // GA4 측정 ID (캡슐팝 웹 스트림)

export function HeadScripts() {
  return (
    <>
      {/* Google 태그 (gtag.js) — GA4 */}
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
      {/* suppressHydrationWarning: 광고·태그 스크립트가 <head>에 노드를 끼워 넣어 hydration 비교가 어긋나는 것을 무시한다.
          인라인 스크립트는 서버 HTML에서 이미 실행되므로 동작에는 영향이 없다. */}
      <script
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`,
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
