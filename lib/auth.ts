"use client";
// 회원 기능 — Supabase Auth(이메일·Google·카카오) + profiles 테이블
import type { AuthError } from "@supabase/supabase-js";
import { refreshSession, setKeepLogin } from "./session";
import { supabaseBrowser } from "./supabase/client";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase/env";

export const TERMS_VERSION = "2026-12-01";
export const PRIVACY_VERSION = "2026-12-01";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validatePassword(pw: string) {
  if (pw.length < 8) return "비밀번호는 8자 이상이어야 해요.";
  if (pw.length > 72) return "비밀번호는 72자 이하로 입력해 주세요.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "영문과 숫자를 모두 포함해 주세요.";
  return null;
}

export function validateNickname(nick: string) {
  const n = nick.trim();
  if (n.length < 2 || n.length > 12) return "닉네임은 2~12자로 입력해 주세요.";
  if (!/^[가-힣A-Za-z0-9_]+$/.test(n)) return "한글, 영문, 숫자, _만 사용할 수 있어요.";
  return null;
}

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };
const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

/** Supabase 오류를 사용자에게 보여 줄 한국어 문장으로 변환 */
export function authMessage(e: AuthError | { message: string; code?: string } | null): string {
  const code = (e && "code" in e ? e.code : "") ?? "";
  const msg = e?.message ?? "";
  if (code === "invalid_credentials" || msg.includes("Invalid login credentials")) return "이메일 또는 비밀번호가 올바르지 않아요.";
  if (code === "email_not_confirmed") return "이메일 인증이 아직 완료되지 않았어요. 받은 메일함을 확인해 주세요.";
  if (code === "user_already_exists" || msg.includes("already registered")) return "이미 가입된 이메일이에요.";
  if (code === "weak_password") return "비밀번호가 너무 쉬워요. 영문·숫자를 섞어 8자 이상으로 입력해 주세요.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || msg.includes("rate limit"))
    return "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
  if (msg.includes("Database error saving new user")) return "이미 사용 중인 닉네임이에요.";
  if (msg.includes("duplicate key") || msg.includes("profiles_nickname_key")) return "이미 사용 중인 닉네임이에요.";
  if (msg.includes("ALREADY_ONBOARDED")) return "이미 가입이 완료된 계정이에요.";
  if (msg.includes("provider is not enabled")) return "아직 이 간편 로그인이 설정되지 않았어요.";
  if (msg.includes("Failed to fetch")) return "서버에 연결하지 못했어요. 네트워크를 확인해 주세요.";
  return "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

export async function checkEmailAvailable(email: string): Promise<Result<boolean>> {
  const { data, error } = await supabaseBrowser().rpc("is_email_available", { p_email: email.trim() });
  return error ? fail(authMessage(error)) : ok(Boolean(data));
}

export async function checkNicknameAvailable(nickname: string): Promise<Result<boolean>> {
  const { data, error } = await supabaseBrowser().rpc("is_nickname_available", { p_nickname: nickname.trim() });
  return error ? fail(authMessage(error)) : ok(Boolean(data));
}

/** 이메일 가입 — 세션이 바로 생기면(이메일 인증 OFF) true, 인증 메일을 보냈으면 false */
export async function signUp(input: { email: string; password: string; nickname: string; marketing: boolean }): Promise<Result<{ signedIn: boolean }>> {
  const { data, error } = await supabaseBrowser().auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${location.origin}/auth/confirm?next=/closet`,
      // DB 트리거(handle_new_user)가 이 값으로 프로필과 동의 기록을 만든다
      data: {
        nickname: input.nickname.trim(),
        marketing_opt_in: input.marketing,
        terms_agreed: true,
        terms_version: TERMS_VERSION,
        privacy_agreed: true,
        privacy_version: PRIVACY_VERSION,
      },
    },
  });
  if (error) return fail(authMessage(error));
  if (data.user && data.user.identities?.length === 0) return fail("이미 가입된 이메일이에요.");
  if (data.session) {
    setKeepLogin(true);
    await refreshSession();
  }
  return ok({ signedIn: Boolean(data.session) });
}

export async function signIn(email: string, password: string, keep: boolean): Promise<Result> {
  const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
  if (error) return fail(authMessage(error));
  setKeepLogin(keep);
  return ok(undefined);
}

export type SocialProvider = "google" | "kakao";

/** Supabase 대시보드에서 켜 둔 간편 로그인만 버튼으로 보여 주기 위해 설정을 읽는다 */
export async function fetchEnabledProviders(): Promise<SocialProvider[]> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    const body = (await res.json()) as { external?: Record<string, boolean> };
    return (["google", "kakao"] as const).filter((p) => body.external?.[p]);
  } catch {
    return [];
  }
}

/** 간편 로그인 — 제공자 화면으로 이동했다가 /auth/confirm 으로 돌아온다 */
export async function signInWithProvider(provider: SocialProvider, next: string): Promise<Result> {
  setKeepLogin(true);
  const { error } = await supabaseBrowser().auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  return error ? fail(authMessage(error)) : ok(undefined);
}

/** 간편 로그인 회원의 가입 마무리 — 닉네임 + 약관 동의 */
export async function completeOnboarding(nickname: string, marketing: boolean): Promise<Result> {
  const { error } = await supabaseBrowser().rpc("complete_onboarding", {
    p_nickname: nickname.trim(),
    p_marketing: marketing,
    p_terms_version: TERMS_VERSION,
    p_privacy_version: PRIVACY_VERSION,
  });
  if (error) return fail(authMessage(error));
  await refreshSession();
  return ok(undefined);
}

export async function resendConfirmation(email: string): Promise<Result> {
  const { error } = await supabaseBrowser().auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: `${location.origin}/auth/confirm?next=/closet` },
  });
  return error ? fail(authMessage(error)) : ok(undefined);
}

export async function signOut() {
  await supabaseBrowser().auth.signOut();
}

export async function requestPasswordReset(email: string): Promise<Result> {
  const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${location.origin}/auth/confirm?next=/reset-password`,
  });
  return error ? fail(authMessage(error)) : ok(undefined);
}

export async function setNewPassword(password: string): Promise<Result> {
  const { error } = await supabaseBrowser().auth.updateUser({ password });
  return error ? fail(authMessage(error)) : ok(undefined);
}

/** 로그인 후 돌아갈 경로 — 외부 주소로의 이동을 막는다 */
export function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
