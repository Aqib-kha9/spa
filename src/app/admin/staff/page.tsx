"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  CalendarOff,
  Check,
  X,
  Clock,
  Phone,
  Mail,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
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
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { formatCurrency, formatDate, formatDateTime, formatTime12h, todayISO } from "@/lib/utils";
import type { StaffLeave, StaffMember, StaffRoleTitle, WorkingHoursDay } from "@/types";

const DAYS: WorkingHoursDay["day"][] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function StaffPage() {
  const { state, can, addStaff, updateStaff, deleteStaff, addLeave, updateLeave, deleteLeave } = useSpa();

  const [tab, setTab] = useState<"directory" | "schedules" | "performance" | "activity">("directory");
  const [selectedStaffId, setSelectedStaffId] = useState<string>(state.staff[0]?.id ?? "");

  // Staff modal
  const [staffModal, setStaffModal] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [name, setName] = useState("");
  const [designation, setDesignation] = useState<StaffRoleTitle>("Therapist");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [commissionRate, setCommissionRate] = useState(15);
  const [status, setStatus] = useState<StaffMember["status"]>("Active");
  const [bio, setBio] = useState("");
  const [assignedServiceIds, setAssignedServiceIds] = useState<string[]>([]);
  const [workingHours, setWorkingHours] = useState<WorkingHoursDay[]>([]);

  // Leave modal
  const [leaveModal, setLeaveModal] = useState(false);
  const [lvStaff, setLvStaff] = useState(state.staff[0]?.id ?? "");
  const [lvStart, setLvStart] = useState(todayISO());
  const [lvEnd, setLvEnd] = useState(todayISO());
  const [lvType, setLvType] = useState<StaffLeave["type"]>("Casual");
  const [lvReason, setLvReason] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<{ type: "staff" | "leave"; id: string; label: string } | null>(null);

  if (!can("staff", "view")) return <AccessDenied moduleName="Staff & Therapist Management" />;

  const sym = state.settings.currencySymbol;

  const performanceData = useMemo(() => {
    return state.staff
      .filter((s) => s.designation !== "Receptionist")
      .map((s) => {
        const apts = state.appointments.filter((a) => a.staffId === s.id);
        const completed = apts.filter((a) => a.status === "Completed").length;
        const cancelled = apts.filter((a) => a.status === "Cancelled").length;
        const revenue = apts.filter((a) => a.status !== "Cancelled").reduce((sum, a) => sum + a.totalAmount, 0);
        const commission = Math.round((revenue * s.commissionRate) / 100);
        return { id: s.id, name: s.name.split(" ")[0], fullName: s.name, designation: s.designation, total: apts.length, completed, cancelled, revenue, commission, rating: s.rating };
      });
  }, [state.staff, state.appointments]);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setDesignation("Therapist");
    setMobile("");
    setEmail("");
    setSpecialization("");
    setCommissionRate(15);
    setStatus("Active");
    setBio("");
    setAssignedServiceIds([]);
    setWorkingHours(DAYS.map((day) => ({ day, isOff: day === "Tue", start: "09:30", end: "20:00" })));
    setStaffModal(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditing(s);
    setName(s.name);
    setDesignation(s.designation);
    setMobile(s.mobile);
    setEmail(s.email);
    setSpecialization(s.specialization);
    setCommissionRate(s.commissionRate);
    setStatus(s.status);
    setBio(s.bio);
    setAssignedServiceIds(s.assignedServiceIds);
    setWorkingHours(s.workingHours);
    setStaffModal(true);
  };

  const saveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      designation,
      mobile: mobile.trim(),
      email: email.trim(),
      avatar: editing?.avatar ?? "",
      specialization: specialization.trim(),
      assignedServiceIds,
      workingHours,
      status,
      joinDate: editing?.joinDate ?? todayISO(),
      commissionRate: Number(commissionRate),
      rating: editing?.rating ?? 4.8,
      bio: bio.trim(),
    };
    if (editing) {
      updateStaff(editing.id, payload);
      toast.success(`Updated ${payload.name}`);
    } else {
      addStaff(payload);
      toast.success(`Added ${payload.name}`);
    }
    setStaffModal(false);
  };

  const saveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    addLeave({ staffId: lvStaff, startDate: lvStart, endDate: lvEnd, type: lvType, reason: lvReason.trim(), status: "Approved" });
    toast.success("Leave schedule saved — booking conflict checks updated!");
    setLeaveModal(false);
  };

  const selectedStaff = state.staff.find((s) => s.id === selectedStaffId) ?? state.staff[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "directory", label: "Staff Directory", count: state.staff.length },
            { value: "schedules", label: "Schedules & Leaves", count: state.leaves.length },
            { value: "performance", label: "Performance Report" },
            { value: "activity", label: "Activity Logs", count: state.activityLogs.length },
          ]}
        />
        <div className="flex gap-2.5">
          {can("staff", "create") && (
            <>
              <Button variant="secondary" onClick={() => setLeaveModal(true)}>
                <CalendarOff className="w-4 h-4" /> Record Leave
              </Button>
              <Button onClick={openAdd}>
                <Plus className="w-4 h-4" /> Add Staff
              </Button>
            </>
          )}
        </div>
      </div>

      {/* DIRECTORY */}
      {tab === "directory" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {state.staff.map((st) => {
            const offDays = st.workingHours.filter((w) => w.isOff).map((w) => w.day).join(", ") || "None";
            const aptCount = state.appointments.filter((a) => a.staffId === st.id && a.date === todayISO()).length;
            return (
              <Card key={st.id} className="p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <Avatar src={st.avatar} name={st.name} size="lg" online={st.status === "Active"} />
                      <div>
                        <h3 className="text-base font-bold text-[#171412]">{st.name}</h3>
                        <p className="text-xs font-medium text-[#c88a38]">{st.designation}</p>
                        <div className="flex items-center gap-1 text-[11px] text-[#6f665d] mt-0.5">
                          <Star className="w-3 h-3 fill-[#c88a38] text-[#c88a38]" /> {st.rating.toFixed(1)} · Joined {formatDate(st.joinDate, "MMM yyyy")}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={st.status} />
                  </div>
                  <p className="text-xs text-[#6f665d] mt-3">{st.specialization}</p>
                  <div className="mt-3 space-y-1 text-xs text-[#5a5149]">
                    <div className="flex items-center gap-2"><Phone className="w-3 h-3 text-[#9a9086]" /> {st.mobile}</div>
                    <div className="flex items-center gap-2"><Mail className="w-3 h-3 text-[#9a9086]" /> {st.email}</div>
                    <div className="flex items-center gap-2"><Clock className="w-3 h-3 text-[#9a9086]" /> Weekly off: {offDays}</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {st.assignedServiceIds.slice(0, 3).map((sid) => {
                      const srv = state.services.find((s) => s.id === sid);
                      return srv ? (
                        <span key={sid} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#f5f3ee] text-[#5a5149]">
                          {srv.name}
                        </span>
                      ) : null;
                    })}
                    {st.assignedServiceIds.length > 3 && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#fdf4e8] text-[#b87a28]">
                        +{st.assignedServiceIds.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
                <div className="pt-3 border-t border-[#f0ece5] flex items-center justify-between">
                  <span className="text-xs text-[#6f665d]">
                    <b className="text-[#171412]">{aptCount}</b> booking(s) today · {st.commissionRate}% comm.
                  </span>
                  <div className="flex gap-1.5">
                    {can("staff", "edit") && (
                      <CircleAction tone="green" title="Edit Staff" onClick={() => openEdit(st)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </CircleAction>
                    )}
                    {can("staff", "delete") && (
                      <CircleAction tone="rose" title="Delete Staff" onClick={() => setDeleteTarget({ type: "staff", id: st.id, label: st.name })}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </CircleAction>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* SCHEDULES & LEAVES */}
      {tab === "schedules" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card className="p-5 lg:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#171412]">Weekly Shift Schedule</h3>
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="bg-[#faf9f6] border border-[#e6e0d6] rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                {state.staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            {selectedStaff && (
              <div className="space-y-2">
                {selectedStaff.workingHours.map((wh) => (
                  <div key={wh.day} className="flex items-center justify-between p-3 rounded-xl bg-[#faf8f4] border border-[#f0ece5] text-xs">
                    <span className="font-bold text-[#171412] w-12">{wh.day}</span>
                    {wh.isOff ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#fdecee] text-[#d4556b] font-semibold">Weekly Off</span>
                    ) : (
                      <span className="font-medium text-[#2e8b57]">{formatTime12h(wh.start)} – {formatTime12h(wh.end)}</span>
                    )}
                  </div>
                ))}
                <div className="pt-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6f665d] mb-2">
                    Upcoming Assigned Bookings
                  </h4>
                  {state.appointments.filter((a) => a.staffId === selectedStaff.id && a.date >= todayISO()).length === 0 ? (
                    <p className="text-xs text-[#9a9086]">No upcoming bookings assigned.</p>
                  ) : (
                    state.appointments
                      .filter((a) => a.staffId === selectedStaff.id && a.date >= todayISO())
                      .map((a) => (
                        <div key={a.id} className="flex items-center justify-between py-2 border-b border-[#f5f2ec] text-xs">
                          <span>{formatDate(a.date, "dd MMM")} · {formatTime12h(a.startTime)}</span>
                          <StatusBadge status={a.status} />
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5 lg:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#171412]">Leave Records</h3>
              {can("staff", "create") && (
                <Button size="sm" onClick={() => setLeaveModal(true)}>
                  <Plus className="w-3.5 h-3.5" /> Add Leave
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {state.leaves.length === 0 ? (
                <p className="text-xs text-[#9a9086] text-center py-6">No leaves recorded.</p>
              ) : (
                state.leaves.map((lv) => {
                  const st = state.staff.find((s) => s.id === lv.staffId);
                  return (
                    <div key={lv.id} className="p-3.5 rounded-2xl border border-[#ede9e2] flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#171412] flex items-center gap-2">
                          {st?.name ?? "Staff"}
                          <span className="px-2 py-0.5 rounded-full bg-[#f5f3ee] text-[#6f665d] text-[10px]">{lv.type}</span>
                        </div>
                        <div className="text-[11px] text-[#6f665d] mt-0.5">
                          {formatDate(lv.startDate)} – {formatDate(lv.endDate)}
                        </div>
                        <p className="text-xs text-[#5a5149] mt-1">{lv.reason}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <StatusBadge status={lv.status} />
                        {can("staff", "edit") && (
                          <div className="flex gap-1">
                            {lv.status === "Pending" && (
                              <>
                                <CircleAction tone="green" title="Approve" onClick={() => updateLeave(lv.id, { status: "Approved" })}>
                                  <Check className="w-3 h-3" />
                                </CircleAction>
                                <CircleAction tone="rose" title="Reject" onClick={() => updateLeave(lv.id, { status: "Rejected" })}>
                                  <X className="w-3 h-3" />
                                </CircleAction>
                              </>
                            )}
                            <CircleAction tone="rose" title="Delete" onClick={() => setDeleteTarget({ type: "leave", id: lv.id, label: "leave record" })}>
                              <Trash2 className="w-3 h-3" />
                            </CircleAction>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* PERFORMANCE */}
      {tab === "performance" && (
        <div className="space-y-5">
          <Card className="p-6">
            <h3 className="text-base font-bold text-[#171412] mb-4">Revenue Generated by Therapist</h3>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ece5" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#6f665d" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#9a9086" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#16110d", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue (₹)" fill="#c88a38" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-6 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="bg-[#f5f3ee] text-[#6f665d] text-xs font-semibold">
                  <th className="py-3 px-4 rounded-l-xl">Therapist</th>
                  <th className="py-3 px-4">Bookings</th>
                  <th className="py-3 px-4">Completed</th>
                  <th className="py-3 px-4">Cancelled</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Revenue</th>
                  <th className="py-3 px-4 rounded-r-xl">Est. Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5f2ec] text-[13px]">
                {performanceData.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-4 font-semibold">{p.fullName}<div className="text-[11px] font-normal text-[#9a9086]">{p.designation}</div></td>
                    <td className="py-3.5 px-4">{p.total}</td>
                    <td className="py-3.5 px-4 text-[#2e8b57] font-semibold">{p.completed}</td>
                    <td className="py-3.5 px-4 text-[#d4556b]">{p.cancelled}</td>
                    <td className="py-3.5 px-4">★ {p.rating}</td>
                    <td className="py-3.5 px-4 font-bold">{formatCurrency(p.revenue, sym)}</td>
                    <td className="py-3.5 px-4 text-[#c88a38] font-semibold">{formatCurrency(p.commission, sym)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* ACTIVITY LOGS */}
      {tab === "activity" && (
        <Card className="p-6 space-y-3">
          <h3 className="text-base font-bold text-[#171412]">Staff & System Activity Records</h3>
          {state.activityLogs.map((log) => (
            <div key={log.id} className="flex items-start justify-between gap-4 p-3.5 rounded-2xl bg-[#faf8f4] border border-[#f0ece5]">
              <div>
                <div className="text-xs font-bold text-[#171412]">
                  {log.actorName} <span className="font-normal text-[#9a9086]">({log.actorRole})</span> · {log.action}
                </div>
                <p className="text-xs text-[#6f665d] mt-0.5">{log.details}</p>
              </div>
              <span className="text-[11px] text-[#9a9086] whitespace-nowrap">{formatDateTime(log.timestamp)}</span>
            </div>
          ))}
        </Card>
      )}

      {/* Staff Add/Edit Modal */}
      <Modal open={staffModal} onClose={() => setStaffModal(false)} title={editing ? `Edit Staff · ${editing.name}` : "Add Staff Member"} maxWidth="max-w-3xl">
        <form onSubmit={saveStaff} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name *" value={name} onChange={(e) => setName(e.target.value)} required />
            <Select label="Designation" value={designation} onChange={(e) => setDesignation(e.target.value as StaffRoleTitle)}>
              {["Senior Therapist", "Therapist", "Receptionist", "Spa Manager", "Owner / Admin"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
            <Input label="Mobile *" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Specialization" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Commission (%)" type="number" min={0} max={100} value={commissionRate} onChange={(e) => setCommissionRate(Number(e.target.value))} />
              <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as StaffMember["status"])}>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </div>
          </div>
          <Textarea label="Bio / Notes" value={bio} onChange={(e) => setBio(e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-[#5a5149] mb-2">Assigned Services</label>
            <div className="flex flex-wrap gap-2">
              {state.services.map((s) => {
                const active = assignedServiceIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setAssignedServiceIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]))}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      active ? "bg-[#16110d] text-white border-[#16110d]" : "bg-white text-[#6f665d] border-[#e6e0d6]"
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5a5149] mb-2">Working Hours & Weekly Off Days</label>
            <div className="space-y-2">
              {workingHours.map((wh, idx) => (
                <div key={wh.day} className="flex flex-wrap items-center gap-3 p-2.5 rounded-xl bg-[#faf8f4] border border-[#f0ece5] text-xs">
                  <span className="font-bold w-10">{wh.day}</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wh.isOff}
                      onChange={(e) =>
                        setWorkingHours((prev) => prev.map((x, i) => (i === idx ? { ...x, isOff: e.target.checked } : x)))
                      }
                    />
                    Off Day
                  </label>
                  {!wh.isOff && (
                    <>
                      <input
                        type="time"
                        value={wh.start}
                        onChange={(e) =>
                          setWorkingHours((prev) => prev.map((x, i) => (i === idx ? { ...x, start: e.target.value } : x)))
                        }
                        className="bg-white border border-[#e6e0d6] rounded-lg px-2 py-1"
                      />
                      <span>to</span>
                      <input
                        type="time"
                        value={wh.end}
                        onChange={(e) =>
                          setWorkingHours((prev) => prev.map((x, i) => (i === idx ? { ...x, end: e.target.value } : x)))
                        }
                        className="bg-white border border-[#e6e0d6] rounded-lg px-2 py-1"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setStaffModal(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save Changes" : "Add Staff"}</Button>
          </div>
        </form>
      </Modal>

      {/* Leave Modal */}
      <Modal open={leaveModal} onClose={() => setLeaveModal(false)} title="Record Staff Leave" maxWidth="max-w-md">
        <form onSubmit={saveLeave} className="space-y-4">
          <Select label="Staff Member" value={lvStaff} onChange={(e) => setLvStaff(e.target.value)}>
            {state.staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" value={lvStart} onChange={(e) => setLvStart(e.target.value)} required />
            <Input label="End Date" type="date" value={lvEnd} onChange={(e) => setLvEnd(e.target.value)} required />
          </div>
          <Select label="Leave Type" value={lvType} onChange={(e) => setLvType(e.target.value as StaffLeave["type"])}>
            <option value="Casual">Casual</option>
            <option value="Sick">Sick</option>
            <option value="Vacation">Vacation</option>
            <option value="Emergency">Emergency</option>
          </Select>
          <Textarea label="Reason" value={lvReason} onChange={(e) => setLvReason(e.target.value)} required />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setLeaveModal(false)}>Cancel</Button>
            <Button type="submit">Approve & Save</Button>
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
          if (deleteTarget.type === "staff") deleteStaff(deleteTarget.id);
          if (deleteTarget.type === "leave") deleteLeave(deleteTarget.id);
          toast.success("Deleted successfully");
        }}
      />
    </div>
  );
}
