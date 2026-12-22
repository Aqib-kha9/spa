"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useSpa } from "@/context/SpaContext";
import { Button, Card, Input, SearchField } from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import {
  exportToExcel,
  exportToPDF,
  formatCurrency,
  getMembershipDisplayStatus,
  offsetDateISO,
  todayISO,
} from "@/lib/utils";

type ReportId =
  | "daily_apt"
  | "monthly_apt"
  | "cust_reg"
  | "active_exp_mem"
  | "mem_renewal"
  | "mem_payment"
  | "srv_revenue"
  | "staff_apt"
  | "daily_coll"
  | "method_coll"
  | "pending_pay"
  | "expense"
  | "pnl";

const REPORT_LIST: { id: ReportId; label: string; group: string }[] = [
  { id: "daily_apt", label: "Daily Appointment Report", group: "Operations" },
  { id: "monthly_apt", label: "Monthly Appointment Report", group: "Operations" },
  { id: "cust_reg", label: "Customer Registration Report", group: "CRM" },
  { id: "active_exp_mem", label: "Active & Expired Memberships", group: "Memberships" },
  { id: "mem_renewal", label: "Membership Renewal Report", group: "Memberships" },
  { id: "mem_payment", label: "Membership Payment Report", group: "Memberships" },
  { id: "srv_revenue", label: "Service-wise Revenue Report", group: "Revenue" },
  { id: "staff_apt", label: "Staff-wise Appointment Report", group: "Staff" },
  { id: "daily_coll", label: "Daily Collection Report", group: "Finance" },
  { id: "method_coll", label: "Payment-Method Collection", group: "Finance" },
  { id: "pending_pay", label: "Pending Payment Report", group: "Finance" },
  { id: "expense", label: "Expense Report", group: "Finance" },
  { id: "pnl", label: "Profit & Loss Summary", group: "Executive" },
];

