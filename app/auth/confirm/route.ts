import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// 이메일 인증 · 비밀번호 재설정 · 간편 로그인(Google·카카오)이 돌아오는 곳
// - PKCE 방식: ?code=...
// - 토큰 해시 방식(메일 템플릿 사용 시): ?token_hash=...&type=signup|recovery|email_change
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const nextParam = searchParams.get("next") ?? "/closet";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/closet";
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // 제공자 화면에서 취소하거나 오류가 나면 error 파라미터가 붙어 돌아온다
  if (searchParams.get("error")) return NextResponse.redirect(new URL("/login?error=oauth", origin));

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

  // 간편 로그인으로 처음 온 회원은 닉네임·약관 동의부터
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("onboarded").eq("id", user.id).maybeSingle();
    if (profile && !profile.onboarded) return NextResponse.redirect(new URL(`/welcome?next=${encodeURIComponent(next)}`, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
