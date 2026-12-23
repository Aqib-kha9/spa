"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  CreditCard,
  AlertTriangle,
  Wallet,
  IndianRupee,
  RefreshCw,
  FileBarChart,
  Pencil,
  Trash2,
  BellRing,
  Plus,
  Timer,
  Pause,
  Play,
  CheckCircle2,
  Footprints,
  BadgePlus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { format, subDays, parseISO } from "date-fns";
import { toast } from "sonner";
import { useSpa } from "@/context/SpaContext";
import {
  Avatar,
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  KpiCard,
  PillTabs,
  StatusBadge,
} from "@/components/ui/Primitives";
import { AppointmentModal } from "@/components/appointments/AppointmentModal";
import { NewMMModal } from "@/components/appointments/NewMMModal";
import { StartTimerModal } from "@/components/appointments/ActiveTimerDock";
import {
  daysUntilExpiry,
  exportToPDF,
  formatCountdown,
  formatCurrency,
  formatDate,
  formatDateTime,
  getMembershipDisplayStatus,
  shortPaymentMode,
  todayISO,
} from "@/lib/utils";
import type { Appointment, BookingSource } from "@/types";

export default function AdminDashboardPage() {
  const {
    state,
    nowMs,
    activeUser,
    activeRole,
    can,
    refreshTimestamp,
    deleteAppointment,
    renewMembership,
    runExpiryNotifications,
    pauseSessionTimer,
    resumeSessionTimer,
    extendSessionTimer,
    stopSessionTimer,
  } = useSpa();

  const today = todayISO();
  const isTherapist = activeRole?.slug === "therapist" && activeUser?.staffId;
  const sym = state.settings.currencySymbol;

  const [revRange, setRevRange] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [aptModalOpen, setAptModalOpen] = useState(false);
  const [editingApt, setEditingApt] = useState<Appointment | null>(null);
  const [modalPrefill, setModalPrefill] = useState<{
    source?: BookingSource;
    membershipMode?: boolean;
  }>({});
  const [newMMOpen, setNewMMOpen] = useState(false);
  const [timerTarget, setTimerTarget] = useState<Appointment | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const visibleAppointments = useMemo(() => {
    return isTherapist
      ? state.appointments.filter((a) => a.staffId === activeUser.staffId)
      : state.appointments;
  }, [state.appointments, isTherapist, activeUser?.staffId]);

  // Split into the 2 appointment cards required by the client sketch
  const membershipAppointments = useMemo(
    () =>
      visibleAppointments.filter(
        (a) => Boolean(a.membershipId) && a.status !== "Cancelled"
      ),
    [visibleAppointments]
  );

  const walkinAppointments = useMemo(
    () =>
      visibleAppointments.filter(
        (a) => !a.membershipId && a.status !== "Cancelled"
      ),
    [visibleAppointments]
  );

  const activeTimerAppointments = useMemo(
    () =>
      visibleAppointments.filter(
        (a) =>
          a.sessionTimerStatus === "running" ||
          a.sessionTimerStatus === "paused" ||
          a.sessionTimerStatus === "overdue"
      ),
    [visibleAppointments]
  );

  const metrics = useMemo(() => {
    const activeMemberships = state.customerMemberships.filter(
      (m) =>
        getMembershipDisplayStatus(m) === "Active" ||
        getMembershipDisplayStatus(m) === "Expiring Soon"
    );
    const expiringSoon = state.customerMemberships.filter(
      (m) =>
        m.status !== "Cancelled" &&
        daysUntilExpiry(m.expiryDate) >= 0 &&
        daysUntilExpiry(m.expiryDate) <= 30
    );

    const totalIncome = state.transactions
      .filter((t) => t.type !== "Refund")
      .reduce((s, t) => s + t.amount, 0);

    const todayIncome = state.transactions
      .filter((t) => t.date === today && t.type !== "Refund")
      .reduce((s, t) => s + t.amount, 0);

    const monthStart = today.slice(0, 7);
    const monthlyRev = state.transactions
      .filter((t) => t.date.startsWith(monthStart) && t.type !== "Refund")
      .reduce((s, t) => s + t.amount, 0);

    const pendingAmount = state.invoices
      .filter((i) => i.status === "Pending" || i.status === "Partial")
      .reduce((s, i) => s + i.dueAmount, 0);

    const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);

    return {
      totalCustomers: state.customers.length,
      activeMemberships: activeMemberships.length,
      expiringSoon,
      totalIncome,
      todayIncome,
      monthlyRev,
      pendingAmount,
      totalExpenses,
    };
  }, [state, today]);

  const chartData = useMemo(() => {
    const days = revRange === "daily" ? 7 : revRange === "weekly" ? 14 : 30;
    return Array.from({ length: days }).map((_, idx) => {
      const d = format(subDays(new Date(), days - 1 - idx), "yyyy-MM-dd");
      const label = format(parseISO(d), revRange === "monthly" ? "dd" : "dd MMM");
      const revenue = state.transactions
        .filter((t) => t.date === d && t.type !== "Refund")
        .reduce((s, t) => s + t.amount, 0);
      const expense = state.expenses
        .filter((e) => e.date === d)
        .reduce((s, e) => s + e.amount, 0);
      return { date: label, revenue, expense };
    });
  }, [state.transactions, state.expenses, revRange]);

  const getPaymentModeForApt = (apt: Appointment) => {
    if (apt.paymentMode) return shortPaymentMode(apt.paymentMode);
    const inv = state.invoices.find((i) => i.appointmentId === apt.id);
    if (inv) {
      const txn = state.transactions.find((t) => t.invoiceId === inv.id);
      if (txn) return shortPaymentMode(txn.method);
    }
    return apt.membershipId ? "Membership" : "—";
  };

  const renderTimerCell = (apt: Appointment) => {
    const isRunning = apt.sessionTimerStatus === "running";
    const isPaused = apt.sessionTimerStatus === "paused";
    const isOverdue = apt.sessionTimerStatus === "overdue";

    if (isRunning || isPaused || isOverdue) {
      const totalSec = apt.sessionTimerDurationSec ?? apt.duration * 60;
      const remSec = isPaused
        ? apt.sessionTimerPausedRemainingSec ?? totalSec
        : apt.sessionTimerEndsAt
        ? Math.ceil((Date.parse(apt.sessionTimerEndsAt) - nowMs) / 1000)
        : totalSec;

      return (
        <div className="flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
              isOverdue
                ? "bg-[#fdecee] text-[#d4556b] border border-[#f7d0d7] animate-pulse"
                : isPaused
                ? "bg-[#fdf4e8] text-[#b87a28] border border-[#f2dfc0]"
                : "bg-[#16110d] text-[#e7be82]"
            }`}
          >
            {isOverdue ? "TIME UP" : formatCountdown(remSec)}
          </span>
          {!isOverdue && (
            <button
              title={isPaused ? "Resume Timer" : "Pause Timer"}
              onClick={() =>
                isPaused ? resumeSessionTimer(apt.id) : pauseSessionTimer(apt.id)
              }
              className="w-6 h-6 rounded-full bg-[#f5f3ee] hover:bg-[#e6e0d6] flex items-center justify-center text-[#171412] cursor-pointer"
            >
              {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
          )}
          <button
            title="Mark Complete"
            onClick={() => {
              stopSessionTimer(apt.id, true);
              toast.success("Session completed!");
            }}
            className="w-6 h-6 rounded-full bg-[#ebf6ee] hover:bg-[#d2ebd9] flex items-center justify-center text-[#2e8b57] cursor-pointer"
          >
            <CheckCircle2 className="w-3 h-3" />
          </button>
        </div>
      );
    }

    if (apt.status === "Completed") {
      return (
        <span className="text-[11px] font-semibold text-[#2e8b57] inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> Done
        </span>
      );
    }

    return (
      <button
        onClick={() => setTimerTarget(apt)}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#fdf4e8] hover:bg-[#faecd6] border border-[#f2dfc0] text-[11px] font-semibold text-[#b87a28] cursor-pointer transition whitespace-nowrap"
      >
        <Timer className="w-3 h-3" /> Start Timer
      </button>
    );
  };

  const renderClientTable = (rows: Appointment[], emptyText: string) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left">
        <thead>
          <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
            <th className="py-3 px-4 rounded-l-xl">Client Name</th>
            <th className="py-3 px-4">Mobile Number</th>
            <th className="py-3 px-4">Service</th>
            <th className="py-3 px-4">Therapist Name</th>
            <th className="py-3 px-4">Payment Advance</th>
            <th className="py-3 px-4">By UPI / Card</th>
            <th className="py-3 px-4">Room Timer</th>
            <th className="py-3 px-4 rounded-r-xl text-right">Manage</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-8 text-center text-xs text-[#9a9086]">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((apt) => {
              const cust = state.customers.find((c) => c.id === apt.customerId);
              const stf = state.staff.find((s) => s.id === apt.staffId);
              const pkg = apt.packageId
                ? state.packages.find((p) => p.id === apt.packageId)
                : null;
              const serviceNames = pkg
                ? pkg.name
                : apt.serviceIds
                    .map((sid) => state.services.find((s) => s.id === sid)?.name)
                    .filter(Boolean)
                    .join(", ");
              const mem = apt.membershipId
                ? state.customerMemberships.find((m) => m.id === apt.membershipId)
                : null;

              return (
                <tr key={apt.id} className="hover:bg-[#faf8f4] transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={cust?.name ?? "Guest"} size="sm" />
                      <div>
                        <div className="font-semibold text-[#171412]">
                          {cust?.name ?? "Guest"}
                        </div>
                        {mem && (
                          <div className="text-[10px] font-semibold text-[#c88a38]">
                            {mem.tier} · {mem.membershipCode}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#5a5149] whitespace-nowrap">
                    {cust?.mobile ?? "—"}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#171412] max-w-[190px] truncate">
                    {serviceNames || "—"}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5a5149] whitespace-nowrap">
                    {stf?.name ?? "—"}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-bold text-[#171412] whitespace-nowrap">
                    {apt.advancePaid > 0
                      ? formatCurrency(apt.advancePaid, sym)
                      : apt.membershipId
                      ? "MM Credit"
                      : formatCurrency(0, sym)}
                    {apt.totalAmount > apt.advancePaid && !apt.membershipId && (
                      <div className="text-[10px] font-normal text-[#9a9086]">
                        of {formatCurrency(apt.totalAmount, sym)}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f5f3ee] text-[#171412] whitespace-nowrap">
                      {getPaymentModeForApt(apt)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">{renderTimerCell(apt)}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {can("appointments", "edit") && (
                        <CircleAction
                          tone="green"
                          title="Edit Appointment"
                          onClick={() => {
                            setEditingApt(apt);
                            setModalPrefill({});
                            setAptModalOpen(true);
                          }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </CircleAction>
                      )}
                      {can("appointments", "delete") && (
                        <CircleAction
                          tone="rose"
                          title="Delete Appointment"
                          onClick={() => setDeleteId(apt.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </CircleAction>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  const handleQuickReport = async () => {
    await exportToPDF({
      filename: `softuition-dashboard-summary-${today}`,
      title: "Executive Operations Summary",
      businessName: state.settings.businessName,
      headers: [
        "Client Name",
        "Mobile Number",
        "Service",
        "Therapist Name",
        "Payment Advance",
        "Mode",
        "Status",
      ],
      rows: visibleAppointments.slice(0, 30).map((a) => {
        const cust = state.customers.find((c) => c.id === a.customerId);
        const stf = state.staff.find((s) => s.id === a.staffId);
        const srvs = a.serviceIds
          .map((id) => state.services.find((s) => s.id === id)?.name ?? "")
          .join(", ");
        return [
          cust?.name ?? "-",
          cust?.mobile ?? "-",
          srvs,
          stf?.name ?? "-",
          `Rs. ${a.advancePaid}`,
          getPaymentModeForApt(a),
          a.status,
        ];
      }),
      summaryPairs: [
        { label: "Total Income", value: `Rs. ${metrics.totalIncome.toLocaleString("en-IN")}` },
        { label: "Customers", value: String(metrics.totalCustomers) },
        { label: "Active MM", value: String(metrics.activeMemberships) },
        { label: "Expenses", value: `Rs. ${metrics.totalExpenses.toLocaleString("en-IN")}` },
      ],
    });
    toast.success("Summary PDF downloaded!");
  };

  return (
    <div className="space-y-6">
      {/* Top Row matching sketch: Overview + Last Updated + Prominent TOTAL INCOME box + Report */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={refreshTimestamp}
            className="inline-flex items-center gap-2 bg-white border border-[#ede9e2] hover:bg-[#faf8f4] rounded-full px-4 py-2 text-xs text-[#6f665d] cursor-pointer transition"
          >
            <span>Last updated: {formatDateTime(state.lastUpdated)}</span>
            <RefreshCw className="w-3 h-3" />
          </button>
          <Button variant="secondary" size="sm" onClick={handleQuickReport}>
            <FileBarChart className="w-3.5 h-3.5" /> Generate Report
          </Button>
        </div>

        {/* Light refined Total Income card */}
        <div className="bg-white border border-[#e6dfd3] rounded-2xl px-6 py-3 flex items-center gap-5 shadow-[0_2px_12px_rgba(22,17,13,0.03)]">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9086]">
              Total Income
            </div>
            <div className="text-2xl font-extrabold text-[#171412] leading-tight">
              {formatCurrency(metrics.totalIncome, sym)}
            </div>
          </div>
          <div className="h-9 w-px bg-[#ede9e2]" />
          <div className="text-right">
            <div className="text-[10px] font-semibold text-[#9a9086]">{formatDate(today)}</div>
            <div className="text-xs font-bold text-[#2e8b57]">
              Today: {formatCurrency(metrics.todayIncome, sym)}
            </div>
          </div>
        </div>
      </div>

      {/* Compact KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          tone="green"
          icon={<Users className="w-5 h-5" />}
          value={metrics.totalCustomers}
          label="Total Clients"
          href="/admin/customers"
        />
        <KpiCard
          tone="amber"
          icon={<CreditCard className="w-5 h-5" />}
          value={metrics.activeMemberships}
          label="Active Memberships"
          sublabel="Classic · Premium · Exotic"
          href="/admin/memberships"
        />
        <KpiCard
          tone="blue"
          icon={<Timer className="w-5 h-5" />}
          value={activeTimerAppointments.length}
          label="Active Room Timers"
          sublabel={
            activeTimerAppointments.some((a) => a.sessionTimerStatus === "overdue")
              ? "Attention: Time Up!"
              : "Live tracking enabled"
          }
          href="/admin/appointments"
        />
        <KpiCard
          tone="rose"
          icon={<IndianRupee className="w-5 h-5" />}
          value={formatCurrency(metrics.pendingAmount, sym)}
          label="Pending Payments"
          sublabel={`Expenses: ${formatCurrency(metrics.totalExpenses, sym)}`}
          href="/admin/billing"
        />
      </div>

      {/* Live Active Sessions Banner (light warm luxury theme matching dashboard) */}
      {activeTimerAppointments.length > 0 && (
        <div className="rounded-3xl p-5 lg:p-6 bg-white border border-[#ede9e2] text-[#171412] shadow-[0_2px_16px_rgba(22,17,13,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#fdf4e8] border border-[#f2dfc0] text-[#c88a38] flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#171412]">Live Active Room Sessions</h2>
                <p className="text-xs text-[#6f665d]">
                  Automatic chime &amp; notification bell alert fires when time ends.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold px-3.5 py-1 rounded-full bg-[#fdf4e8] border border-[#f2dfc0] text-[#b87a28]">
              {activeTimerAppointments.length} inside
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {activeTimerAppointments.map((apt) => {
              const cust = state.customers.find((c) => c.id === apt.customerId);
              const stf = state.staff.find((s) => s.id === apt.staffId);
              const srv = state.services.find((s) => s.id === apt.serviceIds[0])?.name ?? "Spa Session";
              const isOverdue = apt.sessionTimerStatus === "overdue";
              const isPaused = apt.sessionTimerStatus === "paused";
              const totalSec = apt.sessionTimerDurationSec ?? apt.duration * 60;
              const remSec = isPaused
                ? apt.sessionTimerPausedRemainingSec ?? totalSec
                : apt.sessionTimerEndsAt
                ? Math.ceil((Date.parse(apt.sessionTimerEndsAt) - nowMs) / 1000)
                : totalSec;
              const pct =
                totalSec > 0
                  ? Math.min(100, Math.max(0, Math.round(((totalSec - remSec) / totalSec) * 100)))
                  : 100;

              return (
                <div
                  key={apt.id}
                  className={`rounded-2xl p-4 border ${
                    isOverdue
                      ? "bg-[#fdecee] border-[#f2c4cd]"
                      : "bg-[#faf8f4] border-[#ece6dc]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#171412] truncate">{cust?.name ?? "Client"}</div>
                      <div className="text-[11px] text-[#6f665d] truncate">
                        {apt.roomLabel ?? "Room"} · {stf?.name} · {srv}
                      </div>
                    </div>
                    <div
                      className={`px-2.5 py-1 rounded-full font-mono text-sm font-bold tabular-nums shrink-0 border ${
                        isOverdue
                          ? "bg-white border-[#f2c4cd] text-[#d4556b] animate-pulse"
                          : "bg-[#fdf4e8] border-[#f2dfc0] text-[#b87a28]"
                      }`}
                    >
                      {isOverdue ? "TIME UP" : formatCountdown(remSec)}
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#e8e2d8] mt-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOverdue ? "bg-[#d4556b]" : "bg-[#c88a38]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-3">
                    <div className="flex items-center gap-1.5">
                      {!isOverdue && (
                        <button
                          onClick={() =>
                            isPaused ? resumeSessionTimer(apt.id) : pauseSessionTimer(apt.id)
                          }
                          className="px-3 py-1 rounded-full bg-white hover:bg-[#f2ede5] border border-[#e6e0d6] text-[#171412] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                          {isPaused ? "Resume" : "Pause"}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          extendSessionTimer(apt.id, 5 * 60);
                          toast.success(`Added +5 min for ${cust?.name ?? "client"}`);
                        }}
                        className="px-3 py-1 rounded-full bg-white hover:bg-[#f2ede5] border border-[#e6e0d6] text-[#171412] text-[11px] font-semibold cursor-pointer transition"
                      >
                        +5 min
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        stopSessionTimer(apt.id, true);
                        toast.success(`Marked ${cust?.name ?? "client"} completed!`);
                      }}
                      className="px-3.5 py-1 rounded-full bg-[#ebf6ee] hover:bg-[#d6eedd] border border-[#cbe6d3] text-[#256f45] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Finish
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 3 CLIENT-REQUESTED DASHBOARD CARDS ==================== */}

      {/* CARD 1: MEMBERSHIP APPOINTMENT */}
      <Card className="p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#fdf2e4] text-[#c88a38] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base lg:text-lg font-bold text-[#171412]">
                Membership Appointment
              </h2>
              <p className="text-xs text-[#6f665d]">
                Sitting-based &amp; wallet-based member bookings ({membershipAppointments.length})
              </p>
            </div>
          </div>
          {can("appointments", "create") && (
            <Button
              size="sm"
              onClick={() => {
                setEditingApt(null);
                setModalPrefill({ source: "counter", membershipMode: true });
                setAptModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" /> Add Membership Appt
            </Button>
          )}
        </div>
        {renderClientTable(
          membershipAppointments,
          "No membership appointments yet. Click 'Add Membership Appt' to book."
        )}
      </Card>

      {/* CARD 2: WALK-IN APPOINTMENT */}
      <Card className="p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#eaf3fe] text-[#3b82c6] flex items-center justify-center shrink-0">
              <Footprints className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base lg:text-lg font-bold text-[#171412]">
                Walk-in Appointment
              </h2>
              <p className="text-xs text-[#6f665d]">
                Direct walk-in, counter &amp; online guest bookings ({walkinAppointments.length})
              </p>
            </div>
          </div>
          {can("appointments", "create") && (
            <Button
              size="sm"
              onClick={() => {
                setEditingApt(null);
                setModalPrefill({ source: "walk-in", membershipMode: false });
                setAptModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" /> Add Walk-in Appt
            </Button>
          )}
        </div>
        {renderClientTable(
          walkinAppointments,
          "No walk-in appointments yet. Click 'Add Walk-in Appt' to register."
        )}
      </Card>

      {/* CARD 3: NEW MM CREATE */}
      <Card className="p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#ebf6ee] text-[#2e8b57] flex items-center justify-center shrink-0">
              <BadgePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base lg:text-lg font-bold text-[#171412]">
                New MM Create
              </h2>
              <p className="text-xs text-[#6f665d]">
                Classic · Premium · Exotic — Sitting based &amp; Wallet based memberships
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin/memberships">
              <Button variant="secondary" size="sm">
                Manage All
              </Button>
            </Link>
            {can("memberships", "create") && (
              <Button size="sm" onClick={() => setNewMMOpen(true)}>
                <Plus className="w-3.5 h-3.5" /> New MM Create
              </Button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3 px-4 rounded-l-xl">Name</th>
                <th className="py-3 px-4">MO.</th>
                <th className="py-3 px-4">Provide</th>
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">MM. NO.</th>
                <th className="py-3 px-4">Payment Mode</th>
                <th className="py-3 px-4 rounded-r-xl">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
              {state.customerMemberships.slice(0, 6).map((m) => {
                const cust = state.customers.find((c) => c.id === m.customerId);
                const isWallet = m.provideType === "wallet";
                return (
                  <tr key={m.id} className="hover:bg-[#faf8f4] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#171412]">
                      {cust?.name ?? "Customer"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5a5149] whitespace-nowrap">
                      {cust?.mobile ?? "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          isWallet
                            ? "bg-[#f2eefc] text-[#7b57c2]"
                            : "bg-[#eaf3fe] text-[#3b82c6]"
                        }`}
                      >
                        {isWallet ? "Wallet Based" : "Sitting Based"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          m.tier === "Exotic"
                            ? "bg-[#16110d] text-[#e7be82]"
                            : m.tier === "Premium"
                            ? "bg-[#fdf4e8] text-[#b87a28]"
                            : "bg-[#f5f3ee] text-[#5a5149]"
                        }`}
                      >
                        {m.tier}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#171412]">
                      {m.membershipCode}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#171412]">
                      {formatCurrency(m.pricePaid, sym)} ·{" "}
                      <span className="text-[#6f665d]">
                        {shortPaymentMode(m.paymentMethod)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#2e8b57]">
                      {isWallet
                        ? `${formatCurrency(m.walletBalance ?? m.walletTotal ?? 0, sym)} left`
                        : m.sessionsTotal !== null
                        ? `${Math.max(0, m.sessionsTotal - m.sessionsUsed)} / ${m.sessionsTotal} sittings`
                        : "Unlimited"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Analytics + Expiring Memberships */}
      {!isTherapist && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <Card className="p-5 lg:p-6 xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-bold text-[#171412]">
                  Revenue &amp; Expense Flow
                </h3>
                <p className="text-xs text-[#6f665d]">
                  Track collections against daily operational expenses
                </p>
              </div>
              <PillTabs
                active={revRange}
                onChange={setRevRange}
                tabs={[
                  { value: "daily", label: "7 Days" },
                  { value: "weekly", label: "14 Days" },
                  { value: "monthly", label: "30 Days" },
                ]}
              />
            </div>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c88a38" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#c88a38" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d4556b" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#d4556b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ece5" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#9a9086" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#9a9086" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#16110d",
                      borderRadius: "14px",
                      border: "none",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue (₹)"
                    stroke="#c88a38"
                    strokeWidth={2.5}
                    fill="url(#revGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Expenses (₹)"
                    stroke="#d4556b"
                    strokeWidth={2}
                    fill="url(#expGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5 lg:p-6 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#171412] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#c88a38]" />
                  Expiring MM
                </h3>
                <p className="text-xs text-[#6f665d]">Within next 30 days</p>
              </div>
              <Button
                variant="gold"
                size="sm"
                onClick={() => {
                  const count = runExpiryNotifications();
                  toast.success(`Sent ${count} expiry reminder(s)!`);
                }}
              >
                <BellRing className="w-3.5 h-3.5" /> Remind
              </Button>
            </div>
            <div className="space-y-3 flex-1">
              {metrics.expiringSoon.slice(0, 4).map((m) => {
                const cust = state.customers.find((c) => c.id === m.customerId);
                const days = daysUntilExpiry(m.expiryDate);
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#faf8f4] border border-[#f0ece5]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#171412] truncate">
                        {cust?.name ?? "Customer"}
                      </div>
                      <div className="text-[11px] text-[#6f665d] truncate">
                        {m.tier} · {m.membershipCode}
                      </div>
                      <StatusBadge
                        status={days <= 1 ? "Expired" : "Expiring Soon"}
                        className="mt-1"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        renewMembership(m.id, "UPI");
                        toast.success(`Renewed ${cust?.name}'s MM!`);
                      }}
                    >
                      Renew
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Modals */}
      <AppointmentModal
        open={aptModalOpen}
        onClose={() => {
          setAptModalOpen(false);
          setEditingApt(null);
          setModalPrefill({});
        }}
        editing={editingApt}
        prefill={modalPrefill}
      />

      <NewMMModal open={newMMOpen} onClose={() => setNewMMOpen(false)} />

      <StartTimerModal
        appointment={timerTarget}
        onClose={() => setTimerTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete Appointment"
        message="This will permanently delete the appointment record."
        onConfirm={() => {
          if (deleteId) {
            deleteAppointment(deleteId);
            toast.success("Appointment deleted");
          }
        }}
      />
    </div>
  );
}
