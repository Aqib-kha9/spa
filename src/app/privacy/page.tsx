"use client";

import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";

export default function PrivacyPage() {
  const { state } = useSpa();

  return (
    <PublicShell>
      <section className="max-w-3xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-10">
        <div className="space-y-2 border-b border-[#e8e2d8] pb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Legal</p>
          <h1 className="font-serif text-4xl font-medium text-[#171412]">Privacy Policy</h1>
          <p className="text-[12px] text-[#8a7f74]">{state.settings.businessName}</p>
        </div>
        <div className="space-y-8 text-[14px] text-[#5a5149] leading-relaxed">
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">1. Information We Collect</h2>
            <p>We collect your name, phone number, email address, booking history, and wellness preferences strictly to schedule appointments, manage memberships, and personalize spa treatments.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">2. Communications &amp; Reminders</h2>
            <p>When booking or enrolling in a membership, we send transactional notifications including confirmations, schedule updates, and expiry reminders via email, SMS, or WhatsApp.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">3. Confidentiality</h2>
            <p>We never sell or share guest details with third parties. Internal therapist notes such as allergies and pressure preferences are accessible only to authorized team members.</p>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#171412]">4. Contact</h2>
            <p>For updates or data removal requests, write to <strong>{state.settings.email}</strong> or call <strong>{state.settings.phone}</strong>.</p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
