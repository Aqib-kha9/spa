"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Upload, Eye, Wallet, Tag, Download } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { subDays, format } from "date-fns";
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
import { exportToExcel, formatCurrency, formatDate, todayISO } from "@/lib/utils";
import type { Expense, ExpenseCategory, PaymentMethod } from "@/types";

export default function ExpensesPage() {
  const {
    state,
    can,
    addExpense,
    updateExpense,
    deleteExpense,
    addExpenseCategory,
    updateExpenseCategory,
    deleteExpenseCategory,
  } = useSpa();

  const [tab, setTab] = useState<"expenses" | "categories" | "analytics">("expenses");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  // Expense form modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(state.expenseCategories[0]?.id ?? "");
  const [amount, setAmount] = useState(1000);
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [vendor, setVendor] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Expense["status"]>("Paid");
  const [receiptName, setReceiptName] = useState<string | undefined>();
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | undefined>();

  // Receipt preview
  const [previewExp, setPreviewExp] = useState<Expense | null>(null);

  // Category modal
  const [catModal, setCatModal] = useState(false);
  const [editCat, setEditCat] = useState<ExpenseCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catColor, setCatColor] = useState("#c88a38");

  const [deleteTarget, setDeleteTarget] = useState<{ type: "expense" | "category"; id: string; label: string } | null>(null);

  if (!can("expenses", "view")) return <AccessDenied moduleName="Expense Management" />;

  const sym = state.settings.currencySymbol;
  const today = todayISO();
  const weekStart = format(subDays(new Date(), 6), "yyyy-MM-dd");
  const monthStart = today.slice(0, 7);

  const summary = useMemo(() => {
    const daily = state.expenses.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
    const weekly = state.expenses.filter((e) => e.date >= weekStart).reduce((s, e) => s + e.amount, 0);
    const monthly = state.expenses.filter((e) => e.date.startsWith(monthStart)).reduce((s, e) => s + e.amount, 0);
    const total = state.expenses.reduce((s, e) => s + e.amount, 0);
    return { daily, weekly, monthly, total };
  }, [state.expenses, today, weekStart, monthStart]);

  const byCategory = useMemo(() => {
    return state.expenseCategories
      .map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        value: state.expenses.filter((e) => e.categoryId === c.id).reduce((s, e) => s + e.amount, 0),
      }))
      .filter((x) => x.value > 0);
  }, [state.expenseCategories, state.expenses]);

  const filtered = useMemo(() => {
    return state.expenses.filter((e) => {
      const q = search.toLowerCase();
      const matchQ = !q || e.title.toLowerCase().includes(q) || (e.vendor?.toLowerCase().includes(q) ?? false);
      const matchC = catFilter === "all" || e.categoryId === catFilter;
      return matchQ && matchC;
    });
  }, [state.expenses, search, catFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle("");
    setCategoryId(state.expenseCategories[0]?.id ?? "");
    setAmount(0);
    setDate(todayISO());
    setMethod("UPI");
    setVendor("");
    setDescription("");
    setStatus("Paid");
    setReceiptName(undefined);
    setReceiptDataUrl(undefined);
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    setTitle(e.title);
    setCategoryId(e.categoryId);
    setAmount(e.amount);
    setDate(e.date);
    setMethod(e.paymentMethod);
    setVendor(e.vendor ?? "");
    setDescription(e.description ?? "");
    setStatus(e.status);
    setReceiptName(e.receiptName);
    setReceiptDataUrl(e.receiptDataUrl);
    setModalOpen(true);
  };

  const handleFileUpload = (file?: File) => {
    if (!file) return;
    setReceiptName(file.name);
    const reader = new FileReader();
    reader.onload = () => setReceiptDataUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const saveExpense = (ev: React.FormEvent) => {
    ev.preventDefault();
    const payload = {
      title: title.trim(),
      categoryId,
      amount: Number(amount),
      date,
      paymentMethod: method,
      vendor: vendor.trim(),
      description: description.trim(),
      status,
      receiptName,
      receiptDataUrl,
    };
    if (editing) {
      updateExpense(editing.id, payload);
      toast.success("Expense updated");
    } else {
      addExpense(payload);
      toast.success("Expense recorded");
    }
    setModalOpen(false);
  };

  const saveCat = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (editCat) {
      updateExpenseCategory(editCat.id, { name: catName, description: catDesc, color: catColor });
      toast.success("Category updated");
    } else {
      addExpenseCategory({ name: catName, description: catDesc, color: catColor });
      toast.success("Category added");
    }
    setCatModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[#6f665d]">Today&apos;s Expenses</p>
          <p className="text-xl font-bold text-[#171412] mt-1">{formatCurrency(summary.daily, sym)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#6f665d]">Last 7 Days</p>
          <p className="text-xl font-bold text-[#171412] mt-1">{formatCurrency(summary.weekly, sym)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#6f665d]">This Month</p>
          <p className="text-xl font-bold text-[#d4556b] mt-1">{formatCurrency(summary.monthly, sym)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#6f665d]">All-Time Recorded</p>
          <p className="text-xl font-bold text-[#171412] mt-1">{formatCurrency(summary.total, sym)}</p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "expenses", label: "All Expenses", count: state.expenses.length },
            { value: "categories", label: "Categories", count: state.expenseCategories.length },
            { value: "analytics", label: "Category Summary" },
          ]}
        />
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await exportToExcel(
                `softuition-expenses-${today}`,
                "Expenses",
                filtered.map((e) => ({
                  Date: e.date,
                  Title: e.title,
                  Category: state.expenseCategories.find((c) => c.id === e.categoryId)?.name ?? "",
                  Vendor: e.vendor ?? "",
                  Method: e.paymentMethod,
                  Amount: e.amount,
                  Status: e.status,
                }))
              );
              toast.success("Expenses Excel downloaded!");
            }}
          >
            <Download className="w-3.5 h-3.5" /> Export XLSX
          </Button>
          {tab === "categories" && can("expenses", "create") && (
            <Button onClick={() => { setEditCat(null); setCatName(""); setCatDesc(""); setCatColor("#c88a38"); setCatModal(true); }}>
              <Plus className="w-4 h-4" /> Add Category
            </Button>
          )}
          {tab !== "categories" && can("expenses", "create") && (
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Expense
            </Button>
          )}
        </div>
      </div>

      {tab === "expenses" && (
        <Card className="p-5 lg:p-6 space-y-4">
          <div className="flex flex-wrap gap-3">
            <SearchField value={search} onChange={setSearch} placeholder="Search title or vendor..." className="w-64" />
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="bg-white border border-[#e8e2d8] rounded-full px-4 py-2 text-xs">
              <option value="all">All Categories</option>
              {state.expenseCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  <th className="py-3.5 px-4 rounded-l-xl">Date</th>
                  <th className="py-3.5 px-4">Title & Description</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Vendor</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
                {filtered.map((e) => {
                  const cat = state.expenseCategories.find((c) => c.id === e.categoryId);
                  return (
                    <tr key={e.id} className="hover:bg-[#faf8f4]">
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">{formatDate(e.date)}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#171412]">{e.title}</div>
                        {e.description && <div className="text-[11px] text-[#9a9086]">{e.description}</div>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-white" style={{ backgroundColor: cat?.color ?? "#6f665d" }}>
                          {cat?.name ?? "Other"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">{e.vendor || "—"}</td>
                      <td className="py-3.5 px-4 text-xs">{e.paymentMethod}</td>
                      <td className="py-3.5 px-4 font-bold">{formatCurrency(e.amount, sym)}</td>
                      <td className="py-3.5 px-4"><StatusBadge status={e.status} /></td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {e.receiptDataUrl && (
                            <CircleAction tone="blue" title="View Receipt" onClick={() => setPreviewExp(e)}>
                              <Eye className="w-3.5 h-3.5" />
                            </CircleAction>
                          )}
                          {can("expenses", "edit") && (
                            <CircleAction tone="green" title="Edit Expense" onClick={() => openEdit(e)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </CircleAction>
                          )}
                          {can("expenses", "delete") && (
                            <CircleAction tone="rose" title="Delete Expense" onClick={() => setDeleteTarget({ type: "expense", id: e.id, label: e.title })}>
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

      {tab === "categories" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.expenseCategories.map((c) => {
            const total = state.expenses.filter((e) => e.categoryId === c.id).reduce((s, e) => s + e.amount, 0);
            return (
              <Card key={c.id} className="p-5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0" style={{ backgroundColor: c.color }}>
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">{c.name}</h4>
                    <p className="text-xs text-[#6f665d]">{c.description}</p>
                    <p className="text-xs font-bold text-[#171412] mt-2">{formatCurrency(total, sym)}</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <CircleAction tone="green" title="Edit" onClick={() => { setEditCat(c); setCatName(c.name); setCatDesc(c.description); setCatColor(c.color); setCatModal(true); }}>
                    <Pencil className="w-3.5 h-3.5" />
                  </CircleAction>
                  <CircleAction tone="rose" title="Delete" onClick={() => setDeleteTarget({ type: "category", id: c.id, label: c.name })}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </CircleAction>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "analytics" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card className="p-6">
            <h3 className="text-base font-bold mb-4">Category-wise Breakdown</h3>
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={65} outerRadius={105} paddingAngle={3}>
                    {byCategory.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(Number(val), sym)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-6 space-y-3">
            <h3 className="text-base font-bold mb-2">Category Totals</h3>
            {byCategory.map((c) => {
              const pct = summary.total > 0 ? Math.round((c.value / summary.total) * 100) : 0;
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} /> {c.name}</span>
                    <span>{formatCurrency(c.value, sym)} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-[#f5f3ee] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.color }} />
                  </div>
                </div>
              );
            })}
          </Card>
        </div>
      )}

      {/* Expense Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Expense" : "Add Daily Expense"}>
        <form onSubmit={saveExpense} className="space-y-4">
          <Input label="Expense Title *" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Lavender oil restock" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {state.expenseCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Input label={`Amount (${sym})`} type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} required />
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Vendor / Payee" value={vendor} onChange={(e) => setVendor(e.target.value)} />
            <Select label="Payment Method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {["Cash", "UPI", "Debit/Credit Card", "Bank Transfer"].map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as Expense["status"])}>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </Select>
          </div>
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="p-4 rounded-2xl border border-dashed border-[#dfd8cd] bg-[#faf8f4] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-[#6f665d]">
              <Upload className="w-4 h-4 text-[#c88a38]" />
              <span>{receiptName ? `Attached: ${receiptName}` : "Upload expense bill or receipt (PNG/JPG/PDF)"}</span>
            </div>
            <label className="px-4 py-1.5 rounded-full bg-white border border-[#e6e0d6] text-xs font-semibold cursor-pointer hover:bg-[#f5f3ee]">
              Choose File
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => handleFileUpload(e.target.files?.[0])} />
            </label>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit"><Wallet className="w-4 h-4" /> {editing ? "Save Changes" : "Record Expense"}</Button>
          </div>
        </form>
      </Modal>

      {/* Receipt Preview */}
      {previewExp && (
        <Modal open={Boolean(previewExp)} onClose={() => setPreviewExp(null)} title={`Receipt · ${previewExp.title}`} maxWidth="max-w-lg">
          {previewExp.receiptDataUrl?.startsWith("data:image") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewExp.receiptDataUrl} alt={previewExp.receiptName ?? "Receipt"} className="w-full rounded-2xl border border-[#ede9e2]" />
          ) : (
            <div className="p-6 text-center text-xs text-[#6f665d]">
              File attached: <b>{previewExp.receiptName}</b>
            </div>
          )}
        </Modal>
      )}

      {/* Category Modal */}
      <Modal open={catModal} onClose={() => setCatModal(false)} title={editCat ? "Edit Category" : "Add Expense Category"} maxWidth="max-w-md">
        <form onSubmit={saveCat} className="space-y-4">
          <Input label="Category Name *" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <Textarea label="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
          <Input label="Badge Color" type="color" value={catColor} onChange={(e) => setCatColor(e.target.value)} className="h-11 p-1.5" />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setCatModal(false)}>Cancel</Button>
            <Button type="submit">{editCat ? "Update" : "Create"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type}`}
        message={`Permanently delete "${deleteTarget?.label}"?`}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "expense") deleteExpense(deleteTarget.id);
          if (deleteTarget.type === "category") deleteExpenseCategory(deleteTarget.id);
          toast.success("Deleted");
        }}
      />
    </div>
  );
}
