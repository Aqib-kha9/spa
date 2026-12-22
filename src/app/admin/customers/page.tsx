"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  Users,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  CreditCard,
  CalendarDays,
  MessageSquarePlus,
  X,
} from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Avatar,
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PillTabs,
  SearchField,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { AppointmentModal } from "@/components/appointments/AppointmentModal";
import {
  daysUntilExpiry,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime12h,
  getMembershipDisplayStatus,
} from "@/lib/utils";
import type { Customer, CustomerTag } from "@/types";

const TAG_OPTIONS: CustomerTag[] = ["Regular", "VIP", "New", "Inactive"];

export default function CustomersPage() {
  const {
    state,
    can,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addCustomerNote,
    deleteCustomerNote,
  } = useSpa();

  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "active" | "regular" | "vip" | "inactive">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [viewing, setViewing] = useState<Customer | null>(null);
  const [viewTab, setViewTab] = useState<"overview" | "appointments" | "membership" | "payments">("overview");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [bookForCustId, setBookForCustId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<Customer["gender"]>("Female");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [preferredStaffId, setPreferredStaffId] = useState("");
  const [preferences, setPreferences] = useState("");
  const [allergies, setAllergies] = useState("");
  const [tags, setTags] = useState<CustomerTag[]>(["New"]);
  const [status, setStatus] = useState<Customer["status"]>("Active");
  const [initialNote, setInitialNote] = useState("");

  if (!can("customers", "view")) return <AccessDenied moduleName="Customer Management" />;

  const sym = state.settings.currencySymbol;

  const customerStats = useMemo(() => {
    const map = new Map<string, { visits: number; lastVisit?: string; spent: number; due: number; services: string[] }>();
    for (const c of state.customers) {
      const apts = state.appointments.filter((a) => a.customerId === c.id && a.status !== "Cancelled");
      const invs = state.invoices.filter((i) => i.customerId === c.id && i.status !== "Cancelled");
      const spent = invs.reduce((s, i) => s + i.paidAmount, 0);
      const due = invs.reduce((s, i) => s + i.dueAmount, 0);
      const srvSet = new Set<string>();
      apts.forEach((a) =>
        a.serviceIds.forEach((sid) => {
          const n = state.services.find((s) => s.id === sid)?.name;
          if (n) srvSet.add(n);
        })
      );
      map.set(c.id, {
        visits: apts.length,
        lastVisit: c.lastVisit ?? apts[0]?.date,
        spent,
        due,
        services: Array.from(srvSet),
      });
    }
    return map;
  }, [state.customers, state.appointments, state.invoices, state.services]);

  const filtered = useMemo(() => {
    return state.customers.filter((c) => {
      const q = search.trim().toLowerCase();
      const matchesQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.preferences.toLowerCase().includes(q);
      if (!matchesQ) return false;
      if (filterTab === "active") return c.status === "Active";
      if (filterTab === "inactive") return c.status === "Inactive" || c.tags.includes("Inactive");
      if (filterTab === "regular") return c.tags.includes("Regular");
      if (filterTab === "vip") return c.tags.includes("VIP");
      return true;
    });
  }, [state.customers, search, filterTab]);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setMobile("");
    setEmail("");
    setGender("Female");
    setDob("");
    setAddress("");
    setPreferredStaffId("");
    setPreferences("");
    setAllergies("");
    setTags(["New"]);
    setStatus("Active");
    setInitialNote("");
    setFormOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setName(c.name);
    setMobile(c.mobile);
    setEmail(c.email);
    setGender(c.gender);
    setDob(c.dob ?? "");
    setAddress(c.address ?? "");
    setPreferredStaffId(c.preferredStaffId ?? "");
    setPreferences(c.preferences);
    setAllergies(c.allergies ?? "");
    setTags(c.tags);
    setStatus(c.status);
    setInitialNote("");
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim()) {
      toast.error("Name and mobile number are required.");
      return;
    }
    if (editing) {
      updateCustomer(editing.id, {
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        gender,
        dob: dob || undefined,
        address: address.trim() || undefined,
        preferredStaffId: preferredStaffId || undefined,
        preferences: preferences.trim(),
        allergies: allergies.trim() || undefined,
        tags,
        status,
      });
      toast.success(`Updated profile for ${name}`);
    } else {
      addCustomer({
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        gender,
        dob: dob || undefined,
        address: address.trim() || undefined,
        preferredStaffId: preferredStaffId || undefined,
        preferences: preferences.trim(),
        allergies: allergies.trim() || undefined,
        tags,
        status,
        initialNote: initialNote.trim() || undefined,
      });
      toast.success(`Added customer ${name}`);
    }
    setFormOpen(false);
  };

  const liveViewing = viewing ? state.customers.find((c) => c.id === viewing.id) ?? null : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={filterTab}
          onChange={setFilterTab}
          tabs={[
            { value: "all", label: "All Clients", count: state.customers.length },
            { value: "active", label: "Active", count: state.customers.filter((c) => c.status === "Active").length },
            { value: "regular", label: "Regular", count: state.customers.filter((c) => c.tags.includes("Regular")).length },
            { value: "vip", label: "VIP", count: state.customers.filter((c) => c.tags.includes("VIP")).length },
            { value: "inactive", label: "Inactive", count: state.customers.filter((c) => c.status === "Inactive" || c.tags.includes("Inactive")).length },
          ]}
        />
        <div className="flex items-center gap-2.5">
          <SearchField value={search} onChange={setSearch} placeholder="Search name, phone, notes..." className="w-60 sm:w-72" />
          {can("customers", "create") && (
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Customer
            </Button>
          )}
        </div>
      </div>

      {/* Clients Details Table (directly mirrors visual reference Clients Details table!) */}
      <Card className="p-5 lg:p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-[#171412]">Clients Details</h2>
            <p className="text-xs text-[#6f665d]">Complete customer directory, visit history, preferences & membership status</p>
          </div>
          <span className="text-xs font-semibold text-[#9a9086]">{filtered.length} client(s)</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="No customers found"
            description="Try adjusting your search or filter, or register a new spa client."
            action={can("customers", "create") ? <Button onClick={openAdd}><Plus className="w-4 h-4" /> Add Customer</Button> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  <th className="py-3.5 px-4 rounded-l-xl">Client Name</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">Last Visit</th>
                  <th className="py-3.5 px-4">Visits</th>
                  <th className="py-3.5 px-4">Services Received</th>
                  <th className="py-3.5 px-4">Preferred Staff</th>
                  <th className="py-3.5 px-4">Preferences / Notes</th>
                  <th className="py-3.5 px-4">Points</th>
                  <th className="py-3.5 px-4">Total Paid</th>
                  <th className="py-3.5 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
                {filtered.map((c) => {
                  const st = customerStats.get(c.id)!;
                  const prefStaff = state.staff.find((s) => s.id === c.preferredStaffId);
                  return (
                    <tr key={c.id} className="hover:bg-[#faf8f4] transition-colors">
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => {
                            setViewing(c);
                            setViewTab("overview");
                          }}
                          className="flex items-center gap-2.5 text-left cursor-pointer group"
                        >
                          <Avatar name={c.name} size="md" online={c.status === "Active"} />
                          <div>
                            <div className="font-semibold text-[#171412] group-hover:text-[#c88a38] transition">
                              {c.name}
                            </div>
                            <div className="flex gap-1 mt-0.5">
                              {c.tags.map((t) => (
                                <span
                                  key={t}
                                  className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28]"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-[#171412] font-medium text-xs">{c.mobile}</div>
                        <div className="text-[11px] text-[#9a9086]">{c.email || "—"}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6f665d] whitespace-nowrap">
                        {formatDate(st.lastVisit)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#171412]">{st.visits}</td>
                      <td className="py-3.5 px-4 text-xs text-[#5a5149] max-w-[170px] truncate">
                        {st.services.join(", ") || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5a5149] whitespace-nowrap">
                        {prefStaff?.name ?? "Any"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6f665d] max-w-[180px] truncate">
                        {c.allergies && c.allergies !== "None" ? (
                          <span className="text-[#d4556b] font-medium">⚠ {c.allergies}</span>
                        ) : (
                          c.preferences || c.notes[0]?.text || "—"
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#c88a38]">{c.loyaltyPoints}</td>
                      <td className="py-3.5 px-4 font-semibold text-[#171412] whitespace-nowrap">
                        {formatCurrency(st.spent, sym)}
                        {st.due > 0 && (
                          <div className="text-[10px] text-[#d4556b]">Due {formatCurrency(st.due, sym)}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <CircleAction
                            tone="blue"
                            title="View Full Profile"
                            onClick={() => {
                              setViewing(c);
                              setViewTab("overview");
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </CircleAction>
                          {can("customers", "edit") && (
                            <CircleAction tone="green" title="Edit Customer" onClick={() => openEdit(c)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </CircleAction>
                          )}
                          {can("customers", "delete") && (
                            <CircleAction tone="rose" title="Delete Customer" onClick={() => setDeleteId(c.id)}>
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
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Customer · ${editing.name}` : "Add New Customer"}
        subtitle="Store contact details, spa preferences, allergies, and customer classification tags."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name *" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Ritika Deshmukh" />
            <Input label="Mobile Number *" value={mobile} onChange={(e) => setMobile(e.target.value)} required placeholder="+91 98200 ..." />
            <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@email.com" />
            <Select label="Gender" value={gender} onChange={(e) => setGender(e.target.value as Customer["gender"])}>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </Select>
            <Input label="Date of Birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
            <Select label="Preferred Therapist" value={preferredStaffId} onChange={(e) => setPreferredStaffId(e.target.value)}>
              <option value="">No preference</option>
              {state.staff.filter((s) => s.designation !== "Receptionist").map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Area, City" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Allergies / Sensitivities" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. Nut oil, strong fragrance" />
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as Customer["status"])}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </div>
          <Textarea label="Spa Preferences" value={preferences} onChange={(e) => setPreferences(e.target.value)} placeholder="Preferred pressure, oil, room temperature, beverage..." />
          <div>
            <label className="block text-xs font-semibold text-[#5a5149] mb-2">Tags</label>
            <div className="flex flex-wrap gap-2">
              {TAG_OPTIONS.map((t) => {
                const active = tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition ${
                      active ? "bg-[#16110d] text-white border-[#16110d]" : "bg-white text-[#6f665d] border-[#e6e0d6]"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
          {!editing && (
            <Textarea label="Initial Internal Note (Optional)" value={initialNote} onChange={(e) => setInitialNote(e.target.value)} placeholder="Staff-only remarks..." />
          )}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? "Save Changes" : "Create Profile"}</Button>
          </div>
        </form>
      </Modal>

      {/* Customer Full Profile Modal */}
      {liveViewing && (
        <Modal
          open={Boolean(liveViewing)}
          onClose={() => setViewing(null)}
          title={liveViewing.name}
          subtitle={`Member since ${formatDate(liveViewing.joinedDate)} · ${liveViewing.loyaltyPoints} Loyalty Points`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#faf8f4] border border-[#ede9e2] rounded-2xl p-4">
              <div className="flex items-center gap-3.5">
                <Avatar name={liveViewing.name} size="xl" online={liveViewing.status === "Active"} />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge status={liveViewing.status} />
                    {liveViewing.tags.map((t) => (
                      <span key={t} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28]">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-[#6f665d]">
                    <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {liveViewing.mobile}</span>
                    {liveViewing.email && <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {liveViewing.email}</span>}
                    {liveViewing.address && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {liveViewing.address}</span>}
                  </div>
                </div>
              </div>
              {can("appointments", "create") && (
                <Button size="sm" onClick={() => setBookForCustId(liveViewing.id)}>
                  <CalendarDays className="w-3.5 h-3.5" /> Book Appointment
                </Button>
              )}
            </div>

            <PillTabs
              active={viewTab}
              onChange={setViewTab}
              tabs={[
                { value: "overview", label: "Overview & Notes" },
                { value: "appointments", label: "Appointments", count: state.appointments.filter((a) => a.customerId === liveViewing.id).length },
                { value: "membership", label: "Memberships", count: state.customerMemberships.filter((m) => m.customerId === liveViewing.id).length },
                { value: "payments", label: "Payments", count: state.invoices.filter((i) => i.customerId === liveViewing.id).length },
              ]}
            />

            {viewTab === "overview" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-[#ede9e2]">
                    <div className="text-[11px] font-semibold text-[#9a9086] uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#c88a38]" /> Service Preferences
                    </div>
                    <p className="text-sm text-[#171412] mt-1.5">{liveViewing.preferences || "No specific preferences recorded."}</p>
                  </div>
                  <div className="p-4 rounded-2xl border border-[#ede9e2]">
                    <div className="text-[11px] font-semibold text-[#9a9086] uppercase">Allergies / Cautions</div>
                    <p className="text-sm text-[#d4556b] font-medium mt-1.5">{liveViewing.allergies || "None recorded"}</p>
                  </div>
                </div>

                {/* Internal Notes CRUD */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6f665d]">Internal Staff Notes</h4>
                  <div className="flex gap-2">
                    <input
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add private staff note for this client..."
                      className="flex-1 bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-4 py-2 text-xs focus:outline-none focus:border-[#c88a38]"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        if (!noteInput.trim()) return;
                        addCustomerNote(liveViewing.id, noteInput.trim());
                        setNoteInput("");
                        toast.success("Note added");
                      }}
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" /> Add
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {liveViewing.notes.length === 0 ? (
                      <p className="text-xs text-[#9a9086]">No internal notes yet.</p>
                    ) : (
                      liveViewing.notes.map((n) => (
                        <div key={n.id} className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#faf8f4] border border-[#f0ece5]">
                          <div>
                            <p className="text-xs text-[#171412]">{n.text}</p>
                            <p className="text-[10px] text-[#9a9086] mt-1">
                              {n.author} · {formatDateTime(n.createdAt)}
                            </p>
                          </div>
                          <button
                            onClick={() => deleteCustomerNote(liveViewing.id, n.id)}
                            className="text-[#9a9086] hover:text-[#d4556b] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {viewTab === "appointments" && (
              <div className="space-y-2.5">
                {state.appointments.filter((a) => a.customerId === liveViewing.id).length === 0 ? (
                  <p className="text-xs text-[#9a9086] py-6 text-center">No appointments yet.</p>
                ) : (
                  state.appointments
                    .filter((a) => a.customerId === liveViewing.id)
                    .map((a) => {
                      const srvs = a.serviceIds.map((id) => state.services.find((s) => s.id === id)?.name).join(", ");
                      const stf = state.staff.find((s) => s.id === a.staffId);
                      return (
                        <div key={a.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[#ede9e2]">
                          <div>
                            <div className="text-xs font-bold text-[#171412]">{srvs}</div>
                            <div className="text-[11px] text-[#6f665d]">
                              {formatDate(a.date)} · {formatTime12h(a.startTime)} · {stf?.name} · {a.reference}
                            </div>
                          </div>
                          <div className="text-right">
                            <StatusBadge status={a.status} />
                            <div className="text-xs font-bold text-[#171412] mt-1">{formatCurrency(a.totalAmount, sym)}</div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            {viewTab === "membership" && (
              <div className="space-y-3">
                {state.customerMemberships.filter((m) => m.customerId === liveViewing.id).length === 0 ? (
                  <p className="text-xs text-[#9a9086] py-6 text-center">No membership plans assigned yet.</p>
                ) : (
                  state.customerMemberships
                    .filter((m) => m.customerId === liveViewing.id)
                    .map((m) => {
                      const plan = state.membershipPlans.find((p) => p.id === m.planId);
                      const statusLabel = getMembershipDisplayStatus(m);
                      const days = daysUntilExpiry(m.expiryDate);
                      const remaining = m.sessionsTotal === null ? "Unlimited" : `${m.sessionsTotal - m.sessionsUsed} of ${m.sessionsTotal}`;
                      return (
                        <div key={m.id} className="p-4 rounded-2xl bg-[#fdf8f0] border border-[#f2dfc0] space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-bold text-[#171412] flex items-center gap-2">
                                <CreditCard className="w-4 h-4 text-[#c88a38]" /> {plan?.name}
                              </div>
                              <div className="text-[11px] text-[#6f665d]">{m.membershipCode}</div>
                            </div>
                            <StatusBadge status={statusLabel} />
                          </div>
                          <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-[#f0dfc2]">
                            <div>
                              <div className="text-[10px] text-[#9a9086]">Expiry</div>
                              <div className="font-semibold">{formatDate(m.expiryDate)} ({days >= 0 ? `${days}d left` : "Expired"})</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#9a9086]">Sessions Remaining</div>
                              <div className="font-semibold text-[#2e8b57]">{remaining}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#9a9086]">Paid</div>
                              <div className="font-semibold">{formatCurrency(m.pricePaid, sym)}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            {viewTab === "payments" && (
              <div className="space-y-2.5">
                {state.invoices.filter((i) => i.customerId === liveViewing.id).length === 0 ? (
                  <p className="text-xs text-[#9a9086] py-6 text-center">No invoices generated yet.</p>
                ) : (
                  state.invoices
                    .filter((i) => i.customerId === liveViewing.id)
                    .map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[#ede9e2]">
                        <div>
                          <div className="text-xs font-bold text-[#171412]">{inv.invoiceNo}</div>
                          <div className="text-[11px] text-[#6f665d]">{formatDate(inv.date)} · {inv.items.map((x) => x.description).join(", ")}</div>
                        </div>
                        <div className="text-right">
                          <StatusBadge status={inv.status} />
                          <div className="text-xs font-bold mt-1">
                            {formatCurrency(inv.total, sym)}
                            {inv.dueAmount > 0 && <span className="text-[#d4556b] ml-1.5">(Due {formatCurrency(inv.dueAmount, sym)})</span>}
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </Modal>
      )}

      <AppointmentModal
        open={Boolean(bookForCustId)}
        onClose={() => setBookForCustId(null)}
        prefill={bookForCustId ? { customerId: bookForCustId, source: "counter" } : undefined}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete Customer"
        message="Are you sure you want to delete this customer profile?"
        onConfirm={() => {
          if (deleteId) {
            deleteCustomer(deleteId);
            toast.success("Customer deleted");
          }
        }}
      />
    </div>
  );
}
