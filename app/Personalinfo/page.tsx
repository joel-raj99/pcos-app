import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/route-guard";
import PersonalInfoWizard from "./PersonalInfoWizard";

export const metadata: Metadata = {
  title: "Personal & Health Profile — Zenvyra",
  description:
    "Complete your 9-step Zenvyra health profile covering personal details, menstrual patterns, PCOS symptoms, nutrition, sleep, medication, fertility, and symptom tracking.",
};

async function PersonalInfoContent() {
  const user = await requireSession("/Personalinfo");
  if (user.onboardingCompleted) {
    redirect("/Dashboard");
  }

  return (
    <PersonalInfoWizard
      user={{
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      }}
    />
  );
}

export default function PersonalInfoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh w-full bg-[#FFF5F7] px-4 py-10 sm:px-6">
          <div className="mx-auto h-96 max-w-4xl animate-pulse rounded-[28px] bg-[#FCE7F3]/70" />
        </div>
      }
    >
      <PersonalInfoContent />
    </Suspense>
  );
}
