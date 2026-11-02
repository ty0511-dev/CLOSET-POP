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
import { CATEGORY_LABEL } from "@/lib/catalog";
import { dateTime } from "@/lib/format";
import { useSession, type Profile } from "@/lib/session";
import { toast } from "@/lib/toast";
import type { CategoryId } from "@/lib/types";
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
      {/* 프로필이 바뀌면 폼 초기값도 새로 잡히도록 key 지정 */}
      <ProfileCard key={session.profile.updated_at} profile={session.profile} />
      <MarketingCard profile={session.profile} />
      <PasswordCard email={session.user.email} />
      <WithdrawCard />
    </div>
  );
}

function ProfileCard({ profile }: { profile: Profile }) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [checked, setChecked] = useState<string | null>(profile.nickname);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const nickOk = checked === nickname.trim();

  return (
    <Card title="프로필" desc="교환마켓과 마이페이지에 표시되는 정보예요.">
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

      <form
        noValidate
        className="mt-6 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const invalid = validateNickname(nickname);
          if (invalid) return setError(invalid);
          if (!nickOk) return setError("닉네임 중복 확인을 해 주세요.");
          setBusy(true);
          const r = await updateProfile({ nickname: nickname.trim(), interests });
          setBusy(false);
          if (!r.ok) return setError(r.error);
          toast("프로필을 저장했어요");
        }}
      >
        <Field
          label="닉네임" maxLength={12} value={nickname}
          onChange={(e) => { setNickname(e.target.value); setError(null); }}
          error={error} success={nickOk && nickname.trim() !== profile.nickname ? "사용할 수 있는 닉네임이에요." : null}
          action={
            <SideButton
              disabled={nickname.trim() === profile.nickname}
              onClick={async () => {
                const invalid = validateNickname(nickname);
                if (invalid) return setError(invalid);
                const r = await checkNicknameAvailable(nickname);
                if (!r.ok) return setError(r.error);
                if (!r.value) return setError("이미 사용 중인 닉네임이에요.");
                setChecked(nickname.trim());
              }}
            >
              중복 확인
            </SideButton>
          }
        />
        <div>
          <p className="text-sm font-bold">관심 카테고리</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.entries(CATEGORY_LABEL) as [CategoryId, string][]).map(([id, label]) => {
              const on = interests.includes(id);
              return (
                <button
                  key={id} type="button" aria-pressed={on}
                  onClick={() => setInterests((p) => (on ? p.filter((x) => x !== id) : [...p, id]))}
                  className={`h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors ${on ? "bg-butter font-bold" : "bg-ivory hover:bg-butter-soft"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <button type="submit" disabled={busy} className={`${btn} bg-butter hover:bg-butter-deep`}>
          {busy ? "저장 중…" : "프로필 저장"}
        </button>
      </form>
    </Card>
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

function PasswordCard({ email }: { email: string }) {
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  return (
    <Card title="비밀번호 변경">
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const next: typeof errors = {};
          if (!f.current) next.current = "현재 비밀번호를 입력해 주세요.";
          const invalid = validatePassword(f.next);
          if (invalid) next.next = invalid;
          if (f.next !== f.confirm) next.confirm = "새 비밀번호가 일치하지 않아요.";
          setErrors(next);
          if (Object.keys(next).length) return;
          setBusy(true);
          const r = await changePassword(email, f.current, f.next);
          setBusy(false);
          if (!r.ok) return setErrors(r.error.includes("현재") ? { current: r.error } : { form: r.error });
          setF({ current: "", next: "", confirm: "" });
          toast("비밀번호를 변경했어요");
        }}
      >
        <Field label="현재 비밀번호" type="password" autoComplete="current-password" value={f.current} onChange={set("current")} error={errors.current} />
        <Field label="새 비밀번호" type="password" autoComplete="new-password" placeholder="영문+숫자 포함 8자 이상" value={f.next} onChange={set("next")} error={errors.next} />
        <Field label="새 비밀번호 확인" type="password" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} error={errors.confirm} />
        {errors.form && <Banner tone="error">{errors.form}</Banner>}
        <button type="submit" disabled={busy} className={`${btn} bg-butter hover:bg-butter-deep`}>
          {busy ? "변경 중…" : "비밀번호 변경"}
        </button>
      </form>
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
            <li>· 테스트 주문, 뽑기 기록, 컬렉션, 교환 게시글과 신청 내역도 모두 삭제돼요.</li>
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
