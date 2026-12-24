"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import ConfirmDialog from "@/app/components/ConfirmDialog";

export default function LogoutButton() {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);

  const performLogout = async () => {
    try {
      if (typeof window !== "undefined") {
        try {
          sessionStorage.clear();
        } catch {}
      }
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <>
      <button
        suppressHydrationWarning
        onClick={() => setShowConfirm(true)}
        className="w-[38px] h-[38px] md:w-10 md:h-10 rounded-xl shadow-sm bg-white text-slate-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center border border-slate-200 transition-all duration-300 ml-1 cursor-pointer"
        title="Logout"
        aria-label="Logout"
      >
        <LogOut size={18} />
      </button>
      <ConfirmDialog
        open={showConfirm}
        icon="logout"
        title="Confirm Logout"
        message="Are you sure you want to log out of Aspire CRM?"
        confirmLabel="Logout"
        cancelLabel="Cancel"
        onCancel={() => setShowConfirm(false)}
        onConfirm={() => {
          setShowConfirm(false);
          void performLogout();
        }}
      />
    </>
  );
}
