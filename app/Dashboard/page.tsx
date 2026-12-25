import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/route-guard";
import DashboardClient from "./DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard — Zenvyra AI",
  description:
    "Your modern PCOS health dashboard powered by your personal intake profile, live PubMed research, and Zenvyra AI assistant.",
};

async function DashboardContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ error?: string }>;
}) {
  const user = await requireOnboardedUser("/Dashboard");
  const params = await searchParamsPromise;

  return (
    <DashboardClient
      user={{
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      }}
      showForbidden={params.error === "forbidden"}
    />
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh w-full bg-[#FFF7FA] p-6">
          <div className="mx-auto h-[520px] max-w-6xl animate-pulse rounded-[28px] bg-[#FCE7F3]/70" />
        </div>
      }
    >
      <DashboardContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
