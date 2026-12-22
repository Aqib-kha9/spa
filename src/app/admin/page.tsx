"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Sparkles,
  CalendarDays,
  CreditCard,
  AlertTriangle,
  Wallet,
  IndianRupee,
  Clock,
  RefreshCw,
  FileBarChart,
  Eye,
  Pencil,
  Trash2,
  BellRing,
  Plus,
  CheckCircle2,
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
import {
  daysUntilExpiry,
  exportToPDF,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime12h,
  getMembershipDisplayStatus,
  todayISO,
} from "@/lib/utils";
import type { Appointment } from "@/types";

export default function AdminDashboardPage() {
  const router = useRouter();
  const {
    state,
    activeUser,
    activeRole,
    can,
    refreshTimestamp,
    deleteAppointment,
    updateAppointmentStatus,
    renewMembership,
    runExpiryNotifications,
  } = useSpa();

  const today = todayISO();
  const isTherapist = activeRole?.slug === "therapist" && activeUser?.staffId;

  const [bookingTab, setBookingTab] = useState<"upcoming" | "today" | "all" | "completed" | "cancelled">("upcoming");
  const [revRange, setRevRange] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [aptModalOpen, setAptModalOpen] = useState(false);
  const [editingApt, setEditingApt] = useState<Appointment | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const visibleAppointments = useMemo(() => {
    return isTherapist
      ? state.appointments.filter((a) => a.staffId === activeUser.staffId)
      : state.appointments;
  }, [state.appointments, isTherapist, activeUser?.staffId]);

  const metrics = useMemo(() => {
    const activeMemberships = state.customerMemberships.filter(
      (m) => getMembershipDisplayStatus(m) === "Active" || getMembershipDisplayStatus(m) === "Expiring Soon"
    );
    const expiringSoon = state.customerMemberships.filter(
      (m) => m.status !== "Cancelled" && daysUntilExpiry(m.expiryDate) >= 0 && daysUntilExpiry(m.expiryDate) <= 30
    );
    const expiredMemberships = state.customerMemberships.filter(
      (m) => getMembershipDisplayStatus(m) === "Expired"
    );

    const todayApts = visibleAppointments.filter((a) => a.date === today);
    const upcomingApts = visibleAppointments.filter(
      (a) => a.date >= today && a.status !== "Cancelled" && a.status !== "Completed" && a.status !== "No-Show"
    );
    const completedApts = visibleAppointments.filter((a) => a.status === "Completed");
    const cancelledApts = visibleAppointments.filter((a) => a.status === "Cancelled");

    const dailyRev = state.transactions
      .filter((t) => t.date === today && t.type !== "Refund")
      .reduce((s, t) => s + t.amount, 0);
    const weekStart = format(subDays(new Date(), 6), "yyyy-MM-dd");
    const weeklyRev = state.transactions
      .filter((t) => t.date >= weekStart && t.type !== "Refund")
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
      expiredMemberships: expiredMemberships.length,
      todayCount: todayApts.length,
      upcomingCount: upcomingApts.length,
      completedCount: completedApts.length,
      cancelledCount: cancelledApts.length,
      dailyRev,
      weeklyRev,
      monthlyRev,
      pendingAmount,
      totalExpenses,
    };
  }, [state, visibleAppointments, today]);

  const filteredBookings = useMemo(() => {
    switch (bookingTab) {
      case "today":
        return visibleAppointments.filter((a) => a.date === today);
      case "upcoming":
        return visibleAppointments.filter(
          (a) => a.date >= today && a.status !== "Cancelled" && a.status !== "Completed"
        );
      case "completed":
        return visibleAppointments.filter((a) => a.status === "Completed");
      case "cancelled":
        return visibleAppointments.filter((a) => a.status === "Cancelled" || a.status === "No-Show");
      default:
        return visibleAppointments;
    }
  }, [visibleAppointments, bookingTab, today]);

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

  const staffSummary = useMemo(() => {
    return state.staff
      .filter((s) => s.designation !== "Receptionist")
      .map((s) => {
        const apts = state.appointments.filter((a) => a.staffId === s.id);
        const todayCount = apts.filter((a) => a.date === today && a.status !== "Cancelled").length;
        const completed = apts.filter((a) => a.status === "Completed").length;
        const rev = apts
          .filter((a) => a.status !== "Cancelled")
          .reduce((sum, a) => sum + a.totalAmount, 0);
        return { ...s, total: apts.length, todayCount, completed, rev };
      });
  }, [state.staff, state.appointments, today]);

  const handleQuickReport = async () => {
    await exportToPDF({
      filename: `softuition-dashboard-summary-${today}`,
      title: "Executive Operations Summary",
      businessName: state.settings.businessName,
      headers: ["Ref", "Date", "Time", "Customer", "Services", "Staff", "Status", "Amount"],
      rows: visibleAppointments.slice(0, 25).map((a) => {
        const cust = state.customers.find((c) => c.id === a.customerId);
        const stf = state.staff.find((s) => s.id === a.staffId);
        const srvs = a.serviceIds.map((id) => state.services.find((s) => s.id === id)?.name ?? "").join(", ");
        return [a.reference, a.date, a.startTime, cust?.name ?? "-", srvs, stf?.name ?? "-", a.status, `Rs. ${a.totalAmount}`];
      }),
      summaryPairs: [
        { label: "Customers", value: String(metrics.totalCustomers) },
        { label: "Active Memberships", value: String(metrics.activeMemberships) },
        { label: "Monthly Revenue", value: `Rs. ${metrics.monthlyRev.toLocaleString("en-IN")}` },
        { label: "Expenses", value: `Rs. ${metrics.totalExpenses.toLocaleString("en-IN")}` },
      ],
    });
    toast.success("Summary PDF downloaded!");
  };

  const sym = state.settings.currencySymbol;
  const activeRevenueValue =
    revRange === "daily" ? metrics.dailyRev : revRange === "weekly" ? metrics.weeklyRev : metrics.monthlyRev;

  return (
    <div className="space-y-6">
      {/* Top Toolbar matching reference image */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-[#ede9e2] rounded-full px-4 py-2 text-xs font-semibold text-[#171412]">
            <Sparkles className="w-3.5 h-3.5 text-[#c88a38]" />
            Overview
          </div>
          <button
            onClick={refreshTimestamp}
            className="inline-flex items-center gap-2 bg-white border border-[#ede9e2] hover:bg-[#faf8f4] rounded-full px-4 py-2 text-xs text-[#6f665d] cursor-pointer transition"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Last updated: {formatDateTime(state.lastUpdated)}</span>
            <RefreshCw className="w-3 h-3 ml-1" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {can("appointments", "create") && (
            <Button
              variant="secondary"
              onClick={() => {
                setEditingApt(null);
                setAptModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" /> Counter Booking
            </Button>
          )}
          <Button onClick={handleQuickReport}>
            <FileBarChart className="w-4 h-4" /> Generate Report
          </Button>
        </div>
      </div>

      {/* KPI Row — airy pastel circular icon badges matching reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          tone="green"
          icon={<Users className="w-5 h-5" />}
          value={metrics.totalCustomers}
          label="Total Registered Customers"
          sublabel={`${state.customers.filter((c) => c.status === "Active").length} active clients`}
          href="/admin/customers"
        />
        <KpiCard
          tone="amber"
          icon={<CreditCard className="w-5 h-5" />}
          value={metrics.activeMemberships}
          label="Active Memberships"
          sublabel={`${metrics.expiringSoon.length} expiring soon · ${metrics.expiredMemberships} expired`}
          href="/admin/memberships"
        />
        <KpiCard
          tone="blue"
          icon={<CalendarDays className="w-5 h-5" />}
          value={metrics.todayCount}
          label="Today's Appointments"
          sublabel={`${metrics.upcomingCount} upcoming · ${metrics.completedCount} done · ${metrics.cancelledCount} cancelled`}
          href="/admin/appointments"
        />
        <KpiCard
          tone="rose"
          icon={<IndianRupee className="w-5 h-5" />}
          value={formatCurrency(activeRevenueValue, sym)}
          label={`${revRange.charAt(0).toUpperCase() + revRange.slice(1)} Revenue`}
          sublabel={`Pending: ${formatCurrency(metrics.pendingAmount, sym)}`}
          href="/admin/billing"
        />
      </div>

      {/* Secondary Mini KPI Strip */}
      {!isTherapist && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/admin/billing" className="bg-white rounded-2xl border border-[#ede9e2] px-5 py-4 flex items-center justify-between hover:border-[#dfd6c8] transition">
            <div>
              <p className="text-xs font-medium text-[#6f665d]">Pending Payments</p>
              <p className="text-xl font-bold text-[#171412] mt-0.5">{formatCurrency(metrics.pendingAmount, sym)}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#fdf4e8] text-[#c88a38] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </Link>
          <Link href="/admin/expenses" className="bg-white rounded-2xl border border-[#ede9e2] px-5 py-4 flex items-center justify-between hover:border-[#dfd6c8] transition">
            <div>
              <p className="text-xs font-medium text-[#6f665d]">Total Business Expenses</p>
              <p className="text-xl font-bold text-[#171412] mt-0.5">{formatCurrency(metrics.totalExpenses, sym)}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#fdecee] text-[#d4556b] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </Link>
          <Link href="/admin/reports" className="bg-white rounded-2xl border border-[#ede9e2] px-5 py-4 flex items-center justify-between hover:border-[#dfd6c8] transition">
            <div>
              <p className="text-xs font-medium text-[#6f665d]">Monthly Net Estimate</p>
              <p className="text-xl font-bold text-[#2e8b57] mt-0.5">
                {formatCurrency(metrics.monthlyRev - metrics.totalExpenses, sym)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#ebf6ee] text-[#2e8b57] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </Link>
        </div>
      )}

      {/* Bookings Table Card (directly mirrors reference dashboard table!) */}
      <Card className="p-5 lg:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <PillTabs
            active={bookingTab}
            onChange={setBookingTab}
            tabs={[
              { value: "upcoming", label: "Upcoming Bookings", count: metrics.upcomingCount },
              { value: "today", label: "Today", count: metrics.todayCount },
              { value: "all", label: "All Bookings", count: visibleAppointments.length },
              { value: "completed", label: "Completed", count: metrics.completedCount },
              { value: "cancelled", label: "Cancelled", count: metrics.cancelledCount },
            ]}
          />
          <Link href="/admin/appointments">
            <Button variant="secondary" size="sm">
              Open Calendar View
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3.5 px-4 rounded-l-xl">Start Time</th>
                <th className="py-3.5 px-4">Booked Services</th>
                <th className="py-3.5 px-4">End Time</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Therapist</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 rounded-r-xl text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#9a9086]">
                    No appointments in this tab.
                  </td>
                </tr>
              ) : (
                filteredBookings.slice(0, 7).map((apt) => {
                  const cust = state.customers.find((c) => c.id === apt.customerId);
                  const stf = state.staff.find((s) => s.id === apt.staffId);
                  const pkg = apt.packageId ? state.packages.find((p) => p.id === apt.packageId) : null;
                  const serviceNames = pkg
                    ? pkg.name
                    : apt.serviceIds
                        .map((sid) => state.services.find((s) => s.id === sid)?.name)
                        .filter(Boolean)
                        .join(", ");

                  return (
                    <tr key={apt.id} className="hover:bg-[#faf8f4] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#171412] whitespace-nowrap">
                        <div>{formatDate(apt.date, "dd MMM")} · {formatTime12h(apt.startTime)}</div>
                        <div className="text-[11px] text-[#9a9086] capitalize">{apt.source} · {apt.reference}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#171412] max-w-[200px] truncate">
                        {serviceNames}
                      </td>
                      <td className="py-3.5 px-4 text-[#6f665d] whitespace-nowrap">
                        {formatTime12h(apt.endTime)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={cust?.name ?? "Guest"} size="sm" />
                          <span className="font-medium text-[#171412]">{cust?.name ?? "Guest"}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#5a5149]">{stf?.name ?? "—"}</td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={apt.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <CircleAction
                            tone="blue"
                            title="View in Appointments"
                            onClick={() => router.push("/admin/appointments")}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </CircleAction>
                          {can("appointments", "edit") && (
                            <CircleAction
                              tone="green"
                              title={apt.status !== "Completed" ? "Edit / Mark Completed" : "Edit"}
                              onClick={() => {
                                if (isTherapist && apt.status !== "Completed") {
                                  updateAppointmentStatus(
                                    apt.id,
                                    apt.status === "Confirmed" ? "In Progress" : "Completed"
                                  );
                                  toast.success("Session status updated!");
                                } else {
                                  setEditingApt(apt);
                                  setAptModalOpen(true);
                                }
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </CircleAction>
                          )}
                          {can("appointments", "delete") && (
                            <CircleAction
                              tone="rose"
                              title="Delete Booking"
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
      </Card>

      {/* Analytics + Expiring Memberships Grid */}
      {!isTherapist && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Revenue vs Expense Chart */}
          <Card className="p-5 lg:p-6 xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-bold text-[#171412]">Revenue & Expense Flow</h3>
                <p className="text-xs text-[#6f665d]">Track collections against daily operational expenses</p>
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
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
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
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#16110d",
                      borderRadius: "14px",
                      border: "none",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" name="Revenue (₹)" stroke="#c88a38" strokeWidth={2.5} fill="url(#revGrad)" />
                  <Area type="monotone" dataKey="expense" name="Expenses (₹)" stroke="#d4556b" strokeWidth={2} fill="url(#expGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Expiring Memberships Alert Panel */}
          <Card className="p-5 lg:p-6 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#171412] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#c88a38]" />
                  Expiring Memberships
                </h3>
                <p className="text-xs text-[#6f665d]">Within next 30 days</p>
              </div>
              <Button
                variant="gold"
                size="sm"
                onClick={() => {
                  const count = runExpiryNotifications();
                  toast.success(`Sent ${count} expiry reminder notification(s)!`);
                }}
              >
                <BellRing className="w-3.5 h-3.5" /> Remind
              </Button>
            </div>
            <div className="space-y-3 flex-1">
              {metrics.expiringSoon.length === 0 ? (
                <p className="text-xs text-[#9a9086] py-8 text-center">No memberships expiring in 30 days.</p>
              ) : (
                metrics.expiringSoon.slice(0, 5).map((m) => {
                  const cust = state.customers.find((c) => c.id === m.customerId);
                  const plan = state.membershipPlans.find((p) => p.id === m.planId);
                  const days = daysUntilExpiry(m.expiryDate);
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#faf8f4] border border-[#f0ece5]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#171412] truncate">{cust?.name ?? "Customer"}</div>
                        <div className="text-[11px] text-[#6f665d] truncate">{plan?.name} · {m.membershipCode}</div>
                        <span
                          className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            days <= 1 ? "bg-[#fdecee] text-[#d4556b]" : days <= 7 ? "bg-[#fdf2e4] text-[#b87a28]" : "bg-[#eaf3fe] text-[#3b82c6]"
                          }`}
                        >
                          {days === 0 ? "Expires today" : `Expires in ${days} day${days === 1 ? "" : "s"}`}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          renewMembership(m.id, "UPI");
                          toast.success(`Renewed ${cust?.name}'s membership!`);
                        }}
                      >
                        Renew
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Bottom Row: Staff Summary + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Staff-wise Appointment Summary */}
        <Card className="p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#171412]">Staff-wise Appointment Summary</h3>
              <p className="text-xs text-[#6f665d]">Today&apos;s load and completed bookings per therapist</p>
            </div>
            <Link href="/admin/staff" className="text-xs font-semibold text-[#c88a38] hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {staffSummary.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-[#f0ece5] hover:bg-[#faf8f4] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={st.avatar} name={st.name} size="md" online={st.status === "Active"} />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#171412] truncate">{st.name}</div>
                    <div className="text-[11px] text-[#6f665d] truncate">{st.designation}</div>
                  </div>
                </div>
                <div className="flex items-center gap-5 text-right shrink-0">
                  <div>
                    <div className="text-xs font-bold text-[#171412]">{st.todayCount}</div>
                    <div className="text-[10px] text-[#9a9086]">Today</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#2e8b57]">{st.completed}</div>
                    <div className="text-[10px] text-[#9a9086]">Done</div>
                  </div>
                  <div className="hidden sm:block">
                    <div className="text-xs font-bold text-[#171412]">{formatCurrency(st.rev, sym)}</div>
                    <div className="text-[10px] text-[#9a9086]">Value</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Customer Registrations & Activities */}
        <Card className="p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#171412]">Recent Registrations & Activity</h3>
              <p className="text-xs text-[#6f665d]">Live timeline across admin & online portal</p>
            </div>
            <Link href="/admin/customers" className="text-xs font-semibold text-[#c88a38] hover:underline">
              CRM →
            </Link>
          </div>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {state.activityLogs.slice(0, 7).map((act) => (
              <div key={act.id} className="flex items-start gap-3 p-3 rounded-2xl bg-[#faf8f4] border border-[#f2eee7]">
                <div className="w-8 h-8 rounded-full bg-[#fdf2e4] text-[#c88a38] flex items-center justify-center shrink-0 text-xs font-bold">
                  {act.actorName[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#171412]">{act.action}</span>
                    <span className="text-[10px] text-[#9a9086] whitespace-nowrap">
                      {formatDateTime(act.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6f665d] mt-0.5">{act.details}</p>
                  <span className="text-[10px] text-[#a89e94]">By {act.actorName} ({act.actorRole})</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <AppointmentModal
        open={aptModalOpen}
        onClose={() => {
          setAptModalOpen(false);
          setEditingApt(null);
        }}
        editing={editingApt}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete Appointment"
        message="This will permanently delete the appointment record from the schedule."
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
