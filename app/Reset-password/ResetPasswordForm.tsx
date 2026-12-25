"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useId, useMemo, useState } from "react";

const STRENGTH_META = [
  { label: "", color: "bg-[#F8DCE6]" },
  { label: "Weak", color: "bg-[#F9A8D4]" },
  { label: "Fair", color: "bg-[#F472B6]" },
  { label: "Good", color: "bg-[#EC4899]" },
  { label: "Strong", color: "bg-[#BE185D]" },
];

function scorePassword(value: string) {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score += 1;
  return score;
}

function EyeIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a16.8 16.8 0 0 1-3 3.8" />
        <path d="M6.6 6.7A16.5 16.5 0 0 0 2 12s3.5 6 10 6a9.8 9.8 0 0 0 5.3-1.6" />
        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        <path d="m3 3 18 18" />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const passwordId = useId();
  const confirmId = useId();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const passwordScore = useMemo(() => scorePassword(password), [password]);

  if (!token) {
    return (
      <div className="rounded-2xl border border-[#F5B8C8] bg-[#FFF1F2] p-6 text-center">
        <p className="text-[14.5px] font-semibold text-[#9F1239]">
          Missing or invalid reset token
        </p>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#6B2741]">
          Please open the full reset link from your email or server console, or
          request a new one below.
        </p>
        <Link
          href="/Forget"
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-4 text-[13.5px] font-semibold text-white outline-none transition hover:from-[#BE185D] hover:to-[#BE185D] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2"
        >
          Request new reset link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-3xl border border-[#F3CDDB] bg-white p-7 text-center shadow-[0_18px_45px_-26px_rgba(190,24,93,0.3)]"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE7F3] text-[#DB2777]">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m5 13 4 4L19 7" />
          </svg>
        </div>
        <h2 className="mt-4 text-[21px] font-semibold tracking-[-0.025em] text-[#3B0A1F]">
          Password updated
        </h2>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#6B2741]">
          Your password has been reset successfully. You can now sign in with
          your new password.
        </p>
        <Link
          href="/Login"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-4 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(219,39,119,0.65)] outline-none transition hover:-translate-y-0.5 hover:from-[#BE185D] hover:to-[#BE185D] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const next: { password?: string; confirmPassword?: string } = {};

    if (password.length < 8) {
      next.password = "Use at least 8 characters for your password.";
    } else if (!/\d/.test(password) && !/[^A-Za-z0-9]/.test(password)) {
      next.password = "Add at least one number or symbol.";
    }
    if (confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: { password?: string; confirmPassword?: string };
      };

      if (!response.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setFormError(data.error || "Unable to reset your password.");
        setIsSubmitting(false);
        return;
      }

      setDone(true);
    } catch {
      setFormError("Network error. Please check your connection and try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-[#F5B8C8] bg-[#FFF1F2] px-3.5 py-2.5 text-[13px] font-medium text-[#BE123C]"
        >
          {formError}
        </div>
      )}

      <div>
        <label
          htmlFor={passwordId}
          className="mb-1.5 block text-[13px] font-medium text-[#54142E]"
        >
          New password
        </label>
        <div className="relative">
          <input
            id={passwordId}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
            }}
            className={`h-11 w-full rounded-xl border bg-white pl-3.5 pr-11 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 ${
              errors.password
                ? "border-[#BE123C] bg-[#FFF1F2]"
                : "border-[#F3CDDB] hover:border-[#EAABC3]"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9D4E6D] outline-none transition hover:bg-[#FCE7F3] hover:text-[#9D174D] focus-visible:ring-2 focus-visible:ring-[#DB2777]"
          >
            <EyeIcon visible={showPassword} />
          </button>
        </div>
        <div className="mt-1.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((segment) => (
              <span
                key={segment}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  passwordScore >= segment
                    ? STRENGTH_META[passwordScore].color
                    : "bg-[#F5DCE6]"
                }`}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[11.5px]">
            {errors.password ? (
              <span className="font-medium text-[#BE123C]">{errors.password}</span>
            ) : (
              <span className="text-[#8C4B64]">
                8+ characters with a number or symbol
              </span>
            )}
            {passwordScore > 0 && (
              <span className="shrink-0 font-semibold text-[#9D174D]">
                {STRENGTH_META[passwordScore].label}
              </span>
            )}
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor={confirmId}
          className="mb-1.5 block text-[13px] font-medium text-[#54142E]"
        >
          Confirm new password
        </label>
        <div className="relative">
          <input
            id={confirmId}
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (errors.confirmPassword) {
                setErrors((p) => ({ ...p, confirmPassword: undefined }));
              }
            }}
            className={`h-11 w-full rounded-xl border bg-white pl-3.5 pr-11 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 ${
              errors.confirmPassword
                ? "border-[#BE123C] bg-[#FFF1F2]"
                : "border-[#F3CDDB] hover:border-[#EAABC3]"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((prev) => !prev)}
            aria-label={showConfirm ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9D4E6D] outline-none transition hover:bg-[#FCE7F3] hover:text-[#9D174D] focus-visible:ring-2 focus-visible:ring-[#DB2777]"
          >
            <EyeIcon visible={showConfirm} />
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="mt-1 text-[12px] font-medium text-[#BE123C]">
            {errors.confirmPassword}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D74] via-[#DB2777] to-[#D61F69] px-5 text-[14.5px] font-semibold tracking-[-0.01em] text-white shadow-[0_12px_26px_-10px_rgba(219,39,119,0.62)] outline-none transition duration-200 hover:-translate-y-[1px] hover:from-[#BE185D] hover:via-[#BE185D] hover:to-[#9D174D] active:translate-y-0 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-75"
      >
        {isSubmitting ? "Updating password..." : "Update password"}
      </button>
    </form>
  );
}
