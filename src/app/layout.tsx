import type { Metadata } from "next";
import { Toaster } from "sonner";
import { SpaProvider } from "@/context/SpaContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Softuition IT Solutions — Spa Management System & Online Booking",
  description:
    "Complete Spa & Massage Parlour Management System with Admin Dashboard, CRM, Memberships, Appointment Scheduling, Billing, Staff, Expenses, Reports & Public Online Booking Portal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-[#f7f5f1] text-[#171412] font-sans">
        <SpaProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#16110d",
                color: "#fff",
                borderRadius: "9999px",
                padding: "12px 20px",
                fontSize: "13px",
                border: "1px solid #2e2620",
              },
            }}
          />
        </SpaProvider>
      </body>
    </html>
  );
}
