"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Save, RotateCcw, Download, Plus, Trash2, Database } from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  Input,
  PillTabs,
  Select,
  Textarea,
  Toggle,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import type { PaymentMethod } from "@/types";
import { offsetDateISO } from "@/lib/utils";

export default function SettingsPage() {
  const {
    state,
    can,
    updateSettings,
    addPromoCode,
    updatePromoCode,
    deletePromoCode,
    resetDemoData,
    exportBackupJSON,
  } = useSpa();

  const [tab, setTab] = useState<"business" | "hours" | "booking" | "tax" | "payments" | "data">("business");
  const [form, setForm] = useState(state.settings);
  const [resetConfirm, setResetConfirm] = useState(false);

  // Promo code quick add
  const [promoCode, setPromoCode] = useState("");
  const [promoType, setPromoType] = useState<"percent" | "flat">("percent");
  const [promoVal, setPromoVal] = useState(10);
  const [promoMin, setPromoMin] = useState(1500);

  if (!can("settings", "view")) return <AccessDenied moduleName="System Settings" />;

  const save = () => {
    updateSettings(form);
    toast.success("System settings saved!");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "business", label: "Business Profile" },
            { value: "hours", label: "Operating Hours" },
            { value: "booking", label: "Booking & Membership" },
            { value: "tax", label: "Tax, Invoice & Promos" },
            { value: "payments", label: "Payments & Alerts" },
            { value: "data", label: "Demo Data & Backup" },
          ]}
        />
        {tab !== "data" && (
          <Button onClick={save}>
            <Save className="w-4 h-4" /> Save Changes
          </Button>
        )}
      </div>

      {tab === "business" && (
        <Card className="p-6 space-y-4 max-w-4xl">
          <h3 className="text-base font-bold text-[#171412]">Business Profile & Contact Info</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Spa / Business Name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
            <Input label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            <Input label="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="WhatsApp Number (with country code)" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            <Input label="Contact Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Currency Symbol" value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} />
            <Input label="Street Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <Input label="City / State / PIN" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <Input label="Google Maps Directions URL" value={form.mapsDirectionsUrl} onChange={(e) => setForm({ ...form, mapsDirectionsUrl: e.target.value })} />
        </Card>
      )}

      {tab === "hours" && (
        <Card className="p-6 space-y-4 max-w-3xl">
          <h3 className="text-base font-bold text-[#171412]">Spa Operating Hours</h3>
          <div className="space-y-2.5">
            {form.operatingHours.map((day, idx) => (
              <div key={day.day} className="flex flex-wrap items-center gap-4 p-3 rounded-2xl bg-[#faf8f4] border border-[#f0ece5] text-xs">
                <span className="font-bold w-10">{day.day}</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={day.isOff}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        operatingHours: form.operatingHours.map((d, i) => (i === idx ? { ...d, isOff: e.target.checked } : d)),
                      })
                    }
                  />
                  Closed
                </label>
                {!day.isOff && (
                  <>
                    <input
                      type="time"
                      value={day.start}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          operatingHours: form.operatingHours.map((d, i) => (i === idx ? { ...d, start: e.target.value } : d)),
                        })
                      }
                      className="bg-white border border-[#e6e0d6] rounded-lg px-2.5 py-1.5"
                    />
                    <span>to</span>
                    <input
                      type="time"
                      value={day.end}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          operatingHours: form.operatingHours.map((d, i) => (i === idx ? { ...d, end: e.target.value } : d)),
                        })
                      }
                      className="bg-white border border-[#e6e0d6] rounded-lg px-2.5 py-1.5"
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "booking" && (
        <Card className="p-6 space-y-5 max-w-4xl">
          <h3 className="text-base font-bold text-[#171412]">Booking & Cancellation Rules</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select label="Slot Step (mins)" value={form.slotDurationMinutes} onChange={(e) => setForm({ ...form, slotDurationMinutes: Number(e.target.value) })}>
              <option value={15}>15 mins</option>
              <option value={30}>30 mins</option>
              <option value={45}>45 mins</option>
              <option value={60}>60 mins</option>
            </Select>
            <Input label="Buffer Between Slots (m)" type="number" value={form.bufferMinutes} onChange={(e) => setForm({ ...form, bufferMinutes: Number(e.target.value) })} />
            <Input label="Advance Booking Window (d)" type="number" value={form.advanceBookingDays} onChange={(e) => setForm({ ...form, advanceBookingDays: Number(e.target.value) })} />
            <Input label="Free Cancel Cutoff (hrs)" type="number" value={form.cancellationCutoffHours} onChange={(e) => setForm({ ...form, cancellationCutoffHours: Number(e.target.value) })} />
          </div>
          <Toggle
            checked={form.autoConfirmOnlineBookings}
            onChange={(val) => setForm({ ...form, autoConfirmOnlineBookings: val })}
            label="Auto-confirm online bookings immediately (otherwise starts as Pending)"
          />
          <div className="border-t border-[#f0ece5] pt-5 space-y-4">
            <h3 className="text-base font-bold text-[#171412]">Membership Settings</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Membership ID Prefix" value={form.membershipIdPrefix} onChange={(e) => setForm({ ...form, membershipIdPrefix: e.target.value })} />
              <Input label="Grace Period (days)" type="number" value={form.gracePeriodDays} onChange={(e) => setForm({ ...form, gracePeriodDays: Number(e.target.value) })} />
              <Input
                label="Expiry Reminder Windows (days)"
                value={form.expiryReminderDays.join(", ")}
                onChange={(e) =>
                  setForm({
                    ...form,
                    expiryReminderDays: e.target.value.split(",").map((x) => Number(x.trim())).filter(Boolean),
                  })
                }
              />
            </div>
          </div>
        </Card>
      )}

      {tab === "tax" && (
        <div className="space-y-5 max-w-4xl">
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-[#171412]">Tax & Invoice Configuration</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Tax Name" value={form.taxName} onChange={(e) => setForm({ ...form, taxName: e.target.value })} />
              <Input label="Tax Rate (%)" type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} />
              <Input label="Invoice Prefix" value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} />
            </div>
            <Toggle checked={form.taxInclusive} onChange={(val) => setForm({ ...form, taxInclusive: val })} label="Prices are tax-inclusive" />
            <Textarea label="Invoice Footer Message" value={form.invoiceFooter} onChange={(e) => setForm({ ...form, invoiceFooter: e.target.value })} />
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-[#171412]">Discount & Promo Codes</h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
              <Input label="Code" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="SPA20" />
              <Select label="Type" value={promoType} onChange={(e) => setPromoType(e.target.value as "percent" | "flat")}>
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat ({form.currencySymbol})</option>
              </Select>
              <Input label="Value" type="number" value={promoVal} onChange={(e) => setPromoVal(Number(e.target.value))} />
              <Input label="Min Bill" type="number" value={promoMin} onChange={(e) => setPromoMin(Number(e.target.value))} />
              <Button
                onClick={() => {
                  if (!promoCode.trim()) return;
                  addPromoCode({ code: promoCode.trim(), description: `${promoVal}${promoType === "percent" ? "%" : ""} off`, type: promoType, value: promoVal, minAmount: promoMin, active: true, expiryDate: offsetDateISO(90) });
                  setPromoCode("");
                  toast.success("Promo code added");
                }}
              >
                <Plus className="w-4 h-4" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {state.promoCodes.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-[#faf8f4] border border-[#f0ece5] text-xs">
                  <div>
                    <span className="font-bold text-[#171412]">{p.code}</span>
                    <span className="text-[#6f665d] ml-2">({p.type === "percent" ? `${p.value}%` : `${form.currencySymbol}${p.value}`} off · min {form.currencySymbol}{p.minAmount})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Toggle checked={p.active} onChange={(val) => updatePromoCode(p.id, { active: val })} />
                    <CircleAction tone="rose" title="Delete" onClick={() => deletePromoCode(p.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </CircleAction>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "payments" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-4xl">
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-[#171412]">Enabled Payment Methods</h3>
            <div className="space-y-3">
              {(Object.keys(form.paymentMethods) as PaymentMethod[]).map((method) => (
                <div key={method} className="flex items-center justify-between p-3 rounded-xl bg-[#faf8f4] border border-[#f0ece5]">
                  <span className="text-sm font-medium text-[#171412]">{method}</span>
                  <Toggle
                    checked={form.paymentMethods[method]}
                    onChange={(val) =>
                      setForm({ ...form, paymentMethods: { ...form.paymentMethods, [method]: val } })
                    }
                  />
                </div>
              ))}
            </div>
            <Input label="UPI ID for QR / Online Display" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} />
          </Card>
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-[#171412]">Notification Channels</h3>
            <Input label="Sender Email" value={form.notificationEmailSender} onChange={(e) => setForm({ ...form, notificationEmailSender: e.target.value })} />
            <Input label="Daily Summary Time" type="time" value={form.dailySummaryTime} onChange={(e) => setForm({ ...form, dailySummaryTime: e.target.value })} />
            <Toggle checked={form.whatsappProviderEnabled} onChange={(val) => setForm({ ...form, whatsappProviderEnabled: val })} label="WhatsApp API Notifications (Simulated)" />
            <Toggle checked={form.smsProviderEnabled} onChange={(val) => setForm({ ...form, smsProviderEnabled: val })} label="SMS Gateway Notifications (Simulated)" />
          </Card>
        </div>
      )}

      {tab === "data" && (
        <Card className="p-6 space-y-4 max-w-2xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#fdf4e8] text-[#c88a38] flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#171412]">Mock Data Storage & Backup</h3>
              <p className="text-xs text-[#6f665d]">All CRUD changes persist locally in your browser via localStorage.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="secondary" onClick={exportBackupJSON}>
              <Download className="w-4 h-4" /> Export JSON Backup
            </Button>
            <Button variant="danger" onClick={() => setResetConfirm(true)}>
              <RotateCcw className="w-4 h-4" /> Reset All Demo Data
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        title="Reset Demo Data"
        message="This will clear all local changes and restore the original Softuition IT Solutions seed data."
        confirmLabel="Reset Everything"
        onConfirm={resetDemoData}
      />
    </div>
  );
}
