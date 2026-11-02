"use client";
// 회원 기능 — Supabase Auth(비밀번호는 Supabase가 bcrypt로 해싱·저장) + profiles 테이블
import type { AuthError } from "@supabase/supabase-js";
import { purgeUser } from "./engine";
import { refreshSession, setKeepLogin } from "./session";
import { commit } from "./store";
import { supabaseBrowser } from "./supabase/client";

export const TERMS_VERSION = "2026-11-02";
export const PRIVACY_VERSION = "2026-11-02";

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

type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };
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
  if (code === "same_password") return "현재 비밀번호와 다른 비밀번호를 입력해 주세요.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || msg.includes("rate limit"))
    return "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
  if (msg.includes("Database error saving new user")) return "이미 사용 중인 닉네임이거나 필수 동의가 누락되었어요.";
  if (msg.includes("duplicate key") || msg.includes("profiles_nickname_key")) return "이미 사용 중인 닉네임이에요.";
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

export interface SignUpInput {
  email: string;
  password: string;
  nickname: string;
  interests: string[];
  marketing: boolean;
  avatar: File | null;
}

/** 가입 — 세션이 바로 생기면(이메일 인증 OFF) true, 인증 메일을 보냈으면 false */
export async function signUp(input: SignUpInput): Promise<Result<{ signedIn: boolean }>> {
  const supabase = supabaseBrowser();
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${location.origin}/auth/confirm?next=/mypage`,
      // DB 트리거(handle_new_user)가 이 값으로 프로필과 동의 기록을 만든다
      data: {
        nickname: input.nickname.trim(),
        interests: input.interests,
        marketing_opt_in: input.marketing,
        terms_agreed: true,
        terms_version: TERMS_VERSION,
        privacy_agreed: true,
        privacy_version: PRIVACY_VERSION,
      },
    },
  });
  if (error) return fail(authMessage(error));
  // 이미 가입된 이메일이면 Supabase는 오류 대신 빈 identities를 돌려준다
  if (data.user && data.user.identities?.length === 0) return fail("이미 가입된 이메일이에요.");
  if (data.session) {
    setKeepLogin(true);
    if (input.avatar) await uploadAvatar(input.avatar);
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

export async function resendConfirmation(email: string): Promise<Result> {
  const { error } = await supabaseBrowser().auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: `${location.origin}/auth/confirm?next=/mypage` },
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

/** 비밀번호 재설정 메일 링크로 들어온 뒤 새 비밀번호 저장 */
export async function setNewPassword(password: string): Promise<Result> {
  const { error } = await supabaseBrowser().auth.updateUser({ password });
  return error ? fail(authMessage(error)) : ok(undefined);
}

/** 로그인 상태에서 비밀번호 변경 — 현재 비밀번호를 다시 확인한다 */
export async function changePassword(email: string, current: string, next: string): Promise<Result> {
  const supabase = supabaseBrowser();
  const { error: reauth } = await supabase.auth.signInWithPassword({ email, password: current });
  if (reauth) return fail("현재 비밀번호가 올바르지 않아요.");
  const { error } = await supabase.auth.updateUser({ password: next });
  return error ? fail(authMessage(error)) : ok(undefined);
}

export async function updateProfile(patch: { nickname?: string; interests?: string[]; marketing_opt_in?: boolean; avatar_url?: string | null }): Promise<Result> {
  const supabase = supabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("로그인이 필요해요.");
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) return fail(authMessage(error));
  await refreshSession();
  return ok(undefined);
}

const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function validateAvatar(file: File) {
  if (!AVATAR_TYPES.includes(file.type)) return "PNG, JPG, WEBP 이미지만 올릴 수 있어요.";
  if (file.size > 2 * 1024 * 1024) return "2MB 이하 이미지만 올릴 수 있어요.";
  return null;
}

export async function uploadAvatar(file: File): Promise<Result> {
  const invalid = validateAvatar(file);
  if (invalid) return fail(invalid);
  const supabase = supabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("로그인이 필요해요.");
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${user.id}/avatar-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
  if (error) return fail("이미지를 올리지 못했어요.");
  // 이전 이미지 정리
  const { data: files } = await supabase.storage.from("avatars").list(user.id);
  const old = (files ?? []).map((f) => `${user.id}/${f.name}`).filter((p) => p !== path);
  if (old.length) await supabase.storage.from("avatars").remove(old);
  const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  return updateProfile({ avatar_url: url });
}

export async function removeAvatar(): Promise<Result> {
  const supabase = supabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("로그인이 필요해요.");
  const { data: files } = await supabase.storage.from("avatars").list(user.id);
  if (files?.length) await supabase.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));
  return updateProfile({ avatar_url: null });
}

/** 회원 탈퇴 — 서버에서 비밀번호를 다시 확인한 뒤 계정과 관련 데이터를 삭제한다 */
export async function deleteAccount(password: string): Promise<Result> {
  const supabase = supabaseBrowser();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("로그인이 필요해요.");
  const res = await fetch("/api/account/delete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) return fail(body.error ?? "탈퇴를 처리하지 못했어요.");
  await supabase.auth.signOut({ scope: "local" });
  commit((db) => ({ db: purgeUser(db, user.id), value: undefined }));
  return ok(undefined);
}

/** 로그인 후 돌아갈 경로 — 외부 주소로의 이동을 막는다 */
export function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
