"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSpa } from "@/context/SpaContext";
import { Button, Input, Modal, Select } from "@/components/ui/Primitives";
import { todayISO } from "@/lib/utils";
import type { MembershipProvideType, PaymentMethod, PlanTier } from "@/types";

export function NewMMModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state, addCustomer, assignMembership } = useSpa();
  const sym = state.settings.currencySymbol;

  const [mode, setMode] = useState<"new" | "existing">("new");
  const [customerId, setCustomerId] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [provideType, setProvideType] = useState<MembershipProvideType>("sitting");
  const [tier, setTier] = useState<PlanTier>("Classic");
  const [mmNo, setMmNo] = useState("");
  const [sessionsCount, setSessionsCount] = useState(6);
  const [walletTotal, setWalletTotal] = useState(30000);
  const [pricePaid, setPricePaid] = useState(9900);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");

  useEffect(() => {
    if (!open) return;
    setMode("new");
    setCustomerId(state.customers[0]?.id ?? "");
    setName("");
    setMobile("");
    setProvideType("sitting");
    setTier("Classic");
    setMmNo(`MM-2026-${1001 + state.customerMemberships.length + 1}`);
    setSessionsCount(6);
    setWalletTotal(30000);
    setPricePaid(9900);
    setPaymentMethod("UPI");
  }, [open, state.customers, state.customerMemberships.length]);

  // Auto-suggest price when tier/provide changes
  const selectTier = (nextTier: PlanTier) => {
    setTier(nextTier);
    const matchingPlan = state.membershipPlans.find((p) => p.tier === nextTier);
    if (matchingPlan) {
      setPricePaid(matchingPlan.price);
      setProvideType(matchingPlan.provideType);
      if (matchingPlan.provideType === "sitting") {
        setSessionsCount(matchingPlan.usageLimit ?? 6);
      } else {
        setWalletTotal(matchingPlan.walletCreditAmount ?? matchingPlan.price);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let finalCustId = customerId;

    if (mode === "new") {
      if (!name.trim() || !mobile.trim()) {
        toast.error("Please enter customer Name and Mobile Number.");
        return;
      }
      const existing = state.customers.find(
        (c) => c.mobile.replace(/\D/g, "") === mobile.replace(/\D/g, "")
      );
      if (existing) {
        finalCustId = existing.id;
      } else {
        const created = addCustomer({
          name: name.trim(),
          mobile: mobile.trim(),
          email: "",
          gender: "Female",
          preferences: `${tier} (${provideType === "wallet" ? "Wallet" : "Sitting"} based) member`,
          tags: ["New"],
          status: "Active",
        });
        finalCustId = created.id;
      }
    }

    const planMatch =
      state.membershipPlans.find((p) => p.tier === tier) ?? state.membershipPlans[0];

    const cm = assignMembership({
      customerId: finalCustId,
      planId: planMatch.id,
      startDate: todayISO(),
      paymentMethod,
      pricePaid: Number(pricePaid),
      membershipCode: mmNo.trim() || undefined,
      tier,
      provideType,
      sessionsTotal: provideType === "sitting" ? Number(sessionsCount) : null,
      walletTotal: provideType === "wallet" ? Number(walletTotal) : undefined,
      notes: `${tier} · ${provideType === "wallet" ? "Wallet Based" : "Sitting Based"}`,
    });

    toast.success(`New MM Created: ${cm.membershipCode} (${tier})`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New MM Create"
      subtitle="Register a Sitting-based or Wallet-based membership under Classic, Premium, or Exotic."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-2 bg-[#faf8f4] border border-[#ede9e2] rounded-2xl p-3">
          <span className="text-xs font-semibold text-[#6f665d]">Client</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setMode("new")}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                mode === "new" ? "bg-[#16110d] text-white" : "bg-white border border-[#e6e0d6] text-[#6f665d]"
              }`}
            >
              New Client
            </button>
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                mode === "existing" ? "bg-[#16110d] text-white" : "bg-white border border-[#e6e0d6] text-[#6f665d]"
              }`}
            >
              Existing
            </button>
          </div>
        </div>

        {mode === "new" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Client full name"
              required
            />
            <Input
              label="MO. (Mobile Number) *"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98..."
              required
            />
          </div>
        ) : (
          <Select
            label="Select Existing Client"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
          >
            {state.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.mobile}
              </option>
            ))}
          </Select>
        )}

        {/* Plan Tier: Classic / Premium / Exotic */}
        <div>
          <label className="block text-xs font-semibold text-[#5a5149] mb-2">Plan Type</label>
          <div className="grid grid-cols-3 gap-2.5">
            {(["Classic", "Premium", "Exotic"] as PlanTier[]).map((t) => {
              const active = tier === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => selectTier(t)}
                  className={`py-2.5 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#16110d] text-white border-[#16110d]"
                      : "bg-white text-[#5a5149] border-[#e6e0d6] hover:bg-[#faf8f4]"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Provide: Sitting based / Wallet based */}
        <div>
          <label className="block text-xs font-semibold text-[#5a5149] mb-2">Provide</label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setProvideType("sitting")}
              className={`py-2.5 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                provideType === "sitting"
                  ? "bg-[#fdf4e8] text-[#b87a28] border-[#c88a38]"
                  : "bg-white text-[#6f665d] border-[#e6e0d6]"
              }`}
            >
              Sitting Based
            </button>
            <button
              type="button"
              onClick={() => setProvideType("wallet")}
              className={`py-2.5 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                provideType === "wallet"
                  ? "bg-[#fdf4e8] text-[#b87a28] border-[#c88a38]"
                  : "bg-white text-[#6f665d] border-[#e6e0d6]"
              }`}
            >
              Wallet Based
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="MM. NO. *"
            value={mmNo}
            onChange={(e) => setMmNo(e.target.value)}
            placeholder="MM-2026-1007"
            required
          />
          {provideType === "sitting" ? (
            <Input
              label="Total Sittings"
              type="number"
              min={1}
              value={sessionsCount}
              onChange={(e) => setSessionsCount(Number(e.target.value))}
            />
          ) : (
            <Input
              label={`Wallet Credit (${sym})`}
              type="number"
              min={100}
              value={walletTotal}
              onChange={(e) => setWalletTotal(Number(e.target.value))}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label={`Payment Amount (${sym})`}
            type="number"
            min={0}
            value={pricePaid}
            onChange={(e) => setPricePaid(Number(e.target.value))}
            required
          />
          <Select
            label="Payment Mode"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
          >
            <option value="UPI">By UPI</option>
            <option value="Debit/Credit Card">By Card</option>
            <option value="Cash">Cash</option>
            <option value="Online Payment Gateway">Online Gateway</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </Select>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Create MM &amp; Generate Bill</Button>
        </div>
      </form>
    </Modal>
  );
}
