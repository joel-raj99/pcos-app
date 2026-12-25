"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useId, useState } from "react";

type FieldErrors = {
  email?: string;
  password?: string;
};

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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeNextPath(rawPath: string | null): string | null {
  if (!rawPath) return null;
  if (!rawPath.startsWith("/") || rawPath.startsWith("//")) return null;
  if (rawPath.includes("\\")) return null;
  return rawPath;
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explicitNextPath = sanitizeNextPath(searchParams.get("next"));

  const emailId = useId();
  const passwordId = useId();
  const rememberId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      next.email = "Enter a valid email address.";
    }
    if (!password) {
      next.password = "Enter your password.";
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
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FieldErrors;
        user?: { onboardingCompleted?: boolean };
      };

      if (!response.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        setFormError(data.error || "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      const isCompleted = Boolean(data.user?.onboardingCompleted);
      const destination = isCompleted
        ? explicitNextPath && explicitNextPath !== "/Personalinfo"
          ? explicitNextPath
          : "/Dashboard"
        : "/Personalinfo";

      router.push(destination);
      router.refresh();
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
        {/* Email */}
        <div>
          <label
            htmlFor={emailId}
            className="mb-1.5 block text-[13px] font-medium text-[#54142E]"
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
            className={`h-11 w-full rounded-xl border bg-white px-3.5 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 ${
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor={passwordId}
              className="text-[13px] font-medium text-[#54142E]"
            >
              Password
            </label>
            <Link
              href="/Forget"
              className="zenvyra-link text-[12.5px] font-semibold text-[#BE185D] outline-none transition-colors hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id={passwordId}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearError("password");
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? `${passwordId}-err` : undefined
              }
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
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9D4E6D] outline-none transition hover:bg-[#FCE7F3] hover:text-[#9D174D] focus-visible:ring-2 focus-visible:ring-[#DB2777]"
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          {errors.password && (
            <p
              id={`${passwordId}-err`}
              className="mt-1 text-[12px] font-medium text-[#BE123C]"
            >
              {errors.password}
            </p>
          )}
        </div>

        {/* Remember Me */}
        <label
          htmlFor={rememberId}
          className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-[13px] text-[#6B2741]"
        >
          <span className="relative flex h-[18px] w-[18px] shrink-0 items-center justify-center">
            <input
              id={rememberId}
              name="rememberMe"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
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
          Keep me signed in on this device
        </label>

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
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>
  );
}
