"use client";
// 내 정보 — 프로필 수정, 포인트 내역, 회원 탈퇴
import type { Result } from "./auth";
import { authMessage, validateNickname } from "./auth";
import { removeImage, uploadImage } from "./closet";
import { publicImageUrl } from "./closet-meta";
import { refreshSession } from "./session";
import { supabaseBrowser } from "./supabase/client";

const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (error: string): Result<never> => ({ ok: false, error });

export interface LedgerRow {
  id: number;
  amount: number;
  reason: "signup" | "post" | "comment" | "like_received" | "vote";
  ref_id: string;
  created_at: string;
}

export const REASON_LABEL: Record<LedgerRow["reason"], string> = {
  signup: "가입 축하",
  post: "글 작성",
  comment: "댓글 작성",
  like_received: "좋아요 받음",
  vote: "투표 참여",
};

/** 글·댓글·투표·좋아요 적립은 대상 글로 이동할 수 있게 글 id를 꺼낸다 */
export function ledgerPostId(r: LedgerRow) {
  if (r.reason === "signup") return null;
  return r.ref_id.split(":")[0];
}

export async function fetchLedger(): Promise<Result<LedgerRow[]>> {
  const { data, error } = await supabaseBrowser().from("point_ledger").select("id, amount, reason, ref_id, created_at").order("created_at", { ascending: false }).limit(100);
  return error ? fail("포인트 내역을 불러오지 못했어요.") : ok((data ?? []) as LedgerRow[]);
}

async function myId() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.user.id ?? null;
}

export async function updateNickname(nickname: string): Promise<Result> {
  const invalid = validateNickname(nickname);
  if (invalid) return fail(invalid);
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const { data: free } = await supabaseBrowser().rpc("is_nickname_available", { p_nickname: nickname.trim() });
  if (!free) return fail("이미 사용 중인 닉네임이에요.");
  const { error } = await supabaseBrowser().from("profiles").update({ nickname: nickname.trim() }).eq("id", me);
  if (error) return fail(authMessage(error));
  await refreshSession();
  return ok(undefined);
}

export async function updateMarketing(on: boolean): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const { error } = await supabaseBrowser().from("profiles").update({ marketing_opt_in: on }).eq("id", me);
  if (error) return fail("설정을 저장하지 못했어요.");
  await refreshSession();
  return ok(undefined);
}

/** 우리 저장소에 올린 프로필 사진이면 경로를 돌려준다 (Google 프로필 사진 등 외부 주소는 null) */
function ownAvatarPath(url: string | null) {
  const prefix = publicImageUrl("avatars", "");
  return url && prefix && url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

export async function changeAvatar(file: File, current: string | null): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const up = await uploadImage("avatars", file);
  if (!up.ok) return up;
  const { error } = await supabaseBrowser().from("profiles").update({ avatar_url: publicImageUrl("avatars", up.value) }).eq("id", me);
  if (error) {
    await removeImage("avatars", up.value);
    return fail("프로필 사진을 바꾸지 못했어요.");
  }
  const old = ownAvatarPath(current);
  if (old) await removeImage("avatars", old);
  await refreshSession();
  return ok(undefined);
}

export async function clearAvatar(current: string | null): Promise<Result> {
  const me = await myId();
  if (!me) return fail("로그인이 필요해요.");
  const { error } = await supabaseBrowser().from("profiles").update({ avatar_url: null }).eq("id", me);
  if (error) return fail("프로필 사진을 지우지 못했어요.");
  const old = ownAvatarPath(current);
  if (old) await removeImage("avatars", old);
  await refreshSession();
  return ok(undefined);
}

/** 회원 탈퇴 — 이메일 회원은 비밀번호, 간편 로그인 회원은 '탈퇴' 입력으로 확인 */
export async function deleteAccount(input: { password?: string; confirm?: string }): Promise<Result> {
  try {
    const res = await fetch("/api/account/delete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return fail(body.error ?? "탈퇴를 처리하지 못했어요.");
  } catch {
    return fail("서버에 연결하지 못했어요.");
  }
  await supabaseBrowser().auth.signOut({ scope: "local" });
  return ok(undefined);
}

/** 비밀번호 변경 (이메일 회원) — 현재 비밀번호를 먼저 확인한다 */
export async function changePassword(email: string, current: string, next: string): Promise<Result> {
  const supabase = supabaseBrowser();
  const { error: e1 } = await supabase.auth.signInWithPassword({ email, password: current });
  if (e1) return fail("현재 비밀번호가 맞지 않아요.");
  if (current === next) return fail("새 비밀번호가 지금 비밀번호와 같아요.");
  const { error } = await supabase.auth.updateUser({ password: next });
  return error ? fail(authMessage(error)) : ok(undefined);
}
