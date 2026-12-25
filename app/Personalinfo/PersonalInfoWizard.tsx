"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import LogoutButton from "../Dashboard/LogoutButton";
import { StepIcon } from "./StepIcons";
import {
  calculateAgeFromDob,
  calculateBmi,
  calculateTrackingScores,
  createInitialHealthProfile,
  PCOS_SYMPTOMS,
  STEP_META,
  TRACKING_SYMPTOMS,
  type HealthProfileData,
  type PcosFrequency,
  type PcosSeverity,
  type PcosSymptomKey,
  type TrackingSymptomKey,
  type YesNo,
} from "./types";

const INPUT_CLASS =
  "h-11 w-full rounded-2xl border border-[#F2CFD9] bg-[#FFF9FB] px-3.5 text-[14px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 hover:border-[#EAABC3] focus-visible:border-[#DB2777] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/35";

const SELECT_CLASS =
  "h-11 w-full rounded-2xl border border-[#F2CFD9] bg-[#FFF9FB] px-3.5 text-[14px] text-[#3B0A1F] outline-none transition duration-200 hover:border-[#EAABC3] focus-visible:border-[#DB2777] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/35";

const TEXTAREA_CLASS =
  "w-full rounded-2xl border border-[#F2CFD9] bg-[#FFF9FB] px-4 py-3 text-[14px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition duration-200 hover:border-[#EAABC3] focus-visible:border-[#DB2777] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/35";

const LABEL_CLASS = "mb-1.5 block text-[12.5px] font-semibold tracking-[-0.005em] text-[#5C1A36]";

const BENTO_CARD =
  "rounded-[24px] border border-[#F3D2DF] bg-white p-5 shadow-[0_14px_40px_-28px_rgba(131,24,67,0.28)] sm:p-6";

const DURATION_CHIPS = ["< 3 mo", "3–6 mo", "6–12 mo", "1–2 yrs", "2+ yrs"];

const STRESS_SWATCHES = [
  "bg-[#FCE7F3] text-[#831843]",
  "bg-[#FBCFE8] text-[#831843]",
  "bg-[#F9BBD9] text-[#7A143D]",
  "bg-[#F9A8D4] text-[#6B1035]",
  "bg-[#F48BBD] text-white",
  "bg-[#F472B6] text-white",
  "bg-[#EC4899] text-white",
  "bg-[#E11D74] text-white",
  "bg-[#BE185D] text-white",
  "bg-[#9D174D] text-white",
];

function SegmentedPills<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
}: {
  options: readonly T[];
  value: string;
  onChange: (next: T) => void;
  ariaLabel: string;
  fullWidth?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap gap-1 rounded-2xl border border-[#F4D6E2] bg-[#FFF1F5] p-1 ${
        fullWidth ? "w-full" : ""
      }`}
    >
      {options.map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option)}
            className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-xl px-3.5 text-[13px] font-semibold outline-none transition duration-150 focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
              fullWidth ? "flex-1" : ""
            } ${
              active
                ? "bg-gradient-to-r from-[#E11D74] to-[#DB2777] text-white shadow-[0_6px_14px_-6px_rgba(219,39,119,0.75)]"
                : "text-[#6B2741] hover:bg-white/75 hover:text-[#3B0A1F]"
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

function UnitInput({
  id,
  value,
  onChange,
  unit,
  placeholder,
  type = "number",
  min,
  max,
  step,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  unit: string;
  placeholder?: string;
  type?: string;
  min?: number;
  max?: number;
  step?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type={type}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${INPUT_CLASS} pr-14`}
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#FCE7F3] px-2 py-0.5 text-[11px] font-semibold text-[#9D174D]">
        {unit}
      </span>
    </div>
  );
}

function SectionHeading({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#3B0A1F]">
        {title}
      </h2>
      {hint && <p className="mt-0.5 text-[12.5px] text-[#8C4B64]">{hint}</p>}
    </div>
  );
}

