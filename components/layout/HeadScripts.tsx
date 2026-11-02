// 모든 페이지 <head>에 들어가는 외부 스크립트 (광고·분석 등)
export function HeadScripts() {
  return (
    <>
      {/* Google AdSense */}
      <script
        async
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6171923698887374"
        crossOrigin="anonymous"
      />
    </>
  );
}
