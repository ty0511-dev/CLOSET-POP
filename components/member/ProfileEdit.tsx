"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Banner, Field, SideButton } from "@/components/auth/AuthShell";
import {
  changePassword, checkNicknameAvailable, deleteAccount, removeAvatar, updateProfile, uploadAvatar, validateNickname,
  validatePassword,
} from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { useSession, type Profile } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Avatar } from "./Avatar";

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] p-6 ring-1 ring-line md:p-8">
      <h2 className="text-lg font-bold">{title}</h2>
      {desc && <p className="mt-1 text-sm text-sub">{desc}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

const btn = "inline-flex h-11 items-center justify-center rounded-full px-6 text-sm font-bold transition-colors disabled:opacity-60";

export function ProfileEdit() {
  const session = useSession();
  if (!session.user || !session.profile) return <div className="h-[50vh]" aria-busy="true" />;
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pt-8 md:px-8 md:pt-12">
      <Link href="/mypage" className="inline-flex items-center gap-0.5 text-sm text-sub hover:text-ink">
        <ChevronLeft size={16} /> 마이페이지
      </Link>
      <h1 className="text-[28px] font-bold tracking-tight">회원정보 수정</h1>
      <EditForm profile={session.profile} email={session.user.email} />
      <WithdrawCard />
    </div>
  );
}

type PwErrors = { current?: string; next?: string; confirm?: string; form?: string };

/**
 * 프로필·마케팅·비밀번호를 한 화면에서 고치고, 맨 아래 '저장' 버튼 하나로 저장한다.
 * - 닉네임: 바뀐 경우에만 저장 (중복 확인 필요)
 * - 비밀번호: 칸을 하나라도 채운 경우에만 변경
 * - 프로필 이미지·마케팅 수신은 누르는 즉시 반영된다
 */
function EditForm({ profile, email }: { profile: Profile; email: string }) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [checked, setChecked] = useState<string | null>(profile.nickname);
  const [nickError, setNickError] = useState<string | null>(null);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<PwErrors>({});
  const [busy, setBusy] = useState(false);
  const nickChanged = nickname.trim() !== profile.nickname;
  const nickOk = checked === nickname.trim();
  const setPwField = (k: keyof typeof pw) => (e: React.ChangeEvent<HTMLInputElement>) => setPw((p) => ({ ...p, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const pwTouched = Boolean(pw.current || pw.next || pw.confirm);
    if (!nickChanged && !pwTouched) return toast("변경된 내용이 없어요");

    // 1) 입력값 검사 (하나라도 틀리면 아무것도 저장하지 않는다)
    let nickErr: string | null = null;
    if (nickChanged) nickErr = validateNickname(nickname) ?? (nickOk ? null : "닉네임 중복 확인을 해 주세요.");
    const pwErr: PwErrors = {};
    if (pwTouched) {
      if (!pw.current) pwErr.current = "현재 비밀번호를 입력해 주세요.";
      const invalid = validatePassword(pw.next);
      if (invalid) pwErr.next = invalid;
      if (pw.next !== pw.confirm) pwErr.confirm = "새 비밀번호가 일치하지 않아요.";
    }
    setNickError(nickErr);
    setPwErrors(pwErr);
    if (nickErr || Object.keys(pwErr).length) return;

    // 2) 저장
    setBusy(true);
    const done: string[] = [];
    if (pwTouched) {
      const r = await changePassword(email, pw.current, pw.next);
      if (!r.ok) {
        setBusy(false);
        return setPwErrors(r.error.includes("현재") ? { current: r.error } : { form: r.error });
      }
      setPw({ current: "", next: "", confirm: "" });
      done.push("비밀번호");
    }
    if (nickChanged) {
      const r = await updateProfile({ nickname: nickname.trim() });
      if (!r.ok) {
        setBusy(false);
        if (done.length) toast(`${done.join("·")}는 변경했어요`);
        return setNickError(r.error);
      }
      done.push("닉네임");
    }
    setBusy(false);
    toast(`${done.join("·")}${done[done.length - 1] === "비밀번호" ? "를" : "을"} 저장했어요`);
  };

  return (
    <form noValidate onSubmit={save} className="space-y-6">
      <Card title="프로필" desc="교환마켓과 마이페이지에 표시되는 정보예요.">
        <AvatarRow profile={profile} />
        <div className="mt-6">
          <Field
            label="닉네임" maxLength={12} value={nickname}
            onChange={(e) => { setNickname(e.target.value); setNickError(null); }}
            error={nickError} success={nickOk && nickChanged ? "사용할 수 있는 닉네임이에요." : null}
            action={
              <SideButton
                disabled={!nickChanged}
                onClick={async () => {
                  const invalid = validateNickname(nickname);
                  if (invalid) return setNickError(invalid);
                  const r = await checkNicknameAvailable(nickname);
                  if (!r.ok) return setNickError(r.error);
                  if (!r.value) return setNickError("이미 사용 중인 닉네임이에요.");
                  setChecked(nickname.trim());
                }}
              >
                중복 확인
              </SideButton>
            }
          />
        </div>
      </Card>

      <MarketingCard profile={profile} />

      <Card title="비밀번호 변경" desc="바꾸지 않으려면 비워 두세요.">
        <div className="space-y-4">
          <Field label="현재 비밀번호" type="password" autoComplete="current-password" value={pw.current} onChange={setPwField("current")} error={pwErrors.current} />
          <Field label="새 비밀번호" type="password" autoComplete="new-password" placeholder="영문+숫자 포함 8자 이상" value={pw.next} onChange={setPwField("next")} error={pwErrors.next} />
          <Field label="새 비밀번호 확인" type="password" autoComplete="new-password" value={pw.confirm} onChange={setPwField("confirm")} error={pwErrors.confirm} />
          {pwErrors.form && <Banner tone="error">{pwErrors.form}</Banner>}
        </div>
      </Card>

      <button type="submit" disabled={busy} className={`${btn} h-12 w-full bg-butter text-[15px] hover:bg-butter-deep`}>
        {busy ? "저장 중…" : "저장"}
      </button>
    </form>
  );
}

function AvatarRow({ profile }: { profile: Profile }) {
  const [avatarBusy, setAvatarBusy] = useState(false);
  return (
    <div className="flex items-center gap-5">
      <Avatar url={profile.avatar_url} nickname={profile.nickname} size={80} />
      <div className="flex flex-wrap gap-2">
        <label className={`${btn} cursor-pointer bg-ivory hover:bg-butter-soft ${avatarBusy ? "pointer-events-none opacity-60" : ""}`}>
          {avatarBusy ? "올리는 중…" : "이미지 변경"}
          <input
            type="file" accept="image/png,image/jpeg,image/webp" className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setAvatarBusy(true);
              const r = await uploadAvatar(file);
              setAvatarBusy(false);
              toast(r.ok ? "프로필 이미지를 변경했어요" : r.error, r.ok ? "info" : "error");
            }}
          />
        </label>
        {profile.avatar_url && (
          <button
            type="button" disabled={avatarBusy}
            onClick={async () => {
              setAvatarBusy(true);
              const r = await removeAvatar();
              setAvatarBusy(false);
              toast(r.ok ? "프로필 이미지를 삭제했어요" : r.error, r.ok ? "info" : "error");
            }}
            className={`${btn} bg-white text-sub ring-1 ring-line hover:text-ink`}
          >
            삭제
          </button>
        )}
      </div>
    </div>
  );
}

