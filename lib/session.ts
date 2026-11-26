"use client";
// Supabase 로그인 세션과 내 프로필을 화면 전체에 공유한다.
import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser } from "./supabase/client";
import { isSupabaseConfigured } from "./supabase/env";

export interface Profile {
  id: string;
  nickname: string | null;
  avatar_url: string | null;
  onboarded: boolean;
  points: number;
  marketing_opt_in: boolean;
  created_at: string;
}

export interface SessionState {
  status: "loading" | "ready" | "disabled";
  user: { id: string; email: string; provider: string; createdAt: string } | null;
  profile: Profile | null;
}

const KEEP_KEY = "ac-keep-login"; // "0"이면 브라우저를 닫을 때 로그아웃
const ALIVE_KEY = "ac-session-alive";

const LOADING: SessionState = { status: "loading", user: null, profile: null };
let state: SessionState = isSupabaseConfigured ? LOADING : { status: "disabled", user: null, profile: null };
const listeners = new Set<() => void>();
let started = false;

function set(next: SessionState) {
  state = next;
  listeners.forEach((l) => l());
}

async function load(session: Session | null) {
  if (!session) return set({ status: "ready", user: null, profile: null });
  const u = session.user;
  const { data } = await supabaseBrowser().from("profiles").select("id, nickname, avatar_url, onboarded, points, marketing_opt_in, created_at").eq("id", u.id).maybeSingle<Profile>();
  set({
    status: "ready",
    user: { id: u.id, email: u.email ?? "", provider: String(u.app_metadata?.provider ?? "email"), createdAt: u.created_at },
    profile: data ?? null,
  });
}

function start() {
  if (started || !isSupabaseConfigured || typeof window === "undefined") return;
  started = true;
  const supabase = supabaseBrowser();
  supabase.auth.getSession().then(async ({ data }) => {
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

/** 프로필·포인트가 바뀐 뒤 다시 불러온다 */
export async function refreshSession() {
  const { data } = await supabaseBrowser().auth.getSession();
  await load(data.session);
}

/** 활동 후 포인트를 다시 읽고, 실제로 적립된 만큼을 돌려준다 (한도·중복이면 0) */
export async function refreshPoints(): Promise<number> {
  const before = state.profile?.points ?? 0;
  await refreshSession();
  return Math.max(0, (state.profile?.points ?? 0) - before);
}

export function useSession(): SessionState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      start();
      return () => listeners.delete(l);
    },
    () => state,
    () => LOADING,
  );
}
