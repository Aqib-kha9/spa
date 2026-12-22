"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";
import { formatCurrency } from "@/lib/utils";

export default function PublicServicesPage() {
  const { state } = useSpa();
  const [catId, setCatId] = useState("all");
  const [search, setSearch] = useState("");
  const sym = state.settings.currencySymbol;

  const list = useMemo(() => {
    return state.services.filter((s) => {
      if (!s.available || !s.onlineBookingEnabled) return false;
      if (catId !== "all" && s.categoryId !== catId) return false;
      if (search.trim() && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [state.services, catId, search]);

  return (
    <PublicShell>
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Treatment Menu</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171412]">
            Spa &amp; Massage Services
          </h1>
          <p className="text-[14px] text-[#6f665d] leading-relaxed">
            Explore our complete selection of massages, body rituals, facials, and classical therapies.
          </p>
        </div>

        {/* Clean underline category filter bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-[#e8e2d8] pb-4">
          <div className="flex flex-wrap gap-6">
            <button
              onClick={() => setCatId("all")}
              className={`text-[13px] pb-2 -mb-[17px] border-b transition-colors cursor-pointer ${
                catId === "all"
                  ? "border-[#171412] text-[#171412] font-medium"
                  : "border-transparent text-[#8a7f74] hover:text-[#171412]"
              }`}
            >
              All
            </button>
            {state.serviceCategories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCatId(c.id)}
                className={`text-[13px] pb-2 -mb-[17px] border-b transition-colors cursor-pointer ${
                  catId === c.id
                    ? "border-[#171412] text-[#171412] font-medium"
                    : "border-transparent text-[#8a7f74] hover:text-[#171412]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-[#9a9086] absolute left-0 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search treatments..."
              className="w-full bg-transparent border-b border-[#d8d0c4] pl-6 py-1.5 text-[13px] text-[#171412] placeholder:text-[#9a9086] focus:outline-none focus:border-[#171412]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {list.map((srv) => {
            const category = state.serviceCategories.find((c) => c.id === srv.categoryId)?.name;
            return (
              <div key={srv.id} className="flex flex-col">
                <Link href={`/services/${srv.id}`} className="block aspect-[4/3] bg-[#ece7de] overflow-hidden mb-5 group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={srv.image}
                    alt={srv.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                  />
                </Link>
                <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#e8e2d8]">
                  <Link href={`/services/${srv.id}`} className="font-serif text-xl font-medium text-[#171412] hover:text-[#7c5829] transition-colors">
                    {srv.name}
                  </Link>
                  <span className="text-[14px] font-medium text-[#171412] shrink-0">
                    {formatCurrency(srv.price, sym)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] text-[#8a7f74] pt-2.5">
                  <span>{category ?? "Spa"}</span>
                  <span>{srv.duration} minutes</span>
                </div>
                <p className="text-[13px] text-[#6f665d] leading-relaxed mt-2.5 line-clamp-2 flex-1">
                  {srv.description}
                </p>
                <div className="flex items-center gap-6 pt-4 mt-2">
                  <Link
                    href={`/book?service=${srv.id}`}
                    className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#171412] border-b border-[#171412] pb-0.5 hover:text-[#6f665d] hover:border-[#6f665d]"
                  >
                    Book Session
                  </Link>
                  <Link
                    href={`/services/${srv.id}`}
                    className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#8a7f74] hover:text-[#171412]"
                  >
                    Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PublicShell>
  );
}
