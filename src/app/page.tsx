"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";
import { formatCurrency, formatTime12h } from "@/lib/utils";

export default function HomePage() {
  const { state } = useSpa();
  const sym = state.settings.currencySymbol;
  const featuredServices = state.services
    .filter((s) => s.available && s.onlineBookingEnabled)
    .slice(0, 6);
  const packages = state.packages
    .filter((p) => p.available && p.onlineBookingEnabled)
    .slice(0, 3);
  const plans = state.membershipPlans.filter((p) => p.active).slice(0, 3);
  const therapists = state.staff
    .filter((s) => s.designation !== "Receptionist" && s.status === "Active")
    .slice(0, 4);

  const todayHours = state.settings.operatingHours.find((d) => d.day === "Mon");

  return (
    <PublicShell>
      {/* Editorial Hero — clean typography + expansive uninterrupted photography */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-14 lg:pt-20 pb-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-10 lg:mb-14">
          <div className="lg:col-span-8">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74] mb-4">
              Holistic Spa &amp; Bodywork
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[62px] font-medium leading-[1.08] tracking-[-0.015em] text-[#171412]">
              A quiet sanctuary for deep rest and renewal.
            </h1>
          </div>
          <div className="lg:col-span-4 space-y-5 lg:pb-1">
            <p className="text-[14px] leading-relaxed text-[#6f665d]">
              Thoughtful massage therapies, classical Ayurvedic rituals, and botanical skincare delivered at an unhurried pace.
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/book"
                className="inline-flex items-center justify-center px-7 py-3 bg-[#16110d] text-[#faf8f4] text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-[#2c221b] transition-colors"
              >
                Book Appointment
              </Link>
              <Link
                href="/services"
                className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#171412] border-b border-[#171412] pb-1 hover:text-[#6f665d] hover:border-[#6f665d] transition-colors"
              >
                Explore Menu
              </Link>
            </div>
          </div>
        </div>

        <div className="w-full aspect-[16/9] sm:aspect-[16/7.5] overflow-hidden bg-[#ece7de]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1800&q=85&auto=format&fit=crop"
            alt="Calm candle-lit treatment space at Softuition IT Solutions"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Philosophy Statement */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 border-t border-[#e8e2d8]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#8a7f74]">
              Our Approach
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-5 max-w-2xl">
            <p className="font-serif text-2xl sm:text-3xl leading-[1.4] text-[#171412] font-normal">
              Every session begins with listening — understanding your tension, skin sensitivities, and preferred rhythm before a single drop of warm oil is poured.
            </p>
            <p className="text-[14px] leading-relaxed text-[#6f665d]">
              We work in quiet private rooms with freshly pressed botanical oils, warm cotton linens, and therapists trained in traditional healing modalities. No rush, no noise, no shortcuts.
            </p>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 text-[12px] font-medium tracking-[0.06em] uppercase text-[#171412] border-b border-[#171412]/40 pb-1 hover:border-[#171412] transition-colors"
            >
              Read Our Story <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Curated Treatments Gallery */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 border-t border-[#e8e2d8]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74] mb-2">
              Treatment Menu
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
              Signature Therapies
            </h2>
          </div>
          <Link
            href="/services"
            className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#171412] border-b border-[#171412]/40 pb-1 hover:border-[#171412] transition-colors self-start sm:self-auto"
          >
            View All Treatments
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {featuredServices.map((srv) => {
            const category = state.serviceCategories.find((c) => c.id === srv.categoryId)?.name;
            return (
              <Link
                key={srv.id}
                href={`/services/${srv.id}`}
                className="group flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#ece7de] mb-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={srv.image}
                    alt={srv.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
                <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#e8e2d8]">
                  <h3 className="font-serif text-xl font-medium text-[#171412] group-hover:text-[#7c5829] transition-colors">
                    {srv.name}
                  </h3>
                  <span className="text-[14px] font-medium text-[#171412] shrink-0">
                    {formatCurrency(srv.price, sym)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] text-[#8a7f74] pt-2.5">
                  <span>{category ?? "Spa"}</span>
                  <span>{srv.duration} minutes</span>
                </div>
                <p className="text-[13px] text-[#6f665d] leading-relaxed mt-2.5 line-clamp-2">
                  {srv.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Packages Editorial Split */}
      {packages.length > 0 && (
        <section className="bg-[#f3efe8] border-y border-[#e6dfd3]">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5 aspect-[4/5] overflow-hidden bg-[#e8e1d5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=1000&q=85&auto=format&fit=crop"
                alt="Warm oil Ayurvedic ritual"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 space-y-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74] mb-2">
                  Extended Rituals
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
                  Curated Spa Journeys
                </h2>
              </div>

              <div className="divide-y divide-[#ddd5c7] border-y border-[#ddd5c7]">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 max-w-lg">
                      <h3 className="font-serif text-xl font-medium text-[#171412]">
                        {pkg.name}
                      </h3>
                      <p className="text-[13px] text-[#6f665d] leading-relaxed">
                        {pkg.description}
                      </p>
                      <p className="text-[12px] text-[#8a7f74] pt-1">
                        {pkg.duration} minutes ·{" "}
                        {pkg.serviceIds
                          .map((sid) => state.services.find((s) => s.id === sid)?.name)
                          .filter(Boolean)
                          .join(" + ")}
                      </p>
                    </div>
                    <div className="sm:text-right shrink-0 space-y-2">
                      <div className="text-base font-medium text-[#171412]">
                        {formatCurrency(pkg.packagePrice, sym)}
                      </div>
                      <Link
                        href={`/book?package=${pkg.id}`}
                        className="inline-block text-[11px] font-medium tracking-[0.08em] uppercase text-[#171412] border-b border-[#171412]/50 pb-0.5 hover:border-[#171412]"
                      >
                        Reserve
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Calm Membership Plans */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74] mb-2">
              Ongoing Care
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
              Memberships
            </h2>
          </div>
          <Link
            href="/memberships"
            className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#171412] border-b border-[#171412]/40 pb-1 hover:border-[#171412] self-start sm:self-auto"
          >
            Compare All Plans
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#e8e2d8]">
          {plans.map((p) => (
            <div
              key={p.id}
              className="p-8 lg:p-10 bg-[#faf8f4] border-r border-b border-[#e8e2d8] flex flex-col justify-between space-y-8"
            >
              <div className="space-y-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-[#8a7f74]">
                  {p.validity} · {p.durationDays} days
                </div>
                <h3 className="font-serif text-2xl font-medium text-[#171412]">
                  {p.name}
                </h3>
                <div className="text-2xl font-medium text-[#171412]">
                  {formatCurrency(p.price, sym)}
                </div>
                <p className="text-[13px] text-[#6f665d] leading-relaxed">
                  {p.description}
                </p>
                <ul className="space-y-2 pt-3 border-t border-[#ece6dc] text-[13px] text-[#4f473f]">
                  {p.benefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <Link
                href="/memberships"
                className="text-center py-3 border border-[#16110d] text-[#16110d] text-[11px] font-medium tracking-[0.1em] uppercase hover:bg-[#16110d] hover:text-[#faf8f4] transition-colors"
              >
                Inquire
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Therapists */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20 border-t border-[#e8e2d8]">
        <div className="mb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74] mb-2">
            Practitioners
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
            Our Therapists
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {therapists.map((t) => (
            <div key={t.id} className="space-y-4">
              <div className="aspect-[3/4] overflow-hidden bg-[#ece7de]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={t.avatar}
                  alt={t.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-medium text-[#171412]">
                  {t.name}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">
                  {t.designation}
                </p>
                <p className="text-[13px] text-[#6f665d] pt-1 leading-relaxed">
                  {t.specialization}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Calm Visit / Reservation Strip */}
      <section className="border-t border-[#e8e2d8] bg-[#f3efe8]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">
              Reservations
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">
              Plan your visit to {state.settings.businessName}.
            </h2>
            <p className="text-[13px] text-[#6f665d] pt-1">
              {state.settings.address}, {state.settings.city}
              {todayHours && !todayHours.isOff
                ? ` · Open ${formatTime12h(todayHours.start)} – ${formatTime12h(todayHours.end)}`
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/book"
              className="px-8 py-3.5 bg-[#16110d] text-[#faf8f4] text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-[#2c221b] transition-colors"
            >
              Reserve Online
            </Link>
            <Link
              href="/contact"
              className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#171412] border-b border-[#171412]/50 pb-1 hover:border-[#171412]"
            >
              Contact Desk
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
