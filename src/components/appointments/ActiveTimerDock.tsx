"use client";

import React, { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Timer, Pause, Play, Plus, CheckCircle2, ChevronDown, ChevronUp, BellRing } from "lucide-react";
import { toast } from "sonner";
import { useSpa } from "@/context/SpaContext";
import { formatCountdown } from "@/lib/utils";
import { Button, Input, Modal } from "@/components/ui/Primitives";
import type { Appointment } from "@/types";

export function useTimerRemaining(apt: Appointment, nowMs: number) {
  const totalSec = apt.sessionTimerDurationSec ?? apt.duration * 60;
  if (apt.sessionTimerStatus === "paused") {
    const rem = apt.sessionTimerPausedRemainingSec ?? totalSec;
    return { remainingSec: rem, totalSec, pct: totalSec > 0 ? Math.min(100, Math.round(((totalSec - rem) / totalSec) * 100)) : 0 };
  }
  if ((apt.sessionTimerStatus === "running" || apt.sessionTimerStatus === "overdue") && apt.sessionTimerEndsAt) {
    const rem = Math.ceil((Date.parse(apt.sessionTimerEndsAt) - nowMs) / 1000);
    const pct = totalSec > 0 ? Math.min(100, Math.max(0, Math.round(((totalSec - rem) / totalSec) * 100))) : 100;
    return { remainingSec: rem, totalSec, pct };
  }
  return { remainingSec: totalSec, totalSec, pct: 0 };
}