export default function ReportsPage() {
  const { state, can } = useSpa();
  const [activeReport, setActiveReport] = useState<ReportId>("pnl");
  const [fromDate, setFromDate] = useState(offsetDateISO(-90));
  const [toDate, setToDate] = useState(todayISO());
  const [search, setSearch] = useState("");

  if (!can("reports", "view")) return <AccessDenied moduleName="Worksheets & Business Reports" />;

  const sym = state.settings.currencySymbol;
  const inRange = (d: string) => d >= fromDate && d <= toDate;

  const built = useMemo((): {
    title: string;
    headers: string[];
    rows: (string | number)[][];
    summary: { label: string; value: string }[];
    chart?: { name: string; value: number }[];
  } => {
    switch (activeReport) {
      case "daily_apt": {
        const list = state.appointments.filter((a) => a.date === toDate);
        return {
          title: `Daily Appointment Report (${toDate})`,
          headers: ["Ref", "Time", "Customer", "Services", "Staff", "Source", "Status", "Amount"],
          rows: list.map((a) => [
            a.reference,
            `${a.startTime}-${a.endTime}`,
            state.customers.find((c) => c.id === a.customerId)?.name ?? "-",
            a.serviceIds.map((id) => state.services.find((s) => s.id === id)?.name).join(", "),
            state.staff.find((s) => s.id === a.staffId)?.name ?? "-",
            a.source,
            a.status,
            a.totalAmount,
          ]),
          summary: [
            { label: "Total Bookings", value: String(list.length) },
            { label: "Completed", value: String(list.filter((x) => x.status === "Completed").length) },
            { label: "Total Value", value: formatCurrency(list.reduce((s, x) => s + x.totalAmount, 0), sym) },
          ],
        };
      }
      case "monthly_apt": {
        const month = toDate.slice(0, 7);
        const list = state.appointments.filter((a) => a.date.startsWith(month));
        return {
          title: `Monthly Appointment Report (${month})`,
          headers: ["Date", "Ref", "Customer", "Staff", "Status", "Source", "Amount"],
          rows: list.map((a) => [
            a.date,
            a.reference,
            state.customers.find((c) => c.id === a.customerId)?.name ?? "-",
            state.staff.find((s) => s.id === a.staffId)?.name ?? "-",
            a.status,
            a.source,
            a.totalAmount,
          ]),
          summary: [
            { label: "Appointments", value: String(list.length) },
            { label: "Cancelled", value: String(list.filter((x) => x.status === "Cancelled").length) },
            { label: "Projected Value", value: formatCurrency(list.reduce((s, x) => s + x.totalAmount, 0), sym) },
          ],
        };
      }
      case "cust_reg": {
        const list = state.customers.filter((c) => inRange(c.joinedDate));
        return {
          title: "Customer Registration Report",
          headers: ["Name", "Mobile", "Email", "Joined", "Tags", "Points", "Status"],
          rows: list.map((c) => [c.name, c.mobile, c.email || "-", c.joinedDate, c.tags.join(", "), c.loyaltyPoints, c.status]),
          summary: [
            { label: "Registered", value: String(list.length) },
            { label: "Active", value: String(list.filter((x) => x.status === "Active").length) },
          ],
        };
      }
      case "active_exp_mem": {
        const rows = state.customerMemberships.map((m) => [
          m.membershipCode,
          state.customers.find((c) => c.id === m.customerId)?.name ?? "-",
          state.membershipPlans.find((p) => p.id === m.planId)?.name ?? "-",
          m.startDate,
          m.expiryDate,
          getMembershipDisplayStatus(m),
          m.sessionsTotal === null ? `${m.sessionsUsed}/Unl.` : `${m.sessionsUsed}/${m.sessionsTotal}`,
          m.pricePaid,
        ]);
        return {
          title: "Active & Expired Membership Report",
          headers: ["ID", "Customer", "Plan", "Start", "Expiry", "Status", "Usage", "Paid"],
          rows,
          summary: [
            { label: "Total", value: String(rows.length) },
            { label: "Active", value: String(state.customerMemberships.filter((m) => getMembershipDisplayStatus(m) === "Active").length) },
            { label: "Expiring Soon", value: String(state.customerMemberships.filter((m) => getMembershipDisplayStatus(m) === "Expiring Soon").length) },
            { label: "Expired", value: String(state.customerMemberships.filter((m) => getMembershipDisplayStatus(m) === "Expired").length) },
          ],
        };
      }
      case "mem_renewal": {
        const renewals = state.customerMemberships.flatMap((m) =>
          m.renewalHistory.map((r) => ({
            code: m.membershipCode,
            customer: state.customers.find((c) => c.id === m.customerId)?.name ?? "-",
            ...r,
          }))
        );
        return {
          title: "Membership Renewal Report",
          headers: ["Membership ID", "Customer", "Renewed On", "Prev Expiry", "New Expiry", "Method", "Amount"],
          rows: renewals.map((r) => [r.code, r.customer, r.renewedOn, r.previousExpiry, r.newExpiry, r.paymentMethod, r.amount]),
          summary: [
            { label: "Renewals", value: String(renewals.length) },
            { label: "Total Value", value: formatCurrency(renewals.reduce((s, r) => s + r.amount, 0), sym) },
          ],
        };
      }
      case "mem_payment": {
        const invs = state.invoices.filter((i) => i.membershipId);
        return {
          title: "Membership Payment Report",
          headers: ["Invoice", "Date", "Customer", "Total", "Paid", "Due", "Status"],
          rows: invs.map((i) => [
            i.invoiceNo,
            i.date,
            state.customers.find((c) => c.id === i.customerId)?.name ?? "-",
            i.total,
            i.paidAmount,
            i.dueAmount,
            i.status,
          ]),
          summary: [
            { label: "Invoices", value: String(invs.length) },
            { label: "Collected", value: formatCurrency(invs.reduce((s, i) => s + i.paidAmount, 0), sym) },
          ],
        };
      }
      case "srv_revenue": {
        const data = state.services.map((s) => {
          const count = state.appointments.filter((a) => a.status !== "Cancelled" && a.serviceIds.includes(s.id)).length;
          const revenue = count * s.price;
          return { name: s.name, count, price: s.price, revenue };
        });
        return {
          title: "Service-wise Revenue Report",
          headers: ["Service", "Bookings", "Unit Price", "Revenue"],
          rows: data.map((d) => [d.name, d.count, d.price, d.revenue]),
          summary: [
            { label: "Services", value: String(data.length) },
            { label: "Total Revenue", value: formatCurrency(data.reduce((s, d) => s + d.revenue, 0), sym) },
          ],
          chart: data.map((d) => ({ name: d.name.split(" ")[0], value: d.revenue })),
        };
      }
      case "staff_apt": {
        const data = state.staff.filter((s) => s.designation !== "Receptionist").map((s) => {
          const apts = state.appointments.filter((a) => a.staffId === s.id);
          const rev = apts.filter((a) => a.status !== "Cancelled").reduce((sum, a) => sum + a.totalAmount, 0);
          return { name: s.name, role: s.designation, total: apts.length, done: apts.filter((a) => a.status === "Completed").length, rev };
        });
        return {
          title: "Staff-wise Appointment Report",
          headers: ["Staff Member", "Role", "Total Bookings", "Completed", "Generated Value"],
          rows: data.map((d) => [d.name, d.role, d.total, d.done, d.rev]),
          summary: [
            { label: "Therapists", value: String(data.length) },
            { label: "Total Value", value: formatCurrency(data.reduce((s, d) => s + d.rev, 0), sym) },
          ],
          chart: data.map((d) => ({ name: d.name.split(" ")[0], value: d.rev })),
        };
      }
      case "daily_coll": {
        const txns = state.transactions.filter((t) => t.date === toDate && t.type !== "Refund");
        return {
          title: `Daily Collection Report (${toDate})`,
          headers: ["Time", "Invoice", "Customer", "Method", "Type", "Amount"],
          rows: txns.map((t) => {
            const inv = state.invoices.find((i) => i.id === t.invoiceId);
            return [t.time, inv?.invoiceNo ?? "-", state.customers.find((c) => c.id === inv?.customerId)?.name ?? "-", t.method, t.type, t.amount];
          }),
          summary: [
            { label: "Transactions", value: String(txns.length) },
            { label: "Day Collection", value: formatCurrency(txns.reduce((s, t) => s + t.amount, 0), sym) },
          ],
        };
      }
      case "method_coll": {
        const methods = ["Cash", "UPI", "Debit/Credit Card", "Online Payment Gateway", "Bank Transfer"] as const;
        const data = methods.map((m) => {
          const list = state.transactions.filter((t) => t.method === m && inRange(t.date) && t.type !== "Refund");
          return { name: m, count: list.length, total: list.reduce((s, t) => s + t.amount, 0) };
        });
        return {
          title: "Payment-Method-wise Collection Report",
          headers: ["Payment Method", "Transactions", "Total Collected"],
          rows: data.map((d) => [d.name, d.count, d.total]),
          summary: [
            { label: "Total Collected", value: formatCurrency(data.reduce((s, d) => s + d.total, 0), sym) },
          ],
          chart: data.map((d) => ({ name: d.name.split(" ")[0], value: d.total })),
        };
      }
      case "pending_pay": {
        const invs = state.invoices.filter((i) => i.dueAmount > 0 && (i.status === "Pending" || i.status === "Partial"));
        return {
          title: "Pending Payment Report",
          headers: ["Invoice", "Date", "Customer", "Total", "Paid", "Balance Due", "Status"],
          rows: invs.map((i) => [
            i.invoiceNo,
            i.date,
            state.customers.find((c) => c.id === i.customerId)?.name ?? "-",
            i.total,
            i.paidAmount,
            i.dueAmount,
            i.status,
          ]),
          summary: [
            { label: "Invoices Due", value: String(invs.length) },
            { label: "Total Outstanding", value: formatCurrency(invs.reduce((s, i) => s + i.dueAmount, 0), sym) },
          ],
        };
      }
      case "expense": {
        const list = state.expenses.filter((e) => inRange(e.date));
        return {
          title: "Operational Expense Report",
          headers: ["Date", "Title", "Category", "Vendor", "Method", "Status", "Amount"],
          rows: list.map((e) => [
            e.date,
            e.title,
            state.expenseCategories.find((c) => c.id === e.categoryId)?.name ?? "-",
            e.vendor ?? "-",
            e.paymentMethod,
            e.status,
            e.amount,
          ]),
          summary: [
            { label: "Entries", value: String(list.length) },
            { label: "Total Expenses", value: formatCurrency(list.reduce((s, e) => s + e.amount, 0), sym) },
          ],
        };
      }
      case "pnl":
      default: {
        const rev = state.transactions.filter((t) => inRange(t.date) && t.type !== "Refund").reduce((s, t) => s + t.amount, 0);
        const exp = state.expenses.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0);
        const refunds = state.refunds.filter((r) => inRange(r.date) && r.status === "Processed").reduce((s, r) => s + r.amount, 0);
        const net = rev - exp - refunds;
        const margin = rev > 0 ? Math.round((net / rev) * 100) : 0;
        return {
          title: `Profit & Loss Summary (${fromDate} to ${toDate})`,
          headers: ["Line Item", "Category", "Amount"],
          rows: [
            ["Total Recorded Revenue", "Income", rev],
            ["Processed Refunds", "Deduction", -refunds],
            ["Operational Expenses", "Expense", -exp],
            ["Net Profit / (Loss)", "Summary", net],
          ],
          summary: [
            { label: "Revenue", value: formatCurrency(rev, sym) },
            { label: "Expenses", value: formatCurrency(exp, sym) },
            { label: "Net Profit", value: formatCurrency(net, sym) },
            { label: "Net Margin", value: `${margin}%` },
          ],
          chart: [
            { name: "Revenue", value: rev },
            { name: "Expenses", value: exp },
            { name: "Refunds", value: refunds },
            { name: "Net Profit", value: Math.max(0, net) },
          ],
        };
      }
    }
  }, [activeReport, state, fromDate, toDate, sym]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return built.rows;
    const q = search.toLowerCase();
    return built.rows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(q)));
  }, [built.rows, search]);

  const handleExcel = async () => {
    const objRows = filteredRows.map((row) => {
      const obj: Record<string, string | number> = {};
      built.headers.forEach((h, i) => {
        obj[h] = row[i];
      });
      return obj;
    });
    await exportToExcel(`softuition-${activeReport}-${todayISO()}`, built.title, objRows);
    toast.success("Excel (.xlsx) downloaded!");
  };

  const handlePDF = async () => {
    await exportToPDF({
      filename: `softuition-${activeReport}-${todayISO()}`,
      title: built.title,
      subtitle: `Date Range: ${fromDate} to ${toDate}`,
      businessName: state.settings.businessName,
      headers: built.headers,
      rows: filteredRows,
      summaryPairs: built.summary,
    });
    toast.success("PDF report downloaded!");
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
      {/* Left Report Picker */}
      <Card className="p-4 h-fit xl:sticky top-24">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#9a9086] px-3 mb-3">
          All 13 Business Reports
        </h3>
        <div className="space-y-1">
          {REPORT_LIST.map((r) => {
            const active = r.id === activeReport;
            return (
              <button
                key={r.id}
                onClick={() => setActiveReport(r.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-medium transition cursor-pointer flex items-center justify-between ${
                  active ? "bg-[#fdf4e8] text-[#c88a38] font-bold" : "text-[#5a5149] hover:bg-[#f7f5f1]"
                }`}
              >
                <span className="truncate">{r.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Right Report View */}
      <div className="xl:col-span-3 space-y-5">
        <Card className="p-5 lg:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#171412]">{built.title}</h2>
              <p className="text-xs text-[#6f665d]">Filter by date range, search records, and export real Excel or PDF reports.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={handleExcel}>
                <FileSpreadsheet className="w-4 h-4 text-[#2e8b57]" /> Export Excel
              </Button>
              <Button size="sm" onClick={handlePDF}>
                <FileText className="w-4 h-4" /> Download PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <Input label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <Input label="To / Target Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            <SearchField value={search} onChange={setSearch} placeholder="Filter rows..." />
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {built.summary.map((s) => (
              <div key={s.label} className="p-3.5 rounded-2xl bg-[#faf8f4] border border-[#ede9e2]">
                <div className="text-[11px] font-medium text-[#6f665d]">{s.label}</div>
                <div className="text-lg font-bold text-[#171412] mt-0.5">{s.value}</div>
              </div>
            ))}
          </div>

          {/* Optional Chart */}
          {built.chart && built.chart.length > 0 && (
            <div className="h-[240px] pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={built.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ece5" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6f665d" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#16110d", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }} />
                  <Bar dataKey="value" fill="#c88a38" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  {built.headers.map((h, i) => (
                    <th
                      key={h}
                      className={`py-3 px-4 ${i === 0 ? "rounded-l-xl" : ""} ${i === built.headers.length - 1 ? "rounded-r-xl" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-xs">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={built.headers.length} className="py-10 text-center text-[#9a9086]">
                      No records match the selected date range.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#faf8f4]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-3 px-4 font-medium text-[#171412]">
                          {typeof cell === "number" && (built.headers[cIdx].includes("Amount") || built.headers[cIdx].includes("Revenue") || built.headers[cIdx].includes("Total") || built.headers[cIdx].includes("Paid") || built.headers[cIdx].includes("Due") || built.headers[cIdx].includes("Value") || built.headers[cIdx].includes("Price") || built.headers[cIdx].includes("Collected"))
                            ? formatCurrency(cell, sym)
                            : String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="text-[11px] text-[#9a9086] flex items-center gap-1.5">
            <Download className="w-3 h-3" /> Showing {filteredRows.length} row(s). Exports include exact filtered dataset.
          </div>
        </Card>
      </div>
    </div>
  );
}
