"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useId, useMemo, useState } from "react";
import type { LiveArticle, LiveReferenceSummary } from "@/lib/live-health";
import {
  calculateBmi,
  createInitialHealthProfile,
  PCOS_SYMPTOMS,
  TRACKING_SYMPTOMS,
  type HealthProfileData,
} from "../Personalinfo/types";
import AiAssistantPanel from "./AiAssistantPanel";
import LogoutButton from "./LogoutButton";
import {
  buildPersonalizedSuggestions,
  estimatePcosRisk,
  getSuggestedSearchTopic,
  predictNextCycle,
  summarizeProfileForAi,
} from "./pcos-analytics";

type TabId =
  | "overview"
  | "cycle"
  | "symptoms"
  | "body"
  | "mental"
  | "ai"
  | "insights"
  | "profile";

const NAV_ITEMS: Array<{ id: TabId; label: string; subtitle: string }> = [
  { id: "overview", label: "Overview", subtitle: "Your personalized PCOS wellness snapshot" },
  { id: "cycle", label: "Cycle & Fertility", subtitle: "Cycle rhythm, predictions, and reproductive care" },
  { id: "symptoms", label: "PCOS Symptoms", subtitle: "12 tracked symptoms and 0–5 severity scorecard" },
  { id: "body", label: "Body & Nutrition", subtitle: "BMI gauge, activity vitals, and daily meal timeline" },
  { id: "mental", label: "Mental & Sleep", subtitle: "Mood, stress, sleep quality, and medications" },
  { id: "ai", label: "AI Assistant", subtitle: "Personalized PCOS guidance backed by live research" },
  { id: "insights", label: "Live Insights", subtitle: "Real-time PubMed research fetched from the internet" },
  { id: "profile", label: "Health Profile", subtitle: "Complete record saved from your intake wizard" },
];

const INSIGHT_TOPICS = [
  "PCOS lifestyle nutrition",
  "PCOS menstrual irregularity",
  "PCOS acne hair loss",
  "PCOS sleep stress",
  "PCOS insulin resistance",
  "PCOS fertility ovulation",
];

const CARD =
  "rounded-[24px] border border-[#F3D2DF] bg-white p-5 shadow-[0_14px_38px_-28px_rgba(131,24,67,0.28)] sm:p-6";

function NavIcon({ id, className = "h-[18px] w-[18px]" }: { id: TabId; className?: string }) {
  switch (id) {
    case "overview":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
        </svg>
      );
    case "cycle":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
          <path d="M8 3v4M16 3v4M3.5 10h17" />
        </svg>
      );
    case "symptoms":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
        </svg>
      );
    case "body":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21c4.5 0 8-3.2 8-8 0-4.2-3.2-7.8-8-9.5C7.2 5.2 4 8.8 4 13c0 4.8 3.5 8 8 8Z" />
          <path d="M12 8v13" />
        </svg>
      );
    case "mental":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.2A8 8 0 1 1 9.8 4a6.4 6.4 0 0 0 10.2 10.2Z" />
        </svg>
      );
    case "ai":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
        </svg>
      );
    case "insights":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18" />
        </svg>
      );
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
  }
}

function ScoreRing({
  percent,
  size = 84,
  stroke = 7,
  valueText,
  subText,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  valueText: string;
  subText?: string;
}) {
  const gradId = useId();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F9A8D4" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#BE185D" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#F8DCE6" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[18px] font-bold leading-none text-[#3B0A1F]">
          {valueText}
        </span>
        {subText && (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8C4B64]">
            {subText}
          </span>
        )}
      </div>
    </div>
  );
}

interface StoredPayload {
  profile?: HealthProfileData;
  completed?: boolean;
}

