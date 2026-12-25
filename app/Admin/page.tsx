import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdminUser } from "@/lib/route-guard";
import { listPublicUsers } from "@/lib/users";
import LogoutButton from "../Dashboard/LogoutButton";

export const metadata: Metadata = {
  title: "Admin console — Zenvyra",
  description: "Role-protected user management console for Zenvyra admins.",
};

async function AdminContent() {
  await requireAdminUser("/Admin");

  const users = await listPublicUsers();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 py-6 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F3CDDB] pb-5">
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
        <div className="flex items-center gap-3">
          <Link
            href="/Dashboard"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#F3CDDB] bg-white px-4 text-[13.5px] font-semibold text-[#6B2741] outline-none transition hover:bg-[#FCE7F3]/60 focus-visible:ring-2 focus-visible:ring-[#DB2777]"
          >
            Dashboard
          </Link>
          <LogoutButton />
        </div>
      </header>

      <main className="py-8">
        <div className="rounded-3xl border border-[#F3CDDB] bg-white p-7 shadow-[0_18px_45px_-28px_rgba(190,24,93,0.28)] sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#F3CDDB] bg-[#FCE7F3] px-3 py-1 text-[12px] font-semibold text-[#9D174D]">
                Admin only
              </span>
              <h1 className="mt-3 text-[26px] font-semibold tracking-[-0.03em] text-[#3B0A1F] sm:text-[30px]">
                Registered accounts
              </h1>
              <p className="mt-1 text-[14.5px] text-[#6B2741]">
                Showing {users.length}{" "}
                {users.length === 1 ? "account" : "accounts"} stored in{" "}
                <code className="rounded bg-[#FCE7F3] px-1.5 py-0.5 text-[12.5px] text-[#9D174D]">
                  data/users.json
                </code>
                .
              </p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#F3CDDB]">
            <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
              <thead className="bg-[#FFF5F7] text-[12px] font-semibold uppercase tracking-[0.06em] text-[#8C4B64]">
                <tr>
                  <th className="px-4 py-3">Full name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6D9E5]">
                {users.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#FFF9FB]">
                    <td className="px-4 py-3 font-medium text-[#3B0A1F]">
                      {entry.fullName}
                    </td>
                    <td className="px-4 py-3 text-[#6B2741]">{entry.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold capitalize ${
                          entry.role === "admin"
                            ? "bg-[#DB2777] text-white"
                            : "bg-[#FCE7F3] text-[#9D174D]"
                        }`}
                      >
                        {entry.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#8C4B64]">
                      {new Date(entry.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-dvh w-full bg-[#FFF5F7] text-[#3B0A1F]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
            <div className="h-64 animate-pulse rounded-3xl bg-[#FCE7F3]/70" />
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}
