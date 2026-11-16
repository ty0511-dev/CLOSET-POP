import { ImageResponse } from "next/og";

// 모든 페이지의 링크 미리보기 대표 이미지 (카카오톡·SNS·검색 미리보기)
// 한글 글꼴을 따로 불러오지 않도록 영문 브랜드명만 쓴다.
export const alt = "캡슐팝(CAPSULE POP) - 온라인 가챠·랜덤 굿즈 뽑기 체험";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function Capsule({ size: s, x, y, rotate = 0, top = "#FFFFFF" }: { size: number; x: number; y: number; rotate?: number; top?: string }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: s, height: s, display: "flex", flexDirection: "column", transform: `rotate(${rotate}deg)` }}>
      <div style={{ width: s, height: s / 2, background: top, borderTopLeftRadius: s / 2, borderTopRightRadius: s / 2, border: "6px solid #292B30", borderBottom: "none" }} />
      <div style={{ width: s, height: s / 2, background: "#FFD76A", borderBottomLeftRadius: s / 2, borderBottomRightRadius: s / 2, border: "6px solid #292B30" }} />
    </div>
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#FAF8F3", padding: 80 }}>
        <div style={{ position: "absolute", right: -120, top: -80, width: 640, height: 640, borderRadius: 640, background: "#FFF4D1" }} />
        <Capsule size={200} x={900} y={90} rotate={-14} />
        <Capsule size={140} x={1010} y={350} rotate={18} top="#FFF1C2" />
        <Capsule size={100} x={860} y={440} rotate={8} top="#F4EDE1" />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: "100%" }}>
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 6, color: "#F5C84C" }}>ONLINE GACHA</div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 112, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>
            <span style={{ color: "#292B30" }}>CAPSULE</span>
            <span style={{ color: "#F5C84C", marginLeft: 26 }}>POP</span>
          </div>
          <div style={{ marginTop: 30, fontSize: 36, color: "#292B30", opacity: 0.7 }}>Draw, open, and collect.</div>
          <div style={{ marginTop: 60, fontSize: 26, color: "#858585" }}>capsulepop.co.kr</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
