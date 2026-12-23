"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  IndianRupee,
  Banknote,
  Smartphone,
  CreditCard,
  Landmark,
  Clock,
  RotateCcw,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  Download,
  Wallet,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { format, parseISO, subDays, eachDayOfInterval } from "date-fns";
import { useSpa } from "@/context/SpaContext";
import {
  Button,
  Card,
  CircleAction,
  Input,
  PillTabs,
  SearchField,
  StatusBadge,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import {
  exportInvoiceReceiptPDF,
  exportToExcel,
  exportToPDF,
  formatCurrency,
  formatDate,
  offsetDateISO,
  shortPaymentMode,
  todayISO,
} from "@/lib/utils";
import type { PaymentMethod } from "@/types";

type DatePreset = "today" | "yesterday" | "7d" | "month" | "all" | "custom";
type SourceFilter = "all" | "membership" | "walkin" | "online" | "counter";

const METHOD_META: {
  method: PaymentMethod;
  label: string;
  color: string;
  softBg: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { method: "UPI", label: "UPI", color: "#2e8b57", softBg: "bg-[#ebf6ee] text-[#2e8b57]", icon: Smartphone },
  { method: "Debit/Credit Card", label: "Card", color: "#3b82c6", softBg: "bg-[#eaf3fe] text-[#3b82c6]", icon: CreditCard },
  { method: "Cash", label: "Cash", color: "#c88a38", softBg: "bg-[#fdf4e8] text-[#c88a38]", icon: Banknote },
  { method: "Online Payment Gateway", label: "Online Gateway", color: "#7b57c2", softBg: "bg-[#f2eefc] text-[#7b57c2]", icon: Wallet },
  { method: "Bank Transfer", label: "Bank Transfer", color: "#d4556b", softBg: "bg-[#fdecee] text-[#d4556b]", icon: Landmark },
];

export default function SalesPage() {
  const { state, can } = useSpa();
  const sym = state.settings.currencySymbol;
  const today = todayISO();

  const [preset, setPreset] = useState<DatePreset>("all");
  const [fromDate, setFromDate] = useState(offsetDateISO(-30));
  const [toDate, setToDate] = useState(today);
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | "all">("all");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [search, setSearch] = useState("");

  if (!can("billing", "view")) return <AccessDenied moduleName="Sales & Payment Collections" />;

  // Resolve active date window
  const range = useMemo(() => {
    switch (preset) {
      case "today":
        return { start: today, end: today, label: `Today (${formatDate(today)})` };
      case "yesterday": {
        const y = offsetDateISO(-1);
        return { start: y, end: y, label: `Yesterday (${formatDate(y)})` };
      }
      case "7d": {
        const s = offsetDateISO(-6);
        return { start: s, end: today, label: "Last 7 Days" };
      }
      case "month": {
        const s = `${today.slice(0, 7)}-01`;
        return { start: s, end: today, label: format(parseISO(today), "MMMM yyyy") };
      }
      case "custom":
        return { start: fromDate, end: toDate, label: `${formatDate(fromDate)} – ${formatDate(toDate)}` };
      case "all":
      default:
        return { start: "2000-01-01", end: "2099-12-31", label: "All Time" };
    }
  }, [preset, fromDate, toDate, today]);

  const inRange = (d: string) => d >= range.start && d <= range.end;

  // Enrich every transaction with invoice, customer, appointment & source
  const enrichedTxns = useMemo(() => {
    return state.transactions
      .filter((t) => t.type !== "Refund")
      .map((t) => {
        const inv = state.invoices.find((i) => i.id === t.invoiceId);
        const cust = state.customers.find((c) => c.id === inv?.customerId);
        const apt = inv?.appointmentId
          ? state.appointments.find((a) => a.id === inv.appointmentId)
          : undefined;
        const mem = inv?.membershipId
          ? state.customerMemberships.find((m) => m.id === inv.membershipId)
          : undefined;

        let sourceTag: Exclude<SourceFilter, "all"> = "counter";
        let sourceLabel = "Counter";
        if (mem) {
          sourceTag = "membership";
          sourceLabel = `New MM (${mem.tier})`;
        } else if (apt?.source === "walk-in") {
          sourceTag = "walkin";
          sourceLabel = "Walk-in";
        } else if (apt?.source === "online") {
          sourceTag = "online";
          sourceLabel = "Online Portal";
        } else if (apt?.membershipId) {
          sourceTag = "membership";
          sourceLabel = "Membership Appt";
        }

        const description =
          inv?.items.map((x) => x.description).join(", ") || "Spa Service";

        return {
          ...t,
          inv,
          cust,
          apt,
          mem,
          sourceTag,
          sourceLabel,
          description,
        };
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [state.transactions, state.invoices, state.customers, state.appointments, state.customerMemberships]);

  // Filter by date first (so method breakdown cards show accurate totals for selected date!)
  const dateFilteredTxns = useMemo(() => {
    return enrichedTxns.filter((t) => {
      if (!inRange(t.date)) return false;
      if (sourceFilter !== "all" && t.sourceTag !== sourceFilter) return false;
      return true;
    });
  }, [enrichedTxns, range.start, range.end, sourceFilter]);

  // Full filtered list (date + source + method + search)
  const filteredTxns = useMemo(() => {
    return dateFilteredTxns.filter((t) => {
      if (methodFilter !== "all" && t.method !== methodFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          (t.inv?.invoiceNo.toLowerCase().includes(q) ?? false) ||
          (t.cust?.name.toLowerCase().includes(q) ?? false) ||
          (t.cust?.mobile.includes(q) ?? false) ||
          t.description.toLowerCase().includes(q) ||
          (t.referenceNo?.toLowerCase().includes(q) ?? false) ||
          t.method.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [dateFilteredTxns, methodFilter, search]);

  // Refunds & Pending dues in active range
  const refundsInRange = useMemo(
    () =>
      state.refunds
        .filter((r) => inRange(r.date) && r.status === "Processed")
        .reduce((s, r) => s + r.amount, 0),
    [state.refunds, range.start, range.end]
  );

  const pendingInRange = useMemo(
    () =>
      state.invoices
        .filter((i) => inRange(i.date) && (i.status === "Pending" || i.status === "Partial"))
        .reduce((s, i) => s + i.dueAmount, 0),
    [state.invoices, range.start, range.end]
  );

  const expensesInRange = useMemo(
    () => state.expenses.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0),
    [state.expenses, range.start, range.end]
  );

  const totalCollected = useMemo(
    () => dateFilteredTxns.reduce((s, t) => s + t.amount, 0),
    [dateFilteredTxns]
  );

  const filteredTotal = useMemo(
    () => filteredTxns.reduce((s, t) => s + t.amount, 0),
    [filteredTxns]
  );

  const netCashInHand = totalCollected - refundsInRange - expensesInRange;

  // Per-method breakdown
  const methodStats = useMemo(() => {
    return METHOD_META.map((meta) => {
      const list = dateFilteredTxns.filter((t) => t.method === meta.method);
      const amount = list.reduce((s, t) => s + t.amount, 0);
      const pct = totalCollected > 0 ? Math.round((amount / totalCollected) * 100) : 0;
      return { ...meta, amount, count: list.length, pct };
    });
  }, [dateFilteredTxns, totalCollected]);

  // Source-wise breakdown
  const sourceStats = useMemo(() => {
    const groups: { key: Exclude<SourceFilter, "all">; label: string; color: string }[] = [
      { key: "membership", label: "Membership & MM", color: "#c88a38" },
      { key: "walkin", label: "Walk-in Guests", color: "#3b82c6" },
      { key: "online", label: "Online Portal", color: "#7b57c2" },
      { key: "counter", label: "Counter Bookings", color: "#2e8b57" },
    ];
    return groups.map((g) => {
      const list = enrichedTxns.filter((t) => inRange(t.date) && t.sourceTag === g.key);
      const amount = list.reduce((s, t) => s + t.amount, 0);
      return { ...g, amount, count: list.length };
    });
  }, [enrichedTxns, range.start, range.end]);

  // Daily bar chart
  const dailyTrend = useMemo(() => {
    let startD = parseISO(today);
    let endD = parseISO(today);

    if (preset === "today" || preset === "yesterday") {
      startD = subDays(parseISO(today), 6);
      endD = parseISO(today);
    } else if (preset === "7d") {
      startD = subDays(parseISO(today), 6);
      endD = parseISO(today);
    } else if (preset === "month") {
      startD = parseISO(`${today.slice(0, 7)}-01`);
      endD = parseISO(today);
    } else if (preset === "custom") {
      startD = parseISO(fromDate);
      endD = parseISO(toDate);
    } else {
      startD = subDays(parseISO(today), 13);
      endD = parseISO(today);
    }

    if (endD < startD) return [];
    const days = eachDayOfInterval({ start: startD, end: endD }).slice(-31);
    return days.map((d) => {
      const iso = format(d, "yyyy-MM-dd");
      const sales = enrichedTxns
        .filter((t) => t.date === iso && (sourceFilter === "all" || t.sourceTag === sourceFilter) && (methodFilter === "all" || t.method === methodFilter))
        .reduce((s, t) => s + t.amount, 0);
      const exp = state.expenses.filter((e) => e.date === iso).reduce((s, e) => s + e.amount, 0);
      return { date: format(d, "dd MMM"), sales, exp };
    });
  }, [preset, today, fromDate, toDate, enrichedTxns, state.expenses, sourceFilter, methodFilter]);

  const handleExportExcel = async () => {
    await exportToExcel(
      `softuition-sales-${today}`,
      "Sales Report",
      filteredTxns.map((t) => ({
        Date: t.date,
        Time: t.time,
        Invoice: t.inv?.invoiceNo ?? "-",
        "Client Name": t.cust?.name ?? "Guest",
        Mobile: t.cust?.mobile ?? "-",
        Source: t.sourceLabel,
        "Service / Plan": t.description,
        Type: t.type,
        "Payment Mode": t.method,
        "Reference No": t.referenceNo ?? "-",
        "Amount (INR)": t.amount,
        "Recorded By": t.recordedBy,
      }))
    );
    toast.success("Sales Excel (.xlsx) downloaded!");
  };

  const handleExportPDF = async () => {
    await exportToPDF({
      filename: `softuition-sales-${today}`,
      title: `Sales & Collection Report — ${range.label}`,
      subtitle: `Method Filter: ${methodFilter} | Source: ${sourceFilter}`,
      businessName: state.settings.businessName,
      headers: ["Date", "Invoice", "Client", "Source", "Service / Plan", "Mode", "Amount"],
      rows: filteredTxns.map((t) => [
        t.date,
        t.inv?.invoiceNo ?? "-",
        t.cust?.name ?? "Guest",
        t.sourceLabel,
        t.description.slice(0, 28),
        shortPaymentMode(t.method),
        `Rs. ${t.amount.toLocaleString("en-IN")}`,
      ]),
      summaryPairs: [
        { label: "Total Sales", value: `Rs. ${totalCollected.toLocaleString("en-IN")}` },
        { label: "Pending Dues", value: `Rs. ${pendingInRange.toLocaleString("en-IN")}` },
        { label: "Refunds", value: `Rs. ${refundsInRange.toLocaleString("en-IN")}` },
        { label: "Transactions", value: String(filteredTxns.length) },
      ],
    });
    toast.success("Sales PDF report downloaded!");
  };

  const pieData = methodStats.filter((m) => m.amount > 0);

  return (
    <div className="space-y-6">
      {/* Top Filter Toolbar */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#171412]">Daily Sales &amp; Payment Collections</h2>
            <p className="text-xs text-[#6f665d]">
              Showing <b className="text-[#171412]">{range.label}</b> · Every payment grouped by method, client &amp; booking source
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleExportExcel}>
              <FileSpreadsheet className="w-4 h-4 text-[#2e8b57]" /> Export Excel
            </Button>
            <Button size="sm" onClick={handleExportPDF}>
              <FileText className="w-4 h-4" /> Download PDF
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f2eee7]">
          <PillTabs
            active={preset}
            onChange={(v) => setPreset(v)}
            tabs={[
              { value: "today", label: "Today" },
              { value: "yesterday", label: "Yesterday" },
              { value: "7d", label: "Last 7 Days" },
              { value: "month", label: "This Month" },
              { value: "all", label: "All Time" },
              { value: "custom", label: "Custom Range" },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as SourceFilter)}
              className="bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-3.5 py-2 text-xs font-medium text-[#171412]"
            >
              <option value="all">All Sources</option>
              <option value="membership">Membership &amp; MM</option>
              <option value="walkin">Walk-in</option>
              <option value="online">Online Portal</option>
              <option value="counter">Counter</option>
            </select>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as PaymentMethod | "all")}
              className="bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-3.5 py-2 text-xs font-medium text-[#171412]"
            >
              <option value="all">All Payment Modes</option>
              {METHOD_META.map((m) => (
                <option key={m.method} value={m.method}>
                  {m.method}
                </option>
              ))}
            </select>
          </div>
        </div>

        {preset === "custom" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md pt-1">
            <Input label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <Input label="To Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
      </Card>

      {/* Primary Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#6f665d]">Total Sales ({range.label})</p>
            <p className="text-2xl font-extrabold text-[#171412] mt-1">{formatCurrency(totalCollected, sym)}</p>
            <p className="text-[11px] text-[#2e8b57] font-semibold mt-1">{dateFilteredTxns.length} payment(s) received</p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#ebf6ee] text-[#2e8b57] flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#6f665d]">Pending / Due Balance</p>
            <p className="text-2xl font-extrabold text-[#d4556b] mt-1">{formatCurrency(pendingInRange, sym)}</p>
            <p className="text-[11px] text-[#9a9086] mt-1">Unpaid &amp; partial bills</p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#fdecee] text-[#d4556b] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#6f665d]">Refunds &amp; Expenses</p>
            <p className="text-2xl font-extrabold text-[#171412] mt-1">{formatCurrency(refundsInRange + expensesInRange, sym)}</p>
            <p className="text-[11px] text-[#9a9086] mt-1">
              Refund: {formatCurrency(refundsInRange, sym)} · Exp: {formatCurrency(expensesInRange, sym)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#fdf4e8] text-[#c88a38] flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#6f665d]">Net Collection</p>
            <p className={`text-2xl font-extrabold mt-1 ${netCashInHand >= 0 ? "text-[#2e8b57]" : "text-[#d4556b]"}`}>
              {formatCurrency(netCashInHand, sym)}
            </p>
            <p className="text-[11px] text-[#9a9086] mt-1">Sales − Refunds − Expenses</p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#eaf3fe] text-[#3b82c6] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* Payment Method Wise Cards (Clickable Filters!) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#171412]">
            Payment Method Breakdown <span className="font-normal text-[#9a9086]">(click any card to filter ledger)</span>
          </h3>
          {methodFilter !== "all" && (
            <button
              onClick={() => setMethodFilter("all")}
              className="text-xs font-semibold text-[#c88a38] hover:underline cursor-pointer"
            >
              Clear Method Filter
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {methodStats.map((m) => {
            const Icon = m.icon;
            const active = methodFilter === m.method;
            return (
              <button
                key={m.method}
                type="button"
                onClick={() => setMethodFilter(active ? "all" : m.method)}
                className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer ${
                  active
                    ? "border-[#16110d] ring-2 ring-[#fdf4e8] shadow-sm"
                    : "border-[#ede9e2] hover:border-[#d5cab9]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center ${m.softBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-[#9a9086]">{m.pct}%</span>
                </div>
                <div className="text-lg font-extrabold text-[#171412] mt-3">{formatCurrency(m.amount, sym)}</div>
                <div className="text-xs font-semibold text-[#5a5149]">{m.label}</div>
                <div className="text-[10px] text-[#9a9086] mt-0.5">{m.count} txn{m.count === 1 ? "" : "s"}</div>
                <div className="h-1.5 rounded-full bg-[#f5f3ee] mt-2.5 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${m.pct}%`, backgroundColor: m.color }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts + Source Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="p-5 lg:p-6 xl:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#171412]">Daily Sales vs Expenses</h3>
            <p className="text-xs text-[#6f665d]">Day-by-day payment inflow across your selected filter</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrend} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0ece5" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#16110d",
                    borderRadius: 12,
                    border: "none",
                    color: "#fff",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="sales" name="Sales (₹)" fill="#c88a38" radius={[8, 8, 0, 0]} />
                <Bar dataKey="exp" name="Expenses (₹)" fill="#e8c3cb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:p-6 flex flex-col">
          <h3 className="text-base font-bold text-[#171412]">Share by Payment Mode</h3>
          <p className="text-xs text-[#6f665d] mb-2">{range.label}</p>
          {pieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-[#9a9086] py-12">
              No payments recorded in this date range.
            </div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="amount" nameKey="label" cx="50%" cy="50%" innerRadius={52} outerRadius={82} paddingAngle={3}>
                    {pieData.map((entry) => (
                      <Cell key={entry.method} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(Number(val), sym)} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Source-wise Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {sourceStats.map((s) => (
          <button
            key={s.key}
            onClick={() => setSourceFilter(sourceFilter === s.key ? "all" : s.key)}
            className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer ${
              sourceFilter === s.key ? "border-[#16110d]" : "border-[#ede9e2] hover:border-[#d5cab9]"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6f665d]">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </div>
            <div className="text-xl font-bold text-[#171412] mt-2">{formatCurrency(s.amount, sym)}</div>
            <div className="text-[11px] text-[#9a9086]">{s.count} transaction(s)</div>
          </button>
        ))}
      </div>

      {/* Detailed Payment-by-Payment Sales Ledger */}
      <Card className="p-5 lg:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#171412]">
              Complete Sales &amp; Payment Ledger
            </h3>
            <p className="text-xs text-[#6f665d]">
              Filtered total: <b className="text-[#2e8b57]">{formatCurrency(filteredTotal, sym)}</b> across <b>{filteredTxns.length}</b> payment(s)
            </p>
          </div>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search client, phone, invoice, UPI..."
            className="w-64 sm:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3.5 px-4 rounded-l-xl">Date &amp; Time</th>
                <th className="py-3.5 px-4">Invoice No.</th>
                <th className="py-3.5 px-4">Client Name</th>
                <th className="py-3.5 px-4">Mobile Number</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Service / Plan</th>
                <th className="py-3.5 px-4">Payment Mode</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Amount Paid</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 rounded-r-xl text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
              {filteredTxns.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-xs text-[#9a9086]">
                    No payment transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredTxns.map((t) => (
                  <tr key={t.id} className="hover:bg-[#faf8f4] transition-colors">
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <div className="font-semibold text-[#171412]">{formatDate(t.date)}</div>
                      <div className="text-[#9a9086]">{t.time}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#171412]">
                      {t.inv?.invoiceNo ?? "—"}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#171412]">
                      {t.cust?.name ?? "Guest"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5a5149] whitespace-nowrap">
                      {t.cust?.mobile ?? "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fdf4e8] text-[#b87a28] whitespace-nowrap">
                        {t.sourceLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5a5149] max-w-[190px] truncate">
                      {t.description}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f5f3ee] text-[#171412] whitespace-nowrap">
                        {shortPaymentMode(t.method)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6f665d]">{t.type}</td>
                    <td className="py-3.5 px-4 font-bold text-[#2e8b57] whitespace-nowrap">
                      {formatCurrency(t.amount, sym)}
                      {t.inv && t.inv.dueAmount > 0 && (
                        <div className="text-[10px] font-medium text-[#d4556b]">
                          Due {formatCurrency(t.inv.dueAmount, sym)}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.inv?.status ?? "Paid"} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {t.inv && (
                        <CircleAction
                          tone="blue"
                          title="Download Receipt PDF"
                          onClick={async () => {
                            await exportInvoiceReceiptPDF(
                              t.inv!,
                              t.cust?.name ?? "Guest",
                              t.cust?.mobile ?? "",
                              state.settings
                            );
                            toast.success(`Downloaded ${t.inv!.invoiceNo} receipt!`);
                          }}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </CircleAction>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
