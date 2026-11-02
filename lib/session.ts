"use client";
// Supabase 로그인 세션을 화면 전체에 공유한다.
import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { attachUser, detachUser } from "./engine";
import { commit } from "./store";
import { supabaseBrowser } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/env";

export interface Profile {
  id: string;
  nickname: string;
  avatar_url: string | null;
  interests: string[];
  marketing_opt_in: boolean;
  marketing_opt_in_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionState {
  status: "loading" | "ready" | "disabled";
  user: { id: string; email: string; emailConfirmed: boolean; createdAt: string } | null;
  profile: Profile | null;
}

const KEEP_KEY = "cp-keep-login"; // "0"이면 브라우저를 닫을 때 로그아웃
const ALIVE_KEY = "cp-session-alive";

const LOADING: SessionState = { status: "loading", user: null, profile: null };
let state: SessionState = isSupabaseConfigured ? LOADING : { status: "disabled", user: null, profile: null };
const listeners = new Set<() => void>();
let started = false;

function set(next: SessionState) {
  state = next;
  listeners.forEach((l) => l());
  // 브라우저 데이터(찜·알림 등)를 회원별로 분리
  if (next.status !== "ready") return;
  if (next.user && next.profile) {
    const { id, email } = next.user;
    const nickname = next.profile.nickname;
    commit((db) => ({ db: attachUser(db, { id, email, nickname }), value: undefined }));
  } else if (!next.user) {
    commit((db) => ({ db: detachUser(db), value: undefined }));
  }
}

async function load(session: Session | null) {
  if (!session) return set({ status: "ready", user: null, profile: null });
  const u = session.user;
  const { data } = await supabaseBrowser().from("profiles").select("*").eq("id", u.id).maybeSingle<Profile>();
  set({
    status: "ready",
    user: { id: u.id, email: u.email ?? "", emailConfirmed: Boolean(u.email_confirmed_at), createdAt: u.created_at },
    profile: data ?? null,
  });
}

function start() {
  if (started || !isSupabaseConfigured || typeof window === "undefined") return;
  started = true;
  const supabase = supabaseBrowser();
  supabase.auth.getSession().then(async ({ data }) => {
    // '로그인 상태 유지'를 끈 경우: 새 브라우저 세션이면 로그아웃
    try {
      if (data.session && localStorage.getItem(KEEP_KEY) === "0" && !sessionStorage.getItem(ALIVE_KEY)) {
        await supabase.auth.signOut();
        return load(null);
      }
    } catch {
      // 저장소 접근 불가 시 기본(유지) 동작
    }
    load(data.session);
  });
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION") return;
    // 콜백 안에서 Supabase를 바로 호출하면 교착될 수 있어 다음 틱으로 미룬다
    setTimeout(() => load(session), 0);
  });
}

export function setKeepLogin(keep: boolean) {
  try {
    localStorage.setItem(KEEP_KEY, keep ? "1" : "0");
    sessionStorage.setItem(ALIVE_KEY, "1");
  } catch {
    // 무시
  }
}

/** 프로필을 수정한 뒤 다시 불러온다 */
export async function refreshSession() {
  const { data } = await supabaseBrowser().auth.getSession();
  await load(data.session);
}

const SERVER: SessionState = LOADING;

export function useSession(): SessionState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      start();
      return () => listeners.delete(l);
    },
    () => state,
    () => SERVER,
  );
}
