"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";
import { formatCurrency } from "@/lib/utils";

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { state } = useSpa();
  const sym = state.settings.currencySymbol;
  const service = state.services.find((s) => s.id === id);

  if (!service) {
    return (
      <PublicShell>
        <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-5">
          <h1 className="font-serif text-3xl font-medium">Treatment Not Found</h1>
          <Link
            href="/services"
            className="inline-block px-7 py-3 bg-[#16110d] text-[#faf8f4] text-xs font-medium tracking-[0.08em] uppercase"
          >
            Return to Menu
          </Link>
        </div>
      </PublicShell>
    );
  }

  const category = state.serviceCategories.find((c) => c.id === service.categoryId);
  const eligible = state.staff.filter((st) => service.eligibleStaffIds.includes(st.id));

  return (
    <PublicShell>
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-10">
        <Link
          href="/services"
          className="inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.08em] text-[#8a7f74] hover:text-[#171412] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Treatments
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#ece7de] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={service.image} alt={service.name} className="w-full h-full object-cover" />
          </div>

          <div className="lg:col-span-6 space-y-7">
            <div className="space-y-3 border-b border-[#e8e2d8] pb-6">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">
                {category?.name ?? "Spa Treatment"}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
                {service.name}
              </h1>
              <div className="flex items-baseline gap-6 pt-1">
                <span className="text-xl font-medium text-[#171412]">
                  {formatCurrency(service.price, sym)}
                </span>
                <span className="text-[13px] text-[#8a7f74]">{service.duration} minutes</span>
              </div>
            </div>

            <p className="text-[14px] text-[#5a5149] leading-relaxed">{service.description}</p>

            {service.benefits.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#8a7f74]">
                  What to Expect
                </h3>
                <ul className="divide-y divide-[#ece6dc] border-y border-[#ece6dc]">
                  {service.benefits.map((b, i) => (
                    <li key={i} className="py-2.5 text-[13px] text-[#3a332d]">
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {eligible.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#8a7f74]">
                  Practitioners
                </h3>
                <div className="flex flex-wrap gap-5">
                  {eligible.map((st) => (
                    <div key={st.id} className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={st.avatar} alt={st.name} className="w-9 h-9 rounded-full object-cover object-top" />
                      <div>
                        <div className="text-[13px] font-medium text-[#171412]">{st.name}</div>
                        <div className="text-[11px] text-[#8a7f74]">{st.designation}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2">
              <Link
                href={`/book?service=${service.id}`}
                className="inline-block w-full sm:w-auto text-center px-8 py-3.5 bg-[#16110d] text-[#faf8f4] text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-[#2c221b] transition-colors"
              >
                Book This Treatment
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
