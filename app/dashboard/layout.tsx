import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { decrypt } from "@/app/lib/auth";
import DashboardLayoutClient from "@/app/components/DashboardLayoutClient";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div role="status" className="p-5 text-sm text-slate-600">Loading dashboard…</div>}>
      <AuthenticatedDashboard>{children}</AuthenticatedDashboard>
    </Suspense>
  );
}

async function AuthenticatedDashboard({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;
  const session = await decrypt(sessionCookie);

  const role = session?.role || "EMPLOYEE";
  const name = session?.name || "User";

  return (
    <DashboardLayoutClient role={role} name={name}>
      {children}
    </DashboardLayoutClient>
  );
}
