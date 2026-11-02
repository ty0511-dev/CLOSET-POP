import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";

// 회원 탈퇴: 로그인 세션 확인 → 비밀번호 재확인 → 프로필 이미지 삭제 → 계정 삭제
// auth.users 삭제 시 profiles · consents · orders · draws · collection_items · trade_* 가 함께 삭제된다 (on delete cascade).
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "회원 서버가 연결되지 않았어요." }, { status: 503 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { password } = (await request.json().catch(() => ({}))) as { password?: string };
  if (!password) return NextResponse.json({ error: "비밀번호를 입력해 주세요." }, { status: 400 });

  // 세션을 저장하지 않는 별도 클라이언트로 비밀번호만 확인
  const verifier = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: pwError } = await verifier.auth.signInWithPassword({ email: user.email, password });
  if (pwError) return NextResponse.json({ error: "비밀번호가 올바르지 않아요." }, { status: 403 });

  let admin;
  try {
    admin = supabaseAdmin();
  } catch {
    return NextResponse.json({ error: "서버 설정이 완료되지 않아 탈퇴를 처리할 수 없어요. 운영자에게 문의해 주세요." }, { status: 500 });
  }

  const { data: files } = await admin.storage.from("avatars").list(user.id);
  if (files?.length) await admin.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "탈퇴를 처리하지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });

  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
