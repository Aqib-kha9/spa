"use client";

import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Primitives";
import { useSpa } from "@/context/SpaContext";

export function AccessDenied({ moduleName }: { moduleName: string }) {
  const { activeRole, setActiveUser, state } = useSpa();
  const adminUser = state.users.find((u) => u.roleId === "role_admin");

  return (
    <div className="bg-white rounded-3xl border border-[#ede9e2] p-12 text-center max-w-lg mx-auto mt-10">
      <div className="w-14 h-14 rounded-full bg-[#fdecee] text-[#d4556b] flex items-center justify-center mx-auto mb-4">
        <ShieldAlert className="w-7 h-7" />
      </div>
      <h2 className="text-lg font-bold text-[#171412]">Restricted Access</h2>
      <p className="text-sm text-[#6f665d] mt-2">
        Your current role (<span className="font-semibold text-[#171412]">{activeRole?.name}</span>) does not have permission to view{" "}
        <span className="font-semibold text-[#171412]">{moduleName}</span>.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        <Link href="/admin">
          <Button variant="secondary">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Button>
        </Link>
        {adminUser && (
          <Button onClick={() => setActiveUser(adminUser.id)}>Switch to Super Admin</Button>
        )}
      </div>
    </div>
  );
}
