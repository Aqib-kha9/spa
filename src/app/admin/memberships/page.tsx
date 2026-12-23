"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  BellRing,
  Sparkles,
  Check,
  Ban,
  History,
} from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  Input,
  Modal,
  PillTabs,
  Select,
  StatusBadge,
  Textarea,
  Toggle,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import {
  daysUntilExpiry,
  formatCurrency,
  formatDate,
  getMembershipDisplayStatus,
  todayISO,
} from "@/lib/utils";
import type { CustomerMembership, MembershipPlan, MembershipProvideType, MembershipValidity, PaymentMethod, PlanTier } from "@/types";

export default function MembershipsPage() {
  const {
    state,
    can,
    addMembershipPlan,
    updateMembershipPlan,
    deleteMembershipPlan,
    assignMembership,
    renewMembership,
    cancelMembership,
    deleteMembership,
    redeemMembershipSession,
    runExpiryNotifications,
    pushNotification,
  } = useSpa();

  const [tab, setTab] = useState<"members" | "plans" | "expiry" | "usage">("members");
  const [expiryBucket, setExpiryBucket] = useState<"1" | "7" | "15" | "30" | "expired">("30");

  // Assign membership modal
  const [assignModal, setAssignModal] = useState(false);
  const [custId, setCustId] = useState(state.customers[0]?.id ?? "");
  const [planId, setPlanId] = useState(state.membershipPlans[0]?.id ?? "");
  const [startDate, setStartDate] = useState(todayISO());
  const [payMethod, setPayMethod] = useState<PaymentMethod>("UPI");
  const [pricePaid, setPricePaid] = useState(state.membershipPlans[0]?.price ?? 4500);
  const [notes, setNotes] = useState("");

  // Plan CRUD modal
  const [planModal, setPlanModal] = useState(false);
  const [editPlan, setEditPlan] = useState<MembershipPlan | null>(null);
  const [pName, setPName] = useState("");
  const [pTier, setPTier] = useState<PlanTier>("Classic");
  const [pProvide, setPProvide] = useState<MembershipProvideType>("sitting");
  const [pWalletCredit, setPWalletCredit] = useState(30000);
  const [pDesc, setPDesc] = useState("");
  const [pValidity, setPValidity] = useState<MembershipValidity>("Quarterly");
  const [pDays, setPDays] = useState(90);
  const [pPrice, setPPrice] = useState(12900);
  const [pLimit, setPLimit] = useState<string>("6");
  const [pDiscount, setPDiscount] = useState(15);
  const [pBenefits, setPBenefits] = useState("");
  const [pServices, setPServices] = useState<string[]>([]);
  const [pActive, setPActive] = useState(true);

  // Renew modal
  const [renewTarget, setRenewTarget] = useState<CustomerMembership | null>(null);
  const [renewMethod, setRenewMethod] = useState<PaymentMethod>("UPI");
  const [renewAmount, setRenewAmount] = useState(0);

  // Redeem session modal
  const [redeemTarget, setRedeemTarget] = useState<CustomerMembership | null>(null);
  const [redeemSrv, setRedeemSrv] = useState(state.services[0]?.id ?? "");
  const [redeemStaff, setRedeemStaff] = useState(state.staff[0]?.id ?? "");
  const [redeemNote, setRedeemNote] = useState("");

  // History modal
  const [historyTarget, setHistoryTarget] = useState<CustomerMembership | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "plan" | "member"; id: string; label: string } | null>(null);

  if (!can("memberships", "view")) return <AccessDenied moduleName="Membership Management" />;

  const sym = state.settings.currencySymbol;
  const enabledMethods = (Object.keys(state.settings.paymentMethods) as PaymentMethod[]).filter(
    (m) => state.settings.paymentMethods[m]
  );

  const expiryFiltered = useMemo(() => {
    return state.customerMemberships.filter((m) => {
      if (m.status === "Cancelled") return false;
      const d = daysUntilExpiry(m.expiryDate);
      if (expiryBucket === "expired") return d < 0;
      return d >= 0 && d <= Number(expiryBucket);
    });
  }, [state.customerMemberships, expiryBucket]);

  const allUsageLogs = useMemo(() => {
    return state.customerMemberships
      .flatMap((m) => m.usageHistory.map((u) => ({ ...u, code: m.membershipCode })))
      .sort((a, b) => b.usedAt.localeCompare(a.usedAt));
  }, [state.customerMemberships]);

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    const cm = assignMembership({ customerId: custId, planId, startDate, paymentMethod: payMethod, pricePaid, notes });
    toast.success(`Assigned membership ${cm.membershipCode} & generated invoice!`);
    setAssignModal(false);
  };

  const openAddPlan = () => {
    setEditPlan(null);
    setPName("");
    setPTier("Classic");
    setPProvide("sitting");
    setPWalletCredit(30000);
    setPDesc("");
    setPValidity("Quarterly");
    setPDays(90);
    setPPrice(12000);
    setPLimit("6");
    setPDiscount(15);
    setPBenefits("Priority booking\n15% off extra therapies");
    setPServices(state.services.slice(0, 3).map((s) => s.id));
    setPActive(true);
    setPlanModal(true);
  };

  const openEditPlan = (p: MembershipPlan) => {
    setEditPlan(p);
    setPName(p.name);
    setPTier(p.tier ?? "Classic");
    setPProvide(p.provideType ?? "sitting");
    setPWalletCredit(p.walletCreditAmount ?? p.price);
    setPDesc(p.description);
    setPValidity(p.validity);
    setPDays(p.durationDays);
    setPPrice(p.price);
    setPLimit(p.usageLimit === null ? "" : String(p.usageLimit));
    setPDiscount(p.discountPercent);
    setPBenefits(p.benefits.join("\n"));
    setPServices(p.includedServiceIds);
    setPActive(p.active);
    setPlanModal(true);
  };

  const savePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: pName.trim(),
      tier: pTier,
      provideType: pProvide,
      walletCreditAmount: pProvide === "wallet" ? Number(pWalletCredit) : undefined,
      description: pDesc.trim(),
      validity: pValidity,
      durationDays: Number(pDays),
      price: Number(pPrice),
      usageLimit: pProvide === "wallet" ? null : pLimit.trim() === "" ? null : Number(pLimit),
      discountPercent: Number(pDiscount),
      benefits: pBenefits.split("\n").map((b) => b.trim()).filter(Boolean),
      includedServiceIds: pServices,
      active: pActive,
    };
    if (editPlan) {
      updateMembershipPlan(editPlan.id, payload);
      toast.success(`Updated plan "${payload.name}"`);
    } else {
      addMembershipPlan(payload);
      toast.success(`Created plan "${payload.name}"`);
    }
    setPlanModal(false);
  };

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemTarget) return;
    const res = redeemMembershipSession(redeemTarget.id, redeemSrv, redeemStaff, redeemNote);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Session redeemed & usage history updated!");
    setRedeemTarget(null);
    setRedeemNote("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "members", label: "Customer Memberships", count: state.customerMemberships.length },
            { value: "plans", label: "Membership Plans", count: state.membershipPlans.length },
            { value: "expiry", label: "Expiry & Renewals", count: state.customerMemberships.filter((m) => daysUntilExpiry(m.expiryDate) <= 30 && m.status !== "Cancelled").length },
            { value: "usage", label: "Usage Log", count: allUsageLogs.length },
          ]}
        />
        <div className="flex flex-wrap gap-2.5">
          {tab === "plans" && can("memberships", "create") && (
            <Button onClick={openAddPlan}>
              <Plus className="w-4 h-4" /> Create Plan
            </Button>
          )}
          {tab !== "plans" && can("memberships", "create") && (
            <Button
              onClick={() => {
                setPlanId(state.membershipPlans[0]?.id ?? "");
                setPricePaid(state.membershipPlans[0]?.price ?? 0);
                setAssignModal(true);
              }}
            >
              <Plus className="w-4 h-4" /> Assign Membership
            </Button>
          )}
        </div>
      </div>

      {/* CUSTOMER MEMBERSHIPS */}
      {tab === "members" && (
        <Card className="p-5 lg:p-6 overflow-x-auto">
          <table className="w-full min-w-[920px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3.5 px-4 rounded-l-xl">Membership ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Validity</th>
                <th className="py-3.5 px-4">Usage / Credits</th>
                <th className="py-3.5 px-4">Paid</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 rounded-r-xl text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
              {state.customerMemberships.map((m) => {
                const cust = state.customers.find((c) => c.id === m.customerId);
                const plan = state.membershipPlans.find((p) => p.id === m.planId);
                const statusLabel = getMembershipDisplayStatus(m);
                const days = daysUntilExpiry(m.expiryDate);
                const pct = m.sessionsTotal ? Math.min(100, Math.round((m.sessionsUsed / m.sessionsTotal) * 100)) : 20;
                return (
                  <tr key={m.id} className="hover:bg-[#faf8f4]">
                    <td className="py-3.5 px-4 font-bold text-[#171412]">{m.membershipCode}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#171412]">{cust?.name ?? "Customer"}</div>
                      <div className="text-[11px] text-[#9a9086]">{cust?.mobile}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <div>{plan?.name}</div>
                      <span className="text-[10px] font-bold text-[#c88a38]">
                        {m.tier} · {m.provideType === "wallet" ? "Wallet Based" : "Sitting Based"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <div>{formatDate(m.startDate)} → {formatDate(m.expiryDate)}</div>
                      <div className={`text-[10px] font-semibold ${days < 0 ? "text-[#d4556b]" : days <= 7 ? "text-[#c88a38]" : "text-[#2e8b57]"}`}>
                        {days < 0 ? `Expired ${Math.abs(days)}d ago` : `${days} day(s) left`}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 min-w-[140px]">
                      <div className="text-xs font-semibold">
                        {m.provideType === "wallet"
                          ? `${formatCurrency(m.walletBalance ?? m.walletTotal ?? 0, sym)} / ${formatCurrency(m.walletTotal ?? 0, sym)}`
                          : m.sessionsTotal === null
                          ? `${m.sessionsUsed} used (Unlimited)`
                          : `${m.sessionsUsed} / ${m.sessionsTotal} sittings`}
                      </div>
                      <div className="h-1.5 w-28 bg-[#f0ece5] rounded-full mt-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 100 ? "bg-[#d4556b]" : "bg-[#c88a38]"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{formatCurrency(m.pricePaid, sym)}</td>
                    <td className="py-3.5 px-4"><StatusBadge status={statusLabel} /></td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {can("memberships", "edit") && (
                          <>
                            <CircleAction tone="amber" title="Redeem Session" onClick={() => { setRedeemTarget(m); setRedeemSrv(state.services[0]?.id ?? ""); }}>
                              <Sparkles className="w-3.5 h-3.5" />
                            </CircleAction>
                            <CircleAction tone="green" title="Renew Membership" onClick={() => { setRenewTarget(m); setRenewAmount(plan?.price ?? 0); }}>
                              <RefreshCw className="w-3.5 h-3.5" />
                            </CircleAction>
                          </>
                        )}
                        <CircleAction tone="blue" title="View History" onClick={() => setHistoryTarget(m)}>
                          <History className="w-3.5 h-3.5" />
                        </CircleAction>
                        {can("memberships", "edit") && m.status !== "Cancelled" && (
                          <CircleAction tone="rose" title="Cancel Membership" onClick={() => { cancelMembership(m.id); toast.success("Membership cancelled"); }}>
                            <Ban className="w-3.5 h-3.5" />
                          </CircleAction>
                        )}
                        {can("memberships", "delete") && (
                          <CircleAction tone="rose" title="Delete" onClick={() => setDeleteTarget({ type: "member", id: m.id, label: m.membershipCode })}>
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
        </Card>
      )}

      {/* MEMBERSHIP PLANS */}
      {tab === "plans" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {state.membershipPlans.map((plan) => (
            <Card key={plan.id} className={`p-5 flex flex-col justify-between space-y-4 ${plan.featured ? "border-[#c88a38] ring-1 ring-[#fdf4e8]" : ""}`}>
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#fdf4e8] text-[#b87a28]">
                    {plan.validity} · {plan.durationDays}d
                  </span>
                  <StatusBadge status={plan.active ? "Active" : "Inactive"} />
                </div>
                <h3 className="text-lg font-bold text-[#171412] mt-3">{plan.name}</h3>
                <div className="text-2xl font-extrabold text-[#171412] mt-1">{formatCurrency(plan.price, sym)}</div>
                <p className="text-xs text-[#6f665d] mt-1.5">{plan.description}</p>
                <div className="mt-4 space-y-1.5">
                  {plan.benefits.map((b, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-[#5a5149]">
                      <Check className="w-3.5 h-3.5 text-[#2e8b57] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </div>
                  ))}
                  <div className="text-[11px] font-semibold text-[#c88a38] pt-1">
                    Limit: {plan.usageLimit === null ? "Unlimited sessions" : `${plan.usageLimit} sessions`} · {plan.discountPercent}% extra discount
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-[#f0ece5] flex items-center justify-between">
                <Toggle checked={plan.active} onChange={(val) => updateMembershipPlan(plan.id, { active: val })} label="Active" />
                <div className="flex gap-1.5">
                  {can("memberships", "edit") && (
                    <CircleAction tone="green" title="Edit Plan" onClick={() => openEditPlan(plan)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </CircleAction>
                  )}
                  {can("memberships", "delete") && (
                    <CircleAction tone="rose" title="Delete Plan" onClick={() => setDeleteTarget({ type: "plan", id: plan.id, label: plan.name })}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </CircleAction>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* EXPIRY & RENEWALS */}
      {tab === "expiry" && (
        <Card className="p-5 lg:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PillTabs
              active={expiryBucket}
              onChange={setExpiryBucket}
              tabs={[
                { value: "1", label: "Within 1 Day" },
                { value: "7", label: "Within 7 Days" },
                { value: "15", label: "Within 15 Days" },
                { value: "30", label: "Within 30 Days" },
                { value: "expired", label: "Expired" },
              ]}
            />
            <Button
              variant="gold"
              onClick={() => {
                const count = runExpiryNotifications();
                toast.success(`Dispatched ${count} automated expiry reminder(s)!`);
              }}
            >
              <BellRing className="w-4 h-4" /> Send Bulk Reminders
            </Button>
          </div>
          <div className="space-y-3">
            {expiryFiltered.length === 0 ? (
              <p className="text-xs text-[#9a9086] text-center py-8">No memberships in this expiry window.</p>
            ) : (
              expiryFiltered.map((m) => {
                const cust = state.customers.find((c) => c.id === m.customerId);
                const plan = state.membershipPlans.find((p) => p.id === m.planId);
                const d = daysUntilExpiry(m.expiryDate);
                return (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#faf8f4] border border-[#ede9e2]">
                    <div>
                      <div className="text-sm font-bold text-[#171412]">{cust?.name} · {m.membershipCode}</div>
                      <div className="text-xs text-[#6f665d]">{plan?.name} · Expiry: {formatDate(m.expiryDate)} · {cust?.mobile}</div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${d < 0 ? "bg-[#fdecee] text-[#d4556b]" : "bg-[#fdf2e4] text-[#b87a28]"}`}>
                        {d < 0 ? `Expired ${Math.abs(d)}d ago` : `${d}d left`}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          pushNotification({
                            category: "Membership",
                            title: `Reminder Sent to ${cust?.name}`,
                            message: `${plan?.name} (${m.membershipCode}) reminder dispatched via In-System, Email & WhatsApp.`,
                            channels: ["in_system", "email", "sms_whatsapp"],
                            targetCustomerId: m.customerId,
                          });
                          toast.success(`Reminder sent to ${cust?.name}`);
                        }}
                      >
                        <BellRing className="w-3.5 h-3.5" /> Remind
                      </Button>
                      <Button size="sm" onClick={() => { setRenewTarget(m); setRenewAmount(plan?.price ?? 0); }}>
                        <RefreshCw className="w-3.5 h-3.5" /> Renew Now
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      )}

      {/* USAGE LOG */}
      {tab === "usage" && (
        <Card className="p-5 lg:p-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                <th className="py-3 px-4 rounded-l-xl">Date</th>
                <th className="py-3 px-4">Membership ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Service Redeemed</th>
                <th className="py-3 px-4">Staff</th>
                <th className="py-3 px-4 rounded-r-xl">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f2ec] text-xs">
              {allUsageLogs.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-[#9a9086]">No sessions redeemed yet.</td></tr>
              ) : (
                allUsageLogs.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">{formatDate(u.usedAt)}</td>
                    <td className="py-3 px-4 font-bold">{u.code}</td>
                    <td className="py-3 px-4">{state.customers.find((c) => c.id === u.customerId)?.name}</td>
                    <td className="py-3 px-4 font-medium">{state.services.find((s) => s.id === u.serviceId)?.name}</td>
                    <td className="py-3 px-4">{state.staff.find((s) => s.id === u.staffId)?.name ?? "—"}</td>
                    <td className="py-3 px-4 text-[#6f665d]">{u.notes || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}

      {/* Assign Membership Modal */}
      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="Assign Customer Membership" subtitle="Generates unique ID, calculates expiry date & creates invoice automatically.">
        <form onSubmit={handleAssign} className="space-y-4">
          <Select label="Customer" value={custId} onChange={(e) => setCustId(e.target.value)}>
            {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
          </Select>
          <Select
            label="Membership Plan"
            value={planId}
            onChange={(e) => {
              setPlanId(e.target.value);
              const pl = state.membershipPlans.find((p) => p.id === e.target.value);
              if (pl) setPricePaid(pl.price);
            }}
          >
            {state.membershipPlans.filter((p) => p.active).map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.validity}) — {formatCurrency(p.price, sym)}</option>
            ))}
          </Select>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            <Input label={`Amount Paid (${sym})`} type="number" value={pricePaid} onChange={(e) => setPricePaid(Number(e.target.value))} required />
            <Select label="Payment Method" value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
              {enabledMethods.map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
          </div>
          <Textarea label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setAssignModal(false)}>Cancel</Button>
            <Button type="submit">Activate & Bill</Button>
          </div>
        </form>
      </Modal>

      {/* Plan Modal */}
      <Modal open={planModal} onClose={() => setPlanModal(false)} title={editPlan ? "Edit Membership Plan" : "Create Membership Plan"}>
        <form onSubmit={savePlan} className="space-y-4">
          <Input label="Plan Name *" value={pName} onChange={(e) => setPName(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Plan Tier" value={pTier} onChange={(e) => setPTier(e.target.value as PlanTier)}>
              <option value="Classic">Classic</option>
              <option value="Premium">Premium</option>
              <option value="Exotic">Exotic</option>
            </Select>
            <Select label="Provide Type" value={pProvide} onChange={(e) => setPProvide(e.target.value as MembershipProvideType)}>
              <option value="sitting">Sitting Based</option>
              <option value="wallet">Wallet Based</option>
            </Select>
          </div>
          {pProvide === "wallet" && (
            <Input label={`Wallet Credit Value (${sym})`} type="number" value={pWalletCredit} onChange={(e) => setPWalletCredit(Number(e.target.value))} />
          )}
          <Textarea label="Description" value={pDesc} onChange={(e) => setPDesc(e.target.value)} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select
              label="Validity"
              value={pValidity}
              onChange={(e) => {
                const v = e.target.value as MembershipValidity;
                setPValidity(v);
                if (v === "Monthly") setPDays(30);
                if (v === "Quarterly") setPDays(90);
                if (v === "Half-Yearly") setPDays(180);
                if (v === "Yearly") setPDays(365);
              }}
            >
              {["Monthly", "Quarterly", "Half-Yearly", "Yearly", "Custom"].map((v) => <option key={v} value={v}>{v}</option>)}
            </Select>
            <Input label="Days" type="number" value={pDays} onChange={(e) => setPDays(Number(e.target.value))} />
            <Input label={`Price (${sym})`} type="number" value={pPrice} onChange={(e) => setPPrice(Number(e.target.value))} />
            <Input label="Session Limit" value={pLimit} onChange={(e) => setPLimit(e.target.value)} placeholder="Blank=Unlimited" />
          </div>
          <Input label="Extra Service Discount (%)" type="number" min={0} max={100} value={pDiscount} onChange={(e) => setPDiscount(Number(e.target.value))} />
          <Textarea label="Included Benefits (one per line)" value={pBenefits} onChange={(e) => setPBenefits(e.target.value)} />
          <Toggle checked={pActive} onChange={setPActive} label="Plan Active & Visible" />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setPlanModal(false)}>Cancel</Button>
            <Button type="submit">{editPlan ? "Save Plan" : "Create Plan"}</Button>
          </div>
        </form>
      </Modal>

      {/* Renew Modal */}
      <Modal open={Boolean(renewTarget)} onClose={() => setRenewTarget(null)} title={`Renew · ${renewTarget?.membershipCode}`} maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-xs text-[#6f665d]">Current expiry: <b>{formatDate(renewTarget?.expiryDate)}</b>. Renewing automatically extends the expiry date and creates a billing receipt.</p>
          <Input label={`Renewal Amount (${sym})`} type="number" value={renewAmount} onChange={(e) => setRenewAmount(Number(e.target.value))} />
          <Select label="Payment Method" value={renewMethod} onChange={(e) => setRenewMethod(e.target.value as PaymentMethod)}>
            {enabledMethods.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button variant="secondary" onClick={() => setRenewTarget(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!renewTarget) return;
                renewMembership(renewTarget.id, renewMethod, renewAmount);
                toast.success("Membership renewed & invoice generated!");
                setRenewTarget(null);
              }}
            >
              Confirm Renewal
            </Button>
          </div>
        </div>
      </Modal>

      {/* Redeem Session Modal */}
      <Modal open={Boolean(redeemTarget)} onClose={() => setRedeemTarget(null)} title={`Redeem Session · ${redeemTarget?.membershipCode}`} maxWidth="max-w-md">
        <form onSubmit={handleRedeem} className="space-y-4">
          <div className="p-3 rounded-xl bg-[#fdf4e8] border border-[#f2dfc0] text-xs">
            Used: <b>{redeemTarget?.sessionsUsed}</b> / <b>{redeemTarget?.sessionsTotal === null ? "Unlimited" : redeemTarget?.sessionsTotal}</b>
          </div>
          <Select label="Service Used" value={redeemSrv} onChange={(e) => setRedeemSrv(e.target.value)}>
            {state.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select label="Performed By" value={redeemStaff} onChange={(e) => setRedeemStaff(e.target.value)}>
            {state.staff.filter((s) => s.designation !== "Receptionist").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Input label="Notes" value={redeemNote} onChange={(e) => setRedeemNote(e.target.value)} placeholder="Optional session note..." />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setRedeemTarget(null)}>Cancel</Button>
            <Button type="submit">Deduct 1 Session</Button>
          </div>
        </form>
      </Modal>

      {/* Renewal & Usage History Modal */}
      {historyTarget && (
        <Modal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title={`History · ${historyTarget.membershipCode}`}>
          <div className="space-y-5">
            <div>
              <h4 className="text-xs font-bold uppercase text-[#6f665d] mb-2">Renewal Records</h4>
              {historyTarget.renewalHistory.length === 0 ? (
                <p className="text-xs text-[#9a9086]">No previous renewals.</p>
              ) : (
                historyTarget.renewalHistory.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-[#faf8f4] border border-[#ede9e2] text-xs flex justify-between mb-2">
                    <span>Renewed {formatDate(r.renewedOn)} ({formatDate(r.previousExpiry)} → {formatDate(r.newExpiry)})</span>
                    <b>{formatCurrency(r.amount, sym)} ({r.paymentMethod})</b>
                  </div>
                ))
              )}
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase text-[#6f665d] mb-2">Usage History</h4>
              {historyTarget.usageHistory.length === 0 ? (
                <p className="text-xs text-[#9a9086]">No sessions redeemed yet.</p>
              ) : (
                historyTarget.usageHistory.map((u) => (
                  <div key={u.id} className="p-3 rounded-xl bg-[#faf8f4] border border-[#ede9e2] text-xs flex justify-between mb-2">
                    <span>{state.services.find((s) => s.id === u.serviceId)?.name}</span>
                    <span>{formatDate(u.usedAt)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type}`}
        message={`Permanently delete "${deleteTarget?.label}"?`}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "plan") deleteMembershipPlan(deleteTarget.id);
          if (deleteTarget.type === "member") deleteMembership(deleteTarget.id);
          toast.success("Deleted");
        }}
      />
    </div>
  );
}
