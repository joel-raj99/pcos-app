import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ForgetForm from "./ForgetForm";

export const metadata: Metadata = {
  title: "Forgot password — Zenvyra",
  description:
    "Reset your Zenvyra password securely to regain access to your symptom tracking and AI-assisted health insights.",
};

const TRUST_ITEMS = [
  {
    label: "Encrypted records",
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="11" width="16" height="10" rx="2.5" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    ),
  },
  {
    label: "Private by default",
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3 5 6v6c0 4.5 3 8.2 7 9 4-.8 7-4.5 7-9V6l-7-3Z" />
        <path d="m9.5 12 1.8 1.8 3.5-3.6" />
      </svg>
    ),
  },
  {
    label: "Clear reports",
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h4" />
      </svg>
    ),
  },
];

export default function ForgetPage() {
  return (
    <main className="min-h-dvh w-full bg-[#FFF5F7] text-[#3B0A1F] selection:bg-[#FCE7F3] selection:text-[#831843] lg:h-dvh lg:overflow-hidden">
      <div className="grid min-h-dvh w-full grid-cols-1 lg:h-dvh lg:grid-cols-2">
        {/* Left Column — Editorial Pink Visual (Desktop) */}
        <aside className="relative hidden h-full p-3 lg:flex lg:p-4">
          <div className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[24px] bg-[#E8B2C5] shadow-[0_24px_60px_-28px_rgba(131,24,67,0.35)]">
            <Image
              src="/images/signup-hero.jpg"
              alt="Frosted rose-quartz glass spheres and organic blush waves symbolizing calm preventive health clarity"
              fill={true}
              preload={true}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.025]"
            />

            {/* Soft bottom berry scrim solely for legible editorial text */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#4A0B25]/82 via-[#6B1337]/38 to-transparent"
            />

            {/* Top Brand Row */}
            <div className="relative z-10 flex items-start justify-between gap-4">
              <Link
                href="/"
                className="ml-4 mt-4 inline-flex items-center rounded-xl px-2 py-1 outline-none transition-transform duration-200 hover:scale-[1.02] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7]"
              >
                <Image
                  src="/images/zenvyra-logo.png"
                  alt="Zenvyra AI — AI-powered wellness and health intelligence"
                  width={1500}
                  height={514}
                  preload={true}
                  className="h-11 w-auto object-contain xl:h-13"
                />
              </Link>
              <span className="mr-4 mt-4 rounded-full border border-[#831843]/15 bg-white/45 px-3.5 py-1.5 text-[12px] font-medium tracking-[-0.01em] text-[#54142E] backdrop-blur-sm">
                AI Preventive Care
              </span>
            </div>

            {/* Bottom Editorial Statement */}
            <div className="relative z-10 p-6 xl:p-9">
              <h2 className="max-w-md text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-white xl:text-[36px]">
                Quick recovery, protected access.
              </h2>
              <p className="mt-2.5 max-w-md text-[14px] leading-[1.55] text-[#FFE4EC] xl:text-[15px]">
                Reset your password safely and get back to your symptom tracking
                and preventive health insights in minutes.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/20 pt-4">
                {TRUST_ITEMS.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#FFF0F5] xl:text-[13px]"
                  >
                    <span className="text-[#F9A8D4]">{item.icon}</span>
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Column — Modern Pink-Family Forgot Password Form */}
        <section
          aria-label="Reset your Zenvyra password"
          className="relative flex min-h-dvh flex-col justify-between overflow-x-hidden px-5 py-4 sm:px-10 sm:py-5 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:px-10 lg:py-5 xl:px-16"
        >
          {/* Ambient soft blush radial bloom inside right column */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 -z-0 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(249,168,212,0.28)_0%,rgba(255,245,247,0)_70%)] blur-2xl"
          />

          {/* Top Bar */}
          <header className="relative z-10 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7] lg:hidden"
            >
              <Image
                src="/images/zenvyra-logo.png"
                alt="Zenvyra AI"
                width={1500}
                height={514}
                preload={true}
                className="h-8 w-auto object-contain sm:h-9"
              />
            </Link>
            <p className="text-[13.5px] text-[#6B2741] lg:ml-auto">
              Remembered it?{" "}
              <Link
                href="/Login"
                className="zenvyra-link font-semibold text-[#BE185D] outline-none transition-colors hover:text-[#9D174D] focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7]"
              >
                Sign in
              </Link>
            </p>
          </header>

          {/* Compact Visual Banner (Mobile & Tablet) */}
          <div className="relative z-10 mt-4 overflow-hidden rounded-2xl border border-[#F3CDDB] lg:hidden">
            <div className="relative h-32 w-full sm:h-40">
              <Image
                src="/images/signup-hero.jpg"
                alt="Frosted rose-quartz glass spheres and organic blush waves symbolizing calm preventive health clarity"
                fill={true}
                preload={true}
                sizes="100vw"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#500D28]/78 via-[#831843]/22 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCE7F3]">
                  AI Preventive Care
                </p>
                <p className="mt-0.5 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-white">
                  Quick recovery, protected access.
                </p>
              </div>
            </div>
          </div>

          {/* Centered Form Container */}
          <div className="zenvyra-enter relative z-10 mx-auto my-5 w-full max-w-[420px] lg:my-auto lg:py-2">
            <div className="mb-6">
              <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F3CDDB] bg-[#FCE7F3] text-[#DB2777] shadow-[0_8px_20px_-14px_rgba(219,39,119,0.55)]">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="8.5" cy="14.5" r="4" />
                  <path d="m11.5 11.5 7-7" />
                  <path d="m15.5 7.5 3 3" />
                  <path d="m17.5 5.5 2 2" />
                </svg>
              </span>
              <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.03em] text-[#3B0A1F] sm:text-[32px]">
                Forgot password?
              </h1>
              <p className="mt-1.5 text-[14.5px] leading-[1.5] text-[#6B2741]">
                Enter the email address linked to your Zenvyra account and
                we&apos;ll send you a secure reset link.
              </p>
            </div>

            <ForgetForm />
          </div>

          {/* Quiet Footer Notice */}
          <footer className="relative z-10 mx-auto w-full max-w-[420px] pt-2 text-center text-[11.5px] leading-[1.45] text-[#8C4B64]">
            Zenvyra offers AI-assisted health screening insights and does not
            replace professional medical diagnosis.
          </footer>
        </section>
      </div>
    </main>
  );
}
