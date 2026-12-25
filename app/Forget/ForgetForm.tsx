"use client";

import Link from "next/link";
import { FormEvent, useEffect, useId, useState } from "react";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 30;

export default function ForgetForm() {
  const emailId = useId();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [serverMessage, setServerMessage] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function requestReset(targetEmail: string): Promise<boolean> {
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(data.error || "Unable to send a reset link right now.");
        return false;
      }

      setServerMessage(
        data.message ||
          "If an account exists for that email address, we've prepared a password reset link."
      );
      return true;
    } catch {
      setError("Network error. Please check your connection and try again.");
      return false;
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }

    setError("");
    setResendMessage("");
    setIsSubmitting(true);

    const ok = await requestReset(trimmed);
    setIsSubmitting(false);

    if (ok) {
      setSubmittedEmail(trimmed);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || !submittedEmail) return;
    setResendMessage("");
    const ok = await requestReset(submittedEmail);
    if (ok) {
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setResendMessage("A fresh reset link request has been processed.");
    }
  }

  if (submittedEmail) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-3xl border border-[#F3CDDB] bg-white p-7 text-center shadow-[0_18px_45px_-26px_rgba(190,24,93,0.3)]"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE7F3] text-[#DB2777]">
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m3.5 7 8.5 6 8.5-6" />
          </svg>
        </div>
        <h2 className="mt-4 text-[21px] font-semibold tracking-[-0.025em] text-[#3B0A1F]">
          Check your email
        </h2>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#6B2741]">
          {serverMessage ||
            "If an account exists for that email address, we've prepared a password reset link."}{" "}
          <span className="block pt-1 text-[12.5px] text-[#8C4B64]">
            Requested for{" "}
            <span className="font-semibold text-[#9D174D]">
              {submittedEmail}
            </span>
            . If SMTP isn&apos;t configured yet, check the server console for
            the reset link.
          </span>
        </p>
        {resendMessage && (
          <p className="mt-2 text-[12.5px] font-medium text-[#9D174D]">
            {resendMessage}
          </p>
        )}

        <div className="mt-6 space-y-2.5">
          <Link
            href="/Login"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-4 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(219,39,119,0.65)] outline-none transition duration-200 hover:-translate-y-0.5 hover:from-[#BE185D] hover:to-[#BE185D] active:translate-y-0 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2"
          >
            Back to sign in
          </Link>

          <div className="flex items-center justify-between gap-3 pt-1 text-[13px]">
            <button
              type="button"
              onClick={() => {
                setSubmittedEmail(null);
                setCooldown(0);
              }}
              className="zenvyra-link cursor-pointer font-medium text-[#6B2741] outline-none transition-colors hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777]"
            >
              Use another email
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0}
              className="cursor-pointer font-semibold text-[#BE185D] outline-none transition-colors hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777] disabled:cursor-not-allowed disabled:text-[#BA869B]"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend link"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
            if (error) setError("");
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${emailId}-err` : undefined}
          className={`h-11 w-full rounded-xl border bg-white px-3.5 text-[14.5px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 focus-visible:border-[#DB2777] focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/45 ${
            error
              ? "border-[#BE123C] bg-[#FFF1F2]"
              : "border-[#F3CDDB] hover:border-[#EAABC3]"
          }`}
        />
        {error && (
          <p
            id={`${emailId}-err`}
            className="mt-1.5 text-[12px] font-medium text-[#BE123C]"
          >
            {error}
          </p>
        )}
      </div>

      {/* Primary Submit CTA */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D74] via-[#DB2777] to-[#D61F69] px-5 text-[14.5px] font-semibold tracking-[-0.01em] text-white shadow-[0_12px_26px_-10px_rgba(219,39,119,0.62)] outline-none transition duration-200 hover:-translate-y-[1px] hover:from-[#BE185D] hover:via-[#BE185D] hover:to-[#9D174D] hover:shadow-[0_14px_28px_-10px_rgba(190,24,93,0.68)] active:translate-y-0 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7] disabled:cursor-not-allowed disabled:opacity-75"
      >
        {isSubmitting ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
            Sending reset link...
          </>
        ) : (
          "Send reset link"
        )}
      </button>

      {/* Back to Sign in */}
      <div className="pt-1 text-center">
        <Link
          href="/Login"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#BE185D] outline-none transition-colors hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7]"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span className="zenvyra-link">Back to sign in</span>
        </Link>
      </div>
    </form>
  );
}
