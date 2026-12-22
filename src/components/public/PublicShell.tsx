"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, MessageCircle } from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import { cn } from "@/lib/utils";

const PUBLIC_NAV = [
  { href: "/about", label: "About" },
  { href: "/services", label: "Treatments" },
  { href: "/memberships", label: "Memberships" },
  { href: "/contact", label: "Contact" },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state } = useSpa();
  const [menuOpen, setMenuOpen] = useState(false);

  const waLink = `https://wa.me/${state.settings.whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    "Hello, I would like to inquire about booking a spa appointment."
  )}`;

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#171412] flex flex-col">
      {/* Quiet Editorial Header */}
      <header className="sticky top-0 z-40 bg-[#faf8f4]/95 backdrop-blur-sm border-b border-[#e8e2d8]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-6">
          <Link href="/" className="group">
            <div className="font-serif text-xl sm:text-[22px] font-medium tracking-[0.02em] text-[#171412] leading-none">
              {state.settings.businessName}
            </div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#8a7f74] mt-1">
              Bandra West · Mumbai
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-9">
            {PUBLIC_NAV.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-[13px] tracking-[0.03em] transition-colors pb-0.5 border-b",
                    active
                      ? "text-[#171412] border-[#171412] font-medium"
                      : "text-[#6f665d] border-transparent hover:text-[#171412]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-6">
            <Link
              href="/admin"
              className="text-[12px] tracking-[0.04em] text-[#8a7f74] hover:text-[#171412] transition-colors"
            >
              Staff Login
            </Link>
            <Link
              href="/book"
              className="inline-flex items-center justify-center px-6 py-2.5 text-[12px] font-medium tracking-[0.08em] uppercase bg-[#16110d] text-[#faf8f4] hover:bg-[#2c221b] transition-colors"
            >
              Book Now
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle Menu"
            className="lg:hidden w-10 h-10 flex items-center justify-center text-[#171412]"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="lg:hidden bg-[#faf8f4] border-t border-[#e8e2d8] px-6 py-6 space-y-4">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="block text-sm text-[#171412] py-1"
            >
              Home
            </Link>
            {PUBLIC_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="block text-sm text-[#171412] py-1"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-4 border-t border-[#e8e2d8] flex flex-col gap-3">
              <Link
                href="/book"
                onClick={() => setMenuOpen(false)}
                className="text-center py-3 bg-[#16110d] text-[#faf8f4] text-xs font-medium tracking-[0.08em] uppercase"
              >
                Book Now
              </Link>
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="text-center py-2.5 border border-[#d8d0c4] text-[#5a5149] text-xs font-medium tracking-[0.06em] uppercase"
              >
                Staff Login
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Calm Architectural Footer */}
      <footer className="bg-[#16110d] text-[#d8cfc4]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20 grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-5 space-y-4">
            <div className="font-serif text-2xl font-medium text-[#faf8f4] tracking-[0.01em]">
              {state.settings.businessName}
            </div>
            <p className="text-[13px] leading-relaxed text-[#a89e94] max-w-sm">
              {state.settings.tagline}. An unhurried retreat for restorative massage, Ayurvedic therapies, and botanical skincare.
            </p>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs tracking-[0.06em] uppercase text-[#e2cda9] border-b border-[#e2cda9]/40 pb-1 hover:border-[#e2cda9] transition-colors mt-2"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Message on WhatsApp
            </a>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9a9086]">
              Explore
            </h4>
            <div className="space-y-2.5 text-[13px]">
              <Link href="/about" className="block text-[#d8cfc4] hover:text-white transition-colors">About</Link>
              <Link href="/services" className="block text-[#d8cfc4] hover:text-white transition-colors">Treatments</Link>
              <Link href="/memberships" className="block text-[#d8cfc4] hover:text-white transition-colors">Memberships</Link>
              <Link href="/book" className="block text-[#d8cfc4] hover:text-white transition-colors">Reservations</Link>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9a9086]">
              Information
            </h4>
            <div className="space-y-2.5 text-[13px]">
              <Link href="/contact" className="block text-[#d8cfc4] hover:text-white transition-colors">Contact</Link>
              <Link href="/terms" className="block text-[#d8cfc4] hover:text-white transition-colors">Terms &amp; Conditions</Link>
              <Link href="/privacy" className="block text-[#d8cfc4] hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/admin" className="block text-[#d8cfc4] hover:text-white transition-colors">Admin Panel</Link>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9a9086]">
              Visit
            </h4>
            <div className="space-y-2 text-[13px] text-[#c6bcb1] leading-relaxed">
              <p>{state.settings.address}<br />{state.settings.city}</p>
              <p>{state.settings.phone}</p>
              <p>{state.settings.email}</p>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#8a7f74]">
            <span>© {new Date().getFullYear()} {state.settings.businessName}</span>
            <span>By appointment &amp; walk-in welcome</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
