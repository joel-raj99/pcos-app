"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/Login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[#F3CDDB] bg-white px-4 text-[13.5px] font-semibold text-[#9D174D] outline-none transition duration-200 hover:border-[#EAABC3] hover:bg-[#FCE7F3]/70 focus-visible:ring-2 focus-visible:ring-[#DB2777] focus-visible:ring-offset-2 disabled:opacity-65"
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