export default function DashboardClient({
  user,
  showForbidden,
}: {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "user" | "admin";
    createdAt: string;
  };
  showForbidden: boolean;
}) {
  const storageKey = `zenvyra_health_profile_${user.id}`;
  const isAdmin = user.role === "admin";

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiQuickQuestion, setAiQuickQuestion] = useState<string | null>(null);
  const [navSearch, setNavSearch] = useState("");
  const [symptomFilter, setSymptomFilter] = useState<"All" | "Active" | "Severe" | "Moderate" | "Mild">("All");

  const [profile, setProfile] = useState<HealthProfileData>(() =>
    createInitialHealthProfile({ fullName: user.fullName, email: user.email })
  );
  const [hasStoredProfile, setHasStoredProfile] = useState(false);

  // Live internet data state
  const [insightTopic, setInsightTopic] = useState("PCOS lifestyle nutrition");
  const [articles, setArticles] = useState<LiveArticle[]>([]);
  const [reference, setReference] = useState<LiveReferenceSummary | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsOnline, setInsightsOnline] = useState<boolean | null>(null);
  const [insightsFetchedAt, setInsightsFetchedAt] = useState("");

  // Hydrate /Personalinfo profile from localStorage asynchronously
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as StoredPayload;
          if (parsed.profile) {
            const base = createInitialHealthProfile({
              fullName: user.fullName,
              email: user.email,
            });
            const merged: HealthProfileData = {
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
              symptomScale: { ...base.symptomScale, ...parsed.profile.symptomScale },
            };
            setProfile(merged);
            setHasStoredProfile(true);
            setInsightTopic(getSuggestedSearchTopic(merged));
          }
        }
      } catch {
        // Ignore corrupt localStorage payloads cleanly.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey, user.fullName, user.email]);

  const loadLiveInsights = useCallback(async (topic: string) => {
    setInsightsLoading(true);
    try {
      const res = await fetch(
        `/api/insights?topic=${encodeURIComponent(topic)}&limit=6`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        setInsightsOnline(false);
        return;
      }
      const data = (await res.json()) as {
        online?: boolean;
        articles?: LiveArticle[];
        reference?: LiveReferenceSummary | null;
        fetchedAt?: string;
      };
      setArticles(data.articles ?? []);
      setReference(data.reference ?? null);
      setInsightsOnline(Boolean(data.online));
      setInsightsFetchedAt(
        data.fetchedAt
          ? new Date(data.fetchedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : ""
      );
    } catch {
      setInsightsOnline(false);
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadLiveInsights(insightTopic);
    }, 120);
    return () => window.clearTimeout(t);
  }, [insightTopic, loadLiveInsights]);

  const bmiInfo = useMemo(
    () =>
      calculateBmi(
        profile.body.currentWeight || profile.personal.weight,
        profile.body.height || profile.personal.height
      ),
    [profile.body.currentWeight, profile.personal.weight, profile.body.height, profile.personal.height]
  );

  const bmiMarkerPct = useMemo(() => {
    const v = Number.parseFloat(bmiInfo.value);
    if (!Number.isFinite(v)) return null;
    return Math.max(2, Math.min(98, ((v - 14) / 24) * 100));
  }, [bmiInfo.value]);

  const risk = useMemo(() => estimatePcosRisk(profile), [profile]);
  const cycle = useMemo(() => predictNextCycle(profile), [profile]);
  const suggestions = useMemo(() => buildPersonalizedSuggestions(profile), [profile]);
  const profileSummary = useMemo(() => summarizeProfileForAi(profile), [profile]);

  const activePcosSymptoms = useMemo(
    () => PCOS_SYMPTOMS.filter((s) => profile.pcos[s.key].present === "Yes"),
    [profile.pcos]
  );

  const filteredSymptoms = useMemo(() => {
    return PCOS_SYMPTOMS.filter((s) => {
      const entry = profile.pcos[s.key];
      if (symptomFilter === "Active") return entry.present === "Yes";
      if (symptomFilter === "Severe") return entry.present === "Yes" && entry.severity === "Severe";
      if (symptomFilter === "Moderate") return entry.present === "Yes" && entry.severity === "Moderate";
      if (symptomFilter === "Mild") return entry.present === "Yes" && entry.severity === "Mild";
      return true;
    });
  }, [profile.pcos, symptomFilter]);

  const totalTrackingScore = useMemo(
    () => TRACKING_SYMPTOMS.reduce((sum, s) => sum + (profile.symptomScale[s.key] ?? 0), 0),
    [profile.symptomScale]
  );

  const initials = useMemo(() => {
    const name = (profile.personal.fullName || user.fullName || "Z").trim();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [profile.personal.fullName, user.fullName]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  function handleNavSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = navSearch.trim();
    if (!q) return;
    setAiQuickQuestion(q);
    setAiDrawerOpen(true);
    setNavSearch("");
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zenvyra-pcos-health-profile.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function openAskAiWith(question?: string) {
    if (question) setAiQuickQuestion(question);
    setAiDrawerOpen(true);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("overview");
              setMobileMenuOpen(false);
            }}
            className="cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777]"
          >
            <Image
              src="/images/zenvyra-logo.png"
              alt="Zenvyra AI"
              width={1500}
              height={514}
              preload={true}
              className="h-9 w-auto object-contain"
            />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8C4B64] hover:bg-[#FCE7F3] lg:hidden"
          >
            ✕
          </button>
        </div>

        {/* Status Pill */}
        <div className="mt-5 rounded-2xl border border-[#F3D2DF] bg-white/90 p-3.5 shadow-[0_10px_28px_-22px_rgba(190,24,93,0.4)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#BE185D]">
              PCOS Indicator
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${risk.badgeClass}`}>
              {risk.level}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F8DCE6]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F9A8D4] via-[#EC4899] to-[#9D174D] transition-[width] duration-500"
              style={{ width: `${risk.score}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11.5px] text-[#7A3B55]">
            {risk.score}/100 · {activePcosSymptoms.length} of 12 symptoms active
          </p>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Dashboard sections" className="mt-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-[13.5px] font-semibold outline-none transition duration-150 focus-visible:ring-2 focus-visible:ring-[#DB2777] ${
                  active
                    ? "bg-gradient-to-r from-[#E11D74] to-[#DB2777] text-white shadow-[0_10px_22px_-12px_rgba(219,39,119,0.75)]"
                    : "text-[#6B2741] hover:bg-white/80 hover:text-[#3B0A1F]"
                }`}
              >
                <NavIcon
                  id={item.id}
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? "text-white" : "text-[#B05C7F] group-hover:text-[#DB2777]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
                {item.id === "ai" && (
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? "bg-white/25 text-white" : "bg-[#FCE7F3] text-[#9D174D]"
                    }`}
                  >
                    Live
                  </span>
                )}
              </button>
            );
          })}

          {isAdmin && (
            <Link
              href="/Admin"
              className="mt-2 flex w-full items-center gap-3 rounded-2xl border border-[#F0BDD1] bg-white/80 px-3.5 py-2.5 text-[13.5px] font-semibold text-[#9D174D] transition hover:bg-[#FCE7F3]"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3 5 6v6c0 4.5 3 8.2 7 9 4-.8 7-4.5 7-9V6l-7-3Z" />
              </svg>
              Admin console
            </Link>
          )}
        </nav>
      </div>

      {/* Bottom User Card */}
      <div className="mt-4 border-t border-[#F0C8D8] pt-4">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F472B6] to-[#DB2777] text-[12.5px] font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[#3B0A1F]">
              {profile.personal.fullName || user.fullName}
            </p>
            <p className="truncate text-[11px] text-[#8C4B64]">{user.email}</p>
          </div>
        </div>
        <div className="w-full [&>button]:w-full">
          <LogoutButton />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full bg-[#FFF7FA] text-[#3B0A1F] selection:bg-[#FCE7F3] selection:text-[#831843] lg:grid lg:grid-cols-[276px_1fr]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden border-r border-[#F3D2DF] bg-gradient-to-b from-[#FFF0F5] via-[#FFF4F8] to-[#FCEBF2] lg:sticky lg:top-0 lg:block lg:h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#3B0A1F]/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-[280px] max-w-[85vw] bg-gradient-to-b from-[#FFF0F5] to-[#FCEBF2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Sticky Frosted Navbar */}
        <header className="sticky top-0 z-30 border-b border-[#F3D2DF] bg-white/85 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open sidebar menu"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#F3D2DF] bg-[#FFF9FB] text-[#6B2741] lg:hidden"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[18px] font-semibold tracking-[-0.025em] text-[#3B0A1F] sm:text-[20px]">
                  {currentNav.label}
                </h1>
                <p className="hidden truncate text-[12px] text-[#8C4B64] sm:block">
                  {currentNav.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Navbar Search -> asks AI Bot directly */}
              <form onSubmit={handleNavSearchSubmit} className="hidden md:block">
                <div className="relative">
                  <input
                    type="search"
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    placeholder="Ask Zenvyra AI anything…"
                    className="h-10 w-56 rounded-xl border border-[#F2CFD9] bg-[#FFF9FB] pl-9 pr-3 text-[13px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition focus-visible:w-64 focus-visible:border-[#DB2777] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/35"
                  />
                  <svg
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B05C7F]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                </div>
              </form>

              <button
                type="button"
                onClick={() => void loadLiveInsights(insightTopic)}
                disabled={insightsLoading}
                title="Refresh real-time internet insights"
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F3D2DF] bg-[#FFF9FB] px-3 text-[12.5px] font-semibold text-[#6B2741] transition hover:bg-[#FCE7F3]/70 hover:text-[#9D174D] disabled:opacity-60"
              >
                <svg
                  className={`h-4 w-4 ${insightsLoading ? "animate-spin" : ""}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <path d="M21 3v6h-6" />
                </svg>
                <span className="hidden sm:inline">Live data</span>
              </button>

              <button
                type="button"
                onClick={() => openAskAiWith()}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-3.5 text-[13px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(219,39,119,0.75)] transition hover:from-[#BE185D] hover:to-[#BE185D]"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                Ask AI
              </button>

              <span className="hidden rounded-full border border-[#F3D2DF] bg-[#FCE7F3] px-2.5 py-1 text-[11px] font-bold capitalize text-[#9D174D] sm:inline-flex">
                {user.role}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {showForbidden && (
            <div
              role="alert"
              className="rounded-2xl border border-[#F5B8C8] bg-[#FFF1F2] px-4 py-3 text-[13.5px] font-medium text-[#BE123C]"
            >
              Admin role required to access <code>/Admin</code>. You are signed in as{" "}
              <strong>{user.role}</strong>.
            </div>
          )}

          {!hasStoredProfile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F0BDD1] bg-[#FFF0F6] px-5 py-3.5 text-[13.5px] text-[#5C1A36]">
              <span>
                No local <strong>Personalinfo</strong> record was found on this
                browser yet. Values shown below reflect defaults until you
                complete the intake on this device.
              </span>
              <button
                type="button"
                onClick={() => openAskAiWith("What information helps evaluate PCOS risk best?")}
                className="cursor-pointer rounded-xl bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#BE185D] shadow-sm"
              >
                Ask AI what to track
              </button>
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="zenvyra-enter space-y-6">
              {/* Hero Welcome Banner */}
              <div className="relative overflow-hidden rounded-[28px] border border-[#F0BDD1] bg-gradient-to-br from-[#FFF0F6] via-white to-[#FCE7F3] p-6 shadow-[0_20px_50px_-30px_rgba(219,39,119,0.45)] sm:p-8">
                <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#BE185D] shadow-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#DB2777]" />
                      Zenvyra PCOS Studio
                    </span>
                    <h2 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#3B0A1F] sm:text-[32px]">
                      Welcome back, {(profile.personal.fullName || user.fullName).split(" ")[0]}
                    </h2>
                    <p className="mt-2 text-[14.5px] leading-[1.55] text-[#6B2741]">
                      Here is your live summary built from your{" "}
                      <strong>Personalinfo</strong> answers alongside real-time
                      medical literature from PubMed.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => openAskAiWith("Summarize my PCOS profile and next steps")}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-4 text-[13.5px] font-semibold text-white shadow-[0_10px_20px_-10px_rgba(219,39,119,0.7)] transition hover:from-[#BE185D] hover:to-[#BE185D]"
                      >
                        Get AI summary
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("insights")}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[#EAABC3] bg-white px-4 text-[13.5px] font-semibold text-[#9D174D] transition hover:bg-[#FFF5F7]"
                      >
                        Browse live studies
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
                    <ScoreRing
                      percent={risk.score}
                      size={96}
                      stroke={8}
                      valueText={`${risk.score}`}
                      subText={risk.level}
                    />
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8C4B64]">
                        Screening Indicator
                      </p>
                      <p className="mt-0.5 text-[15px] font-semibold text-[#3B0A1F]">
                        {risk.level} symptom load
                      </p>
                      <p className="mt-1 max-w-[180px] text-[12px] leading-snug text-[#8C4B64]">
                        Informational only — not a medical diagnosis.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className={CARD}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#8C4B64]">
                    Calculated BMI
                  </p>
                  <p className="mt-2 text-[30px] font-bold leading-none tracking-[-0.03em] text-[#3B0A1F]">
                    {bmiInfo.value || "—"}
                  </p>
                  <p className="mt-1.5 text-[12.5px] font-semibold text-[#BE185D]">
                    {bmiInfo.category || "Add height & weight"}
                  </p>
                </div>
                <div className={CARD}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#8C4B64]">
                    Next Estimated Period
                  </p>
                  <p className="mt-2 text-[22px] font-bold leading-tight text-[#3B0A1F]">
                    {cycle.daysUntilNext !== null
                      ? cycle.daysUntilNext > 0
                        ? `In ${cycle.daysUntilNext} days`
                        : cycle.daysUntilNext === 0
                        ? "Today"
                        : `${Math.abs(cycle.daysUntilNext)}d late`
                      : "No date"}
                  </p>
                  <p className="mt-1.5 text-[12.5px] text-[#8C4B64]">
                    {cycle.nextPeriodLabel}
                  </p>
                </div>
                <div className={CARD}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#8C4B64]">
                    Active PCOS Symptoms
                  </p>
                  <p className="mt-2 text-[30px] font-bold leading-none tracking-[-0.03em] text-[#3B0A1F]">
                    {activePcosSymptoms.length}
                    <span className="ml-1 text-[16px] font-medium text-[#8C4B64]">
                      / 12
                    </span>
                  </p>
                  <p className="mt-1.5 text-[12.5px] text-[#8C4B64]">
                    Regularity: {profile.menstrual.periodsRegular || "Not set"}
                  </p>
                </div>
                <div className={CARD}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#8C4B64]">
                    Tracking Score (0–5)
                  </p>
                  <p className="mt-2 text-[30px] font-bold leading-none tracking-[-0.03em] text-[#3B0A1F]">
                    {totalTrackingScore}
                    <span className="ml-1 text-[16px] font-medium text-[#8C4B64]">
                      / 45
                    </span>
                  </p>
                  <p className="mt-1.5 text-[12.5px] text-[#8C4B64]">
                    Stress: {profile.mentalSleep.stressLevel}/10 · Sleep:{" "}
                    {profile.mentalSleep.sleepDurationHours || "—"}h
                  </p>
                </div>
              </div>

              {/* 2-Col Analytics Row */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {/* 9-Symptom Bar Chart */}
                <div className={CARD}>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[16px] font-semibold text-[#3B0A1F]">
                        Symptom intensity breakdown
                      </h3>
                      <p className="text-[12.5px] text-[#8C4B64]">
                        Computed 0–5 scores from your intake wizard
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("symptoms")}
                      className="cursor-pointer text-[12.5px] font-semibold text-[#BE185D] hover:underline"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {TRACKING_SYMPTOMS.map((item) => {
                      const val = profile.symptomScale[item.key] ?? 0;
                      return (
                        <div key={item.key}>
                          <div className="mb-1 flex justify-between text-[12.5px]">
                            <span className="font-medium text-[#5C1A36]">
                              {item.label}
                            </span>
                            <span className="font-bold text-[#9D174D]">
                              {val} / 5
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F8DCE6]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#F9A8D4] via-[#EC4899] to-[#BE185D] transition-[width] duration-500"
                              style={{ width: `${(val / 5) * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Personalized Suggestions */}
                <div className={CARD}>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[16px] font-semibold text-[#3B0A1F]">
                        Personalized recommendations
                      </h3>
                      <p className="text-[12.5px] text-[#8C4B64]">
                        Tailored to your symptoms, diet, sleep & stress
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAskAiWith("Give me a gentle daily PCOS routine based on my profile")}
                      className="cursor-pointer text-[12.5px] font-semibold text-[#BE185D] hover:underline"
                    >
                      Ask AI →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {suggestions.map((s) => (
                      <div
                        key={s.title}
                        className="rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#BE185D]">
                            {s.category}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              s.priority === "High"
                                ? "bg-[#DB2777] text-white"
                                : s.priority === "Medium"
                                ? "bg-[#FCE7F3] text-[#9D174D]"
                                : "bg-white text-[#7A3B55] ring-1 ring-[#F3D2DF]"
                            }`}
                          >
                            {s.priority}
                          </span>
                        </div>
                        <p className="mt-1 text-[14px] font-semibold text-[#3B0A1F]">
                          {s.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#6B2741]">
                          {s.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Internet Research Preview */}
              <div className={CARD}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#3B0A1F]">
                      Live internet research for you
                    </h3>
                    <p className="text-[12.5px] text-[#8C4B64]">
                      Topic: <strong>{insightTopic}</strong>{" "}
                      {insightsFetchedAt ? `· Fetched ${insightsFetchedAt}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("insights")}
                    className="cursor-pointer rounded-xl border border-[#F3D2DF] bg-[#FFF5F7] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#9D174D] hover:bg-[#FCE7F3]"
                  >
                    See all live insights →
                  </button>
                </div>
                {insightsLoading ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-28 animate-pulse rounded-2xl bg-[#FCE7F3]/60" />
                    ))}
                  </div>
                ) : articles.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                    {articles.slice(0, 3).map((a) => (
                      <a
                        key={a.id}
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex flex-col justify-between rounded-2xl border border-[#F3D2DF] bg-[#FFF9FB] p-4 transition hover:-translate-y-0.5 hover:border-[#E69EC0] hover:bg-white"
                      >
                        <div>
                          <span className="rounded-full bg-[#FCE7F3] px-2 py-0.5 text-[10.5px] font-bold text-[#9D174D]">
                            PubMed · {a.publishedDate}
                          </span>
                          <p className="mt-2 line-clamp-3 text-[13.5px] font-semibold leading-snug text-[#3B0A1F] group-hover:text-[#BE185D]">
                            {a.title}
                          </p>
                        </div>
                        <p className="mt-3 truncate text-[11.5px] text-[#8C4B64]">
                          {a.journal} ↗
                        </p>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-2xl bg-[#FFF9FB] p-4 text-[13px] text-[#8C4B64]">
                    Live PubMed research is temporarily unreachable. Click{" "}
                    <strong>Live data</strong> in the top bar to retry.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB: CYCLE & FERTILITY */}
          {activeTab === "cycle" && (
            <div className="zenvyra-enter space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className={`${CARD} md:col-span-2 bg-gradient-to-br from-[#FFF0F6] via-white to-[#FCE7F3]`}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#BE185D]">
                    Cycle Forecast
                  </p>
                  <h2 className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-[#3B0A1F]">
                    {cycle.nextPeriodLabel}
                  </h2>
                  <p className="mt-1 text-[14px] text-[#6B2741]">{cycle.status}</p>
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl bg-white/85 p-3">
                      <p className="text-[10.5px] font-bold uppercase text-[#8C4B64]">Regular</p>
                      <p className="mt-0.5 text-[15px] font-bold text-[#3B0A1F]">{profile.menstrual.periodsRegular || "—"}</p>
                    </div>
                    <div className="rounded-2xl bg-white/85 p-3">
                      <p className="text-[10.5px] font-bold uppercase text-[#8C4B64]">Cycle Length</p>
                      <p className="mt-0.5 text-[15px] font-bold text-[#3B0A1F]">{profile.menstrual.cycleLengthDays ? `${profile.menstrual.cycleLengthDays} days` : "—"}</p>
                    </div>
                    <div className="rounded-2xl bg-white/85 p-3">
                      <p className="text-[10.5px] font-bold uppercase text-[#8C4B64]">Duration</p>
                      <p className="mt-0.5 text-[15px] font-bold text-[#3B0A1F]">{profile.menstrual.periodDurationDays ? `${profile.menstrual.periodDurationDays} days` : "—"}</p>
                    </div>
                    <div className="rounded-2xl bg-white/85 p-3">
                      <p className="text-[10.5px] font-bold uppercase text-[#8C4B64]">Last Period</p>
                      <p className="mt-0.5 text-[13.5px] font-bold text-[#3B0A1F]">{cycle.lastPeriodLabel}</p>
                    </div>
                  </div>
                </div>
                <div className={CARD}>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#8C4B64]">
                    Flow & Symptoms
                  </p>
                  <dl className="mt-4 space-y-3 text-[14px]">
                    {[
                      ["Missed periods", profile.menstrual.missPeriods],
                      ["Heavy bleeding", profile.menstrual.heavyBleeding],
                      ["Painful periods", profile.menstrual.painfulPeriods],
                      ["Spotting", profile.menstrual.spotting],
                    ].map(([label, val]) => (
                      <div key={label} className="flex items-center justify-between border-b border-[#F7DCE7] pb-2 last:border-0">
                        <dt className="text-[#6B2741]">{label}</dt>
                        <dd className="rounded-full bg-[#FCE7F3] px-2.5 py-0.5 text-[12px] font-bold text-[#9D174D]">
                          {val || "Not set"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className={CARD}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[16px] font-semibold text-[#3B0A1F]">
                    Fertility & reproductive health
                  </h3>
                  <button
                    type="button"
                    onClick={() => openAskAiWith("Explain PCOS fertility and ovulation tracking tips based on my profile")}
                    className="cursor-pointer rounded-xl bg-[#FCE7F3] px-3 py-1.5 text-[12.5px] font-semibold text-[#9D174D] hover:bg-[#FBCFE8]"
                  >
                    Ask AI about fertility
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["Planning pregnancy", profile.fertility.planningPregnancy],
                    ["Trying to conceive", profile.fertility.tryingToConceive],
                    ["Fertility difficulties", profile.fertility.fertilityDifficulties],
                    ["Consulted specialist", profile.fertility.consultedSpecialist],
                    ["Previous pregnancies", profile.fertility.previousPregnancies],
                    ["Tracking ovulation", profile.fertility.trackingOvulation],
                    ["Fertility treatment", profile.fertility.usingFertilityTreatment],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-4">
                      <p className="text-[12px] font-medium text-[#8C4B64]">{label}</p>
                      <p className="mt-1 text-[15px] font-bold text-[#3B0A1F]">{val || "Not answered"}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PCOS SYMPTOMS */}
          {activeTab === "symptoms" && (
            <div className="zenvyra-enter space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#F3D2DF] bg-white p-1">
                  {(["All", "Active", "Severe", "Moderate", "Mild"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSymptomFilter(f)}
                      className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                        symptomFilter === f
                          ? "bg-[#DB2777] text-white"
                          : "text-[#6B2741] hover:bg-[#FFF5F7]"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <span className="text-[13px] font-semibold text-[#8C4B64]">
                  Showing {filteredSymptoms.length} of {PCOS_SYMPTOMS.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {filteredSymptoms.map((s) => {
                  const e = profile.pcos[s.key];
                  const isYes = e.present === "Yes";
                  return (
                    <div
                      key={s.key}
                      className={`rounded-2xl border p-4 ${
                        isYes
                          ? "border-[#E99BC0] bg-gradient-to-b from-white to-[#FFF4F8]"
                          : "border-[#F3D2DF] bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] font-semibold text-[#3B0A1F]">{s.label}</p>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isYes ? "bg-[#DB2777] text-white" : "bg-[#FCE7F3] text-[#8C4B64]"
                          }`}
                        >
                          {e.present || "Unset"}
                        </span>
                      </div>
                      {isYes && (
                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11.5px]">
                          <span className="rounded-lg bg-white px-2.5 py-1 font-semibold text-[#9D174D] ring-1 ring-[#F3D2DF]">
                            {e.severity || "Severity unset"}
                          </span>
                          <span className="rounded-lg bg-white px-2.5 py-1 font-semibold text-[#6B2741] ring-1 ring-[#F3D2DF]">
                            {e.frequency || "Freq unset"}
                          </span>
                          {e.duration && (
                            <span className="rounded-lg bg-[#FCE7F3] px-2.5 py-1 font-semibold text-[#831843]">
                              {e.duration}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={CARD}>
                <h3 className="mb-4 text-[16px] font-semibold text-[#3B0A1F]">
                  9-Symptom Tracking Scorecard (Total: {totalTrackingScore} / 45)
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {TRACKING_SYMPTOMS.map((item) => {
                    const v = profile.symptomScale[item.key] ?? 0;
                    return (
                      <div key={item.key} className="rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[14px] font-semibold text-[#3B0A1F]">{item.label}</span>
                          <span className="text-[14px] font-bold text-[#BE185D]">{v} / 5</span>
                        </div>
                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F8DCE6]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#F9A8D4] to-[#DB2777]"
                            style={{ width: `${(v / 5) * 100}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#8C4B64]">{item.scaleHint}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB: BODY & NUTRITION */}
          {activeTab === "body" && (
            <div className="zenvyra-enter space-y-6">
              <div className="overflow-hidden rounded-[26px] border border-[#F0BDD1] bg-gradient-to-br from-[#FFF0F6] via-white to-[#FCE7F3] p-6">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#BE185D]">
                  BMI & Body Metrics
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <span className="text-[42px] font-bold leading-none text-[#3B0A1F]">
                    {bmiInfo.value || "—"}
                  </span>
                  {bmiInfo.category && (
                    <span className="rounded-full bg-white px-3.5 py-1 text-[12.5px] font-bold text-[#BE185D] shadow-sm">
                      {bmiInfo.category}
                    </span>
                  )}
                </div>
                <div className="relative mt-4 h-3 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#FBCFE8] via-[#F472B6] via-60% to-[#9D174D]">
                  {bmiMarkerPct !== null && (
                    <span
                      className="absolute top-1/2 h-5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#3B0A1F] bg-white shadow"
                      style={{ left: `${bmiMarkerPct}%` }}
                    />
                  )}
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    ["Weight", profile.body.currentWeight || profile.personal.weight, "kg"],
                    ["Height", profile.body.height || profile.personal.height, "cm"],
                    ["Waist", profile.body.waistCm, "cm"],
                    ["Hip", profile.body.hipCm, "cm"],
                    ["Steps", profile.body.dailySteps, "/day"],
                    ["Exercise", profile.body.exerciseDuration, "min/d"],
                  ].map(([label, val, unit]) => (
                    <div key={label} className="rounded-2xl bg-white/90 p-3">
                      <p className="text-[10.5px] font-bold uppercase text-[#8C4B64]">{label}</p>
                      <p className="mt-0.5 text-[15px] font-bold text-[#3B0A1F]">
                        {val ? `${val} ${unit}` : "—"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className={CARD}>
                  <h3 className="mb-4 text-[16px] font-semibold text-[#3B0A1F]">Daily meal timeline</h3>
                  <div className="space-y-3">
                    {[
                      ["Breakfast", profile.nutrition.breakfastFood, profile.nutrition.breakfastTime],
                      ["Lunch", profile.nutrition.lunchFood, profile.nutrition.lunchTime],
                      ["Dinner", profile.nutrition.dinnerFood, profile.nutrition.dinnerTime],
                      ["Snacks", profile.nutrition.snacks, ""],
                    ].map(([meal, food, time]) => (
                      <div key={meal} className="flex items-start justify-between gap-3 rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-3.5">
                        <div>
                          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#BE185D]">{meal}</p>
                          <p className="mt-0.5 text-[14px] font-medium text-[#3B0A1F]">{food || "Not recorded"}</p>
                        </div>
                        {time && (
                          <span className="shrink-0 rounded-lg bg-[#FCE7F3] px-2.5 py-1 text-[11.5px] font-bold text-[#9D174D]">
                            {time}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div className={CARD}>
                  <h3 className="mb-4 text-[16px] font-semibold text-[#3B0A1F]">Nutrition & vitals summary</h3>
                  <dl className="grid grid-cols-2 gap-3 text-[13.5px]">
                    {[
                      ["Diet type", profile.nutrition.dietType],
                      ["Sugar intake", profile.nutrition.sugarIntake],
                      ["Water intake", profile.nutrition.waterIntake],
                      ["Dairy intake", profile.nutrition.dairyIntake],
                      ["Cravings", profile.nutrition.foodCravings === "Other" ? profile.nutrition.foodCravingsOther || "Other" : profile.nutrition.foodCravings],
                      ["Activity", profile.body.activityLevel],
                      ["Weight trend", profile.body.weightChanges],
                      ["Blood pressure", profile.body.bloodPressure],
                    ].map(([label, val]) => (
                      <div key={label} className="rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-3">
                        <dt className="text-[11px] font-semibold uppercase text-[#8C4B64]">{label}</dt>
                        <dd className="mt-0.5 font-bold text-[#3B0A1F]">{val || "—"}</dd>
                      </div>
                    ))}
                  </dl>
                  {profile.nutrition.foodAllergies && (
                    <div className="mt-3 rounded-2xl border border-[#F0BDD1] bg-[#FFF0F6] p-3 text-[13px] text-[#5C1A36]">
                      <strong>Allergies:</strong> {profile.nutrition.foodAllergies}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: MENTAL & SLEEP */}
          {activeTab === "mental" && (
            <div className="zenvyra-enter space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Daily mood", profile.mentalSleep.dailyMood || "Not set"],
                  ["Stress level", `${profile.mentalSleep.stressLevel} / 10`],
                  ["Sleep duration", profile.mentalSleep.sleepDurationHours ? `${profile.mentalSleep.sleepDurationHours} hrs` : "—"],
                  ["Sleep quality", profile.mentalSleep.sleepQuality || "Not set"],
                ].map(([label, val]) => (
                  <div key={label} className={CARD}>
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#8C4B64]">{label}</p>
                    <p className="mt-2 text-[24px] font-bold text-[#3B0A1F]">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className={CARD}>
                  <h3 className="mb-4 text-[16px] font-semibold text-[#3B0A1F]">Sleep & mental health details</h3>
                  <dl className="space-y-3 text-[14px]">
                    {[
                      ["Anxiety symptoms", profile.mentalSleep.anxietySymptoms],
                      ["Anxiety details", profile.mentalSleep.anxietyDetails],
                      ["Difficulty falling asleep", profile.mentalSleep.difficultyFallingAsleep],
                      ["Daytime tiredness", profile.mentalSleep.daytimeTiredness],
                      ["Emotional eating", profile.mentalSleep.emotionalEating],
                    ].map(([label, val]) => (
                      <div key={label} className="flex items-center justify-between gap-4 border-b border-[#F7DCE7] pb-2.5 last:border-0">
                        <dt className="text-[#6B2741]">{label}</dt>
                        <dd className="text-right font-semibold text-[#3B0A1F]">{val || "—"}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className={CARD}>
                  <h3 className="mb-4 text-[16px] font-semibold text-[#3B0A1F]">Medication & treatment</h3>
                  {profile.medication.takingMedication === "Yes" ? (
                    <dl className="space-y-3 text-[14px]">
                      {[
                        ["Medication", profile.medication.medicationName],
                        ["Dosage", profile.medication.dosage],
                        ["Frequency", profile.medication.frequency],
                        ["Start date", profile.medication.startDate],
                        ["Doctor", profile.medication.prescribingDoctor],
                        ["Reminders", profile.medication.missedReminders],
                        ["Side effects", profile.medication.sideEffects],
                      ].map(([label, val]) => (
                        <div key={label} className="flex items-center justify-between gap-4 border-b border-[#F7DCE7] pb-2.5 last:border-0">
                          <dt className="text-[#6B2741]">{label}</dt>
                          <dd className="text-right font-semibold text-[#3B0A1F]">{val || "—"}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="rounded-2xl border border-dashed border-[#EAB6CA] bg-[#FFF8FA] p-6 text-center text-[13.5px] text-[#7A3B55]">
                      No active medications recorded in your intake profile.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: FULL AI ASSISTANT */}
          {activeTab === "ai" && (
            <div className="zenvyra-enter">
              <AiAssistantPanel
                profileSummary={profileSummary}
                userName={profile.personal.fullName || user.fullName}
                initialQuestion={aiQuickQuestion}
                onClearInitialQuestion={() => setAiQuickQuestion(null)}
              />
            </div>
          )}

          {/* TAB: LIVE INSIGHTS */}
          {activeTab === "insights" && (
            <div className="zenvyra-enter space-y-5">
              <div className={CARD}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#3B0A1F]">
                      Real-time medical literature (PubMed)
                    </h2>
                    <p className="text-[13px] text-[#8C4B64]">
                      {insightsOnline === false
                        ? "Offline or temporarily unreachable — retry with Live data."
                        : `Live internet results for "${insightTopic}"${
                            insightsFetchedAt ? ` · Updated ${insightsFetchedAt}` : ""
                          }`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadLiveInsights(insightTopic)}
                    disabled={insightsLoading}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    {insightsLoading ? "Fetching…" : "Refresh live"}
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {INSIGHT_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setInsightTopic(t)}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                        insightTopic === t
                          ? "border-[#DB2777] bg-[#DB2777] text-white"
                          : "border-[#F3D2DF] bg-[#FFF9FB] text-[#6B2741] hover:bg-[#FCE7F3]"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {reference && (
                <a
                  href={reference.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-[24px] border border-[#F0BDD1] bg-gradient-to-r from-[#FFF0F6] to-[#FCE7F3] p-5 transition hover:border-[#DB2777]"
                >
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#9D174D]">
                    {reference.source} live summary
                  </span>
                  <h3 className="mt-2 text-[17px] font-semibold text-[#3B0A1F]">
                    {reference.title} ↗
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#6B2741]">
                    {reference.extract}
                  </p>
                </a>
              )}

              {insightsLoading ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-32 animate-pulse rounded-3xl bg-[#FCE7F3]/60" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {articles.map((a) => (
                    <a
                      key={a.id}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${CARD} group flex flex-col justify-between transition hover:-translate-y-0.5 hover:border-[#E69EC0]`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#FCE7F3] px-2.5 py-0.5 text-[11px] font-bold text-[#9D174D]">
                            PubMed · {a.publishedDate}
                          </span>
                          <span className="text-[12px] text-[#BE185D]">↗</span>
                        </div>
                        <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-[#3B0A1F] group-hover:text-[#BE185D]">
                          {a.title}
                        </h3>
                        <p className="mt-1.5 text-[12.5px] text-[#8C4B64]">
                          {a.authors}
                        </p>
                      </div>
                      <p className="mt-3 border-t border-[#F7DCE7] pt-2.5 text-[12px] font-medium text-[#6B2741]">
                        {a.journal}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: HEALTH PROFILE */}
          {activeTab === "profile" && (
            <div className="zenvyra-enter space-y-5">
              <div className={`${CARD} flex flex-wrap items-center justify-between gap-4`}>
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F472B6] to-[#DB2777] text-[20px] font-bold text-white">
                    {initials}
                  </span>
                  <div>
                    <h2 className="text-[20px] font-semibold text-[#3B0A1F]">
                      {profile.personal.fullName || user.fullName}
                    </h2>
                    <p className="text-[13.5px] text-[#8C4B64]">
                      {profile.personal.email || user.email} · {profile.personal.city || "City unset"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    Download JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="cursor-pointer rounded-xl border border-[#F3D2DF] bg-[#FFF9FB] px-4 py-2 text-[13px] font-semibold text-[#6B2741]"
                  >
                    Print summary
                  </button>
                </div>
              </div>

              <div className={CARD}>
                <h3 className="mb-4 text-[16px] font-semibold text-[#3B0A1F]">
                  Personal information
                </h3>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-[13.5px]">
                  {[
                    ["Full name", profile.personal.fullName],
                    ["Date of birth", profile.personal.dateOfBirth],
                    ["Age", profile.personal.age ? `${profile.personal.age} yrs` : ""],
                    ["Height", profile.personal.height ? `${profile.personal.height} cm` : ""],
                    ["Weight", profile.personal.weight ? `${profile.personal.weight} kg` : ""],
                    ["City", profile.personal.city],
                    ["Email", profile.personal.email],
                    ["Mobile", profile.personal.mobileNumber],
                    ["Language", profile.personal.preferredLanguage],
                    ["Marital status", profile.personal.maritalStatus],
                    ["Occupation", profile.personal.occupation],
                    ["Account role", user.role],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] p-3.5">
                      <dt className="text-[11px] font-semibold uppercase text-[#8C4B64]">{label}</dt>
                      <dd className="mt-0.5 truncate font-semibold text-[#3B0A1F]">{val || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Slide-Over AI Bot Drawer (Accessible from ANY tab via Top Navbar) */}
      {aiDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#3B0A1F]/35 backdrop-blur-[2px]"
          onClick={() => setAiDrawerOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-[460px] flex-col bg-[#FFF7FA] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#BE185D]">
                Quick AI Assistant
              </span>
              <button
                type="button"
                onClick={() => setAiDrawerOpen(false)}
                aria-label="Close AI drawer"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white text-[#8C4B64] shadow-sm hover:text-[#9D174D]"
              >
                ✕
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <AiAssistantPanel
                compact
                profileSummary={profileSummary}
                userName={profile.personal.fullName || user.fullName}
                initialQuestion={aiQuickQuestion}
                onClearInitialQuestion={() => setAiQuickQuestion(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
