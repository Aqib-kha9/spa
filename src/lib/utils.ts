import { addDays, addMinutes, differenceInCalendarDays, format, parseISO } from "date-fns";
import type {
  Appointment,
  CustomerMembership,
  Invoice,
  MembershipStatus,
  StaffLeave,
  StaffMember,
  SystemSettings,
} from "@/types";

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function offsetDateISO(days: number): string {
  return format(addDays(new Date(), days), "yyyy-MM-dd");
}

export function formatCurrency(amount: number, symbol = "₹"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateStr?: string, fmt = "dd MMM yyyy"): string {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr.slice(0, 10)), fmt);
  } catch {
    return dateStr;
  }
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  try {
    return format(new Date(iso), "dd MMM yyyy, hh:mm a");
  } catch {
    return iso;
  }
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr ?? 0);
  const m = Number(mStr ?? 0);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function computeEndTime(startTime: string, durationMinutes: number): string {
  const base = new Date(`2026-01-01T${startTime}:00`);
  return format(addMinutes(base, durationMinutes), "HH:mm");
}

export function getDayShort(dateStr: string): "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun" {
  try {
    return format(parseISO(dateStr), "EEE") as "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  } catch {
    return "Mon";
  }
}

export function daysUntilExpiry(expiryDate: string): number {
  try {
    return differenceInCalendarDays(parseISO(expiryDate), parseISO(todayISO()));
  } catch {
    return 0;
  }
}

export function getMembershipDisplayStatus(m: CustomerMembership): MembershipStatus {
  if (m.status === "Cancelled") return "Cancelled";
  const daysLeft = daysUntilExpiry(m.expiryDate);
  const startDays = daysUntilExpiry(m.startDate);
  if (startDays > 0) return "Upcoming";
  if (daysLeft < 0 || m.status === "Expired") return "Expired";
  if (daysLeft <= 30) return "Expiring Soon";
  return "Active";
}

export function isStaffOnLeave(
  staffId: string,
  date: string,
  leaves: StaffLeave[]
): StaffLeave | undefined {
  return leaves.find(
    (l) =>
      l.staffId === staffId &&
      l.status === "Approved" &&
      date >= l.startDate &&
      date <= l.endDate
  );
}

export function checkAppointmentConflict(params: {
  appointments: Appointment[];
  staff: StaffMember[];
  leaves: StaffLeave[];
  staffId: string;
  customerId?: string;
  date: string;
  startTime: string;
  endTime: string;
  excludeId?: string;
}): { conflict: boolean; reason?: string } {
  const { appointments, staff, leaves, staffId, customerId, date, startTime, endTime, excludeId } = params;
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);

  if (endMin <= startMin) {
    return { conflict: true, reason: "End time must be after start time." };
  }

  const member = staff.find((s) => s.id === staffId);
  if (member) {
    if (member.status === "Inactive") {
      return { conflict: true, reason: `${member.name} is currently inactive.` };
    }
    const leave = isStaffOnLeave(staffId, date, leaves);
    if (leave) {
      return {
        conflict: true,
        reason: `${member.name} is on approved ${leave.type.toLowerCase()} leave (${formatDate(leave.startDate)} – ${formatDate(leave.endDate)}).`,
      };
    }
    const dayKey = getDayShort(date);
    const wh = member.workingHours.find((d) => d.day === dayKey);
    if (wh?.isOff) {
      return { conflict: true, reason: `${member.name} has a weekly off on ${dayKey}.` };
    }
    if (wh) {
      if (startMin < timeToMinutes(wh.start) || endMin > timeToMinutes(wh.end)) {
        return {
          conflict: true,
          reason: `Outside ${member.name}'s shift (${formatTime12h(wh.start)} – ${formatTime12h(wh.end)}).`,
        };
      }
    }
  }

  const active = appointments.filter(
    (a) =>
      a.id !== excludeId &&
      a.date === date &&
      a.status !== "Cancelled" &&
      a.status !== "No-Show"
  );

  for (const existing of active) {
    const eStart = timeToMinutes(existing.startTime);
    const eEnd = timeToMinutes(existing.endTime);
    const overlaps = startMin < eEnd && endMin > eStart;
    if (!overlaps) continue;

    if (existing.staffId === staffId) {
      return {
        conflict: true,
        reason: `Double-booking prevented: ${member?.name ?? "Staff"} already has appointment ${existing.reference} (${formatTime12h(existing.startTime)} – ${formatTime12h(existing.endTime)}).`,
      };
    }
    if (customerId && existing.customerId === customerId) {
      return {
        conflict: true,
        reason: `Customer already has an overlapping booking (${existing.reference} at ${formatTime12h(existing.startTime)}).`,
      };
    }
  }

  return { conflict: false };
}

