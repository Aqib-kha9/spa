"use client";

import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";

export default function TermsPage() {
  const { state } = useSpa();

  return (
    <PublicShell>
      <section className="max-w-3xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-10">
        <div className="space-y-2 border-b border-[#e8e2d8] pb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Legal</p>
          <h1 className="font-serif text-4xl font-medium text-[#171412]">Terms &amp; Conditions</h1>
          <p className="text-[12px] text-[#8a7f74]">{state.settings.businessName}</p>
        </div>
        <div className="space-y-8 text-[14px] text-[#5a5149] leading-relaxed">
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">1. Appointments &amp; Arrival</h2>
            <p>Please arrive 10 minutes before your scheduled appointment time. Late arrivals may result in shortened treatment duration to honor subsequent reservations.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">2. Cancellation &amp; Rescheduling</h2>
            <p>Free cancellation or rescheduling is permitted up to <strong>{state.settings.cancellationCutoffHours} hours</strong> prior to your scheduled session. Late cancellations or no-shows may forfeit advance payments.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">3. Memberships &amp; Packages</h2>
            <p>Memberships are non-transferable and valid until the recorded expiry date. Unused sessions do not carry over beyond the grace period of <strong>{state.settings.gracePeriodDays} days</strong> unless renewed prior to expiry.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">4. Health &amp; Wellness Disclosure</h2>
            <p>Guests are requested to inform our reception or therapist of any medical conditions, allergies, injuries, or pregnancy before treatment begins.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">5. Pricing &amp; Taxes</h2>
            <p>All listed prices are subject to applicable {state.settings.taxName} ({state.settings.taxRate}%) unless marked tax-inclusive.</p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
