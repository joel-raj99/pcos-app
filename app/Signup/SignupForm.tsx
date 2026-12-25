"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useId, useMemo, useState } from "react";

type FieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
};

type LegalModalType = "terms" | "privacy" | null;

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

export default function SignupForm() {
  const router = useRouter();
  const fullNameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const termsId = useId();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  const passwordScore = useMemo(() => scorePassword(password), [password]);

  useEffect(() => {
    if (!legalModal) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setLegalModal(null);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [legalModal]);

  function clearError(field: keyof FieldErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      next.fullName = "Enter your full name (at least 2 characters).";
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = "Enter a valid email address.";
    }
    if (password.length < 8) {
      next.password = "Use at least 8 characters for your password.";
    } else if (!/\d/.test(password) && !/[^A-Za-z0-9]/.test(password)) {
      next.password = "Add at least one number or symbol.";
    }
    if (!confirmPassword) {
      next.confirmPassword = "Confirm your password.";
    } else if (confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
    }
    if (!acceptedTerms) {
      next.terms = "Accept the Terms of Service and Privacy Policy to continue.";
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          confirmPassword,
          acceptedTerms,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!response.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        setFormError(
          data.error || "Unable to create your account right now. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      router.push("/Personalinfo");
      router.refresh();
    } catch {
      setFormError("Network error. Please check your connection and try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-[#F5B8C8] bg-[#FFF1F2] px-3.5 py-2.5 text-[13px] font-medium text-[#BE123C]"
          >
            {formError}
          </div>
        )}
        {/* Email Signup Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {/* Full Name */}
          <div>
            <label
              htmlFor={fullNameId}
              className="mb-1 block text-[13px] font-medium text-[#54142E]"
            >
              Full name
            </label>
            <input
              id={fullNameId}
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                clearError("fullName");
              }}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? `${fullNameId}-err` : undefined}
              className={`h-11 w-full rounded-xl border bg-white px-3.5 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 lg:h-10 ${
                errors.fullName
                  ? "border-[#BE123C] bg-[#FFF1F2]"
                  : "border-[#F3CDDB] hover:border-[#EAABC3]"
              }`}
            />
            {errors.fullName && (
              <p
                id={`${fullNameId}-err`}
                className="mt-1 text-[12px] font-medium text-[#BE123C]"
              >
                {errors.fullName}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor={emailId}
              className="mb-1 block text-[13px] font-medium text-[#54142E]"
            >
              Email address
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@domain.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError("email");
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${emailId}-err` : undefined}
              className={`h-11 w-full rounded-xl border bg-white px-3.5 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 lg:h-10 ${
                errors.email
                  ? "border-[#BE123C] bg-[#FFF1F2]"
                  : "border-[#F3CDDB] hover:border-[#EAABC3]"
              }`}
            />
            {errors.email && (
              <p
                id={`${emailId}-err`}
                className="mt-1 text-[12px] font-medium text-[#BE123C]"
              >
                {errors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor={passwordId}
              className="mb-1 block text-[13px] font-medium text-[#54142E]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearError("password");
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={`${passwordId}-hint`}
                className={`h-11 w-full rounded-xl border bg-white pl-3.5 pr-11 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 lg:h-10 ${
                  errors.password
                    ? "border-[#BE123C] bg-[#FFF1F2]"
                    : "border-[#F3CDDB] hover:border-[#EAABC3]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9D4E6D] outline-none transition hover:bg-[#FCE7F3] hover:text-[#9D174D] focus-visible:ring-2 focus-visible:ring-[#DB2777] lg:h-8 lg:w-8"
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>

            {/* Pink-family Password Strength Indicator */}
            <div id={`${passwordId}-hint`} className="mt-1.5">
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
                  <span className="font-medium text-[#BE123C]">
                    {errors.password}
                  </span>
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

          {/* Confirm Password */}
          <div>
            <label
              htmlFor={confirmId}
              className="mb-1 block text-[13px] font-medium text-[#54142E]"
            >
              Confirm password
            </label>
            <div className="relative">
              <input
                id={confirmId}
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearError("confirmPassword");
                }}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword ? `${confirmId}-err` : undefined
                }
                className={`h-11 w-full rounded-xl border bg-white pl-3.5 pr-11 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 lg:h-10 ${
                  errors.confirmPassword
                    ? "border-[#BE123C] bg-[#FFF1F2]"
                    : "border-[#F3CDDB] hover:border-[#EAABC3]"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                aria-pressed={showConfirm}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9D4E6D] outline-none transition hover:bg-[#FCE7F3] hover:text-[#9D174D] focus-visible:ring-2 focus-visible:ring-[#DB2777] lg:h-8 lg:w-8"
              >
                <EyeIcon visible={showConfirm} />
              </button>
            </div>
            {errors.confirmPassword && (
              <p
                id={`${confirmId}-err`}
                className="mt-1 text-[12px] font-medium text-[#BE123C]"
              >
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* Terms Agreement */}
          <div className="pt-1">
            <label
              htmlFor={termsId}
              className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-[1.45] text-[#6B2741]"
            >
              <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                <input
                  id={termsId}
                  name="terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => {
                    setAcceptedTerms(event.target.checked);
                    clearError("terms");
                  }}
                  aria-invalid={Boolean(errors.terms)}
                  aria-describedby={errors.terms ? `${termsId}-err` : undefined}
                  className="peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-[5px] border border-[#E6ADC3] bg-white outline-none transition duration-150 checked:border-[#DB2777] checked:bg-[#DB2777] hover:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/55"
                />
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute text-white opacity-0 transition-opacity duration-150 peer-checked:opacity-100"
                >
                  <path
                    d="M2.3 6.2 4.8 8.7 9.7 3.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>
                I agree to the{" "}
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    setLegalModal("terms");
                  }}
                  className="cursor-pointer font-semibold text-[#BE185D] underline decoration-[#F472B6] underline-offset-2 outline-none transition hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777]"
                >
                  Terms of Service
                </button>{" "}
                and{" "}
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    setLegalModal("privacy");
                  }}
                  className="cursor-pointer font-semibold text-[#BE185D] underline decoration-[#F472B6] underline-offset-2 outline-none transition hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777]"
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>
            {errors.terms && (
              <p
                id={`${termsId}-err`}
                className="mt-1.5 text-[12.5px] font-medium text-[#BE123C]"
              >
                {errors.terms}
              </p>
            )}
          </div>

          {/* Primary Submit CTA */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D74] via-[#DB2777] to-[#D61F69] px-5 text-[14.5px] font-semibold tracking-[-0.01em] text-white shadow-[0_12px_26px_-10px_rgba(219,39,119,0.62)] outline-none transition duration-200 hover:-translate-y-[1px] hover:from-[#BE185D] hover:via-[#BE185D] hover:to-[#9D174D] hover:shadow-[0_14px_28px_-10px_rgba(190,24,93,0.68)] active:translate-y-0 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7] disabled:cursor-not-allowed disabled:opacity-75"
          >
            {isSubmitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </button>
        </form>
      </div>

      {/* Terms / Privacy Modal Dialog */}
      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B0A1F]/40 p-4 backdrop-blur-[3px]"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#F3CDDB] bg-white p-6 shadow-[0_24px_60px_-20px_rgba(80,13,40,0.4)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="legal-modal-title"
                className="text-[19px] font-semibold tracking-[-0.02em] text-[#3B0A1F]"
              >
                {legalModal === "terms"
                  ? "Terms of Service"
                  : "Privacy Policy"}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close dialog"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#8C4B64] outline-none transition hover:bg-[#FCE7F3] hover:text-[#9D174D] focus-visible:ring-2 focus-visible:ring-[#DB2777]"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="mt-3 text-[14px] leading-[1.6] text-[#6B2741]">
              {legalModal === "terms"
                ? "Zenvyra supplies AI-assisted disease risk screening for informational use only. Always consult a qualified healthcare professional before making medical decisions."
                : "Your health inputs are treated as sensitive personal data. Account records are encrypted in transit and never sold to advertisers. Full policy documents can be linked here before launch."}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[#FCE7F3] px-4 text-[13.5px] font-semibold text-[#9D174D] outline-none transition hover:bg-[#FBCFE8] focus-visible:ring-2 focus-visible:ring-[#DB2777]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