export function generateTimeSlots(
  startHHMM: string,
  endHHMM: string,
  stepMinutes = 30
): string[] {
  const start = timeToMinutes(startHHMM);
  const end = timeToMinutes(endHHMM);
  const slots: string[] = [];
  for (let m = start; m < end; m += stepMinutes) {
    slots.push(minutesToTime(m));
  }
  return slots;
}

export function calculateInvoiceTotals(params: {
  items: { total: number }[];
  discountAmount: number;
  taxRate: number;
  taxInclusive: boolean;
}) {
  const subtotal = params.items.reduce((sum, i) => sum + i.total, 0);
  const discount = Math.min(subtotal, Math.max(0, params.discountAmount));
  const taxableBase = Math.max(0, subtotal - discount);

  if (params.taxInclusive) {
    const taxAmount = Math.round((taxableBase * params.taxRate) / (100 + params.taxRate));
    return { subtotal, discountAmount: discount, taxAmount, total: taxableBase };
  }
  const taxAmount = Math.round((taxableBase * params.taxRate) / 100);
  return { subtotal, discountAmount: discount, taxAmount, total: taxableBase + taxAmount };
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  rows: Record<string, string | number | boolean | null | undefined>[]
) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function exportToPDF(params: {
  filename: string;
  title: string;
  subtitle?: string;
  businessName: string;
  headers: string[];
  rows: (string | number)[][];
  summaryPairs?: { label: string; value: string }[];
}) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: params.headers.length > 6 ? "landscape" : "portrait" });

  // Warm luxury header bar
  doc.setFillColor(22, 17, 13);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(params.businessName, 14, 13);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(232, 200, 148);
  doc.text(params.title, 14, 21);

  doc.setTextColor(200, 195, 188);
  doc.setFontSize(8);
  doc.text(`Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, doc.internal.pageSize.getWidth() - 14, 13, {
    align: "right",
  });

  let startY = 36;
  if (params.subtitle) {
    doc.setTextColor(90, 82, 74);
    doc.setFontSize(9);
    doc.text(params.subtitle, 14, startY);
    startY += 8;
  }

  if (params.summaryPairs && params.summaryPairs.length > 0) {
    doc.setFillColor(247, 245, 241);
    doc.roundedRect(14, startY, doc.internal.pageSize.getWidth() - 28, 16, 3, 3, "F");
    const colW = (doc.internal.pageSize.getWidth() - 28) / params.summaryPairs.length;
    params.summaryPairs.forEach((p, idx) => {
      const x = 18 + idx * colW;
      doc.setFontSize(7.5);
      doc.setTextColor(120, 110, 100);
      doc.text(p.label, x, startY + 6);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(22, 17, 13);
      doc.text(p.value, x, startY + 12.5);
      doc.setFont("helvetica", "normal");
    });
    startY += 22;
  }

  autoTable(doc, {
    startY,
    head: [params.headers],
    body: params.rows.map((r) => r.map((v) => String(v ?? ""))),
    theme: "grid",
    headStyles: {
      fillColor: [245, 243, 238],
      textColor: [22, 17, 13],
      fontStyle: "bold",
      fontSize: 8.5,
      lineColor: [232, 226, 216],
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [45, 40, 36],
      lineColor: [240, 236, 228],
    },
    alternateRowStyles: {
      fillColor: [252, 251, 248],
    },
    margin: { left: 14, right: 14 },
  });

  doc.save(`${params.filename}.pdf`);
}

export async function exportInvoiceReceiptPDF(
  invoice: Invoice,
  customerName: string,
  customerPhone: string,
  settings: SystemSettings
) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF();

  doc.setFillColor(22, 17, 13);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(settings.businessName, 14, 18);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(225, 200, 155);
  doc.text(settings.tagline, 14, 25);
  doc.text(`${settings.address}, ${settings.city}`, 14, 31);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("PAYMENT RECEIPT", 196, 18, { align: "right" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Invoice: ${invoice.invoiceNo}`, 196, 25, { align: "right" });
  doc.text(`Date: ${formatDate(invoice.date)}`, 196, 31, { align: "right" });

  doc.setTextColor(22, 17, 13);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Billed To:", 14, 50);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 72, 65);
  doc.text(customerName, 14, 56);
  doc.text(customerPhone, 14, 62);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(22, 17, 13);
  doc.text(`Status: ${invoice.status.toUpperCase()}`, 196, 56, { align: "right" });

  autoTable(doc, {
    startY: 72,
    head: [["Description", "Type", "Qty", "Unit Price", "Amount"]],
    body: invoice.items.map((item) => [
      item.description,
      item.itemType.toUpperCase(),
      String(item.qty),
      `${settings.currencySymbol}${item.unitPrice.toLocaleString("en-IN")}`,
      `${settings.currencySymbol}${item.total.toLocaleString("en-IN")}`,
    ]),
    headStyles: {
      fillColor: [245, 243, 238],
      textColor: [22, 17, 13],
      fontStyle: "bold",
    },
    styles: { fontSize: 9.5, cellPadding: 4 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY ?? 130;
  const xLabel = 135;
  const xVal = 196;
  let y = finalY + 12;

  doc.setFontSize(9.5);
  doc.setTextColor(90, 82, 74);
  doc.text("Subtotal", xLabel, y);
  doc.text(`${settings.currencySymbol}${invoice.subtotal.toLocaleString("en-IN")}`, xVal, y, { align: "right" });
  y += 7;

  if (invoice.discountAmount > 0) {
    doc.text(`Discount ${invoice.discountCode ? `(${invoice.discountCode})` : ""}`, xLabel, y);
    doc.text(`-${settings.currencySymbol}${invoice.discountAmount.toLocaleString("en-IN")}`, xVal, y, { align: "right" });
    y += 7;
  }

  doc.text(`${settings.taxName} (${invoice.taxRate}%)`, xLabel, y);
  doc.text(`${settings.currencySymbol}${invoice.taxAmount.toLocaleString("en-IN")}`, xVal, y, { align: "right" });
  y += 9;

  doc.setDrawColor(230, 224, 215);
  doc.line(xLabel, y - 5, xVal, y - 5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(22, 17, 13);
  doc.text("Total", xLabel, y);
  doc.text(`${settings.currencySymbol}${invoice.total.toLocaleString("en-IN")}`, xVal, y, { align: "right" });
  y += 8;

  doc.setFontSize(9.5);
  doc.setTextColor(46, 139, 87);
  doc.text("Paid Amount", xLabel, y);
  doc.text(`${settings.currencySymbol}${invoice.paidAmount.toLocaleString("en-IN")}`, xVal, y, { align: "right" });
  y += 7;

  if (invoice.dueAmount > 0) {
    doc.setTextColor(212, 85, 107);
    doc.text("Balance Due", xLabel, y);
    doc.text(`${settings.currencySymbol}${invoice.dueAmount.toLocaleString("en-IN")}`, xVal, y, { align: "right" });
  }

  doc.setTextColor(130, 120, 110);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(settings.invoiceFooter, 105, 275, { align: "center" });
  doc.text(`${settings.phone}  |  ${settings.email}`, 105, 281, { align: "center" });

  doc.save(`${invoice.invoiceNo}-receipt.pdf`);
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function formatCountdown(totalSeconds: number): string {
  const neg = totalSeconds < 0;
  const abs = Math.abs(Math.floor(totalSeconds));
  const hrs = Math.floor(abs / 3600);
  const mins = Math.floor((abs % 3600) / 60);
  const secs = abs % 60;
  const body =
    hrs > 0
      ? `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return neg ? `-${body}` : body;
}

export function shortPaymentMode(method?: string): string {
  if (!method) return "—";
  switch (method) {
    case "Debit/Credit Card":
      return "Card";
    case "Online Payment Gateway":
      return "UPI / Online";
    case "Bank Transfer":
      return "Bank";
    default:
      return method;
  }
}

export function playSpaChime(): void {
  if (typeof window === "undefined") return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [528, 660, 792]; // calm harmonic chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.22;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.45);
    });
  } catch {
    // Ignore autoplay restriction errors silently
  }
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case "Confirmed":
    case "Active":
    case "Paid":
    case "Approved":
    case "Processed":
    case "Resolved":
      return "bg-[#ebf6ee] text-[#2e8b57] border-[#d2ebd9]";
    case "Completed":
      return "bg-[#eaf3fe] text-[#3b82c6] border-[#cfe2fa]";
    case "In Progress":
    case "Checked-In":
    case "Partial":
    case "Expiring Soon":
    case "Pending":
    case "New":
    case "Replied":
      return "bg-[#fdf4e8] text-[#b87a28] border-[#f4dfc0]";
    case "Upcoming":
      return "bg-[#f2eefc] text-[#7b57c2] border-[#dfd4f5]";
    case "Cancelled":
    case "Expired":
    case "No-Show":
    case "Rejected":
    case "Inactive":
    case "Refunded":
      return "bg-[#fdecee] text-[#d4556b] border-[#f7d0d7]";
    default:
      return "bg-[#f5f3ee] text-[#6f665d] border-[#e6e0d6]";
  }
}
