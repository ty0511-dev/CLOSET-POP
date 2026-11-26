"use client";
import Link from "next/link";

export type Agree = { terms: boolean; privacy: boolean; marketing: boolean };
export const NO_AGREE: Agree = { terms: false, privacy: false, marketing: false };

/** 약관 동의 묶음 — 이메일 가입과 간편 로그인 가입 마무리에서 함께 쓴다 */
export function Consents({ agree, onChange, errors, social }: { agree: Agree; onChange: (a: Agree) => void; errors: { terms?: string; privacy?: string }; social?: boolean }) {
  const all = agree.terms && agree.privacy && agree.marketing;
  const items = [
    ["terms", "[필수] 이용약관 동의", "/terms"],
    ["privacy", "[필수] 개인정보 수집 및 이용 동의", "/privacy"],
    ["marketing", "[선택] 이벤트·새 기능 소식 받기", null],
  ] as const;
  return (
    <fieldset className="rounded-2xl ring-1 ring-line">
      <legend className="sr-only">약관 동의</legend>
      <label className="flex cursor-pointer items-center gap-3 border-b border-line px-5 py-4">
        <input type="checkbox" checked={all} onChange={(e) => onChange({ terms: e.target.checked, privacy: e.target.checked, marketing: e.target.checked })} className="h-5 w-5 accent-black" />
        <span className="text-[15px] font-bold">전체 동의</span>
      </label>
      <div className="space-y-3 px-5 py-4 text-sm">
        {items.map(([k, label, href]) => (
          <div key={k}>
            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" checked={agree[k]} onChange={(e) => onChange({ ...agree, [k]: e.target.checked })} className="h-4 w-4 accent-black" />
                <span className={k === "marketing" ? "text-sub" : ""}>{label}</span>
              </label>
              {href && (
                <Link href={href} target="_blank" className="shrink-0 text-xs text-sub underline underline-offset-2 hover:text-ink">
                  전문 보기
                </Link>
              )}
            </div>
            {k === "privacy" && (
              <p className="ml-7 mt-1 text-xs leading-relaxed text-mute">
                수집 항목: {social ? "간편 로그인 계정 식별값, 이메일(제공 시), 프로필 사진(제공 시), 닉네임" : "이메일, 닉네임, 비밀번호(암호화)"} · 이용 중 등록한 옷 사진과 게시글 · 보유 기간: 회원 탈퇴 시까지
              </p>
            )}
            {k !== "marketing" && errors[k] && <p className="ml-7 mt-1 text-xs font-bold">⚠ {errors[k]}</p>}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
