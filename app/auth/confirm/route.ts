import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// 이메일 인증 · 비밀번호 재설정 메일의 링크가 도착하는 곳
// - PKCE 방식: ?code=...
// - 토큰 해시 방식(메일 템플릿 사용 시): ?token_hash=...&type=signup|recovery|email_change
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const nextParam = searchParams.get("next") ?? "/mypage";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/mypage";
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await supabaseServer();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (!ok) {
    const reason = next === "/reset-password" ? "reset" : "confirm";
    return NextResponse.redirect(new URL(`/login?error=${reason}`, origin));
  }
  const dest = new URL(next, origin);
  if (next === "/mypage") dest.searchParams.set("welcome", "1");
  return NextResponse.redirect(dest);
}
