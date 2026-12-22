"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Bell, BellRing, CheckCheck, Trash2, Mail, MessageCircle, Inbox, Check } from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Button,
  Card,
  CircleAction,
  PillTabs,
  StatusBadge,
  Textarea,
  Toggle,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { formatDateTime } from "@/lib/utils";
import type { NotificationTemplate } from "@/types";

export default function NotificationsPage() {
  const {
    state,
    can,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
    updateNotificationTemplate,
    runExpiryNotifications,
    pushNotification,
    updateInquiryStatus,
    deleteInquiry,
  } = useSpa();

  const [tab, setTab] = useState<"all" | "Appointment" | "Membership" | "Admin" | "templates" | "inquiries">("all");
  const [editingTpl, setEditingTpl] = useState<NotificationTemplate | null>(null);

  if (!can("notifications", "view")) return <AccessDenied moduleName="Notifications" />;

  const list = useMemo(() => {
    if (tab === "all") return state.notifications;
    return state.notifications.filter((n) => n.category === tab);
  }, [state.notifications, tab]);

  const sendDailySummary = () => {
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = state.appointments.filter((a) => a.date === today).length;
    const pending = state.invoices.reduce((s, i) => s + i.dueAmount, 0);
    pushNotification({
      category: "Admin",
      title: "Daily Booking Summary Dispatched",
      message: `${todayCount} bookings scheduled today · ₹${pending.toLocaleString("en-IN")} pending dues. Delivered via In-System & Email.`,
      channels: ["in_system", "email"],
    });
    toast.success("Daily summary notification triggered!");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "all", label: "All Alerts", count: state.notifications.length },
            { value: "Appointment", label: "Appointment" },
            { value: "Membership", label: "Membership" },
            { value: "Admin", label: "Admin" },
            { value: "templates", label: "Rules & Templates" },
            { value: "inquiries", label: "Website Inquiries", count: state.inquiries.filter((i) => i.status === "New").length },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="gold"
            size="sm"
            onClick={() => {
              const count = runExpiryNotifications();
              toast.success(`Triggered ${count} membership expiry reminder(s)!`);
            }}
          >
            <BellRing className="w-3.5 h-3.5" /> Run Expiry Check
          </Button>
          <Button variant="secondary" size="sm" onClick={sendDailySummary}>
            Daily Summary
          </Button>
          <Button variant="secondary" size="sm" onClick={() => { markAllNotificationsRead(); toast.success("All marked read"); }}>
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </Button>
        </div>
      </div>

      {/* NOTIFICATION FEED */}
      {tab !== "templates" && tab !== "inquiries" && (
        <Card className="p-5 lg:p-6 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-bold text-[#171412]">Notification Log</h3>
            {list.length > 0 && (
              <button onClick={() => { clearNotifications(); toast.success("Cleared notifications"); }} className="text-xs font-semibold text-[#d4556b] hover:underline cursor-pointer">
                Clear All
              </button>
            )}
          </div>
          {list.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#9a9086]">No notifications in this category.</div>
          ) : (
            list.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-2xl border flex items-start justify-between gap-4 transition ${
                  n.read ? "bg-white border-[#ede9e2]" : "bg-[#fdf8f0] border-[#f0dfc2]"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#fdf2e4] text-[#c88a38] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#171412]">{n.title}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#f5f3ee] text-[#6f665d]">{n.category}</span>
                      {!n.read && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#d4556b] text-white">Unread</span>}
                    </div>
                    <p className="text-xs text-[#5a5149] mt-1">{n.message}</p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-[#9a9086]">
                      <span>{formatDateTime(n.createdAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        {n.channels.includes("in_system") && <span className="px-1.5 py-0.5 rounded bg-[#f5f3ee]">In-App</span>}
                        {n.channels.includes("email") && <span className="px-1.5 py-0.5 rounded bg-[#eaf3fe] text-[#3b82c6] inline-flex items-center gap-0.5"><Mail className="w-2.5 h-2.5" /> Email</span>}
                        {n.channels.includes("sms_whatsapp") && <span className="px-1.5 py-0.5 rounded bg-[#ebf6ee] text-[#2e8b57] inline-flex items-center gap-0.5"><MessageCircle className="w-2.5 h-2.5" /> WhatsApp/SMS</span>}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  {!n.read && (
                    <CircleAction tone="green" title="Mark Read" onClick={() => markNotificationRead(n.id)}>
                      <Check className="w-3.5 h-3.5" />
                    </CircleAction>
                  )}
                  <CircleAction tone="rose" title="Delete" onClick={() => deleteNotification(n.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </CircleAction>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {/* RULES & TEMPLATES */}
      {tab === "templates" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.notificationTemplates.map((tpl) => (
            <Card key={tpl.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28]">
                    {tpl.category} · {tpl.timingLabel}
                  </span>
                  <h4 className="text-sm font-bold text-[#171412] mt-1.5">{tpl.name}</h4>
                </div>
                <Toggle
                  checked={tpl.enabled}
                  onChange={(val) => {
                    updateNotificationTemplate(tpl.id, { enabled: val });
                    toast.success(`${tpl.name} ${val ? "enabled" : "paused"}`);
                  }}
                />
              </div>
              {editingTpl?.id === tpl.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={editingTpl.body}
                    onChange={(e) => setEditingTpl({ ...editingTpl, body: e.target.value })}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setEditingTpl(null)}>Cancel</Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        updateNotificationTemplate(tpl.id, { body: editingTpl.body });
                        setEditingTpl(null);
                        toast.success("Template updated!");
                      }}
                    >
                      Save Template
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#faf8f4] border border-[#f0ece5] text-xs text-[#5a5149]">
                  {tpl.body}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#f0ece5]">
                <div className="flex flex-wrap gap-3 text-xs">
                  {(["in_system", "email", "sms_whatsapp"] as const).map((ch) => (
                    <label key={ch} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpl.channels[ch]}
                        onChange={(e) =>
                          updateNotificationTemplate(tpl.id, {
                            channels: { ...tpl.channels, [ch]: e.target.checked },
                          })
                        }
                      />
                      {ch === "in_system" ? "In-App" : ch === "email" ? "Email" : "SMS/WhatsApp"}
                    </label>
                  ))}
                </div>
                {editingTpl?.id !== tpl.id && (
                  <button onClick={() => setEditingTpl(tpl)} className="text-xs font-semibold text-[#c88a38] hover:underline cursor-pointer">
                    Edit Message
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* WEBSITE INQUIRIES */}
      {tab === "inquiries" && (
        <Card className="p-5 lg:p-6 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Inbox className="w-5 h-5 text-[#c88a38]" />
            <h3 className="text-base font-bold text-[#171412]">Contact Us Inquiries from Public Website</h3>
          </div>
          {state.inquiries.length === 0 ? (
            <p className="text-xs text-[#9a9086] text-center py-8">No website inquiries yet.</p>
          ) : (
            state.inquiries.map((inq) => (
              <div key={inq.id} className="p-4 rounded-2xl border border-[#ede9e2] flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#171412]">{inq.subject}</span>
                    <StatusBadge status={inq.status} />
                  </div>
                  <div className="text-xs text-[#6f665d]">{inq.name} · {inq.phone} · {inq.email}</div>
                  <p className="text-xs text-[#5a5149] pt-1">{inq.message}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={inq.status}
                    onChange={(e) => updateInquiryStatus(inq.id, e.target.value as typeof inq.status)}
                    className="bg-white border border-[#e6e0d6] rounded-full px-3 py-1 text-xs font-semibold"
                  >
                    <option value="New">New</option>
                    <option value="Replied">Replied</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                  <CircleAction tone="rose" title="Delete" onClick={() => deleteInquiry(inq.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </CircleAction>
                </div>
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
