"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Download,
  IndianRupee,
  Trash2,
  RotateCcw,
  Receipt,
  Printer,
  CheckCircle2,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useSpa } from "@/context/SpaContext";
import {
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  Input,
  Modal,
  PillTabs,
  SearchField,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import {
  calculateInvoiceTotals,
  exportInvoiceReceiptPDF,
  formatCurrency,
  formatDate,
  todayISO,
  uid,
} from "@/lib/utils";
import type { Invoice, PaymentMethod, RefundRecord } from "@/types";

const PAYMENT_METHODS: PaymentMethod[] = [
  "Cash",
  "UPI",
  "Debit/Credit Card",
  "Online Payment Gateway",
  "Bank Transfer",
];

export default function BillingPage() {
  const {
    state,
    can,
    createInvoice,
    recordPayment,
    deleteInvoice,
    createRefund,
    updateRefund,
    deleteRefund,
  } = useSpa();

  const [tab, setTab] = useState<"invoices" | "pending" | "transactions" | "refunds" | "summary">("invoices");
  const [search, setSearch] = useState("");
  const [summaryDate, setSummaryDate] = useState(todayISO());

  // New Invoice Modal
  const [billModal, setBillModal] = useState(false);
  const [billCust, setBillCust] = useState(state.customers[0]?.id ?? "");
  const [billItems, setBillItems] = useState<Invoice["items"]>([]);
  const [addItemRef, setAddItemRef] = useState(state.services[0]?.id ?? "");
  const [promoInput, setPromoInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedCode, setAppliedCode] = useState("");
  const [billPaid, setBillPaid] = useState(0);
  const [billMethod, setBillMethod] = useState<PaymentMethod>("UPI");
  const [billNotes, setBillNotes] = useState("");

  // Record Payment modal
  const [payInv, setPayInv] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("UPI");
  const [payRef, setPayRef] = useState("");

  // Receipt Preview modal
  const [receiptInv, setReceiptInv] = useState<Invoice | null>(null);

  // Refund modal
  const [refundModal, setRefundModal] = useState(false);
  const [rfInvId, setRfInvId] = useState(state.invoices[0]?.id ?? "");
  const [rfAmt, setRfAmt] = useState(500);
  const [rfMethod, setRfMethod] = useState<PaymentMethod>("UPI");
  const [rfReason, setRfReason] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<{ type: "invoice" | "refund"; id: string; label: string } | null>(null);

  if (!can("billing", "view")) return <AccessDenied moduleName="Payment & Billing" />;

  const sym = state.settings.currencySymbol;

  const filteredInvoices = useMemo(() => {
    const base = tab === "pending"
      ? state.invoices.filter((i) => i.status === "Pending" || i.status === "Partial")
      : state.invoices;
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return base.filter((i) => {
      const cust = state.customers.find((c) => c.id === i.customerId);
      return i.invoiceNo.toLowerCase().includes(q) || (cust?.name.toLowerCase().includes(q) ?? false);
    });
  }, [state.invoices, state.customers, tab, search]);

  const methodSummary = useMemo(() => {
    return PAYMENT_METHODS.map((method) => ({
      method,
      short: method === "Debit/Credit Card" ? "Card" : method === "Online Payment Gateway" ? "Gateway" : method,
      total: state.transactions
        .filter((t) => t.method === method && t.type !== "Refund")
        .reduce((s, t) => s + t.amount, 0),
      todayTotal: state.transactions
        .filter((t) => t.date === summaryDate && t.method === method && t.type !== "Refund")
        .reduce((s, t) => s + t.amount, 0),
    }));
  }, [state.transactions, summaryDate]);

  const dayCollection = state.transactions
    .filter((t) => t.date === summaryDate && t.type !== "Refund")
    .reduce((s, t) => s + t.amount, 0);
  const totalCollected = state.transactions.filter((t) => t.type !== "Refund").reduce((s, t) => s + t.amount, 0);
  const totalOutstanding = state.invoices
    .filter((i) => i.status === "Pending" || i.status === "Partial")
    .reduce((s, i) => s + i.dueAmount, 0);

  const billCalc = calculateInvoiceTotals({
    items: billItems,
    discountAmount: appliedDiscount,
    taxRate: state.settings.taxRate,
    taxInclusive: state.settings.taxInclusive,
  });

  const handleApplyPromo = () => {
    const code = state.promoCodes.find((p) => p.code.toUpperCase() === promoInput.trim().toUpperCase() && p.active);
    if (!code) {
      toast.error("Invalid or inactive promo code.");
      return;
    }
    const subtotal = billItems.reduce((s, i) => s + i.total, 0);
    if (subtotal < code.minAmount) {
      toast.error(`Minimum bill ${formatCurrency(code.minAmount, sym)} required for ${code.code}.`);
      return;
    }
    const disc = code.type === "percent" ? Math.round((subtotal * code.value) / 100) : code.value;
    setAppliedDiscount(disc);
    setAppliedCode(code.code);
    toast.success(`Applied ${code.code}: -${formatCurrency(disc, sym)}`);
  };

  const addBillLine = () => {
    const srv = state.services.find((s) => s.id === addItemRef);
    const pkg = state.packages.find((p) => p.id === addItemRef);
    if (srv) {
      setBillItems((prev) => [
        ...prev,
        { id: uid("li"), description: `${srv.name} (${srv.duration} min)`, itemType: "service", refId: srv.id, qty: 1, unitPrice: srv.price, total: srv.price },
      ]);
    } else if (pkg) {
      setBillItems((prev) => [
        ...prev,
        { id: uid("li"), description: `${pkg.name} (Package)`, itemType: "package", refId: pkg.id, qty: 1, unitPrice: pkg.packagePrice, total: pkg.packagePrice },
      ]);
    }
  };

  const submitNewBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (billItems.length === 0) {
      toast.error("Add at least one service or package item.");
      return;
    }
    const inv = createInvoice({
      customerId: billCust,
      items: billItems,
      discountCode: appliedCode || undefined,
      discountAmount: appliedDiscount,
      paidAmount: billPaid,
      paymentMethod: billMethod,
      notes: billNotes,
    });
    toast.success(`Invoice ${inv.invoiceNo} created!`);
    setBillModal(false);
    setBillItems([]);
    setAppliedDiscount(0);
    setAppliedCode("");
    setPromoInput("");
    setBillPaid(0);
  };

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInv || payAmount <= 0) return;
    recordPayment(payInv.id, payAmount, payMethod, undefined, payRef);
    toast.success(`Recorded ${formatCurrency(payAmount, sym)} payment!`);
    setPayInv(null);
  };

  const submitRefund = (e: React.FormEvent) => {
    e.preventDefault();
    const inv = state.invoices.find((i) => i.id === rfInvId);
    if (!inv) return;
    createRefund({
      invoiceId: rfInvId,
      customerId: inv.customerId,
      amount: rfAmt,
      method: rfMethod,
      reason: rfReason,
      date: todayISO(),
      status: "Processed",
    });
    toast.success("Refund recorded");
    setRefundModal(false);
    setRfReason("");
  };

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6f665d]">Total Collected</p>
            <p className="text-2xl font-bold text-[#171412] mt-1">{formatCurrency(totalCollected, sym)}</p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#ebf6ee] text-[#2e8b57] flex items-center justify-center"><IndianRupee className="w-5 h-5" /></div>
        </Card>
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6f665d]">Pending / Outstanding</p>
            <p className="text-2xl font-bold text-[#d4556b] mt-1">{formatCurrency(totalOutstanding, sym)}</p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#fdecee] text-[#d4556b] flex items-center justify-center"><Receipt className="w-5 h-5" /></div>
        </Card>
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#6f665d]">Total Refunded</p>
            <p className="text-2xl font-bold text-[#171412] mt-1">
              {formatCurrency(state.refunds.filter((r) => r.status === "Processed").reduce((s, r) => s + r.amount, 0), sym)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full bg-[#fdf4e8] text-[#c88a38] flex items-center justify-center"><RotateCcw className="w-5 h-5" /></div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "invoices", label: "All Invoices", count: state.invoices.length },
            { value: "pending", label: "Pending & Partial", count: state.invoices.filter((i) => i.status === "Pending" || i.status === "Partial").length },
            { value: "transactions", label: "Transactions", count: state.transactions.length },
            { value: "refunds", label: "Refunds", count: state.refunds.length },
            { value: "summary", label: "Collection Reports" },
          ]}
        />
        <div className="flex gap-2.5">
          {can("billing", "create") && (
            <>
              <Button variant="secondary" onClick={() => setRefundModal(true)}>
                <RotateCcw className="w-4 h-4" /> Log Refund
              </Button>
              <Button
                onClick={() => {
                  setBillItems([]);
                  setBillModal(true);
                }}
              >
                <Plus className="w-4 h-4" /> Generate Bill
              </Button>
            </>
          )}
        </div>
      </div>

      {/* INVOICES & PENDING TABLE */}
      {(tab === "invoices" || tab === "pending") && (
        <Card className="p-5 lg:p-6 space-y-4">
          <SearchField value={search} onChange={setSearch} placeholder="Search invoice no. or customer..." className="max-w-sm" />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  <th className="py-3.5 px-4 rounded-l-xl">Invoice No.</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Paid</th>
                  <th className="py-3.5 px-4">Due</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
                {filteredInvoices.map((inv) => {
                  const cust = state.customers.find((c) => c.id === inv.customerId);
                  return (
                    <tr key={inv.id} className="hover:bg-[#faf8f4]">
                      <td className="py-3.5 px-4 font-bold">{inv.invoiceNo}</td>
                      <td className="py-3.5 px-4 text-xs text-[#6f665d]">{formatDate(inv.date)}</td>
                      <td className="py-3.5 px-4 font-medium">{cust?.name ?? "Customer"}</td>
                      <td className="py-3.5 px-4 text-xs text-[#5a5149] max-w-[200px] truncate">{inv.items.map((x) => x.description).join(", ")}</td>
                      <td className="py-3.5 px-4 font-bold">{formatCurrency(inv.total, sym)}</td>
                      <td className="py-3.5 px-4 text-[#2e8b57] font-semibold">{formatCurrency(inv.paidAmount, sym)}</td>
                      <td className="py-3.5 px-4 text-[#d4556b] font-semibold">{formatCurrency(inv.dueAmount, sym)}</td>
                      <td className="py-3.5 px-4"><StatusBadge status={inv.status} /></td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {inv.dueAmount > 0 && can("billing", "edit") && (
                            <CircleAction tone="green" title="Record Payment" onClick={() => { setPayInv(inv); setPayAmount(inv.dueAmount); }}>
                              <IndianRupee className="w-3.5 h-3.5" />
                            </CircleAction>
                          )}
                          <CircleAction tone="blue" title="View / Print Receipt" onClick={() => setReceiptInv(inv)}>
                            <Receipt className="w-3.5 h-3.5" />
                          </CircleAction>
                          {can("billing", "delete") && (
                            <CircleAction tone="rose" title="Delete Invoice" onClick={() => setDeleteTarget({ type: "invoice", id: inv.id, label: inv.invoiceNo })}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </CircleAction>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TRANSACTIONS */}
      {tab === "transactions" && (
        <Card className="p-5 lg:p-6 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3 px-4 rounded-l-xl">Date & Time</th>
                <th className="py-3 px-4">Invoice</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Ref No.</th>
                <th className="py-3 px-4">Recorded By</th>
                <th className="py-3 px-4 rounded-r-xl text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-xs">
              {state.transactions.map((t) => {
                const inv = state.invoices.find((i) => i.id === t.invoiceId);
                const cust = state.customers.find((c) => c.id === inv?.customerId);
                return (
                  <tr key={t.id}>
                    <td className="py-3 px-4">{formatDate(t.date)} · {t.time}</td>
                    <td className="py-3 px-4 font-bold">{inv?.invoiceNo ?? "—"}</td>
                    <td className="py-3 px-4">{cust?.name ?? "—"}</td>
                    <td className="py-3 px-4"><span className="px-2.5 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28] font-semibold">{t.method}</span></td>
                    <td className="py-3 px-4">{t.type}</td>
                    <td className="py-3 px-4 text-[#9a9086]">{t.referenceNo || "—"}</td>
                    <td className="py-3 px-4">{t.recordedBy}</td>
                    <td className="py-3 px-4 text-right font-bold text-[#2e8b57]">{formatCurrency(t.amount, sym)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* REFUNDS */}
      {tab === "refunds" && (
        <Card className="p-5 lg:p-6 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3 px-4 rounded-l-xl">Date</th>
                <th className="py-3 px-4">Invoice</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 rounded-r-xl text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-xs">
              {state.refunds.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4">{formatDate(r.date)}</td>
                  <td className="py-3 px-4 font-bold">{state.invoices.find((i) => i.id === r.invoiceId)?.invoiceNo}</td>
                  <td className="py-3 px-4">{state.customers.find((c) => c.id === r.customerId)?.name}</td>
                  <td className="py-3 px-4">{r.method}</td>
                  <td className="py-3 px-4 text-[#6f665d]">{r.reason}</td>
                  <td className="py-3 px-4 font-bold text-[#d4556b]">{formatCurrency(r.amount, sym)}</td>
                  <td className="py-3 px-4"><StatusBadge status={r.status} /></td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1.5">
                      {r.status === "Pending" && (
                        <CircleAction tone="green" title="Mark Processed" onClick={() => updateRefund(r.id, { status: "Processed" })}>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </CircleAction>
                      )}
                      <CircleAction tone="rose" title="Delete" onClick={() => setDeleteTarget({ type: "refund", id: r.id, label: "refund" })}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </CircleAction>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* DAILY & PAYMENT METHOD SUMMARY */}
      {tab === "summary" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Daily Collection Summary</h3>
              <input type="date" value={summaryDate} onChange={(e) => setSummaryDate(e.target.value)} className="bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-3.5 py-1.5 text-xs" />
            </div>
            <div className="p-5 rounded-2xl bg-[#fdf4e8] border border-[#f2dfc0]">
              <p className="text-xs text-[#6f665d]">Total Collected on {formatDate(summaryDate)}</p>
              <p className="text-3xl font-extrabold text-[#171412] mt-1">{formatCurrency(dayCollection, sym)}</p>
            </div>
            <div className="space-y-2.5">
              {methodSummary.map((m) => (
                <div key={m.method} className="flex items-center justify-between p-3 rounded-xl bg-[#faf8f4] border border-[#f0ece5] text-xs">
                  <span className="font-semibold text-[#171412]">{m.method}</span>
                  <div className="text-right">
                    <span className="font-bold text-[#2e8b57]">{formatCurrency(m.todayTotal, sym)}</span>
                    <span className="text-[#9a9086] ml-2">(All-time {formatCurrency(m.total, sym)})</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold mb-4">Collection by Payment Method (All Time)</h3>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={methodSummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ece5" vertical={false} />
                  <XAxis dataKey="short" tick={{ fontSize: 11, fill: "#6f665d" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#16110d", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }} />
                  <Bar dataKey="total" name="Collected (₹)" fill="#16110d" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Generate Bill Modal */}
      <Modal open={billModal} onClose={() => setBillModal(false)} title="Generate New Bill / Invoice" subtitle={`Tax rule: ${state.settings.taxName} ${state.settings.taxRate}% (${state.settings.taxInclusive ? "Inclusive" : "Exclusive"})`}>
        <form onSubmit={submitNewBill} className="space-y-4">
          <Select label="Customer" value={billCust} onChange={(e) => setBillCust(e.target.value)}>
            {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
          </Select>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Select label="Add Service or Package" value={addItemRef} onChange={(e) => setAddItemRef(e.target.value)}>
                <optgroup label="Services">
                  {state.services.map((s) => <option key={s.id} value={s.id}>{s.name} — {formatCurrency(s.price, sym)}</option>)}
                </optgroup>
                <optgroup label="Packages">
                  {state.packages.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatCurrency(p.packagePrice, sym)}</option>)}
                </optgroup>
              </Select>
            </div>
            <Button type="button" variant="secondary" onClick={addBillLine}>+ Add Item</Button>
          </div>

          {billItems.length > 0 && (
            <div className="space-y-2 border border-[#ede9e2] rounded-2xl p-3">
              {billItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-xs bg-[#faf8f4] px-3 py-2 rounded-xl">
                  <span className="font-medium">{item.description}</span>
                  <div className="flex items-center gap-3">
                    <b>{formatCurrency(item.total, sym)}</b>
                    <button type="button" onClick={() => setBillItems((prev) => prev.filter((x) => x.id !== item.id))} className="text-[#d4556b] cursor-pointer">×</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Input label="Promo / Discount Code (WELCOME10, CALM500, RELAX15)" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Enter code..." />
            </div>
            <Button type="button" variant="gold" onClick={handleApplyPromo}>Apply</Button>
          </div>

          <div className="bg-[#faf8f4] border border-[#ede9e2] rounded-2xl p-4 space-y-1.5 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(billCalc.subtotal, sym)}</span></div>
            {billCalc.discountAmount > 0 && <div className="flex justify-between text-[#2e8b57]"><span>Discount ({appliedCode})</span><span>-{formatCurrency(billCalc.discountAmount, sym)}</span></div>}
            <div className="flex justify-between"><span>{state.settings.taxName} ({state.settings.taxRate}%)</span><span>{formatCurrency(billCalc.taxAmount, sym)}</span></div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-[#e8e2d8]"><span>Grand Total</span><span>{formatCurrency(billCalc.total, sym)}</span></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label={`Paid Now (${sym})`} type="number" min={0} max={billCalc.total} value={billPaid} onChange={(e) => setBillPaid(Number(e.target.value))} />
            <Select label="Payment Method" value={billMethod} onChange={(e) => setBillMethod(e.target.value as PaymentMethod)}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
          </div>
          <Textarea label="Notes" value={billNotes} onChange={(e) => setBillNotes(e.target.value)} />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setBillModal(false)}>Cancel</Button>
            <Button type="submit">Generate Invoice</Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={Boolean(payInv)} onClose={() => setPayInv(null)} title={`Record Payment · ${payInv?.invoiceNo}`} maxWidth="max-w-md">
        <form onSubmit={submitPayment} className="space-y-4">
          <div className="p-3 rounded-xl bg-[#fdecee] text-xs text-[#a53147]">
            Pending Balance: <b>{formatCurrency(payInv?.dueAmount ?? 0, sym)}</b>
          </div>
          <Input label={`Payment Amount (${sym})`} type="number" min={1} max={payInv?.dueAmount} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} required />
          <Select label="Payment Method" value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
          <Input label="Reference / Txn ID (Optional)" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setPayInv(null)}>Cancel</Button>
            <Button type="submit">Save Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Receipt Preview & PDF Export Modal */}
      {receiptInv && (
        <Modal open={Boolean(receiptInv)} onClose={() => setReceiptInv(null)} title={`Receipt · ${receiptInv.invoiceNo}`} maxWidth="max-w-lg">
          <div className="space-y-4">
            <div className="border border-[#ede9e2] rounded-2xl p-5 bg-[#faf8f4] space-y-3 text-xs">
              <div className="flex justify-between border-b border-[#e8e2d8] pb-3">
                <div>
                  <div className="font-bold text-base text-[#171412]">{state.settings.businessName}</div>
                  <div className="text-[#6f665d]">{state.settings.address}, {state.settings.city}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{receiptInv.invoiceNo}</div>
                  <div className="text-[#6f665d]">{formatDate(receiptInv.date)}</div>
                </div>
              </div>
              <div>
                <div className="text-[#9a9086]">Billed To</div>
                <div className="font-bold text-sm">{state.customers.find((c) => c.id === receiptInv.customerId)?.name}</div>
              </div>
              <div className="space-y-1.5 py-2 border-y border-[#e8e2d8]">
                {receiptInv.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>{item.description} × {item.qty}</span>
                    <b>{formatCurrency(item.total, sym)}</b>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(receiptInv.subtotal, sym)}</span></div>
                {receiptInv.discountAmount > 0 && <div className="flex justify-between text-[#2e8b57]"><span>Discount</span><span>-{formatCurrency(receiptInv.discountAmount, sym)}</span></div>}
                <div className="flex justify-between"><span>{state.settings.taxName} ({receiptInv.taxRate}%)</span><span>{formatCurrency(receiptInv.taxAmount, sym)}</span></div>
                <div className="flex justify-between font-bold text-sm pt-1"><span>Total</span><span>{formatCurrency(receiptInv.total, sym)}</span></div>
                <div className="flex justify-between text-[#2e8b57]"><span>Paid</span><span>{formatCurrency(receiptInv.paidAmount, sym)}</span></div>
                {receiptInv.dueAmount > 0 && <div className="flex justify-between text-[#d4556b]"><span>Balance Due</span><span>{formatCurrency(receiptInv.dueAmount, sym)}</span></div>}
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="w-4 h-4" /> Print
              </Button>
              <Button
                onClick={async () => {
                  const cust = state.customers.find((c) => c.id === receiptInv.customerId);
                  await exportInvoiceReceiptPDF(receiptInv, cust?.name ?? "Guest", cust?.mobile ?? "", state.settings);
                  toast.success("Receipt PDF downloaded!");
                }}
              >
                <Download className="w-4 h-4" /> Download PDF
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Refund Modal */}
      <Modal open={refundModal} onClose={() => setRefundModal(false)} title="Log Refund / Cancellation Record" maxWidth="max-w-md">
        <form onSubmit={submitRefund} className="space-y-4">
          <Select label="Invoice" value={rfInvId} onChange={(e) => setRfInvId(e.target.value)}>
            {state.invoices.map((i) => <option key={i.id} value={i.id}>{i.invoiceNo} — {formatCurrency(i.paidAmount, sym)} paid</option>)}
          </Select>
          <Input label={`Refund Amount (${sym})`} type="number" min={1} value={rfAmt} onChange={(e) => setRfAmt(Number(e.target.value))} required />
          <Select label="Refund Method" value={rfMethod} onChange={(e) => setRfMethod(e.target.value as RefundRecord["method"])}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
          <Textarea label="Reason" value={rfReason} onChange={(e) => setRfReason(e.target.value)} required />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setRefundModal(false)}>Cancel</Button>
            <Button type="submit">Process Refund</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type}`}
        message={`Permanently delete ${deleteTarget?.label}?`}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "invoice") deleteInvoice(deleteTarget.id);
          if (deleteTarget.type === "refund") deleteRefund(deleteTarget.id);
          toast.success("Deleted");
        }}
      />
    </div>
  );
}