export function ActiveTimerDock() {
  const pathname = usePathname();
  const { state, nowMs, pauseSessionTimer, resumeSessionTimer, extendSessionTimer, stopSessionTimer } = useSpa();
  const [minimized, setMinimized] = useState(false);

  const activeTimers = useMemo(
    () =>
      state.appointments.filter(
        (a) =>
          a.sessionTimerStatus === "running" ||
          a.sessionTimerStatus === "paused" ||
          a.sessionTimerStatus === "overdue"
      ),
    [state.appointments]
  );

  const overdueCount = activeTimers.filter((a) => a.sessionTimerStatus === "overdue").length;

  // Hide dock on /admin overview (which already displays the full Live Active Room Sessions panel) unless overdue
  if (activeTimers.length === 0) return null;
  if (pathname === "/admin" && overdueCount === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40 w-[330px] max-w-[calc(100vw-2rem)]">
      <div
        className={`rounded-3xl shadow-[0_12px_36px_rgba(22,17,13,0.12)] border overflow-hidden transition-colors ${
          overdueCount > 0
            ? "bg-[#fff8f9] border-[#f2c4cd] text-[#171412]"
            : "bg-white border-[#ede9e2] text-[#171412]"
        }`}
      >
        {/* Header bar */}
        <button
          onClick={() => setMinimized((m) => !m)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-[#faf8f4] transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                overdueCount > 0
                  ? "bg-[#fdecee] border-[#f2c4cd] text-[#d4556b] animate-pulse"
                  : "bg-[#fdf4e8] border-[#f2dfc0] text-[#c88a38]"
              }`}
            >
              {overdueCount > 0 ? <BellRing className="w-3.5 h-3.5" /> : <Timer className="w-3.5 h-3.5" />}
            </span>
            <div className="text-left min-w-0">
              <div className="text-xs font-bold leading-tight truncate text-[#171412]">
                {overdueCount > 0
                  ? `${overdueCount} Session Time Up!`
                  : `${activeTimers.length} Active Room Timer${activeTimers.length > 1 ? "s" : ""}`}
              </div>
              <div className="text-[10px] text-[#6f665d] leading-tight">
                Live countdown across admin panel
              </div>
            </div>
          </div>
          {minimized ? <ChevronUp className="w-4 h-4 text-[#6f665d]" /> : <ChevronDown className="w-4 h-4 text-[#6f665d]" />}
        </button>

        {/* Active list */}
        {!minimized && (
          <div className="px-3.5 pb-3.5 space-y-2.5 max-h-[300px] overflow-y-auto">
            {activeTimers.map((apt) => {
              const cust = state.customers.find((c) => c.id === apt.customerId);
              const stf = state.staff.find((s) => s.id === apt.staffId);
              const srv = state.services.find((s) => s.id === apt.serviceIds[0])?.name ?? "Session";
              const isOverdue = apt.sessionTimerStatus === "overdue";
              const isPaused = apt.sessionTimerStatus === "paused";
              const totalSec = apt.sessionTimerDurationSec ?? apt.duration * 60;
              const remSec = isPaused
                ? apt.sessionTimerPausedRemainingSec ?? totalSec
                : apt.sessionTimerEndsAt
                ? Math.ceil((Date.parse(apt.sessionTimerEndsAt) - nowMs) / 1000)
                : totalSec;
              const pct = totalSec > 0 ? Math.min(100, Math.max(0, Math.round(((totalSec - remSec) / totalSec) * 100))) : 100;

              return (
                <div
                  key={apt.id}
                  className={`rounded-2xl p-3 border ${
                    isOverdue ? "bg-[#fdecee] border-[#f2c4cd]" : "bg-[#faf8f4] border-[#ece6dc]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#171412] truncate">{cust?.name ?? "Client"}</div>
                      <div className="text-[10px] text-[#6f665d] truncate">
                        {apt.roomLabel ?? "Room"} · {stf?.name?.split(" ")[0] ?? "Staff"} · {srv}
                      </div>
                    </div>
                    <div
                      className={`px-2 py-0.5 rounded-full font-mono text-xs font-bold tabular-nums shrink-0 border ${
                        isOverdue
                          ? "bg-white border-[#f2c4cd] text-[#d4556b]"
                          : "bg-[#fdf4e8] border-[#f2dfc0] text-[#b87a28]"
                      }`}
                    >
                      {isOverdue ? "TIME UP" : formatCountdown(remSec)}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 rounded-full bg-[#e8e2d8] mt-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOverdue ? "bg-[#d4556b]" : "bg-[#c88a38]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-between gap-1.5 mt-2.5">
                    <div className="flex items-center gap-1">
                      {!isOverdue && (
                        <button
                          onClick={() => (isPaused ? resumeSessionTimer(apt.id) : pauseSessionTimer(apt.id))}
                          title={isPaused ? "Resume" : "Pause"}
                          className="w-7 h-7 rounded-full bg-white hover:bg-[#f2ede5] border border-[#e6e0d6] text-[#171412] flex items-center justify-center cursor-pointer transition"
                        >
                          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          extendSessionTimer(apt.id, 5 * 60);
                          toast.success(`Added +5 min for ${cust?.name ?? "client"}`);
                        }}
                        className="px-2.5 h-7 rounded-full bg-white hover:bg-[#f2ede5] border border-[#e6e0d6] text-[#171412] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        <Plus className="w-3 h-3" /> 5m
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        stopSessionTimer(apt.id, true);
                        toast.success(`Completed ${cust?.name ?? "client"}'s session!`);
                      }}
                      className="px-3 h-7 rounded-full bg-[#ebf6ee] hover:bg-[#d6eedd] border border-[#cbe6d3] text-[#256f45] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Complete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function StartTimerModal({
  appointment,
  onClose,
}: {
  appointment: Appointment | null;
  onClose: () => void;
}) {
  const { state, startSessionTimer } = useSpa();
  const [minutes, setMinutes] = useState(appointment?.duration ?? 60);
  const [roomLabel, setRoomLabel] = useState(appointment?.roomLabel ?? "Room 1");

  React.useEffect(() => {
    if (appointment) {
      setMinutes(appointment.duration || 60);
      setRoomLabel(appointment.roomLabel || "Room 1");
    }
  }, [appointment]);

  if (!appointment) return null;
  const cust = state.customers.find((c) => c.id === appointment.customerId);
  const srv = state.services.find((s) => s.id === appointment.serviceIds[0])?.name ?? "Spa Session";

  const launch = (sec: number) => {
    startSessionTimer(appointment.id, sec, roomLabel.trim() || "Room 1");
    toast.success(`Timer started for ${cust?.name ?? "Client"} (${roomLabel})!`);
    onClose();
  };

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      title={`Start Session Timer — ${cust?.name ?? "Client"}`}
      subtitle={`${srv} · Notification bell & chime trigger automatically when time ends.`}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <Input
          label="Room / Suite Label"
          value={roomLabel}
          onChange={(e) => setRoomLabel(e.target.value)}
          placeholder="Room 1, Suite A, Couple Room..."
        />

        <div>
          <label className="block text-xs font-semibold text-[#5a5149] mb-2">Quick Duration Presets</label>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "30 min", val: 30 },
              { label: "45 min", val: 45 },
              { label: "60 min", val: 60 },
              { label: "75 min", val: 75 },
              { label: "90 min", val: 90 },
            ].map((p) => (
              <button
                key={p.val}
                type="button"
                onClick={() => setMinutes(p.val)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition ${
                  minutes === p.val
                    ? "bg-[#16110d] text-white border-[#16110d]"
                    : "bg-white text-[#6f665d] border-[#e6e0d6] hover:bg-[#f5f3ee]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <Input
          label="Custom Duration (minutes)"
          type="number"
          min={1}
          max={300}
          value={minutes}
          onChange={(e) => setMinutes(Math.max(1, Number(e.target.value)))}
        />

        <div className="p-3 rounded-2xl bg-[#fdf4e8] border border-[#f2dfc0] flex items-center justify-between gap-3">
          <div className="text-[11px] text-[#7c5829]">
            Want to test notification alert right away?
          </div>
          <button
            type="button"
            onClick={() => launch(10)}
            className="px-3 py-1 rounded-full bg-white border border-[#e6cfa6] text-[11px] font-bold text-[#b87a28] hover:bg-[#faecd6] cursor-pointer whitespace-nowrap"
          >
            Test 10s Timer
          </button>
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f0ece5]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={() => launch(minutes * 60)}>
            <Timer className="w-4 h-4" /> Start Timer ({minutes}m)
          </Button>
        </div>
      </div>
    </Modal>
  );
}
