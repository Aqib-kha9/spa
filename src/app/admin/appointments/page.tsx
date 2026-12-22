"use client";

import React, { useMemo, useState } from "react";
import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { toast } from "sonner";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  CalendarClock,
  Ban,
} from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Avatar,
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
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { AppointmentModal } from "@/components/appointments/AppointmentModal";
import {
  computeEndTime,
  formatCurrency,
  formatDate,
  formatTime12h,
  generateTimeSlots,
  isStaffOnLeave,
  timeToMinutes,
  todayISO,
} from "@/lib/utils";
import type { Appointment, AppointmentStatus } from "@/types";

const STATUS_OPTIONS: AppointmentStatus[] = [
  "Pending",
  "Confirmed",
  "Checked-In",
  "In Progress",
  "Completed",
  "Cancelled",
  "No-Show",
];

export default function AppointmentsPage() {
  const {
    state,
    activeUser,
    activeRole,
    can,
    updateAppointment,
    updateAppointmentStatus,
    deleteAppointment,
  } = useSpa();

  const isTherapist = activeRole?.slug === "therapist" && activeUser?.staffId;
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [calGranularity, setCalGranularity] = useState<"day" | "week" | "month">("day");
  const [focusDate, setFocusDate] = useState(todayISO());
  const [staffFilter, setStaffFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [prefill, setPrefill] = useState<{ date?: string; startTime?: string; staffId?: string } | undefined>();

  // Reschedule modal
  const [reschedApt, setReschedApt] = useState<Appointment | null>(null);
  const [rsDate, setRsDate] = useState("");
  const [rsTime, setRsTime] = useState("");
  const [rsStaff, setRsStaff] = useState("");

  // Cancel modal
  const [cancelApt, setCancelApt] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [createRefundOnCancel, setCreateRefundOnCancel] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);

  if (!can("appointments", "view")) return <AccessDenied moduleName="Appointment Management" />;

  const sym = state.settings.currencySymbol;
  const therapists = useMemo(() => {
    const base = state.staff.filter((s) => s.designation !== "Receptionist" && s.status !== "Inactive");
    if (isTherapist) return base.filter((s) => s.id === activeUser.staffId);
    if (staffFilter !== "all") return base.filter((s) => s.id === staffFilter);
    return base;
  }, [state.staff, staffFilter, isTherapist, activeUser?.staffId]);

  const timeSlots = useMemo(() => generateTimeSlots("09:00", "20:00", 60), []);
  const allHalfSlots = useMemo(() => generateTimeSlots("09:00", "20:30", 30), []);

  const scopedAppointments = useMemo(() => {
    return state.appointments.filter((a) => {
      if (isTherapist && a.staffId !== activeUser.staffId) return false;
      if (staffFilter !== "all" && a.staffId !== staffFilter) return false;
      if (sourceFilter !== "all" && a.source !== sourceFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const cust = state.customers.find((c) => c.id === a.customerId);
        const match =
          a.reference.toLowerCase().includes(q) ||
          (cust?.name.toLowerCase().includes(q) ?? false) ||
          (cust?.mobile.includes(q) ?? false);
        if (!match) return false;
      }
      return true;
    });
  }, [state.appointments, state.customers, isTherapist, activeUser?.staffId, staffFilter, sourceFilter, statusFilter, search]);

  const navigateDate = (dir: -1 | 1) => {
    const d = parseISO(focusDate);
    if (calGranularity === "day") setFocusDate(format(addDays(d, dir), "yyyy-MM-dd"));
    if (calGranularity === "week") setFocusDate(format(addDays(d, dir * 7), "yyyy-MM-dd"));
    if (calGranularity === "month") setFocusDate(format(addDays(d, dir * 30), "yyyy-MM-dd"));
  };

  const weekDays = useMemo(() => {
    const start = startOfWeek(parseISO(focusDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end: addDays(start, 6) });
  }, [focusDate]);

  const monthDays = useMemo(() => {
    const d = parseISO(focusDate);
    const start = startOfWeek(startOfMonth(d), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(d), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [focusDate]);

  const openReschedule = (apt: Appointment) => {
    setReschedApt(apt);
    setRsDate(apt.date);
    setRsTime(apt.startTime);
    setRsStaff(apt.staffId);
  };

  const handleReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedApt) return;
    const endTime = computeEndTime(rsTime, reschedApt.duration);
    const res = updateAppointment(reschedApt.id, { date: rsDate, startTime: rsTime, endTime, staffId: rsStaff });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Rescheduled ${reschedApt.reference} & sent notification!`);
    setReschedApt(null);
  };

  const handleCancel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelApt) return;
    updateAppointmentStatus(cancelApt.id, "Cancelled", cancelReason, createRefundOnCancel);
    toast.success(`Cancelled ${cancelApt.reference}`);
    setCancelApt(null);
    setCancelReason("");
    setCreateRefundOnCancel(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={viewMode}
          onChange={setViewMode}
          tabs={[
            { value: "calendar", label: "Calendar View" },
            { value: "list", label: "All Bookings List", count: scopedAppointments.length },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2.5">
          {!isTherapist && (
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="bg-white border border-[#e8e2d8] rounded-full px-4 py-2 text-xs font-medium text-[#5a5149]"
            >
              <option value="all">All Therapists</option>
              {state.staff.filter((s) => s.designation !== "Receptionist").map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
          {can("appointments", "create") && (
            <Button
              onClick={() => {
                setEditing(null);
                setPrefill({ date: focusDate, startTime: "11:00" });
                setModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" /> New Booking
            </Button>
          )}
        </div>
      </div>

      {/* CALENDAR VIEW */}
      {viewMode === "calendar" && (
        <Card className="p-5 lg:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateDate(-1)}
                className="w-9 h-9 rounded-full border border-[#e6e0d6] hover:bg-[#f5f3ee] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-[160px] text-center font-bold text-sm text-[#171412]">
                {calGranularity === "day" && format(parseISO(focusDate), "EEEE, dd MMM yyyy")}
                {calGranularity === "week" &&
                  `${format(weekDays[0], "dd MMM")} – ${format(weekDays[6], "dd MMM yyyy")}`}
                {calGranularity === "month" && format(parseISO(focusDate), "MMMM yyyy")}
              </div>
              <button
                onClick={() => navigateDate(1)}
                className="w-9 h-9 rounded-full border border-[#e6e0d6] hover:bg-[#f5f3ee] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <Button variant="secondary" size="sm" onClick={() => setFocusDate(todayISO())}>
                Today
              </Button>
            </div>
            <PillTabs
              active={calGranularity}
              onChange={setCalGranularity}
              tabs={[
                { value: "day", label: "Daily (Staff)" },
                { value: "week", label: "Weekly" },
                { value: "month", label: "Monthly" },
              ]}
            />
          </div>

          {/* DAILY STAFF-WISE RESOURCE TIMELINE */}
          {calGranularity === "day" && (
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div
                  className="grid border-b border-[#ede9e2] pb-3 mb-2 gap-2"
                  style={{ gridTemplateColumns: `80px repeat(${therapists.length}, minmax(160px, 1fr))` }}
                >
                  <div className="text-[11px] font-bold uppercase text-[#9a9086] flex items-center">Time</div>
                  {therapists.map((st) => {
                    const leave = isStaffOnLeave(st.id, focusDate, state.leaves);
                    return (
                      <div key={st.id} className="flex items-center gap-2 px-2">
                        <Avatar src={st.avatar} name={st.name} size="sm" online={!leave} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#171412] truncate">{st.name}</div>
                          <div className="text-[10px] text-[#9a9086] truncate">
                            {leave ? `On ${leave.type} Leave` : st.designation}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  {timeSlots.map((slot) => {
                    const slotStart = timeToMinutes(slot);
                    const slotEnd = slotStart + 60;
                    return (
                      <div
                        key={slot}
                        className="grid gap-2 items-stretch"
                        style={{ gridTemplateColumns: `80px repeat(${therapists.length}, minmax(160px, 1fr))` }}
                      >
                        <div className="text-xs font-semibold text-[#9a9086] pt-2">{formatTime12h(slot)}</div>
                        {therapists.map((st) => {
                          const leave = isStaffOnLeave(st.id, focusDate, state.leaves);
                          const apt = scopedAppointments.find(
                            (a) =>
                              a.staffId === st.id &&
                              a.date === focusDate &&
                              a.status !== "Cancelled" &&
                              timeToMinutes(a.startTime) < slotEnd &&
                              timeToMinutes(a.endTime) > slotStart
                          );
                          const isStartCell = apt && timeToMinutes(apt.startTime) >= slotStart && timeToMinutes(apt.startTime) < slotEnd;

                          if (leave) {
                            return (
                              <div
                                key={st.id}
                                className="min-h-[60px] rounded-xl bg-[#fdecee]/60 border border-dashed border-[#f2cbd2] flex items-center justify-center text-[11px] font-medium text-[#d4556b]"
                              >
                                Leave
                              </div>
                            );
                          }

                          if (apt) {
                            const cust = state.customers.find((c) => c.id === apt.customerId);
                            const srvName = state.services.find((s) => s.id === apt.serviceIds[0])?.name ?? "Package";
                            return (
                              <button
                                key={st.id}
                                onClick={() => {
                                  setEditing(apt);
                                  setModalOpen(true);
                                }}
                                className={`min-h-[60px] rounded-xl p-2.5 text-left border transition cursor-pointer ${
                                  apt.status === "Completed"
                                    ? "bg-[#eaf3fe] border-[#c4ddfb]"
                                    : apt.status === "In Progress"
                                    ? "bg-[#fdf4e8] border-[#eccb96]"
                                    : apt.status === "Pending"
                                    ? "bg-[#f2eefc] border-[#d6c9f2]"
                                    : "bg-[#ebf6ee] border-[#c4e6ce]"
                                }`}
                              >
                                {isStartCell ? (
                                  <>
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-xs font-bold text-[#171412] truncate">
                                        {cust?.name ?? "Guest"}
                                      </span>
                                      <span className="text-[9.5px] uppercase font-bold text-[#6f665d]">
                                        {apt.source}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#5a5149] truncate">{srvName}</div>
                                    <div className="text-[10px] text-[#6f665d] mt-0.5">
                                      {formatTime12h(apt.startTime)} – {formatTime12h(apt.endTime)} · {apt.status}
                                    </div>
                                  </>
                                ) : (
                                  <div className="text-[11px] text-[#6f665d] italic">↳ continues ({cust?.name})</div>
                                )}
                              </button>
                            );
                          }

                          return (
                            <button
                              key={st.id}
                              disabled={!can("appointments", "create")}
                              onClick={() => {
                                setEditing(null);
                                setPrefill({ date: focusDate, startTime: slot, staffId: st.id });
                                setModalOpen(true);
                              }}
                              className="min-h-[60px] rounded-xl border border-dashed border-[#ebe5dc] hover:border-[#c88a38] hover:bg-[#fdf9f3] flex items-center justify-center text-[11px] text-[#b4a99d] hover:text-[#c88a38] transition cursor-pointer disabled:cursor-default"
                            >
                              + Free Slot
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* WEEKLY VIEW */}
          {calGranularity === "week" && (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {weekDays.map((day) => {
                const iso = format(day, "yyyy-MM-dd");
                const dayApts = scopedAppointments.filter((a) => a.date === iso && a.status !== "Cancelled");
                const isToday = iso === todayISO();
                return (
                  <div
                    key={iso}
                    className={`rounded-2xl border p-3 min-h-[200px] flex flex-col gap-2 ${
                      isToday ? "bg-[#fdf9f3] border-[#e7cfa8]" : "bg-[#faf8f4]/60 border-[#ede9e2]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-[#9a9086]">{format(day, "EEE")}</div>
                        <div className={`text-sm font-bold ${isToday ? "text-[#c88a38]" : "text-[#171412]"}`}>
                          {format(day, "dd MMM")}
                        </div>
                      </div>
                      {can("appointments", "create") && (
                        <button
                          onClick={() => {
                            setEditing(null);
                            setPrefill({ date: iso, startTime: "11:00" });
                            setModalOpen(true);
                          }}
                          className="w-6 h-6 rounded-full bg-white border border-[#e6e0d6] flex items-center justify-center text-xs hover:bg-[#16110d] hover:text-white cursor-pointer"
                        >
                          +
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5 flex-1">
                      {dayApts.map((a) => {
                        const cust = state.customers.find((c) => c.id === a.customerId);
                        return (
                          <button
                            key={a.id}
                            onClick={() => {
                              setEditing(a);
                              setModalOpen(true);
                            }}
                            className="w-full text-left p-2 rounded-xl bg-white border border-[#ede9e2] hover:border-[#c88a38] transition cursor-pointer"
                          >
                            <div className="text-[11px] font-bold text-[#171412] truncate">{cust?.name}</div>
                            <div className="text-[10px] text-[#6f665d]">{formatTime12h(a.startTime)} · {a.status}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* MONTHLY VIEW */}
          {calGranularity === "month" && (
            <div className="space-y-2">
              <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold text-[#9a9086]">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {monthDays.map((day) => {
                  const iso = format(day, "yyyy-MM-dd");
                  const inMonth = iso.slice(0, 7) === focusDate.slice(0, 7);
                  const count = scopedAppointments.filter((a) => a.date === iso && a.status !== "Cancelled").length;
                  const isToday = iso === todayISO();
                  return (
                    <button
                      key={iso}
                      onClick={() => {
                        setFocusDate(iso);
                        setCalGranularity("day");
                      }}
                      className={`min-h-[76px] rounded-xl border p-2 text-left transition cursor-pointer flex flex-col justify-between ${
                        isToday
                          ? "bg-[#fdf4e8] border-[#c88a38]"
                          : inMonth
                          ? "bg-white border-[#ede9e2] hover:border-[#c88a38]"
                          : "bg-[#faf9f6] border-[#f2eee7] opacity-50"
                      }`}
                    >
                      <span className="text-xs font-bold text-[#171412]">{format(day, "d")}</span>
                      {count > 0 && (
                        <span className="self-start px-2 py-0.5 rounded-full bg-[#16110d] text-white text-[10px] font-semibold">
                          {count} booking{count > 1 ? "s" : ""}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* LIST VIEW */}
      {viewMode === "list" && (
        <Card className="p-5 lg:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchField value={search} onChange={setSearch} placeholder="Search ref, customer, phone..." className="w-64" />
            <div className="flex flex-wrap gap-2">
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-3.5 py-2 text-xs font-medium"
              >
                <option value="all">All Sources</option>
                <option value="online">Online Portal</option>
                <option value="counter">Counter</option>
                <option value="walk-in">Walk-In</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-3.5 py-2 text-xs font-medium"
              >
                <option value="all">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  <th className="py-3.5 px-4 rounded-l-xl">Ref & Source</th>
                  <th className="py-3.5 px-4">Date & Slot</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Services</th>
                  <th className="py-3.5 px-4">Staff</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
                {scopedAppointments.map((apt) => {
                  const cust = state.customers.find((c) => c.id === apt.customerId);
                  const stf = state.staff.find((s) => s.id === apt.staffId);
                  const srvs = apt.packageId
                    ? state.packages.find((p) => p.id === apt.packageId)?.name
                    : apt.serviceIds.map((id) => state.services.find((s) => s.id === id)?.name).join(", ");
                  return (
                    <tr key={apt.id} className="hover:bg-[#faf8f4]">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#171412]">{apt.reference}</div>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28]">
                          {apt.source}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                        <div className="font-semibold text-[#171412]">{formatDate(apt.date)}</div>
                        <div className="text-[#6f665d]">{formatTime12h(apt.startTime)} – {formatTime12h(apt.endTime)}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium">{cust?.name ?? "Guest"}</td>
                      <td className="py-3.5 px-4 text-xs text-[#5a5149] max-w-[180px] truncate">{srvs}</td>
                      <td className="py-3.5 px-4 text-xs">{stf?.name}</td>
                      <td className="py-3.5 px-4 font-semibold">
                        {apt.membershipId ? (
                          <span className="text-[11px] text-[#2e8b57]">Membership</span>
                        ) : (
                          formatCurrency(apt.totalAmount, sym)
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {can("appointments", "edit") ? (
                          <select
                            value={apt.status}
                            onChange={(e) => {
                              const next = e.target.value as AppointmentStatus;
                              if (next === "Cancelled") {
                                setCancelApt(apt);
                              } else {
                                updateAppointmentStatus(apt.id, next);
                                toast.success(`${apt.reference} marked ${next}`);
                              }
                            }}
                            className="bg-white border border-[#e6e0d6] rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge status={apt.status} />
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {can("appointments", "edit") && apt.status !== "Cancelled" && (
                            <>
                              <CircleAction tone="amber" title="Reschedule" onClick={() => openReschedule(apt)}>
                                <CalendarClock className="w-3.5 h-3.5" />
                              </CircleAction>
                              <CircleAction
                                tone="green"
                                title="Edit Booking"
                                onClick={() => {
                                  setEditing(apt);
                                  setModalOpen(true);
                                }}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </CircleAction>
                              <CircleAction tone="rose" title="Cancel Booking" onClick={() => setCancelApt(apt)}>
                                <Ban className="w-3.5 h-3.5" />
                              </CircleAction>
                            </>
                          )}
                          {can("appointments", "delete") && (
                            <CircleAction tone="rose" title="Delete" onClick={() => setDeleteId(apt.id)}>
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

      <AppointmentModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setPrefill(undefined);
        }}
        editing={editing}
        prefill={prefill}
      />

      {/* Reschedule Modal */}
      <Modal open={Boolean(reschedApt)} onClose={() => setReschedApt(null)} title={`Reschedule · ${reschedApt?.reference}`} maxWidth="max-w-md">
        <form onSubmit={handleReschedule} className="space-y-4">
          <Input label="New Date" type="date" value={rsDate} onChange={(e) => setRsDate(e.target.value)} required />
          <Select label="New Start Time" value={rsTime} onChange={(e) => setRsTime(e.target.value)}>
            {allHalfSlots.map((s) => (
              <option key={s} value={s}>{formatTime12h(s)}</option>
            ))}
          </Select>
          <Select label="Therapist" value={rsStaff} onChange={(e) => setRsStaff(e.target.value)}>
            {state.staff.filter((s) => s.designation !== "Receptionist").map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setReschedApt(null)}>Close</Button>
            <Button type="submit">Confirm Reschedule</Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal open={Boolean(cancelApt)} onClose={() => setCancelApt(null)} title={`Cancel · ${cancelApt?.reference}`} maxWidth="max-w-md">
        <form onSubmit={handleCancel} className="space-y-4">
          <Input label="Cancellation Reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Guest requested cancellation..." required />
          <label className="flex items-center gap-2 text-xs text-[#5a5149] cursor-pointer">
            <input type="checkbox" checked={createRefundOnCancel} onChange={(e) => setCreateRefundOnCancel(e.target.checked)} />
            Create pending refund record (if advance was paid)
          </label>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setCancelApt(null)}>Keep Booking</Button>
            <Button type="submit" variant="danger">Cancel Appointment</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete Appointment"
        message="This will permanently remove the appointment record."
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