function ProgressRing({
  percent,
  size = 56,
  stroke = 5,
  label,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const gradientId = useId();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="100%" stopColor="#DB2777" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F8DCE6"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold text-[#3B0A1F]">
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}

interface StoredPayload {
  step: number;
  profile: HealthProfileData;
  completed?: boolean;
}

export default function PersonalInfoWizard({
  user,
}: {
  user: { id: string; fullName: string; email: string; role: "user" | "admin" };
}) {
  const router = useRouter();
  const storageKey = `zenvyra_health_profile_${user.id}`;

  const [step, setStep] = useState(0);
  const [data, setData] = useState<HealthProfileData>(() =>
    createInitialHealthProfile({ fullName: user.fullName, email: user.email })
  );
  const [hydrated, setHydrated] = useState(false);
  const [stepError, setStepError] = useState("");
  const [savedAtLabel, setSavedAtLabel] = useState("");
  const [savingFinal, setSavingFinal] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [scaleTouched, setScaleTouched] = useState<
    Partial<Record<TrackingSymptomKey, boolean>>
  >({});

  // Hydrate saved localStorage draft asynchronously to avoid SSR mismatch & React 19 lint issues.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredPayload>;
          if (parsed.profile) {
            const base = createInitialHealthProfile({
              fullName: user.fullName,
              email: user.email,
            });
            setData({
              ...base,
              ...parsed.profile,
              personal: { ...base.personal, ...parsed.profile.personal },
              menstrual: { ...base.menstrual, ...parsed.profile.menstrual },
              pcos: { ...base.pcos, ...parsed.profile.pcos },
              body: { ...base.body, ...parsed.profile.body },
              nutrition: { ...base.nutrition, ...parsed.profile.nutrition },
              mentalSleep: { ...base.mentalSleep, ...parsed.profile.mentalSleep },
              medication: { ...base.medication, ...parsed.profile.medication },
              fertility: { ...base.fertility, ...parsed.profile.fertility },
              symptomScale: {
                ...base.symptomScale,
                ...parsed.profile.symptomScale,
              },
            });
            if (
              typeof parsed.step === "number" &&
              parsed.step >= 0 &&
              parsed.step < STEP_META.length
            ) {
              setStep(parsed.step);
            }
            if (parsed.completed) setCompleted(true);
            if (parsed.profile.updatedAt) {
              setSavedAtLabel(
                new Date(parsed.profile.updatedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              );
            }
          }
        }
      } catch {
        // Ignore corrupt localStorage payloads cleanly.
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [storageKey, user.fullName, user.email]);

  // Debounced auto-save to localStorage.
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        const nowIso = new Date().toISOString();
        const payload: StoredPayload = {
          step,
          completed,
          profile: { ...data, updatedAt: nowIso },
        };
        window.localStorage.setItem(storageKey, JSON.stringify(payload));
        setSavedAtLabel(
          new Date(nowIso).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
      } catch {
        // Ignore storage quota errors gracefully.
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [data, step, completed, hydrated, storageKey]);

  const bmiInfo = useMemo(
    () =>
      calculateBmi(
        data.body.currentWeight || data.personal.weight,
        data.body.height || data.personal.height
      ),
    [data.body.currentWeight, data.personal.weight, data.body.height, data.personal.height]
  );

  const bmiMarkerPercent = useMemo(() => {
    const val = Number.parseFloat(bmiInfo.value);
    if (!Number.isFinite(val)) return null;
    // Map BMI 14..38 -> 0%..100%
    return Math.max(2, Math.min(98, ((val - 14) / 24) * 100));
  }, [bmiInfo.value]);

  const computedScores = useMemo(() => calculateTrackingScores(data), [data]);

  const activePcosCount = useMemo(
    () => PCOS_SYMPTOMS.filter((s) => data.pcos[s.key].present === "Yes").length,
    [data.pcos]
  );

  const totalTrackingScore = useMemo(
    () =>
      TRACKING_SYMPTOMS.reduce((sum, s) => sum + (data.symptomScale[s.key] ?? 0), 0),
    [data.symptomScale]
  );

  const waistHipRatio = useMemo(() => {
    const w = Number.parseFloat(data.body.waistCm);
    const h = Number.parseFloat(data.body.hipCm);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return "";
    return (w / h).toFixed(2);
  }, [data.body.waistCm, data.body.hipCm]);

  const initials = useMemo(() => {
    const name = (data.personal.fullName || user.fullName || "Z").trim();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [data.personal.fullName, user.fullName]);

  function updatePersonal<K extends keyof HealthProfileData["personal"]>(
    key: K,
    value: string
  ) {
    setData((prev) => {
      const nextPersonal = { ...prev.personal, [key]: value };
      const nextBody = { ...prev.body };

      if (key === "dateOfBirth") {
        const autoAge = calculateAgeFromDob(value);
        if (autoAge) nextPersonal.age = autoAge;
      }
      if (key === "height" && !prev.body.height) nextBody.height = value;
      if (key === "weight" && !prev.body.currentWeight) {
        nextBody.currentWeight = value;
      }

      const bmi = calculateBmi(
        nextBody.currentWeight || nextPersonal.weight,
        nextBody.height || nextPersonal.height
      );
      nextBody.bmi = bmi.value;
      return { ...prev, personal: nextPersonal, body: nextBody };
    });
  }

  function updateBody<K extends keyof HealthProfileData["body"]>(
    key: K,
    value: string
  ) {
    setData((prev) => {
      const nextBody = { ...prev.body, [key]: value };
      const bmi = calculateBmi(
        nextBody.currentWeight || prev.personal.weight,
        nextBody.height || prev.personal.height
      );
      nextBody.bmi = bmi.value;
      return { ...prev, body: nextBody };
    });
  }

  function updatePcos(
    symptomKey: PcosSymptomKey,
    patch: Partial<{
      present: YesNo;
      severity: PcosSeverity;
      frequency: PcosFrequency;
      duration: string;
    }>
  ) {
    setData((prev) => ({
      ...prev,
      pcos: {
        ...prev.pcos,
        [symptomKey]: {
          ...prev.pcos[symptomKey],
          ...patch,
          ...(patch.present === "No"
            ? { severity: "", frequency: "", duration: "" }
            : {}),
        },
      },
    }));
  }

  function applyComputedScoresToUntouched(forceAll = false) {
    const calculated = calculateTrackingScores(data);
    setData((prev) => {
      const nextScale = { ...prev.symptomScale };
      for (const item of TRACKING_SYMPTOMS) {
        if (forceAll || !scaleTouched[item.key]) {
          nextScale[item.key] = calculated[item.key];
        }
      }
      return { ...prev, symptomScale: nextScale };
    });
    if (forceAll) setScaleTouched({});
  }

  function validateCurrentStep(): string {
    if (step === 0) {
      if (data.personal.fullName.trim().length < 2) {
        return "Please enter your full name to continue.";
      }
      if (
        !data.personal.email.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.personal.email.trim())
      ) {
        return "Please enter a valid email address.";
      }
    }
    return "";
  }

  function goToStep(targetIndex: number) {
    setStepError("");
    if (targetIndex === 8) applyComputedScoresToUntouched(false);
    setStep(targetIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleNext() {
    const errorMsg = validateCurrentStep();
    if (errorMsg) {
      setStepError(errorMsg);
      return;
    }
    setStepError("");

    if (step < STEP_META.length - 1) {
      const nextStep = step + 1;
      if (nextStep === 3) {
        setData((prev) => {
          const currentWeight = prev.body.currentWeight || prev.personal.weight;
          const height = prev.body.height || prev.personal.height;
          const bmi = calculateBmi(currentWeight, height);
          return {
            ...prev,
            body: { ...prev.body, currentWeight, height, bmi: bmi.value },
          };
        });
      }
      if (nextStep === 8) applyComputedScoresToUntouched(false);
      setStep(nextStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const finalBmi = calculateBmi(
        data.body.currentWeight || data.personal.weight,
        data.body.height || data.personal.height
      );
      const finalProfile: HealthProfileData = {
        ...data,
        body: { ...data.body, bmi: finalBmi.value },
        updatedAt: new Date().toISOString(),
      };
      setData(finalProfile);
      setSavingFinal(true);

      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            step,
            completed: true,
            profile: finalProfile,
          } satisfies StoredPayload)
        );
      } catch {
        // Ignore quota errors.
      }

      try {
        const res = await fetch("/api/auth/complete-onboarding", {
          method: "POST",
        });
        if (!res.ok) {
          setSavingFinal(false);
          setStepError(
            "Saved locally, but could not update your account status. Please try again."
          );
          return;
        }
      } catch {
        setSavingFinal(false);
        setStepError(
          "Saved locally, but network failed while finishing setup. Please try again."
        );
        return;
      }

      setCompleted(true);
      router.push("/Dashboard");
      router.refresh();
    }
  }

  function handleBack() {
    setStepError("");
    if (step > 0) {
      setStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const progressPercent = Math.round(((step + 1) / STEP_META.length) * 100);
  const currentMeta = STEP_META[step];

  return (
    <div className="min-h-dvh w-full bg-[#FFF7FA] text-[#3B0A1F] selection:bg-[#FCE7F3] selection:text-[#831843] lg:grid lg:grid-cols-[316px_1fr]">
      {/* Desktop Left Sidebar — Vertical Health Studio Rail */}
      <aside className="relative hidden border-r border-[#F3D2DF] bg-gradient-to-b from-[#FFF1F5] via-[#FFF4F8] to-[#FCEBF2] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:p-6">
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {/* Brand Row */}
          <div className="flex items-center justify-between gap-2">
            <Link href="/Dashboard" className="inline-flex items-center">
              <Image
                src="/images/zenvyra-logo.png"
                alt="Zenvyra AI"
                width={1500}
                height={514}
                preload={true}
                className="h-9 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Live Progress Summary Card */}
          <div className="mt-5 flex items-center gap-3.5 rounded-2xl border border-[#F3D2DF] bg-white/85 p-3.5 shadow-[0_10px_28px_-20px_rgba(190,24,93,0.35)] backdrop-blur-sm">
            <ProgressRing percent={progressPercent} size={52} stroke={5} />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#BE185D]">
                First-time setup
              </p>
              <p className="truncate text-[14.5px] font-semibold text-[#3B0A1F]">
                Step {step + 1} of {STEP_META.length}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#8C4B64]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DB2777]" />
                {savedAtLabel ? `Saved ${savedAtLabel}` : "Auto-saving locally"}
              </p>
            </div>
          </div>

          {/* Vertical Timeline Navigation */}
          <nav aria-label="Health assessment steps" className="mt-5 space-y-1">
            {STEP_META.map((item, idx) => {
              const isActive = idx === step;
              const isDone = idx < step;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left outline-none transition duration-150 focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
                    isActive
                      ? "bg-white text-[#3B0A1F] shadow-[0_10px_24px_-16px_rgba(190,24,93,0.45)] ring-1 ring-[#F0BDD1]"
                      : "text-[#7A3B55] hover:bg-white/60 hover:text-[#3B0A1F]"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                      isActive
                        ? "bg-gradient-to-br from-[#EC4899] to-[#DB2777] text-white shadow-[0_6px_14px_-6px_rgba(219,39,119,0.8)]"
                        : isDone
                        ? "bg-[#FCE7F3] text-[#BE185D]"
                        : "bg-white/70 text-[#B06C88] group-hover:bg-[#FCE7F3]/70 group-hover:text-[#BE185D]"
                    }`}
                  >
                    {isDone ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m5 13 4 4L19 7" />
                      </svg>
                    ) : (
                      <StepIcon stepId={item.id} className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold leading-tight">
                      {item.short}
                    </span>
                    <span className="block truncate text-[11px] text-[#9A5974]">
                      {isActive
                        ? "In progress"
                        : isDone
                        ? "Completed"
                        : `Stage ${idx + 1}`}
                    </span>
                  </span>
                  {isActive && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#DB2777]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Live Health Snapshot */}
        <div className="mt-4 space-y-3 border-t border-[#F0C8D8] pt-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#F3D2DF] bg-white/80 px-2.5 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9A5974]">
                BMI
              </p>
              <p className="mt-0.5 text-[14px] font-bold text-[#3B0A1F]">
                {bmiInfo.value || "—"}
              </p>
            </div>
            <div className="rounded-xl border border-[#F3D2DF] bg-white/80 px-2.5 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9A5974]">
                PCOS
              </p>
              <p className="mt-0.5 text-[14px] font-bold text-[#BE185D]">
                {activePcosCount}/12
              </p>
            </div>
            <div className="rounded-xl border border-[#F3D2DF] bg-white/80 px-2.5 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9A5974]">
                Score
              </p>
              <p className="mt-0.5 text-[14px] font-bold text-[#3B0A1F]">
                {totalTrackingScore}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[12px] font-medium text-[#7A3B55]">
              {user.email}
            </span>
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative flex min-h-dvh flex-col">
        {/* Soft ambient blush glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-0 top-0 -z-0 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(249,168,212,0.26)_0%,rgba(255,247,250,0)_72%)] blur-3xl"
        />

        {/* Mobile / Tablet Sticky Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[#F3D2DF] bg-white/85 backdrop-blur-xl lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Image
              src="/images/zenvyra-logo.png"
              alt="Zenvyra AI"
              width={1500}
              height={514}
              preload={true}
              className="h-8 w-auto object-contain"
            />
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#FCE7F3] px-2.5 py-1 text-[11.5px] font-bold text-[#9D174D]">
                {step + 1} / {STEP_META.length}
              </span>
              <LogoutButton />
            </div>
          </div>
          <div className="h-1 w-full bg-[#F8DCE6]">
            <div
              className="h-full bg-gradient-to-r from-[#F472B6] via-[#EC4899] to-[#DB2777] transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto px-4 py-2">
            {STEP_META.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goToStep(idx)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                  idx === step
                    ? "bg-[#DB2777] text-white"
                    : idx < step
                    ? "bg-[#FCE7F3] text-[#9D174D]"
                    : "bg-[#FFF5F7] text-[#8C4B64]"
                }`}
              >
                <span>{idx < step ? "✓" : idx + 1}</span>
                {item.short}
              </button>
            ))}
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="relative z-10 mx-auto flex w-full max-w-[880px] flex-1 flex-col px-4 py-6 sm:px-8 lg:px-12 lg:py-9">
          {/* Desktop Breadcrumb */}
          <div className="mb-5 hidden items-center justify-between lg:flex">
            <p className="text-[12.5px] font-medium text-[#8C4B64]">
              Health profile{" "}
              <span className="mx-1.5 text-[#DFA8BE]">/</span>
              <span className="font-semibold text-[#9D174D]">
                {currentMeta.short}
              </span>
            </p>
            <div className="flex items-center gap-2 rounded-full border border-[#F3D2DF] bg-white px-3 py-1 text-[12px] font-medium text-[#7A3B55] shadow-[0_4px_14px_-10px_rgba(190,24,93,0.28)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
              {savedAtLabel ? `Saved locally · ${savedAtLabel}` : "Stored privately on device"}
            </div>
          </div>

          {/* Step Hero Heading */}
          <div className="zenvyra-enter mb-6 flex items-start gap-4">
            <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F472B6] via-[#EC4899] to-[#DB2777] text-white shadow-[0_14px_26px_-12px_rgba(219,39,119,0.72)]">
              <StepIcon stepId={currentMeta.id} className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#BE185D]">
                Stage {step + 1} of {STEP_META.length}
              </p>
              <h1 className="mt-0.5 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#3B0A1F] sm:text-[32px]">
                {currentMeta.title}
              </h1>
              <p className="mt-1 max-w-2xl text-[14.5px] leading-[1.55] text-[#6B2741]">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {stepError && (
            <div
              role="alert"
              className="mb-5 flex items-center gap-2.5 rounded-2xl border border-[#F5B8C8] bg-[#FFF1F2] px-4 py-3 text-[13.5px] font-medium text-[#BE123C]"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#BE123C]" />
              {stepError}
            </div>
          )}

          {/* STEP CONTENT */}
          <div key={step} className="zenvyra-enter flex-1 space-y-5 pb-6">
            {/* STEP 1 — Personal Information */}
            {step === 0 && (
              <>
                <div className={BENTO_CARD}>
                  <div className="mb-5 flex items-center gap-4 border-b border-[#F7DCE7] pb-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FCE7F3] to-[#F9A8D4]/70 text-[16px] font-bold text-[#9D174D]">
                      {initials}
                    </div>
                    <div>
                      <h2 className="text-[15.5px] font-semibold text-[#3B0A1F]">
                        Identity & contact details
                      </h2>
                      <p className="text-[12.5px] text-[#8C4B64]">
                        Prefilled from your Zenvyra account — update anything needed.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pi-fullName" className={LABEL_CLASS}>
                        Full name <span className="text-[#BE123C]">*</span>
                      </label>
                      <input
                        id="pi-fullName"
                        type="text"
                        value={data.personal.fullName}
                        onChange={(e) => updatePersonal("fullName", e.target.value)}
                        placeholder="Enter your full name"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-email" className={LABEL_CLASS}>
                        Email <span className="text-[#BE123C]">*</span>
                      </label>
                      <input
                        id="pi-email"
                        type="email"
                        value={data.personal.email}
                        onChange={(e) => updatePersonal("email", e.target.value)}
                        placeholder="you@domain.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-mobile" className={LABEL_CLASS}>
                        Mobile number
                      </label>
                      <input
                        id="pi-mobile"
                        type="tel"
                        value={data.personal.mobileNumber}
                        onChange={(e) => updatePersonal("mobileNumber", e.target.value)}
                        placeholder="Enter mobile number"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-city" className={LABEL_CLASS}>
                        City
                      </label>
                      <input
                        id="pi-city"
                        type="text"
                        value={data.personal.city}
                        onChange={(e) => updatePersonal("city", e.target.value)}
                        placeholder="Enter your city"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                <div className={BENTO_CARD}>
                  <SectionHeading
                    title="Baseline profile & background"
                    hint="Date of birth automatically calculates your age."
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pi-dob" className={LABEL_CLASS}>
                        Date of birth
                      </label>
                      <input
                        id="pi-dob"
                        type="date"
                        value={data.personal.dateOfBirth}
                        onChange={(e) => updatePersonal("dateOfBirth", e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-age" className={LABEL_CLASS}>
                        Age
                      </label>
                      <UnitInput
                        id="pi-age"
                        value={data.personal.age}
                        onChange={(v) => updatePersonal("age", v)}
                        unit="yrs"
                        min={1}
                        max={120}
                        placeholder="Auto-calculated"
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-height" className={LABEL_CLASS}>
                        Height
                      </label>
                      <UnitInput
                        id="pi-height"
                        value={data.personal.height}
                        onChange={(v) => updatePersonal("height", v)}
                        unit="cm"
                        min={50}
                        max={250}
                        placeholder="e.g. 162"
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-weight" className={LABEL_CLASS}>
                        Weight
                      </label>
                      <UnitInput
                        id="pi-weight"
                        value={data.personal.weight}
                        onChange={(v) => updatePersonal("weight", v)}
                        unit="kg"
                        min={20}
                        max={300}
                        step="0.1"
                        placeholder="e.g. 58"
                      />
                    </div>
                    <div>
                      <label htmlFor="pi-language" className={LABEL_CLASS}>
                        Preferred language
                      </label>
                      <select
                        id="pi-language"
                        value={data.personal.preferredLanguage}
                        onChange={(e) =>
                          updatePersonal("preferredLanguage", e.target.value)
                        }
                        className={SELECT_CLASS}
                      >
                        <option value="English">English</option>
                        <option value="Tamil">Tamil</option>
                        <option value="Hindi">Hindi</option>
                        <option value="Telugu">Telugu</option>
                        <option value="Malayalam">Malayalam</option>
                        <option value="Kannada">Kannada</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="pi-marital" className={LABEL_CLASS}>
                        Marital status
                      </label>
                      <select
                        id="pi-marital"
                        value={data.personal.maritalStatus}
                        onChange={(e) =>
                          updatePersonal("maritalStatus", e.target.value)
                        }
                        className={SELECT_CLASS}
                      >
                        <option value="">Select status</option>
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="In a relationship">In a relationship</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="pi-occupation" className={LABEL_CLASS}>
                        Occupation
                      </label>
                      <input
                        id="pi-occupation"
                        type="text"
                        value={data.personal.occupation}
                        onChange={(e) => updatePersonal("occupation", e.target.value)}
                        placeholder="e.g. Software Engineer, Student, Designer"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STEP 2 — Menstrual Symptoms */}
            {step === 1 && (
              <>
                <div className={BENTO_CARD}>
                  <SectionHeading
                    title="Cycle rhythm & timing"
                    hint="Share approximate averages if your dates vary month to month."
                  />
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <p className={LABEL_CLASS}>Are your periods regular?</p>
                      <SegmentedPills
                        ariaLabel="Are your periods regular"
                        options={["Yes", "No", "Sometimes"] as const}
                        value={data.menstrual.periodsRegular}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            menstrual: { ...p.menstrual, periodsRegular: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Do you miss periods?</p>
                      <SegmentedPills
                        ariaLabel="Do you miss periods"
                        options={["Never", "Sometimes", "Frequently"] as const}
                        value={data.menstrual.missPeriods}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            menstrual: { ...p.menstrual, missPeriods: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div>
                      <label htmlFor="m-cycle" className={LABEL_CLASS}>
                        Average cycle length
                      </label>
                      <UnitInput
                        id="m-cycle"
                        value={data.menstrual.cycleLengthDays}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            menstrual: { ...p.menstrual, cycleLengthDays: v },
                          }))
                        }
                        unit="days"
                        min={10}
                        max={120}
                        placeholder="e.g. 28"
                      />
                    </div>
                    <div>
                      <label htmlFor="m-duration" className={LABEL_CLASS}>
                        Period duration
                      </label>
                      <UnitInput
                        id="m-duration"
                        value={data.menstrual.periodDurationDays}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            menstrual: { ...p.menstrual, periodDurationDays: v },
                          }))
                        }
                        unit="days"
                        min={1}
                        max={21}
                        placeholder="e.g. 5"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="m-last" className={LABEL_CLASS}>
                        When was your last period?
                      </label>
                      <input
                        id="m-last"
                        type="date"
                        value={data.menstrual.lastPeriodDate}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            menstrual: {
                              ...p.menstrual,
                              lastPeriodDate: e.target.value,
                            },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                <div className={BENTO_CARD}>
                  <SectionHeading title="Flow & discomfort" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {[
                      { key: "heavyBleeding", label: "Heavy bleeding", hint: "Frequent soaking or clots" },
                      { key: "painfulPeriods", label: "Painful periods", hint: "Strong cramps or pelvic ache" },
                      { key: "spotting", label: "Spotting", hint: "Light bleeding between cycles" },
                    ].map((q) => (
                      <div
                        key={q.key}
                        className="rounded-2xl border border-[#F3D2DF] bg-[#FFF9FB] p-4"
                      >
                        <p className="text-[14px] font-semibold text-[#3B0A1F]">
                          {q.label}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#8C4B64]">
                          {q.hint}
                        </p>
                        <div className="mt-3">
                          <SegmentedPills
                            ariaLabel={q.label}
                            options={["Yes", "No"] as const}
                            value={
                              data.menstrual[
                                q.key as keyof HealthProfileData["menstrual"]
                              ]
                            }
                            onChange={(v) =>
                              setData((p) => ({
                                ...p,
                                menstrual: { ...p.menstrual, [q.key]: v },
                              }))
                            }
                            fullWidth
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* STEP 3 — Common PCOS Symptoms (Modern 2-Col Bento Grid) */}
            {step === 2 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F0BDD1] bg-gradient-to-r from-[#FFF0F6] to-[#FCE7F3] px-5 py-3.5">
                  <p className="text-[13.5px] text-[#5C1A36]">
                    Tap <strong>Yes</strong> on any symptom you experience to add severity, frequency, and duration.
                  </p>
                  <span className="rounded-full bg-white px-3.5 py-1 text-[12.5px] font-bold text-[#BE185D] shadow-[0_4px_12px_-6px_rgba(190,24,93,0.3)]">
                    {activePcosCount} / {PCOS_SYMPTOMS.length} selected
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {PCOS_SYMPTOMS.map((symptom) => {
                    const entry = data.pcos[symptom.key];
                    const isYes = entry.present === "Yes";
                    return (
                      <div
                        key={symptom.key}
                        className={`rounded-[22px] border p-4 transition duration-200 ${
                          isYes
                            ? "border-[#E99BC0] bg-gradient-to-b from-white to-[#FFF4F8] shadow-[0_14px_30px_-22px_rgba(219,39,119,0.55)] md:col-span-2"
                            : "border-[#F3D2DF] bg-white hover:border-[#EAABC3]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full transition ${
                                isYes
                                  ? "bg-[#DB2777]"
                                  : entry.present === "No"
                                  ? "bg-[#D9A7BB]"
                                  : "bg-[#F3D2DF]"
                              }`}
                            />
                            <span className="text-[14px] font-semibold text-[#3B0A1F]">
                              {symptom.label}
                            </span>
                          </div>
                          <div className="inline-flex shrink-0 gap-1 rounded-xl border border-[#F3D2DF] bg-[#FFF5F7] p-0.5">
                            {(["Yes", "No"] as const).map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  updatePcos(symptom.key, { present: opt })
                                }
                                aria-pressed={entry.present === opt}
                                className={`h-8 min-w-[52px] cursor-pointer rounded-lg px-2.5 text-[12.5px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
                                  entry.present === opt
                                    ? opt === "Yes"
                                      ? "bg-gradient-to-r from-[#E11D74] to-[#DB2777] text-white shadow-sm"
                                      : "bg-white text-[#7A3B55] shadow-sm"
                                    : "text-[#8C4B64] hover:text-[#3B0A1F]"
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>

                        {isYes && (
                          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#F4D2DF] pt-4 sm:grid-cols-3">
                            <div>
                              <p className={LABEL_CLASS}>Severity</p>
                              <SegmentedPills
                                ariaLabel={`${symptom.label} severity`}
                                options={["Mild", "Moderate", "Severe"] as const}
                                value={entry.severity}
                                onChange={(v) =>
                                  updatePcos(symptom.key, { severity: v })
                                }
                                fullWidth
                              />
                            </div>
                            <div>
                              <p className={LABEL_CLASS}>Frequency</p>
                              <SegmentedPills
                                ariaLabel={`${symptom.label} frequency`}
                                options={["Rarely", "Sometimes", "Frequently"] as const}
                                value={entry.frequency}
                                onChange={(v) =>
                                  updatePcos(symptom.key, { frequency: v })
                                }
                                fullWidth
                              />
                            </div>
                            <div>
                              <label className={LABEL_CLASS}>Duration</label>
                              <input
                                type="text"
                                value={entry.duration}
                                onChange={(e) =>
                                  updatePcos(symptom.key, {
                                    duration: e.target.value,
                                  })
                                }
                                placeholder="e.g. 6 months"
                                className={INPUT_CLASS}
                              />
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {DURATION_CHIPS.map((chip) => (
                                  <button
                                    key={chip}
                                    type="button"
                                    onClick={() =>
                                      updatePcos(symptom.key, { duration: chip })
                                    }
                                    className={`cursor-pointer rounded-full px-2 py-0.5 text-[10.5px] font-semibold transition ${
                                      entry.duration === chip
                                        ? "bg-[#DB2777] text-white"
                                        : "bg-[#FCE7F3] text-[#9D174D] hover:bg-[#FBCFE8]"
                                    }`}
                                  >
                                    {chip}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* STEP 4 — Body & Activity Metrics */}
            {step === 3 && (
              <>
                {/* Visual Pink-Spectrum BMI Gauge Card */}
                <div className="overflow-hidden rounded-[26px] border border-[#F0BDD1] bg-gradient-to-br from-[#FFF0F6] via-white to-[#FCE7F3] p-6 shadow-[0_18px_42px_-28px_rgba(219,39,119,0.45)]">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#BE185D]">
                        Body Mass Index (auto-calculated)
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                        <span className="text-[42px] font-bold leading-none tracking-[-0.04em] text-[#3B0A1F]">
                          {bmiInfo.value || "—"}
                        </span>
                        {bmiInfo.category && (
                          <span className="rounded-full bg-white px-3.5 py-1 text-[12.5px] font-bold text-[#BE185D] shadow-[0_6px_16px_-8px_rgba(190,24,93,0.4)]">
                            {bmiInfo.category}
                          </span>
                        )}
                      </div>
                    </div>
                    {waistHipRatio && (
                      <div className="rounded-2xl border border-white/80 bg-white/80 px-4 py-3 text-right shadow-sm backdrop-blur-sm">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8C4B64]">
                          Waist / Hip Ratio
                        </p>
                        <p className="mt-0.5 text-[22px] font-bold text-[#3B0A1F]">
                          {waistHipRatio}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-5">
                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#FBCFE8] via-[#F472B6] via-60% to-[#9D174D]">
                      {bmiMarkerPercent !== null && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 h-5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#3B0A1F] bg-white shadow-md transition-[left] duration-300"
                          style={{ left: `${bmiMarkerPercent}%` }}
                        />
                      )}
                    </div>
                    <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-[#8C4B64]">
                      <span>Underweight</span>
                      <span>Healthy (18.5–24.9)</span>
                      <span>Overweight</span>
                      <span>Obese</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className={BENTO_CARD}>
                    <SectionHeading title="Measurements" />
                    <div className="space-y-3.5">
                      <div>
                        <label htmlFor="b-weight" className={LABEL_CLASS}>
                          Current weight
                        </label>
                        <UnitInput
                          id="b-weight"
                          value={data.body.currentWeight}
                          onChange={(v) => updateBody("currentWeight", v)}
                          unit="kg"
                          step="0.1"
                          placeholder="e.g. 58"
                        />
                      </div>
                      <div>
                        <label htmlFor="b-height" className={LABEL_CLASS}>
                          Height
                        </label>
                        <UnitInput
                          id="b-height"
                          value={data.body.height}
                          onChange={(v) => updateBody("height", v)}
                          unit="cm"
                          placeholder="e.g. 162"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="b-waist" className={LABEL_CLASS}>
                            Waist
                          </label>
                          <UnitInput
                            id="b-waist"
                            value={data.body.waistCm}
                            onChange={(v) => updateBody("waistCm", v)}
                            unit="cm"
                            step="0.1"
                            placeholder="76"
                          />
                        </div>
                        <div>
                          <label htmlFor="b-hip" className={LABEL_CLASS}>
                            Hip
                          </label>
                          <UnitInput
                            id="b-hip"
                            value={data.body.hipCm}
                            onChange={(v) => updateBody("hipCm", v)}
                            unit="cm"
                            step="0.1"
                            placeholder="98"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="b-changes" className={LABEL_CLASS}>
                          Weight changes
                        </label>
                        <select
                          id="b-changes"
                          value={data.body.weightChanges}
                          onChange={(e) => updateBody("weightChanges", e.target.value)}
                          className={SELECT_CLASS}
                        >
                          <option value="">Select pattern</option>
                          <option value="Stable">Stable</option>
                          <option value="Recent weight gain">Recent weight gain</option>
                          <option value="Recent weight loss">Recent weight loss</option>
                          <option value="Fluctuating">Fluctuating</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className={BENTO_CARD}>
                    <SectionHeading title="Movement & vitals" />
                    <div className="space-y-3.5">
                      <div>
                        <label htmlFor="b-steps" className={LABEL_CLASS}>
                          Daily step count
                        </label>
                        <UnitInput
                          id="b-steps"
                          value={data.body.dailySteps}
                          onChange={(v) => updateBody("dailySteps", v)}
                          unit="steps"
                          placeholder="e.g. 6500"
                        />
                      </div>
                      <div>
                        <label htmlFor="b-exercise" className={LABEL_CLASS}>
                          Exercise duration
                        </label>
                        <UnitInput
                          id="b-exercise"
                          value={data.body.exerciseDuration}
                          onChange={(v) => updateBody("exerciseDuration", v)}
                          unit="min/d"
                          placeholder="e.g. 30"
                        />
                      </div>
                      <div>
                        <label htmlFor="b-activity" className={LABEL_CLASS}>
                          Physical activity level
                        </label>
                        <select
                          id="b-activity"
                          value={data.body.activityLevel}
                          onChange={(e) => updateBody("activityLevel", e.target.value)}
                          className={SELECT_CLASS}
                        >
                          <option value="">Select level</option>
                          <option value="Sedentary">Sedentary</option>
                          <option value="Lightly active">Lightly active</option>
                          <option value="Moderately active">Moderately active</option>
                          <option value="Very active">Very active</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="b-bp" className={LABEL_CLASS}>
                          Blood pressure{" "}
                          <span className="font-normal text-[#8C4B64]">(optional)</span>
                        </label>
                        <input
                          id="b-bp"
                          type="text"
                          value={data.body.bloodPressure}
                          onChange={(e) => updateBody("bloodPressure", e.target.value)}
                          placeholder="e.g. 120/80 mmHg"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STEP 5 — Food and Nutrition */}
            {step === 4 && (
              <>
                <div className={BENTO_CARD}>
                  <SectionHeading title="Dietary preferences" />
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <p className={LABEL_CLASS}>Diet type</p>
                      <SegmentedPills
                        ariaLabel="Diet type"
                        options={["Vegetarian", "Non-vegetarian", "Vegan"] as const}
                        value={data.nutrition.dietType}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            nutrition: { ...p.nutrition, dietType: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Dairy intake</p>
                      <SegmentedPills
                        ariaLabel="Dairy intake"
                        options={["Yes", "No"] as const}
                        value={data.nutrition.dairyIntake}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            nutrition: { ...p.nutrition, dairyIntake: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                  </div>
                </div>

                {/* Visual Meal Timeline Card */}
                <div className={BENTO_CARD}>
                  <SectionHeading
                    title="Daily meal timeline"
                    hint="Enter your typical foods and approximate eating times."
                  />
                  <div className="relative space-y-4 pl-6">
                    <span
                      aria-hidden="true"
                      className="absolute bottom-4 left-[7px] top-4 w-[2px] rounded-full bg-gradient-to-b from-[#F9A8D4] via-[#EC4899] to-[#BE185D]"
                    />
                    {[
                      { label: "Breakfast", foodKey: "breakfastFood", timeKey: "breakfastTime", placeholder: "e.g. Idli & sambar / Oats" },
                      { label: "Lunch", foodKey: "lunchFood", timeKey: "lunchTime", placeholder: "e.g. Rice, dal & vegetables" },
                      { label: "Dinner", foodKey: "dinnerFood", timeKey: "dinnerTime", placeholder: "e.g. Chapati & paneer" },
                    ].map((meal) => (
                      <div key={meal.label} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[22px] top-3 h-3 w-3 rounded-full border-2 border-white bg-[#DB2777] shadow-sm"
                        />
                        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-3.5 sm:grid-cols-3">
                          <div className="sm:col-span-2">
                            <label className={LABEL_CLASS}>{meal.label}</label>
                            <input
                              type="text"
                              value={
                                data.nutrition[
                                  meal.foodKey as keyof HealthProfileData["nutrition"]
                                ]
                              }
                              onChange={(e) =>
                                setData((p) => ({
                                  ...p,
                                  nutrition: {
                                    ...p.nutrition,
                                    [meal.foodKey]: e.target.value,
                                  },
                                }))
                              }
                              placeholder={meal.placeholder}
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLASS}>Time</label>
                            <input
                              type="time"
                              value={
                                data.nutrition[
                                  meal.timeKey as keyof HealthProfileData["nutrition"]
                                ]
                              }
                              onChange={(e) =>
                                setData((p) => ({
                                  ...p,
                                  nutrition: {
                                    ...p.nutrition,
                                    [meal.timeKey]: e.target.value,
                                  },
                                }))
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={BENTO_CARD}>
                  <SectionHeading title="Snacks, hydration & cravings" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="n-snacks" className={LABEL_CLASS}>
                        Snacks consumed
                      </label>
                      <input
                        id="n-snacks"
                        type="text"
                        value={data.nutrition.snacks}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            nutrition: { ...p.nutrition, snacks: e.target.value },
                          }))
                        }
                        placeholder="e.g. Fruit, nuts, tea"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="n-water" className={LABEL_CLASS}>
                        Daily water intake
                      </label>
                      <input
                        id="n-water"
                        type="text"
                        value={data.nutrition.waterIntake}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            nutrition: { ...p.nutrition, waterIntake: e.target.value },
                          }))
                        }
                        placeholder="e.g. 2.5 liters / 8 glasses"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Sugar intake</p>
                      <SegmentedPills
                        ariaLabel="Sugar intake"
                        options={["Low", "Medium", "High"] as const}
                        value={data.nutrition.sugarIntake}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            nutrition: { ...p.nutrition, sugarIntake: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Food cravings</p>
                      <SegmentedPills
                        ariaLabel="Food cravings"
                        options={["Sweet", "Salty", "Other"] as const}
                        value={data.nutrition.foodCravings}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            nutrition: { ...p.nutrition, foodCravings: v },
                          }))
                        }
                        fullWidth
                      />
                      {data.nutrition.foodCravings === "Other" && (
                        <input
                          type="text"
                          value={data.nutrition.foodCravingsOther}
                          onChange={(e) =>
                            setData((p) => ({
                              ...p,
                              nutrition: {
                                ...p.nutrition,
                                foodCravingsOther: e.target.value,
                              },
                            }))
                          }
                          placeholder="Specify craving"
                          className={`${INPUT_CLASS} mt-2`}
                        />
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="n-allergies" className={LABEL_CLASS}>
                        Food allergies
                      </label>
                      <textarea
                        id="n-allergies"
                        rows={2}
                        value={data.nutrition.foodAllergies}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            nutrition: {
                              ...p.nutrition,
                              foodAllergies: e.target.value,
                            },
                          }))
                        }
                        placeholder="List any known food allergies or intolerances"
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STEP 6 — Mental Health & Sleep Tracking */}
            {step === 5 && (
              <>
                <div className={BENTO_CARD}>
                  <SectionHeading title="Mood & stress level" />
                  <p className={LABEL_CLASS}>Daily mood</p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
                    {(["Calm", "Happy", "Neutral", "Low", "Irritable", "Anxious"] as const).map(
                      (mood) => {
                        const active = data.mentalSleep.dailyMood === mood;
                        return (
                          <button
                            key={mood}
                            type="button"
                            onClick={() =>
                              setData((p) => ({
                                ...p,
                                mentalSleep: { ...p.mentalSleep, dailyMood: mood },
                              }))
                            }
                            aria-pressed={active}
                            className={`h-11 cursor-pointer rounded-2xl border text-[13px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
                              active
                                ? "border-[#DB2777] bg-gradient-to-r from-[#E11D74] to-[#DB2777] text-white shadow-[0_8px_18px_-8px_rgba(219,39,119,0.7)]"
                                : "border-[#F3D2DF] bg-[#FFF9FB] text-[#6B2741] hover:border-[#EAABC3] hover:bg-white"
                            }`}
                          >
                            {mood}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {/* Interactive 1–10 Stress Bar Matrix */}
                  <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between">
                      <span className={LABEL_CLASS}>Stress level (1–10)</span>
                      <span className="rounded-full bg-[#DB2777] px-3 py-0.5 text-[12px] font-bold text-white">
                        {data.mentalSleep.stressLevel} / 10
                      </span>
                    </div>
                    <div
                      role="radiogroup"
                      aria-label="Stress level from 1 to 10"
                      className="grid grid-cols-5 gap-2 sm:grid-cols-10"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => {
                        const active = data.mentalSleep.stressLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() =>
                              setData((p) => ({
                                ...p,
                                mentalSleep: { ...p.mentalSleep, stressLevel: lvl },
                              }))
                            }
                            className={`h-11 cursor-pointer rounded-xl text-[13.5px] font-bold outline-none transition focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
                              active
                                ? `${STRESS_SWATCHES[lvl - 1]} scale-105 ring-2 ring-[#3B0A1F] ring-offset-2`
                                : `${STRESS_SWATCHES[lvl - 1]} opacity-55 hover:opacity-100`
                            }`}
                          >
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-1.5 flex justify-between text-[11px] font-medium text-[#8C4B64]">
                      <span>Very calm</span>
                      <span>Moderate</span>
                      <span>Extreme stress</span>
                    </div>
                  </div>
                </div>

                <div className={BENTO_CARD}>
                  <SectionHeading title="Anxiety & sleep habits" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ms-anxiety" className={LABEL_CLASS}>
                        Anxiety symptoms
                      </label>
                      <select
                        id="ms-anxiety"
                        value={data.mentalSleep.anxietySymptoms}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: {
                              ...p.mentalSleep,
                              anxietySymptoms: e.target.value,
                            },
                          }))
                        }
                        className={SELECT_CLASS}
                      >
                        <option value="">Select level</option>
                        <option value="None">None</option>
                        <option value="Mild">Mild</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Severe">Severe</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ms-sleep-dur" className={LABEL_CLASS}>
                        Sleep duration
                      </label>
                      <UnitInput
                        id="ms-sleep-dur"
                        value={data.mentalSleep.sleepDurationHours}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: { ...p.mentalSleep, sleepDurationHours: v },
                          }))
                        }
                        unit="hrs"
                        step="0.5"
                        min={0}
                        max={24}
                        placeholder="e.g. 7.5"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="ms-anxiety-notes" className={LABEL_CLASS}>
                        Anxiety notes{" "}
                        <span className="font-normal text-[#8C4B64]">(optional)</span>
                      </label>
                      <input
                        id="ms-anxiety-notes"
                        type="text"
                        value={data.mentalSleep.anxietyDetails}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: {
                              ...p.mentalSleep,
                              anxietyDetails: e.target.value,
                            },
                          }))
                        }
                        placeholder="e.g. Racing thoughts before bed"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <p className={LABEL_CLASS}>Sleep quality</p>
                      <SegmentedPills
                        ariaLabel="Sleep quality"
                        options={["Poor", "Fair", "Good", "Very good", "Excellent"] as const}
                        value={data.mentalSleep.sleepQuality}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: { ...p.mentalSleep, sleepQuality: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Difficulty falling asleep</p>
                      <SegmentedPills
                        ariaLabel="Difficulty falling asleep"
                        options={["Never", "Sometimes", "Frequently"] as const}
                        value={data.mentalSleep.difficultyFallingAsleep}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: {
                              ...p.mentalSleep,
                              difficultyFallingAsleep: v,
                            },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Daytime tiredness</p>
                      <SegmentedPills
                        ariaLabel="Daytime tiredness"
                        options={["Never", "Sometimes", "Frequently"] as const}
                        value={data.mentalSleep.daytimeTiredness}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: {
                              ...p.mentalSleep,
                              daytimeTiredness: v,
                            },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <p className={LABEL_CLASS}>Emotional eating</p>
                      <SegmentedPills
                        ariaLabel="Emotional eating"
                        options={["Never", "Sometimes", "Frequently"] as const}
                        value={data.mentalSleep.emotionalEating}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            mentalSleep: {
                              ...p.mentalSleep,
                              emotionalEating: v,
                            },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* STEP 7 — Medication & Treatment */}
            {step === 6 && (
              <div className={BENTO_CARD}>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F7DCE7] pb-5">
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#3B0A1F]">
                      Are you taking any medication?
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#8C4B64]">
                      Include regular prescriptions, hormonal therapy, or supplements.
                    </p>
                  </div>
                  <SegmentedPills
                    ariaLabel="Are you taking any medication"
                    options={["Yes", "No"] as const}
                    value={data.medication.takingMedication}
                    onChange={(v) =>
                      setData((p) => ({
                        ...p,
                        medication: { ...p.medication, takingMedication: v },
                      }))
                    }
                  />
                </div>

                {data.medication.takingMedication === "Yes" ? (
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="med-name" className={LABEL_CLASS}>
                        Medication name
                      </label>
                      <input
                        id="med-name"
                        type="text"
                        value={data.medication.medicationName}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            medication: {
                              ...p.medication,
                              medicationName: e.target.value,
                            },
                          }))
                        }
                        placeholder="e.g. Metformin"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="med-dose" className={LABEL_CLASS}>
                        Dosage
                      </label>
                      <input
                        id="med-dose"
                        type="text"
                        value={data.medication.dosage}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            medication: { ...p.medication, dosage: e.target.value },
                          }))
                        }
                        placeholder="e.g. 500 mg"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="med-freq" className={LABEL_CLASS}>
                        Frequency
                      </label>
                      <select
                        id="med-freq"
                        value={data.medication.frequency}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            medication: { ...p.medication, frequency: e.target.value },
                          }))
                        }
                        className={SELECT_CLASS}
                      >
                        <option value="">Select frequency</option>
                        <option value="Once daily">Once daily</option>
                        <option value="Twice daily">Twice daily</option>
                        <option value="Three times daily">Three times daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="As needed">As needed</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="med-start" className={LABEL_CLASS}>
                        Start date
                      </label>
                      <input
                        id="med-start"
                        type="date"
                        value={data.medication.startDate}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            medication: { ...p.medication, startDate: e.target.value },
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label htmlFor="med-doc" className={LABEL_CLASS}>
                        Prescribing doctor
                      </label>
                      <input
                        id="med-doc"
                        type="text"
                        value={data.medication.prescribingDoctor}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            medication: {
                              ...p.medication,
                              prescribingDoctor: e.target.value,
                            },
                          }))
                        }
                        placeholder="Doctor's name"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <p className={LABEL_CLASS}>Missed medication reminders</p>
                      <SegmentedPills
                        ariaLabel="Missed medication reminders"
                        options={["Yes", "No"] as const}
                        value={data.medication.missedReminders}
                        onChange={(v) =>
                          setData((p) => ({
                            ...p,
                            medication: { ...p.medication, missedReminders: v },
                          }))
                        }
                        fullWidth
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="med-side" className={LABEL_CLASS}>
                        Side effects experienced
                      </label>
                      <textarea
                        id="med-side"
                        rows={2}
                        value={data.medication.sideEffects}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            medication: { ...p.medication, sideEffects: e.target.value },
                          }))
                        }
                        placeholder="Describe any side effects you have noticed"
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl border border-dashed border-[#EAB6CA] bg-[#FFF8FA] px-5 py-6 text-center text-[14px] text-[#7A3B55]">
                    No medication recorded yet. Choose <strong>Yes</strong> above if you want to track prescriptions, dosages, and side effects.
                  </div>
                )}
              </div>
            )}

            {/* STEP 8 — Fertility & Reproductive Health */}
            {step === 7 && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { key: "planningPregnancy", label: "Are you planning pregnancy?", opts: ["Yes", "No", "Unsure"] as const },
                  { key: "tryingToConceive", label: "Currently trying to conceive?", opts: ["Yes", "No"] as const },
                  { key: "fertilityDifficulties", label: "Experienced fertility difficulties?", opts: ["Yes", "No", "Not applicable"] as const },
                  { key: "consultedSpecialist", label: "Consulted a fertility specialist?", opts: ["Yes", "No"] as const },
                  { key: "previousPregnancies", label: "Any previous pregnancies?", opts: ["Yes", "No"] as const },
                  { key: "trackingOvulation", label: "Are you tracking ovulation?", opts: ["Yes", "No"] as const },
                  { key: "usingFertilityTreatment", label: "Using fertility treatment?", opts: ["Yes", "No"] as const },
                ].map((q) => (
                  <div
                    key={q.key}
                    className={`${BENTO_CARD} flex flex-col justify-between gap-3`}
                  >
                    <p className="text-[14.5px] font-semibold text-[#3B0A1F]">
                      {q.label}
                    </p>
                    <SegmentedPills
                      ariaLabel={q.label}
                      options={q.opts}
                      value={
                        data.fertility[
                          q.key as keyof HealthProfileData["fertility"]
                        ]
                      }
                      onChange={(v) =>
                        setData((p) => ({
                          ...p,
                          fertility: { ...p.fertility, [q.key]: v },
                        }))
                      }
                      fullWidth
                    />
                  </div>
                ))}
              </div>
            )}

            {/* STEP 9 — Symptom Tracking Scale (0–5) Clinical Scorecard */}
            {step === 8 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] border border-[#F0BDD1] bg-gradient-to-r from-[#FFF0F6] via-white to-[#FCE7F3] p-5 shadow-[0_18px_42px_-28px_rgba(219,39,119,0.45)] sm:p-6">
                  <div className="flex items-center gap-4">
                    <ProgressRing
                      percent={Math.round((totalTrackingScore / 45) * 100)}
                      size={66}
                      stroke={6}
                      label={`${totalTrackingScore}/45`}
                    />
                    <div>
                      <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#BE185D]">
                        Auto-calculated from your answers
                      </p>
                      <h2 className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[#3B0A1F]">
                        Symptom tracking scorecard
                      </h2>
                      <p className="text-[13px] text-[#6B2741]">
                        Tap any number (0–5) below to fine-tune before saving.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyComputedScoresToUntouched(true)}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[#E6ADC3] bg-white px-4 text-[13px] font-semibold text-[#9D174D] shadow-sm outline-none transition hover:bg-[#FFF5F7] focus-visible:ring-2 focus-visible:ring-[#DB2777]"
                  >
                    Reset to calculated
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {TRACKING_SYMPTOMS.map((item) => {
                    const value = data.symptomScale[item.key];
                    const suggested = computedScores[item.key];
                    const fillPct = (value / 5) * 100;
                    return (
                      <div key={item.key} className={BENTO_CARD}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[15px] font-semibold text-[#3B0A1F]">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-[#8C4B64]">
                              {item.sourceLabel}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#FCE7F3] px-2.5 py-0.5 text-[11.5px] font-bold text-[#9D174D]">
                            Calc: {suggested}
                          </span>
                        </div>

                        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#F8DCE6]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#F9A8D4] via-[#EC4899] to-[#BE185D] transition-[width] duration-300"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>

                        <div
                          role="radiogroup"
                          aria-label={`${item.label} score from 0 to 5`}
                          className="mt-3.5 grid grid-cols-6 gap-1.5"
                        >
                          {[0, 1, 2, 3, 4, 5].map((point) => {
                            const active = value === point;
                            return (
                              <button
                                key={point}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => {
                                  setScaleTouched((prev) => ({
                                    ...prev,
                                    [item.key]: true,
                                  }));
                                  setData((prev) => ({
                                    ...prev,
                                    symptomScale: {
                                      ...prev.symptomScale,
                                      [item.key]: point,
                                    },
                                  }));
                                }}
                                className={`h-9 cursor-pointer rounded-xl border text-[13px] font-bold outline-none transition focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
                                  active
                                    ? "border-[#DB2777] bg-gradient-to-b from-[#EC4899] to-[#DB2777] text-white shadow-[0_6px_14px_-6px_rgba(219,39,119,0.75)]"
                                    : "border-[#F3D2DF] bg-[#FFF9FB] text-[#6B2741] hover:border-[#EAABC3] hover:bg-[#FCE7F3]/60"
                                }`}
                              >
                                {point}
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-2 text-[11px] font-medium text-[#9A5974]">
                          {item.scaleHint}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Floating Glass Action Dock */}
          <div className="sticky bottom-3 z-20 mt-auto flex items-center justify-between gap-3 rounded-2xl border border-[#F0C6D7] bg-white/90 px-4 py-3 shadow-[0_18px_40px_-20px_rgba(131,24,67,0.42)] backdrop-blur-xl sm:px-5">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 0 || savingFinal}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F2CFD9] bg-[#FFF9FB] px-4 text-[14px] font-semibold text-[#6B2741] outline-none transition hover:border-[#EAABC3] hover:bg-[#FCE7F3]/60 focus-visible:ring-2 focus-visible:ring-[#DB2777] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
              Back
            </button>

            {/* Subtle Step Indicator Dots (Desktop) */}
            <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
              {STEP_META.map((item, idx) => (
                <span
                  key={item.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === step
                      ? "w-6 bg-[#DB2777]"
                      : idx < step
                      ? "w-2 bg-[#F472B6]"
                      : "w-1.5 bg-[#F2D2DF]"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              disabled={savingFinal}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D74] via-[#DB2777] to-[#D61F69] px-5 text-[14px] font-semibold text-white shadow-[0_12px_24px_-10px_rgba(219,39,119,0.72)] outline-none transition duration-200 hover:-translate-y-[1px] hover:from-[#BE185D] hover:via-[#BE185D] hover:to-[#9D174D] active:translate-y-0 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 disabled:opacity-75 sm:px-6"
            >
              {savingFinal ? (
                <>
                  <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving...
                </>
              ) : step === STEP_META.length - 1 ? (
                "Save & go to dashboard"
              ) : (
                "Next step"
              )}
              {!savingFinal && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              )}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
