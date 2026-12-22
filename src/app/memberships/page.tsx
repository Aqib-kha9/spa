"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";
import { Button, Input, Modal, Textarea } from "@/components/ui/Primitives";
import { formatCurrency } from "@/lib/utils";

export default function PublicMembershipsPage() {
  const { state, addInquiry } = useSpa();
  const sym = state.settings.currencySymbol;
  const activePlans = state.membershipPlans.filter((p) => p.active);
  const activePackages = state.packages.filter((p) => p.available && p.onlineBookingEnabled);

  const [enrollPlan, setEnrollPlan] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  const submitEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    addInquiry({
      name,
      phone,
      email,
      subject: `Membership Inquiry: ${enrollPlan}`,
      message: msg || `Interested in enrolling in ${enrollPlan}.`,
    });
    toast.success("Inquiry received. Our reception desk will reach out shortly.");
    setEnrollPlan(null);
    setName("");
    setPhone("");
    setEmail("");
    setMsg("");
  };

  return (
    <PublicShell>
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-20">
        {/* Plans */}
        <div className="space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Ongoing Care</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171412]">
              Memberships
            </h1>
            <p className="text-[14px] text-[#6f665d] leading-relaxed">
              Structured wellness plans designed for guests who prefer regular restorative sessions with priority scheduling.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#e8e2d8]">
            {activePlans.map((p) => (
              <div
                key={p.id}
                className="p-7 bg-[#faf8f4] border-r border-b border-[#e8e2d8] flex flex-col justify-between space-y-8"
              >
                <div className="space-y-3">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#8a7f74]">
                    {p.validity} · {p.durationDays} days
                  </div>
                  <h3 className="font-serif text-2xl font-medium text-[#171412]">{p.name}</h3>
                  <div className="text-xl font-medium text-[#171412]">{formatCurrency(p.price, sym)}</div>
                  <p className="text-[13px] text-[#6f665d] leading-relaxed">{p.description}</p>
                  <ul className="space-y-2 pt-3 border-t border-[#ece6dc] text-[13px] text-[#4f473f]">
                    {p.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => setEnrollPlan(p.name)}
                  className="w-full py-3 border border-[#16110d] text-[#16110d] text-[11px] font-medium tracking-[0.1em] uppercase hover:bg-[#16110d] hover:text-[#faf8f4] transition-colors cursor-pointer"
                >
                  Request Enrollment
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Packages */}
        <div className="space-y-10 border-t border-[#e8e2d8] pt-16">
          <div className="max-w-2xl space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Extended Sessions</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
              Spa Packages
            </h2>
          </div>

          <div className="divide-y divide-[#e8e2d8] border-y border-[#e8e2d8]">
            {activePackages.map((pkg) => {
              const indiv = pkg.serviceIds.reduce(
                (s, id) => s + (state.services.find((x) => x.id === id)?.price ?? 0),
                0
              );
              return (
                <div
                  key={pkg.id}
                  className="py-8 flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  <div className="space-y-2 max-w-2xl">
                    <h3 className="font-serif text-2xl font-medium text-[#171412]">{pkg.name}</h3>
                    <p className="text-[13px] text-[#6f665d] leading-relaxed">{pkg.description}</p>
                    <p className="text-[12px] text-[#8a7f74] pt-1">
                      Includes:{" "}
                      {pkg.serviceIds
                        .map((sid) => state.services.find((x) => x.id === sid)?.name)
                        .filter(Boolean)
                        .join(" · ")}{" "}
                      ({pkg.duration} min)
                    </p>
                  </div>
                  <div className="lg:text-right shrink-0 space-y-3">
                    <div>
                      <div className="text-lg font-medium text-[#171412]">
                        {formatCurrency(pkg.packagePrice, sym)}
                      </div>
                      {indiv > pkg.packagePrice && (
                        <div className="text-[12px] text-[#9a9086] line-through">
                          {formatCurrency(indiv, sym)}
                        </div>
                      )}
                    </div>
                    <Link
                      href={`/book?package=${pkg.id}`}
                      className="inline-block px-6 py-2.5 bg-[#16110d] text-[#faf8f4] text-[11px] font-medium tracking-[0.08em] uppercase hover:bg-[#2c221b] transition-colors"
                    >
                      Book Package
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Modal
        open={Boolean(enrollPlan)}
        onClose={() => setEnrollPlan(null)}
        title={`Inquire about ${enrollPlan}`}
        subtitle="Leave your details and our reception desk will follow up with enrollment options."
        maxWidth="max-w-md"
      >
        <form onSubmit={submitEnroll} className="space-y-4">
          <Input label="Full Name *" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Mobile Number *" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Textarea label="Message (optional)" value={msg} onChange={(e) => setMsg(e.target.value)} />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEnrollPlan(null)}>
              Cancel
            </Button>
            <Button type="submit">Submit Inquiry</Button>
          </div>
        </form>
      </Modal>
    </PublicShell>
  );
}
