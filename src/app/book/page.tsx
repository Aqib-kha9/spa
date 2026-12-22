"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  CalendarDays,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useSpa } from "@/context/SpaContext";
import { Button, Input, Textarea } from "@/components/ui/Primitives";
import {
  checkAppointmentConflict,
  computeEndTime,
  formatCurrency,
  formatDate,
  formatTime12h,
  generateTimeSlots,
  todayISO,
} from "@/lib/utils";
import type { Appointment, PaymentMethod } from "@/types";

function BookingWizardInner() {
  const params = useSearchParams();
  const { state, addCustomer, createAppointment } = useSpa();
  const sym = state.settings.currencySymbol;

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [bookingType, setBookingType] = useState<"service" | "package">("service");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [date, setDate] = useState(todayISO());
  const [selectedStaffId, setSelectedStaffId] = useState<string>("any");
  const [startTime, setStartTime] = useState<string>("");

  const [custName, setCustName] = useState("");
  const [custMobile, setCustMobile] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custNotes, setCustNotes] = useState("");

  const [payChoice, setPayChoice] = useState<"spa" | "online">("spa");
  const [onlineMethod, setOnlineMethod] = useState<PaymentMethod>("UPI");
  const [confirmedApt, setConfirmedApt] = useState<Appointment | null>(null);
  const [assignedStaffName, setAssignedStaffName] = useState("");

  // Preselect from URL params (?service=... or ?package=...)
  useEffect(() => {
    const srvParam = params.get("service");
    const pkgParam = params.get("package");
    if (pkgParam && state.packages.some((p) => p.id === pkgParam)) {
      setBookingType("package");
      setSelectedPackageId(pkgParam);
    } else if (srvParam && state.services.some((s) => s.id === srvParam)) {
      setBookingType("service");
      setSelectedServiceIds([srvParam]);
    }
  }, [params, state.services, state.packages]);

  const onlineServices = state.services.filter((s) => s.available && s.onlineBookingEnabled);
  const onlinePackages = state.packages.filter((p) => p.available && p.onlineBookingEnabled);
  const activePkg = onlinePackages.find((p) => p.id === selectedPackageId);

  const duration = useMemo(() => {
    if (bookingType === "package" && activePkg) return activePkg.duration;
    return selectedServiceIds.reduce(
      (s, id) => s + (state.services.find((x) => x.id === id)?.duration ?? 60),
      0
    ) || 60;
  }, [bookingType, activePkg, selectedServiceIds, state.services]);

  const subtotal = useMemo(() => {
    if (bookingType === "package" && activePkg) return activePkg.packagePrice;
    return selectedServiceIds.reduce(
      (s, id) => s + (state.services.find((x) => x.id === id)?.price ?? 0),
      0
    );
  }, [bookingType, activePkg, selectedServiceIds, state.services]);

  const taxAmount = state.settings.taxInclusive
    ? Math.round((subtotal * state.settings.taxRate) / (100 + state.settings.taxRate))
    : Math.round((subtotal * state.settings.taxRate) / 100);
  const grandTotal = state.settings.taxInclusive ? subtotal : subtotal + taxAmount;

  const eligibleStaff = useMemo(() => {
    const therapists = state.staff.filter((s) => s.status === "Active" && s.designation !== "Receptionist");
    if (bookingType === "package" && activePkg?.eligibleStaffIds.length) {
      return therapists.filter((s) => activePkg.eligibleStaffIds.includes(s.id));
    }
    if (selectedServiceIds.length > 0) {
      const m = therapists.filter((s) =>
        selectedServiceIds.every((sid) => {
          const srv = state.services.find((x) => x.id === sid);
          return !srv || srv.eligibleStaffIds.includes(s.id);
        })
      );
      if (m.length > 0) return m;
    }
    return therapists;
  }, [state.staff, state.services, bookingType, activePkg, selectedServiceIds]);

  const timeSlots = useMemo(() => generateTimeSlots("09:30", "19:30", 30), []);

  const slotAvailability = useMemo(() => {
    return timeSlots.map((slot) => {
      const end = computeEndTime(slot, duration);
      if (selectedStaffId === "any") {
        const freeStaff = eligibleStaff.find(
          (st) =>
            !checkAppointmentConflict({
              appointments: state.appointments,
              staff: state.staff,
              leaves: state.leaves,
              staffId: st.id,
              date,
              startTime: slot,
              endTime: end,
            }).conflict
        );
        return { slot, available: Boolean(freeStaff), staffId: freeStaff?.id };
      }
      const res = checkAppointmentConflict({
        appointments: state.appointments,
        staff: state.staff,
        leaves: state.leaves,
        staffId: selectedStaffId,
        date,
        startTime: slot,
        endTime: end,
      });
      return { slot, available: !res.conflict, staffId: !res.conflict ? selectedStaffId : undefined };
    });
  }, [timeSlots, duration, selectedStaffId, eligibleStaff, state.appointments, state.staff, state.leaves, date]);

  const handleConfirm = () => {
    if (!custName.trim() || !custMobile.trim()) {
      toast.error("Please enter your name and mobile number.");
      return;
    }
    const chosenSlot = slotAvailability.find((s) => s.slot === startTime);
    if (!chosenSlot || !chosenSlot.available || !chosenSlot.staffId) {
      toast.error("Selected slot is no longer available. Please pick another time.");
      setStep(2);
      return;
    }

    // Match existing customer by phone or create a new customer in CRM
    const existingCust = state.customers.find(
      (c) => c.mobile.replace(/\D/g, "") === custMobile.replace(/\D/g, "")
    );
    const customer =
      existingCust ??
      addCustomer({
        name: custName.trim(),
        mobile: custMobile.trim(),
        email: custEmail.trim(),
        gender: "Female",
        preferences: custNotes.trim(),
        tags: ["New"],
        status: "Active",
      });

    const serviceIds =
      bookingType === "package" && activePkg ? activePkg.serviceIds : selectedServiceIds;
    const endTime = computeEndTime(startTime, duration);
    const staffMember = state.staff.find((s) => s.id === chosenSlot.staffId);

    const res = createAppointment(
      {
        customerId: customer.id,
        serviceIds,
        packageId: bookingType === "package" ? selectedPackageId : undefined,
        staffId: chosenSlot.staffId,
        date,
        startTime,
        endTime,
        duration,
        source: "online",
        status: state.settings.autoConfirmOnlineBookings ? "Confirmed" : "Pending",
        totalAmount: subtotal,
        advancePaid: payChoice === "online" ? grandTotal : 0,
        notes: custNotes.trim(),
      },
      {
        advanceMethod: onlineMethod,
        createInvoice: true,
      }
    );

    if (!res.ok || !res.appointment) {
      toast.error(res.error || "Could not complete booking.");
      return;
    }

    setConfirmedApt(res.appointment);
    setAssignedStaffName(staffMember?.name ?? "Assigned Therapist");
    setStep(5);
    toast.success("Booking submitted & synced to Admin Panel!");
  };

  return (
    <section className="max-w-5xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#8a7f74]">Reservations</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171412]">Book an Appointment</h1>
        <p className="text-[14px] text-[#6f665d]">
          Select your preferred treatment, date, and therapist. Availability updates in real time with our reception calendar.
        </p>
      </div>

      {/* Minimal Stepper */}
      {step < 5 && (
        <div className="flex items-center gap-6 sm:gap-10 flex-wrap border-b border-[#e8e2d8] pb-4">
          {[
            { n: 1, label: "Treatment" },
            { n: 2, label: "Date & Time" },
            { n: 3, label: "Details" },
            { n: 4, label: "Review" },
          ].map((s) => (
            <div key={s.n} className={`flex items-center gap-2 text-[12px] tracking-[0.06em] uppercase ${step === s.n ? "text-[#171412] font-medium" : step > s.n ? "text-[#2e8b57]" : "text-[#a89e94]"}`}>
              <span>0{s.n}</span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-[#e8e2d8] p-6 sm:p-10">
        {/* STEP 1: SERVICE / PACKAGE */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-lg font-bold text-[#171412]">Choose Your Experience</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setBookingType("service")}
                  className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                    bookingType === "service" ? "bg-[#16110d] text-white" : "bg-[#f5f3ee] text-[#6f665d]"
                  }`}
                >
                  Individual Services
                </button>
                <button
                  onClick={() => setBookingType("package")}
                  className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                    bookingType === "package" ? "bg-[#16110d] text-white" : "bg-[#f5f3ee] text-[#6f665d]"
                  }`}
                >
                  Spa Packages
                </button>
              </div>
            </div>

            {bookingType === "service" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {onlineServices.map((srv) => {
                  const selected = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      onClick={() =>
                        setSelectedServiceIds((prev) =>
                          prev.includes(srv.id) ? prev.filter((x) => x !== srv.id) : [...prev, srv.id]
                        )
                      }
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                        selected ? "bg-[#fdf4e8] border-[#c88a38]" : "bg-[#faf8f4]/60 border-[#ede9e2] hover:border-[#d5c8b5]"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#171412]">{srv.name}</div>
                        <div className="text-xs text-[#6f665d] inline-flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" /> {srv.duration} min
                        </div>
                      </div>
                      <div className="text-sm font-bold text-[#171412]">{formatCurrency(srv.price, sym)}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {onlinePackages.map((pkg) => {
                  const selected = selectedPackageId === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={`p-5 rounded-2xl border text-left transition cursor-pointer space-y-2 ${
                        selected ? "bg-[#fdf4e8] border-[#c88a38]" : "bg-[#faf8f4]/60 border-[#ede9e2] hover:border-[#d5c8b5]"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="text-sm font-bold text-[#171412]">{pkg.name}</div>
                        <div className="text-sm font-bold text-[#171412]">{formatCurrency(pkg.packagePrice, sym)}</div>
                      </div>
                      <p className="text-xs text-[#6f665d]">{pkg.description}</p>
                      <div className="text-[11px] font-semibold text-[#c88a38]">{pkg.duration} minutes total</div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-[#f0ece5]">
              <div className="text-xs text-[#6f665d]">
                Estimated: <b className="text-[#171412] text-sm">{formatCurrency(subtotal, sym)}</b> ({duration} min)
              </div>
              <Button
                onClick={() => {
                  if (bookingType === "service" && selectedServiceIds.length === 0) {
                    toast.error("Please select at least one spa service.");
                    return;
                  }
                  if (bookingType === "package" && !selectedPackageId) {
                    toast.error("Please choose a spa package.");
                    return;
                  }
                  setStep(2);
                }}
              >
                Continue to Date &amp; Time <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: DATE, STAFF, SLOT */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#171412]">Select Date, Therapist &amp; Time Slot</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Preferred Date" type="date" min={todayISO()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(""); }} />
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#5a5149]">Preferred Therapist</label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => { setSelectedStaffId(e.target.value); setStartTime(""); }}
                  className="w-full bg-[#faf9f6] border border-[#e6e0d6] rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="any">Any Available Therapist</option>
                  {eligibleStaff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.designation})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-[#5a5149]">Available Time Slots ({duration} min session)</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
                {slotAvailability.map((s) => {
                  const active = startTime === s.slot;
                  return (
                    <button
                      key={s.slot}
                      disabled={!s.available}
                      onClick={() => setStartTime(s.slot)}
                      className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? "bg-[#16110d] text-white border-[#16110d]"
                          : s.available
                          ? "bg-white border-[#e6e0d6] hover:border-[#c88a38] text-[#171412]"
                          : "bg-[#f5f3ee] border-[#ede9e2] text-[#bdb4aa] line-through cursor-not-allowed"
                      }`}
                    >
                      {formatTime12h(s.slot)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-[#f0ece5]">
              <Button variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </Button>
              <Button
                onClick={() => {
                  if (!startTime) {
                    toast.error("Please select an available time slot.");
                    return;
                  }
                  setStep(3);
                }}
              >
                Continue to Details <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: CUSTOMER INFO */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#171412]">Your Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full Name *" value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="e.g. Riya Verma" required />
              <Input label="Mobile Number *" value={custMobile} onChange={(e) => setCustMobile(e.target.value)} placeholder="+91 98..." required />
            </div>
            <Input label="Email Address" type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="riya@email.com" />
            <Textarea label="Special Preferences / Allergies (Optional)" value={custNotes} onChange={(e) => setCustNotes(e.target.value)} placeholder="Pressure preference, oil sensitivities, celebration note..." />
            <div className="flex justify-between pt-4 border-t border-[#f0ece5]">
              <Button variant="secondary" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </Button>
              <Button
                onClick={() => {
                  if (!custName.trim() || !custMobile.trim()) {
                    toast.error("Please enter your name and mobile number.");
                    return;
                  }
                  setStep(4);
                }}
              >
                Review &amp; Payment <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 4: SUMMARY & PAYMENT */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-[#171412]">Review &amp; Complete Booking</h2>
            <div className="bg-[#faf8f4] border border-[#ede9e2] rounded-2xl p-5 space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-[#6f665d]">Guest</span><b>{custName} ({custMobile})</b></div>
              <div className="flex justify-between"><span className="text-[#6f665d]">Date &amp; Time</span><b>{formatDate(date)} · {formatTime12h(startTime)}</b></div>
              <div className="flex justify-between"><span className="text-[#6f665d]">Treatment</span><b>{bookingType === "package" ? activePkg?.name : selectedServiceIds.map((id) => state.services.find((s) => s.id === id)?.name).join(", ")}</b></div>
              <div className="flex justify-between"><span className="text-[#6f665d]">Subtotal</span><span>{formatCurrency(subtotal, sym)}</span></div>
              <div className="flex justify-between"><span className="text-[#6f665d]">{state.settings.taxName} ({state.settings.taxRate}%)</span><span>{formatCurrency(taxAmount, sym)}</span></div>
              <div className="flex justify-between text-base font-extrabold pt-2 border-t border-[#e6e0d6]"><span>Total Payable</span><span>{formatCurrency(grandTotal, sym)}</span></div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6f665d]">Payment Preference</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => setPayChoice("spa")}
                  className={`p-4 rounded-2xl border text-left cursor-pointer ${payChoice === "spa" ? "bg-[#fdf4e8] border-[#c88a38]" : "border-[#ede9e2]"}`}
                >
                  <div className="text-sm font-bold text-[#171412]">Pay at Spa Reception</div>
                  <div className="text-xs text-[#6f665d]">Pay via Cash, UPI, or Card after your session.</div>
                </button>
                <button
                  onClick={() => setPayChoice("online")}
                  className={`p-4 rounded-2xl border text-left cursor-pointer ${payChoice === "online" ? "bg-[#fdf4e8] border-[#c88a38]" : "border-[#ede9e2]"}`}
                >
                  <div className="text-sm font-bold text-[#171412]">Pay Online Now (Simulated)</div>
                  <div className="text-xs text-[#6f665d]">Instant receipt recorded directly in billing ledger.</div>
                </button>
              </div>
              {payChoice === "online" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(["UPI", "Debit/Credit Card", "Online Payment Gateway"] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => setOnlineMethod(m)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer ${
                        onlineMethod === m ? "bg-[#16110d] text-white border-[#16110d]" : "bg-white border-[#e6e0d6]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#2e8b57]">
              <ShieldCheck className="w-4 h-4" /> Double-booking protection &amp; instant Admin Panel sync enabled.
            </div>

            <div className="flex justify-between pt-4 border-t border-[#f0ece5]">
              <Button variant="secondary" onClick={() => setStep(3)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </Button>
              <Button onClick={handleConfirm}>
                {payChoice === "online" ? `Pay ${formatCurrency(grandTotal, sym)} & Confirm` : "Submit Booking Request"}
              </Button>
            </div>
          </div>
        )}

        {/* STEP 5: CONFIRMATION */}
        {step === 5 && confirmedApt && (
          <div className="text-center space-y-5 py-6">
            <div className="w-16 h-16 rounded-full bg-[#ebf6ee] text-[#2e8b57] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="font-serif text-3xl font-bold text-[#171412]">Booking Received!</h2>
              <p className="text-sm text-[#6f665d] mt-1">
                Reference <b className="text-[#171412]">{confirmedApt.reference}</b> · Status: <b className="text-[#c88a38]">{confirmedApt.status}</b>
              </p>
            </div>
            <div className="max-w-md mx-auto bg-[#faf8f4] border border-[#ede9e2] rounded-2xl p-5 text-xs space-y-2 text-left">
              <div className="flex justify-between"><span className="text-[#6f665d] inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> Date</span><b>{formatDate(confirmedApt.date)}</b></div>
              <div className="flex justify-between"><span className="text-[#6f665d] inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Time</span><b>{formatTime12h(confirmedApt.startTime)} – {formatTime12h(confirmedApt.endTime)}</b></div>
              <div className="flex justify-between"><span className="text-[#6f665d] inline-flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> Therapist</span><b>{assignedStaffName}</b></div>
              <div className="flex justify-between"><span className="text-[#6f665d] inline-flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Total</span><b>{formatCurrency(grandTotal, sym)}</b></div>
            </div>
            <p className="text-xs text-[#6f665d]">
              This booking is now live inside the Admin Panel under <b>Appointments</b> &amp; <b>Notifications</b>!
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/admin/appointments" className="px-6 py-2.5 rounded-full bg-[#16110d] text-white text-xs font-semibold">
                View in Admin Panel →
              </Link>
              <Link href="/" className="px-6 py-2.5 rounded-full bg-white border border-[#e6e0d6] text-[#171412] text-xs font-semibold">
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function BookPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="py-24 text-center text-sm text-[#9a9086]">Loading booking wizard…</div>}>
        <BookingWizardInner />
      </Suspense>
    </PublicShell>
  );
}
