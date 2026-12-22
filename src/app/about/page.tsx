"use client";

import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";

export default function AboutPage() {
  const { state } = useSpa();
  const team = state.staff.filter((s) => s.status === "Active");

  return (
    <PublicShell>
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-20">
        {/* Intro Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">About Us</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171412] leading-[1.1]">
              Quiet hospitality rooted in timeless healing.
            </h1>
            <p className="text-[14px] text-[#6f665d] leading-relaxed">
              Situated on Palm Avenue in Bandra West, {state.settings.businessName} brings together classical Kerala Ayurveda, deep muscular bodywork, and calm botanical skincare inside private candle-lit rooms.
            </p>
            <p className="text-[14px] text-[#6f665d] leading-relaxed">
              Every session begins with a short conversation to understand your pressure preference, skin sensitivities, and areas holding fatigue — allowing each treatment to be tailored quietly and thoughtfully.
            </p>
            <div className="pt-2">
              <Link
                href="/book"
                className="inline-block px-7 py-3 bg-[#16110d] text-[#faf8f4] text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-[#2c221b] transition-colors"
              >
                Reserve a Session
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7 aspect-[16/11] overflow-hidden bg-[#ece7de]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?w=1400&q=85&auto=format&fit=crop"
              alt="Treatment suite interior"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Hairline Principles */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#e8e2d8]">
          {[
            {
              title: "Pure Botanicals",
              text: "Cold-pressed oils, saffron infusions, and mineral salts selected for gentleness and natural aroma without synthetic perfumes.",
            },
            {
              title: "Private, Unhurried Rooms",
              text: "Every appointment includes warm freshly laundered cotton linens, calm acoustic isolation, and buffer time between guests.",
            },
            {
              title: "Trained Practitioners",
              text: "Our therapists practice classical Ayurveda, reflexology, Swedish massage, and targeted myofascial release.",
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`py-10 ${idx !== 0 ? "md:pl-10 md:border-l border-[#e8e2d8]" : ""} ${idx !== 2 ? "md:pr-10" : ""} border-b md:border-b-0 border-[#e8e2d8] space-y-3`}
            >
              <h3 className="font-serif text-xl font-medium text-[#171412]">{item.title}</h3>
              <p className="text-[13px] text-[#6f665d] leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>

        {/* Team Grid */}
        <div className="space-y-10 border-t border-[#e8e2d8] pt-16">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74] mb-2">People</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171412]">Our Care Team</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {team.map((t) => (
              <div key={t.id} className="space-y-4">
                <div className="aspect-[4/3] overflow-hidden bg-[#ece7de]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.avatar}
                    alt={t.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="space-y-1 border-b border-[#e8e2d8] pb-4">
                  <h3 className="font-serif text-xl font-medium text-[#171412]">{t.name}</h3>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">{t.designation}</p>
                </div>
                <p className="text-[13px] text-[#6f665d] leading-relaxed">{t.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
