"use client";

import { AdminShell } from "@/components/layout/AdminShell";
import { useSpa } from "@/context/SpaContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { hydrated } = useSpa();

  return (
    <AdminShell>
      {hydrated ? (
        children
      ) : (
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-[#e6e0d6] border-t-[#c88a38] animate-spin" />
            <p className="text-xs font-medium text-[#9a9086]">Loading Softuition IT Solutions Workspace…</p>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
