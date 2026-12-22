"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";
import { formatTime12h } from "@/lib/utils";

export default function ContactPage() {
  const { state, addInquiry } = useSpa();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addInquiry({ name, email, phone, subject, message });
    toast.success("Your message has been received by our reception desk.");
    setName("");
    setEmail("");
    setPhone("");
    setSubject("");
    setMessage("");
  };

  const waLink = `https://wa.me/${state.settings.whatsapp.replace(/[^0-9]/g, "")}`;

  return (
    <PublicShell>
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-14">
        <div className="max-w-2xl space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Contact</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171412]">
            Visit or Write to Us
          </h1>
          <p className="text-[14px] text-[#6f665d] leading-relaxed">
            Reach our reception desk for appointments, memberships, or private suite requests.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 border-t border-[#e8e2d8] pt-12">
          <div className="lg:col-span-5 space-y-10">
            <div className="space-y-2">
              <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#8a7f74]">Location</h3>
              <p className="text-[14px] text-[#171412] leading-relaxed">
                {state.settings.address}
                <br />
                {state.settings.city}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#8a7f74]">Reception</h3>
              <p className="text-[14px] text-[#171412]">{state.settings.phone}</p>
              <p className="text-[14px] text-[#6f665d]">{state.settings.email}</p>
              <div className="pt-1">
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[12px] font-medium tracking-[0.06em] uppercase text-[#171412] border-b border-[#171412] pb-0.5 hover:text-[#6f665d] hover:border-[#6f665d]"
                >
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#8a7f74]">Hours</h3>
              <div className="divide-y divide-[#ece6dc] border-y border-[#ece6dc]">
                {state.settings.operatingHours.map((d) => (
                  <div key={d.day} className="flex justify-between py-2.5 text-[13px]">
                    <span className="text-[#171412]">{d.day}</span>
                    <span className="text-[#6f665d]">
                      {d.isOff ? "Closed" : `${formatTime12h(d.start)} – ${formatTime12h(d.end)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-12">
            <form onSubmit={handleSubmit} className="space-y-6">
              <h3 className="font-serif text-2xl font-medium text-[#171412]">Send an Inquiry</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">Name *</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full bg-transparent border-b border-[#d4cbbe] py-2.5 text-[14px] focus:outline-none focus:border-[#171412]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">Phone *</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="w-full bg-transparent border-b border-[#d4cbbe] py-2.5 text-[14px] focus:outline-none focus:border-[#171412]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">Email *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full bg-transparent border-b border-[#d4cbbe] py-2.5 text-[14px] focus:outline-none focus:border-[#171412]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">Subject *</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                    className="w-full bg-transparent border-b border-[#d4cbbe] py-2.5 text-[14px] focus:outline-none focus:border-[#171412]"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.14em] text-[#8a7f74]">Message *</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={4}
                  className="w-full bg-transparent border-b border-[#d4cbbe] py-2.5 text-[14px] focus:outline-none focus:border-[#171412] resize-none"
                />
              </div>
              <button
                type="submit"
                className="px-8 py-3 bg-[#16110d] text-[#faf8f4] text-[12px] font-medium tracking-[0.08em] uppercase hover:bg-[#2c221b] transition-colors cursor-pointer"
              >
                Send Message
              </button>
            </form>

            <div className="border border-[#e8e2d8] bg-[#ece7de] h-72 overflow-hidden">
              <iframe
                title="Studio Location Map"
                src={state.settings.mapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
