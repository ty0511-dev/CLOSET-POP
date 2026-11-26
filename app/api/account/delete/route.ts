import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";

const BUCKETS = ["closet", "community", "avatars"] as const;

// 회원 탈퇴: 세션 확인 → 본인 재확인(이메일 회원은 비밀번호, 간편 로그인 회원은 '탈퇴' 입력) → 사진 삭제 → 계정 삭제
// auth.users 삭제 시 프로필·옷장·코디·게시글·포인트 등이 함께 삭제된다 (on delete cascade).
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "회원 서버가 연결되지 않았어요." }, { status: 503 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { password, confirm } = (await request.json().catch(() => ({}))) as { password?: string; confirm?: string };
  const isEmailUser = user.app_metadata?.provider === "email";
  if (isEmailUser) {
    if (!password || !user.email) return NextResponse.json({ error: "비밀번호를 입력해 주세요." }, { status: 400 });
    const verifier = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await verifier.auth.signInWithPassword({ email: user.email, password });
    if (error) return NextResponse.json({ error: "비밀번호가 올바르지 않아요." }, { status: 403 });
  } else if (confirm !== "탈퇴") {
    return NextResponse.json({ error: "확인을 위해 '탈퇴'를 입력해 주세요." }, { status: 400 });
  }

  let admin;
  try {
    admin = supabaseAdmin();
  } catch {
    return NextResponse.json({ error: "서버 설정이 완료되지 않아 탈퇴를 처리할 수 없어요." }, { status: 500 });
  }

  for (const bucket of BUCKETS) {
    const { data: files } = await admin.storage.from(bucket).list(user.id, { limit: 1000 });
    if (files?.length) await admin.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "탈퇴를 처리하지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });

  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
