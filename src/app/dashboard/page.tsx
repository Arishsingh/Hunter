import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardApp } from "@/components/dashboard/dashboard-app";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Dashboard · HUNTER" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardShell />}>
      <Dashboard />
    </Suspense>
  );
}

/** Reads the session, so it streams in behind the Suspense boundary. */
async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  return <DashboardApp user={{ name: user.name, email: user.email, picture: user.picture }} />;
}

function DashboardShell() {
  return (
    <div className="flex h-svh animate-pulse gap-3 bg-[#f2f4f7] p-3">
      <div className="w-11 rounded-full bg-white/70 max-md:hidden" />
      <div className="flex flex-1 flex-col gap-3">
        <div className="h-11 rounded-full bg-white/70" />
        <div className="flex flex-1 gap-3">
          <div className="w-[300px] rounded-[22px] bg-white/70 max-md:hidden" />
          <div className="flex-1 rounded-[26px] bg-white" />
          <div className="w-[290px] rounded-[22px] bg-white/70 max-xl:hidden" />
        </div>
      </div>
    </div>
  );
}