function MarketingCard({ profile }: { profile: Profile }) {
  const [busy, setBusy] = useState(false);
  return (
    <Card title="마케팅 정보 수신" desc="신규 가챠 오픈과 이벤트 소식을 이메일로 받아요. 언제든 바꿀 수 있어요.">
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-ivory px-5 py-4">
        <div className="text-sm">
          <p className="font-bold">{profile.marketing_opt_in ? "수신 동의함" : "수신 동의 안 함"}</p>
          {profile.marketing_opt_in_at && <p className="mt-0.5 text-xs text-sub">동의 일시 {dateTime(new Date(profile.marketing_opt_in_at).getTime())}</p>}
        </div>
        <button
          type="button" role="switch" aria-checked={profile.marketing_opt_in} aria-label="마케팅 정보 수신" disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await updateProfile({ marketing_opt_in: !profile.marketing_opt_in });
            setBusy(false);
            toast(r.ok ? (profile.marketing_opt_in ? "마케팅 수신을 해제했어요" : "마케팅 수신에 동의했어요") : r.error, r.ok ? "info" : "error");
          }}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${profile.marketing_opt_in ? "bg-butter-deep" : "bg-line"}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${profile.marketing_opt_in ? "left-6" : "left-1"}`} />
        </button>
      </div>
    </Card>
  );
}

function WithdrawCard() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card title="회원 탈퇴">
      {!open ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-sub">탈퇴하면 계정과 모든 활동 기록이 삭제되며 복구할 수 없어요.</p>
          <button type="button" onClick={() => setOpen(true)} className={`${btn} bg-white text-sub ring-1 ring-line hover:text-ink`}>
            탈퇴하기
          </button>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!agreed) return setError("안내 사항을 확인하고 동의해 주세요.");
            if (!password) return setError("비밀번호를 입력해 주세요.");
            setBusy(true);
            const r = await deleteAccount(password);
            setBusy(false);
            if (!r.ok) return setError(r.error);
            toast("탈퇴가 완료되었어요. 그동안 이용해 주셔서 감사해요.");
            router.replace("/");
          }}
        >
          <ul className="space-y-1.5 rounded-2xl bg-ivory p-5 text-sm leading-relaxed">
            <li>· 이메일, 닉네임, 프로필 이미지, 관심 카테고리, 동의 기록이 즉시 삭제돼요.</li>
            <li>· 구매 내역, 가챠 기록, 컬렉션, 교환 게시글과 신청 내역도 모두 삭제돼요.</li>
            <li>· 테스트 결제만 이용되어 실제 거래 기록이 없으므로 별도로 보관하는 정보는 없어요.</li>
            <li>· 같은 이메일로 다시 가입할 수 있지만 이전 기록은 복구되지 않아요.</li>
          </ul>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setError(null); }} className="mt-0.5 h-4.5 w-4.5 accent-[#F5C84C]" />
            위 내용을 확인했으며 탈퇴에 동의해요.
          </label>
          <Field label="비밀번호 확인" type="password" autoComplete="current-password" placeholder="현재 비밀번호" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
          {error && <Banner tone="error">{error}</Banner>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className={`${btn} bg-ivory hover:bg-butter-soft`}>
              취소
            </button>
            <button type="submit" disabled={busy} className={`${btn} bg-ink text-white hover:opacity-90`}>
              {busy ? "처리 중…" : "탈퇴하기"}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}
