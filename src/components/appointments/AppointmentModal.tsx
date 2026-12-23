"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, UserPlus } from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import type { Appointment, AppointmentStatus, BookingSource, PaymentMethod } from "@/types";
import {
  checkAppointmentConflict,
  computeEndTime,
  formatCurrency,
  generateTimeSlots,
  todayISO,
} from "@/lib/utils";
import { Button, Input, Modal, Select, Textarea } from "@/components/ui/Primitives";

interface AppointmentModalProps {
  open: boolean;
  onClose: () => void;
  editing?: Appointment | null;
  prefill?: {
    date?: string;
    startTime?: string;
    staffId?: string;
    customerId?: string;
    source?: BookingSource;
    membershipMode?: boolean;
  };
}

export function AppointmentModal({ open, onClose, editing, prefill }: AppointmentModalProps) {
  const { state, createAppointment, updateAppointment, addCustomer } = useSpa();

  const [customerMode, setCustomerMode] = useState<"existing" | "new">("existing");
  const [customerId, setCustomerId] = useState("");
  const [newCustName, setNewCustName] = useState("");
  const [newCustMobile, setNewCustMobile] = useState("");
  const [newCustEmail, setNewCustEmail] = useState("");

  const [bookingType, setBookingType] = useState<"service" | "package">("service");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [staffId, setStaffId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState("11:00");
  const [source, setSource] = useState<BookingSource>("counter");
  const [status, setStatus] = useState<AppointmentStatus>("Confirmed");
  const [advancePaid, setAdvancePaid] = useState<number>(0);
  const [advanceMethod, setAdvanceMethod] = useState<PaymentMethod>("UPI");
  const [useMembershipId, setUseMembershipId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCustomerMode("existing");
      setCustomerId(editing.customerId);
      setBookingType(editing.packageId ? "package" : "service");
      setSelectedServiceIds(editing.serviceIds);
      setSelectedPackageId(editing.packageId ?? "");
      setStaffId(editing.staffId);
      setDate(editing.date);
      setStartTime(editing.startTime);
      setSource(editing.source);
      setStatus(editing.status);
      setAdvancePaid(editing.advancePaid);
      setUseMembershipId(editing.membershipId ?? "");
      setNotes(editing.notes ?? "");
    } else {
      setCustomerMode("existing");
      const defaultMem = prefill?.membershipMode
        ? state.customerMemberships.find((m) => m.status === "Active")
        : undefined;
      setCustomerId(prefill?.customerId ?? defaultMem?.customerId ?? state.customers[0]?.id ?? "");
      setNewCustName("");
      setNewCustMobile("");
      setNewCustEmail("");
      setBookingType("service");
      setSelectedServiceIds(state.services[0] ? [state.services[0].id] : []);
      setSelectedPackageId(state.packages[0]?.id ?? "");
      setStaffId(prefill?.staffId ?? state.staff.find((s) => s.assignedServiceIds.length > 0)?.id ?? state.staff[0]?.id ?? "");
      setDate(prefill?.date ?? todayISO());
      setStartTime(prefill?.startTime ?? "11:00");
      setSource(prefill?.source ?? "counter");
      setStatus("Confirmed");
      setAdvancePaid(0);
      setAdvanceMethod("UPI");
      setUseMembershipId(defaultMem?.id ?? "");
      setNotes("");
    }
  }, [open, editing, prefill, state.customers, state.customerMemberships, state.services, state.packages, state.staff]);

  const activePackage = useMemo(
    () => state.packages.find((p) => p.id === selectedPackageId),
    [state.packages, selectedPackageId]
  );

  const duration = useMemo(() => {
    if (bookingType === "package" && activePackage) return activePackage.duration;
    const sum = selectedServiceIds.reduce(
      (acc, id) => acc + (state.services.find((s) => s.id === id)?.duration ?? 60),
      0
    );
    return sum || 60;
  }, [bookingType, activePackage, selectedServiceIds, state.services]);

  const totalAmount = useMemo(() => {
    if (useMembershipId) return 0;
    if (bookingType === "package" && activePackage) return activePackage.packagePrice;
    return selectedServiceIds.reduce(
      (acc, id) => acc + (state.services.find((s) => s.id === id)?.price ?? 0),
      0
    );
  }, [bookingType, activePackage, selectedServiceIds, state.services, useMembershipId]);

  const endTime = useMemo(() => computeEndTime(startTime, duration), [startTime, duration]);

  const eligibleStaff = useMemo(() => {
    const therapists = state.staff.filter((s) => s.status !== "Inactive" && s.designation !== "Receptionist");
    if (bookingType === "package" && activePackage && activePackage.eligibleStaffIds.length > 0) {
      return therapists.filter((s) => activePackage.eligibleStaffIds.includes(s.id));
    }
    if (selectedServiceIds.length > 0) {
      const matched = therapists.filter((s) =>
        selectedServiceIds.every((sid) => {
          const srv = state.services.find((x) => x.id === sid);
          return !srv || srv.eligibleStaffIds.includes(s.id);
        })
      );
      if (matched.length > 0) return matched;
    }
    return therapists;
  }, [state.staff, state.services, bookingType, activePackage, selectedServiceIds]);

  const activeMembershipsForCustomer = useMemo(() => {
    if (customerMode !== "existing" || !customerId) return [];
    return state.customerMemberships.filter(
      (m) =>
        m.customerId === customerId &&
        m.status === "Active" &&
        m.expiryDate >= todayISO() &&
        (m.sessionsTotal === null || m.sessionsUsed < m.sessionsTotal)
    );
  }, [state.customerMemberships, customerMode, customerId]);

  const conflictCheck = useMemo(() => {
    if (!staffId || !date || !startTime) return { conflict: false };
    return checkAppointmentConflict({
      appointments: state.appointments,
      staff: state.staff,
      leaves: state.leaves,
      staffId,
      customerId: customerMode === "existing" ? customerId : undefined,
      date,
      startTime,
      endTime,
      excludeId: editing?.id,
    });
  }, [state.appointments, state.staff, state.leaves, staffId, customerMode, customerId, date, startTime, endTime, editing?.id]);

  const slots = useMemo(
    () => generateTimeSlots("09:00", "20:30", state.settings.slotDurationMinutes || 30),
    [state.settings.slotDurationMinutes]
  );

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (conflictCheck.conflict) {
      toast.error(conflictCheck.reason || "Time slot conflict detected.");
      return;
    }
    if (bookingType === "service" && selectedServiceIds.length === 0) {
      toast.error("Please select at least one spa service.");
      return;
    }

    let finalCustomerId = customerId;
    if (customerMode === "new") {
      if (!newCustName.trim() || !newCustMobile.trim()) {
        toast.error("Enter name and mobile number for the new customer.");
        return;
      }
      const created = addCustomer({
        name: newCustName.trim(),
        mobile: newCustMobile.trim(),
        email: newCustEmail.trim(),
        gender: "Female",
        preferences: "",
        tags: ["New"],
        status: "Active",
      });
      finalCustomerId = created.id;
    }

    const serviceIds =
      bookingType === "package" && activePackage ? activePackage.serviceIds : selectedServiceIds;

    if (editing) {
      const res = updateAppointment(editing.id, {
        customerId: finalCustomerId,
        serviceIds,
        packageId: bookingType === "package" ? selectedPackageId : undefined,
        staffId,
        date,
        startTime,
        endTime,
        duration,
        source,
        status,
        totalAmount,
        advancePaid,
        notes,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Appointment ${editing.reference} updated`);
      onClose();
    } else {
      const res = createAppointment(
        {
          customerId: finalCustomerId,
          serviceIds,
          packageId: bookingType === "package" ? selectedPackageId : undefined,
          staffId,
          date,
          startTime,
          endTime,
          duration,
          source,
          status,
          totalAmount,
          advancePaid: useMembershipId ? 0 : Math.min(totalAmount, advancePaid),
          notes,
        },
        {
          advanceMethod,
          createInvoice: !useMembershipId,
          useMembershipId: useMembershipId || undefined,
        }
      );
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Booking ${res.appointment?.reference} created!`);
      onClose();
    }
  };

  const enabledMethods = (Object.keys(state.settings.paymentMethods) as PaymentMethod[]).filter(
    (m) => state.settings.paymentMethods[m]
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit Booking · ${editing.reference}` : "New Counter / Walk-In Booking"}
      subtitle="Automatically checks staff availability, leaves & prevents double bookings."
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Customer Selection */}
        <div className="bg-[#faf8f4] border border-[#ede9e2] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6f665d]">
              1. Customer Details
            </span>
            {!editing && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomerMode("existing")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    customerMode === "existing" ? "bg-[#16110d] text-white" : "bg-white border border-[#e6e0d6] text-[#6f665d]"
                  }`}
                >
                  Existing Customer
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode("new")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                    customerMode === "new" ? "bg-[#16110d] text-white" : "bg-white border border-[#e6e0d6] text-[#6f665d]"
                  }`}
                >
                  <UserPlus className="w-3 h-3" /> Register New
                </button>
              </div>
            )}
          </div>

          {customerMode === "existing" ? (
            <Select
              label="Select Customer"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setUseMembershipId("");
              }}
              required
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.mobile}
                </option>
              ))}
            </Select>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input label="Full Name *" value={newCustName} onChange={(e) => setNewCustName(e.target.value)} placeholder="e.g. Meera Iyer" />
              <Input label="Mobile Number *" value={newCustMobile} onChange={(e) => setNewCustMobile(e.target.value)} placeholder="+91 98..." />
              <Input label="Email (optional)" type="email" value={newCustEmail} onChange={(e) => setNewCustEmail(e.target.value)} placeholder="meera@email.com" />
            </div>
          )}

          {!editing && activeMembershipsForCustomer.length > 0 && (
            <div className="bg-[#fdf4e8] border border-[#f2dfc0] rounded-xl p-3">
              <Select
                label="Redeem Active Membership Session (Optional)"
                value={useMembershipId}
                onChange={(e) => setUseMembershipId(e.target.value)}
              >
                <option value="">Charge regular price (don&apos;t redeem)</option>
                {activeMembershipsForCustomer.map((m) => {
                  const plan = state.membershipPlans.find((p) => p.id === m.planId);
                  const remaining = m.sessionsTotal === null ? "Unlimited" : `${m.sessionsTotal - m.sessionsUsed} left`;
                  return (
                    <option key={m.id} value={m.id}>
                      {m.membershipCode} · {plan?.name} ({remaining})
                    </option>
                  );
                })}
              </Select>
            </div>
          )}
        </div>

        {/* Service / Package Selection */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6f665d]">
              2. Services or Package
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setBookingType("service")}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  bookingType === "service" ? "bg-[#16110d] text-white" : "bg-[#f5f3ee] text-[#6f665d]"
                }`}
              >
                Individual Services
              </button>
              <button
                type="button"
                onClick={() => setBookingType("package")}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  bookingType === "package" ? "bg-[#16110d] text-white" : "bg-[#f5f3ee] text-[#6f665d]"
                }`}
              >
                Package
              </button>
            </div>
          </div>

          {bookingType === "service" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {state.services
                .filter((s) => s.available)
                .map((srv) => {
                  const checked = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className={`flex items-center justify-between p-3 rounded-xl border text-left transition cursor-pointer ${
                        checked
                          ? "bg-[#fdf4e8] border-[#c88a38] text-[#171412]"
                          : "bg-white border-[#ebe5dc] hover:bg-[#faf8f4]"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">{srv.name}</div>
                        <div className="text-[11px] text-[#6f665d]">{srv.duration} min</div>
                      </div>
                      <span className="text-xs font-bold text-[#171412]">
                        {formatCurrency(srv.price, state.settings.currencySymbol)}
                      </span>
                    </button>
                  );
                })}
            </div>
          ) : (
            <Select
              label="Choose Package"
              value={selectedPackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
            >
              {state.packages
                .filter((p) => p.available)
                .map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name} ({pkg.duration} min) — {formatCurrency(pkg.packagePrice, state.settings.currencySymbol)}
                  </option>
                ))}
            </Select>
          )}
        </div>

        {/* Date, Slot, Staff, Source, Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          <Select label="Start Time" value={startTime} onChange={(e) => setStartTime(e.target.value)}>
            {slots.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </Select>
          <Select label="Assigned Therapist" value={staffId} onChange={(e) => setStaffId(e.target.value)} required>
            {eligibleStaff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.designation})
              </option>
            ))}
          </Select>
        </div>

        {/* Live Conflict Feedback */}
        {conflictCheck.conflict ? (
          <div className="flex items-start gap-2.5 bg-[#fdecee] border border-[#f7d0d7] rounded-xl p-3 text-xs text-[#a53147]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{conflictCheck.reason}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-[#ebf6ee] border border-[#d2ebd9] rounded-xl p-3 text-xs text-[#256f45]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Slot available ({startTime} – {endTime}, {duration} mins). Zero overlaps detected.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Select label="Booking Source" value={source} onChange={(e) => setSource(e.target.value as BookingSource)}>
            <option value="counter">Counter / Reception</option>
            <option value="walk-in">Walk-In</option>
            <option value="online">Online Portal</option>
          </Select>
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus)}>
            {["Pending", "Confirmed", "Checked-In", "In Progress", "Completed", "Cancelled", "No-Show"].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
          {!useMembershipId && (
            <>
              <Input
                label={`Advance Paid (${state.settings.currencySymbol})`}
                type="number"
                min={0}
                max={totalAmount}
                value={advancePaid}
                onChange={(e) => setAdvancePaid(Number(e.target.value))}
              />
              <Select
                label="Payment Method"
                value={advanceMethod}
                onChange={(e) => setAdvanceMethod(e.target.value as PaymentMethod)}
              >
                {enabledMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </>
          )}
        </div>

        <Textarea
          label="Special Instructions / Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Pressure preference, oil choice, allergies, quiet room request..."
        />

        {/* Summary footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#f0ece5]">
          <div>
            <div className="text-[11px] font-medium text-[#9a9086]">Estimated Total (before tax)</div>
            <div className="text-xl font-bold text-[#171412]">
              {useMembershipId ? "Membership Credit (1 session)" : formatCurrency(totalAmount, state.settings.currencySymbol)}
            </div>
          </div>
          <div className="flex gap-2.5">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={conflictCheck.conflict}>
              {editing ? "Save Changes" : "Confirm Booking"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
