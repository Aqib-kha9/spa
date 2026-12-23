"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { addDays, format, parseISO } from "date-fns";
import { toast } from "sonner";
import type {
  ActivityLog,
  AppNotification,
  AppUser,
  Appointment,
  AppointmentStatus,
  ContactInquiry,
  Customer,
  CustomerMembership,
  Expense,
  ExpenseCategory,
  Invoice,
  MembershipPlan,
  MembershipProvideType,
  ModuleKey,
  NotificationCategory,
  NotificationChannel,
  NotificationTemplate,
  PaymentMethod,
  PaymentTransaction,
  PermissionSet,
  PlanTier,
  PromoCode,
  RefundRecord,
  Role,
  ServiceCategory,
  ServicePackage,
  SpaService,
  SpaState,
  StaffLeave,
  StaffMember,
  SystemSettings,
} from "@/types";
import { createSeedState } from "@/data/seed";
import {
  calculateInvoiceTotals,
  checkAppointmentConflict,
  daysUntilExpiry,
  playSpaChime,
  todayISO,
  uid,
} from "@/lib/utils";

const STORAGE_KEY = "softuition_spa_state_v2";

interface SpaContextValue {
  state: SpaState;
  hydrated: boolean;
  nowMs: number;
  activeUser: AppUser;
  activeRole: Role;
  can: (module: ModuleKey, action: keyof PermissionSet) => boolean;
  setActiveUser: (userId: string) => void;
  refreshTimestamp: () => void;
  resetDemoData: () => void;
  exportBackupJSON: () => void;
  importBackupJSON: (json: string) => boolean;

  // Customers (Module 2)
  addCustomer: (data: Omit<Customer, "id" | "notes" | "joinedDate" | "loyaltyPoints"> & { loyaltyPoints?: number; initialNote?: string }) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  addCustomerNote: (customerId: string, text: string) => void;
  deleteCustomerNote: (customerId: string, noteId: string) => void;

  // Categories, Services & Packages (Module 3)
  addServiceCategory: (data: Omit<ServiceCategory, "id">) => void;
  updateServiceCategory: (id: string, patch: Partial<ServiceCategory>) => void;
  deleteServiceCategory: (id: string) => void;
  addService: (data: Omit<SpaService, "id">) => void;
  updateService: (id: string, patch: Partial<SpaService>) => void;
  deleteService: (id: string) => void;
  addPackage: (data: Omit<ServicePackage, "id">) => void;
  updatePackage: (id: string, patch: Partial<ServicePackage>) => void;
  deletePackage: (id: string) => void;

  // Appointments (Module 4)
  createAppointment: (
    data: Omit<Appointment, "id" | "reference" | "createdAt" | "updatedAt">,
    options?: {
      advanceMethod?: PaymentMethod;
      createInvoice?: boolean;
      useMembershipId?: string;
    }
  ) => { ok: boolean; error?: string; appointment?: Appointment };
  updateAppointment: (id: string, patch: Partial<Appointment>) => { ok: boolean; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus, cancelReason?: string, createRefund?: boolean) => void;
  deleteAppointment: (id: string) => void;
  startSessionTimer: (id: string, durationSeconds: number, roomLabel?: string) => void;
  pauseSessionTimer: (id: string) => void;
  resumeSessionTimer: (id: string) => void;
  extendSessionTimer: (id: string, extraSeconds: number) => void;
  stopSessionTimer: (id: string, markCompleted?: boolean) => void;

  // Memberships (Module 5)
  addMembershipPlan: (data: Omit<MembershipPlan, "id">) => void;
  updateMembershipPlan: (id: string, patch: Partial<MembershipPlan>) => void;
  deleteMembershipPlan: (id: string) => void;
  assignMembership: (data: {
    customerId: string;
    planId: string;
    startDate: string;
    paymentMethod: PaymentMethod;
    pricePaid: number;
    membershipCode?: string;
    tier?: PlanTier;
    provideType?: MembershipProvideType;
    sessionsTotal?: number | null;
    walletTotal?: number;
    notes?: string;
  }) => CustomerMembership;
  renewMembership: (
    membershipId: string,
    paymentMethod: PaymentMethod,
    amount?: number
  ) => void;
  cancelMembership: (membershipId: string) => void;
  deleteMembership: (membershipId: string) => void;
  redeemMembershipSession: (
    membershipId: string,
    serviceId: string,
    staffId?: string,
    notes?: string
  ) => { ok: boolean; error?: string };
  runExpiryNotifications: () => number;

  // Billing (Module 6)
  createInvoice: (data: {
    customerId: string;
    appointmentId?: string;
    membershipId?: string;
    date?: string;
    items: Invoice["items"];
    discountCode?: string;
    discountAmount?: number;
    paidAmount?: number;
    paymentMethod?: PaymentMethod;
    notes?: string;
  }) => Invoice;
  recordPayment: (
    invoiceId: string,
    amount: number,
    method: PaymentMethod,
    type?: PaymentTransaction["type"],
    referenceNo?: string,
    notes?: string
  ) => void;
  updateInvoiceStatus: (invoiceId: string, status: Invoice["status"]) => void;
  deleteInvoice: (invoiceId: string) => void;
  createRefund: (data: Omit<RefundRecord, "id" | "processedBy">) => void;
  updateRefund: (id: string, patch: Partial<RefundRecord>) => void;
  deleteRefund: (id: string) => void;
  addPromoCode: (data: Omit<PromoCode, "id">) => void;
  updatePromoCode: (id: string, patch: Partial<PromoCode>) => void;
  deletePromoCode: (id: string) => void;

  // Staff & Leaves (Module 7)
  addStaff: (data: Omit<StaffMember, "id">) => void;
  updateStaff: (id: string, patch: Partial<StaffMember>) => void;
  deleteStaff: (id: string) => void;
  addLeave: (data: Omit<StaffLeave, "id">) => void;
  updateLeave: (id: string, patch: Partial<StaffLeave>) => void;
  deleteLeave: (id: string) => void;

  // Notifications & Inquiries (Module 9)
  pushNotification: (data: {
    category: NotificationCategory;
    title: string;
    message: string;
    channels?: NotificationChannel[];
    targetCustomerId?: string;
    refId?: string;
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearNotifications: () => void;
  updateNotificationTemplate: (id: string, patch: Partial<NotificationTemplate>) => void;
  addInquiry: (data: Omit<ContactInquiry, "id" | "createdAt" | "status">) => void;
  updateInquiryStatus: (id: string, status: ContactInquiry["status"]) => void;
  deleteInquiry: (id: string) => void;

  // Expenses (Module 10)
  addExpenseCategory: (data: Omit<ExpenseCategory, "id">) => void;
  updateExpenseCategory: (id: string, patch: Partial<ExpenseCategory>) => void;
  deleteExpenseCategory: (id: string) => void;
  addExpense: (data: Omit<Expense, "id" | "createdBy">) => void;
  updateExpense: (id: string, patch: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;

  // Roles & Users (Module 12)
  addRole: (data: Omit<Role, "id">) => void;
  updateRole: (id: string, patch: Partial<Role>) => void;
  deleteRole: (id: string) => void;
  addUser: (data: Omit<AppUser, "id" | "lastLogin">) => void;
  updateUser: (id: string, patch: Partial<AppUser>) => void;
  deleteUser: (id: string) => void;

  // Settings (Module 13)
  updateSettings: (patch: Partial<SystemSettings>) => void;
}

const SpaContext = createContext<SpaContextValue | null>(null);

export function SpaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SpaState>(() => createSeedState());
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Hydrate from localStorage on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SpaState;
        if (parsed && Array.isArray(parsed.customers) && parsed.settings) {
          setState(parsed);
        }
      }
    } catch {
      // Fallback to seed state on corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist to localStorage whenever state updates after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors (e.g. very large uploaded receipt)
    }
  }, [state, hydrated]);

  const activeUser = useMemo(() => {
    return state.users.find((u) => u.id === state.activeUserId) ?? state.users[0];
  }, [state.users, state.activeUserId]);

  const activeRole = useMemo(() => {
    return state.roles.find((r) => r.id === activeUser?.roleId) ?? state.roles[0];
  }, [state.roles, activeUser]);

  const can = useCallback(
    (module: ModuleKey, action: keyof PermissionSet) => {
      if (!activeRole) return true;
      return Boolean(activeRole.permissions[module]?.[action]);
    },
    [activeRole]
  );

  const makeLog = useCallback(
    (module: ActivityLog["module"], action: string, details: string, actorOverride?: string): ActivityLog => ({
      id: uid("act"),
      actorName: actorOverride ?? activeUser?.name ?? "System",
      actorRole: actorOverride ? "Customer" : activeRole?.name ?? "Admin",
      staffId: activeUser?.staffId,
      module,
      action,
      details,
      timestamp: new Date().toISOString(),
    }),
    [activeUser, activeRole]
  );

  const commit = useCallback((updater: (prev: SpaState) => SpaState) => {
    setState((prev) => ({ ...updater(prev), lastUpdated: new Date().toISOString() }));
  }, []);

  const setActiveUser = useCallback((userId: string) => {
    commit((prev) => {
      const user = prev.users.find((u) => u.id === userId);
      if (!user) return prev;
      const role = prev.roles.find((r) => r.id === user.roleId);
      toast.success(`Switched to ${user.name} (${role?.name ?? "User"})`);
      return { ...prev, activeUserId: userId };
    });
  }, [commit]);

  const refreshTimestamp = useCallback(() => {
    commit((prev) => prev);
    toast.success("Dashboard synced with latest records");
  }, [commit]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    toast.success("Demo data reset to fresh defaults");
  }, []);

  const exportBackupJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `softuition-it-solutions-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON backup downloaded");
  }, [state]);

  const importBackupJSON = useCallback((json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as SpaState;
      if (!parsed.customers || !parsed.settings || !parsed.appointments) return false;
      setState(parsed);
      toast.success("Backup restored successfully");
      return true;
    } catch {
      toast.error("Invalid backup JSON file");
      return false;
    }
  }, []);

  // --- CUSTOMERS ---
  const addCustomer = useCallback(
    (data: Omit<Customer, "id" | "notes" | "joinedDate" | "loyaltyPoints"> & { loyaltyPoints?: number; initialNote?: string }) => {
      const { initialNote, ...rest } = data;
      const newCust: Customer = {
        ...rest,
        id: uid("cust"),
        loyaltyPoints: rest.loyaltyPoints ?? 0,
        joinedDate: todayISO(),
        notes: initialNote
          ? [{ id: uid("nt"), text: initialNote, author: activeUser?.name ?? "Admin", createdAt: new Date().toISOString() }]
          : [],
      };
      commit((prev) => ({
        ...prev,
        customers: [newCust, ...prev.customers],
        notifications: [
          {
            id: uid("ntf"),
            category: "Admin",
            title: "New Customer Registered",
            message: `${newCust.name} (${newCust.mobile}) was added to the customer directory.`,
            channels: ["in_system"],
            targetCustomerId: newCust.id,
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
        activityLogs: [makeLog("customers", "Customer Added", `Added customer ${newCust.name}.`), ...prev.activityLogs].slice(0, 120),
      }));
      return newCust;
    },
    [commit, activeUser, makeLog]
  );

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    commit((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      activityLogs: [makeLog("customers", "Customer Updated", `Updated profile for ${patch.name ?? id}.`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const deleteCustomer = useCallback((id: string) => {
    commit((prev) => {
      const target = prev.customers.find((c) => c.id === id);
      return {
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
        activityLogs: [makeLog("customers", "Customer Deleted", `Deleted customer ${target?.name ?? id}.`), ...prev.activityLogs].slice(0, 120),
      };
    });
  }, [commit, makeLog]);

  const addCustomerNote = useCallback((customerId: string, text: string) => {
    commit((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              notes: [
                { id: uid("nt"), text, author: activeUser?.name ?? "Admin", createdAt: new Date().toISOString() },
                ...c.notes,
              ],
            }
          : c
      ),
    }));
  }, [commit, activeUser]);

  const deleteCustomerNote = useCallback((customerId: string, noteId: string) => {
    commit((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, notes: c.notes.filter((n) => n.id !== noteId) } : c
      ),
    }));
  }, [commit]);

  // --- SERVICE CATEGORIES, SERVICES & PACKAGES ---
  const addServiceCategory = useCallback((data: Omit<ServiceCategory, "id">) => {
    commit((prev) => ({
      ...prev,
      serviceCategories: [...prev.serviceCategories, { ...data, id: uid("cat") }],
      activityLogs: [makeLog("services", "Category Added", `Added category "${data.name}".`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const updateServiceCategory = useCallback((id: string, patch: Partial<ServiceCategory>) => {
    commit((prev) => ({
      ...prev,
      serviceCategories: prev.serviceCategories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, [commit]);

  const deleteServiceCategory = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      serviceCategories: prev.serviceCategories.filter((c) => c.id !== id),
    }));
  }, [commit]);

  const addService = useCallback((data: Omit<SpaService, "id">) => {
    const srv: SpaService = { ...data, id: uid("srv") };
    commit((prev) => ({
      ...prev,
      services: [srv, ...prev.services],
      staff: prev.staff.map((st) =>
        srv.eligibleStaffIds.includes(st.id) && !st.assignedServiceIds.includes(srv.id)
          ? { ...st, assignedServiceIds: [...st.assignedServiceIds, srv.id] }
          : st
      ),
      activityLogs: [makeLog("services", "Service Created", `Created service "${srv.name}".`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const updateService = useCallback((id: string, patch: Partial<SpaService>) => {
    commit((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      activityLogs: [makeLog("services", "Service Updated", `Updated service "${patch.name ?? id}".`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const deleteService = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
      activityLogs: [makeLog("services", "Service Deleted", `Removed service ${id}.`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const addPackage = useCallback((data: Omit<ServicePackage, "id">) => {
    commit((prev) => ({
      ...prev,
      packages: [{ ...data, id: uid("pkg") }, ...prev.packages],
      activityLogs: [makeLog("services", "Package Created", `Created package "${data.name}".`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const updatePackage = useCallback((id: string, patch: Partial<ServicePackage>) => {
    commit((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, [commit]);

  const deletePackage = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      packages: prev.packages.filter((p) => p.id !== id),
    }));
  }, [commit]);

  // --- APPOINTMENTS ---
  const createAppointment = useCallback(
    (
      data: Omit<Appointment, "id" | "reference" | "createdAt" | "updatedAt">,
      options?: {
        advanceMethod?: PaymentMethod;
        createInvoice?: boolean;
        useMembershipId?: string;
      }
    ): { ok: boolean; error?: string; appointment?: Appointment } => {
      const conflict = checkAppointmentConflict({
        appointments: state.appointments,
        staff: state.staff,
        leaves: state.leaves,
        staffId: data.staffId,
        customerId: data.customerId,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
      });

      if (conflict.conflict) {
        return { ok: false, error: conflict.reason };
      }

      // Check membership limit if redeeming
      if (options?.useMembershipId) {
        const mem = state.customerMemberships.find((m) => m.id === options.useMembershipId);
        if (!mem) return { ok: false, error: "Selected membership not found." };
        if (mem.sessionsTotal !== null && mem.sessionsUsed >= mem.sessionsTotal) {
          return { ok: false, error: "Membership session limit reached. Cannot redeem another session." };
        }
      }

      const now = new Date().toISOString();
      const seq = 100 + state.appointments.length + Math.floor(Math.random() * 5);
      const apt: Appointment = {
        ...data,
        id: uid("apt"),
        reference: `BK-2026-${seq}`,
        paymentMode: data.paymentMode ?? options?.advanceMethod,
        membershipId: options?.useMembershipId ?? data.membershipId,
        createdAt: now,
        updatedAt: now,
      };

      const customer = state.customers.find((c) => c.id === data.customerId);
      const staffMember = state.staff.find((s) => s.id === data.staffId);
      const firstSrv = state.services.find((s) => s.id === data.serviceIds[0]);
      const pkg = data.packageId ? state.packages.find((p) => p.id === data.packageId) : undefined;
      const itemLabel = pkg ? pkg.name : data.serviceIds.map((sid) => state.services.find((s) => s.id === sid)?.name ?? "Service").join(", ");

      commit((prev) => {
        const nextInvoices = [...prev.invoices];
        const nextTxns = [...prev.transactions];
        const nextMemberships = prev.customerMemberships.map((m) => {
          if (options?.useMembershipId && m.id === options.useMembershipId) {
            const isWallet = m.provideType === "wallet";
            const debitAmount = isWallet ? data.totalAmount : 0;
            return {
              ...m,
              sessionsUsed: m.sessionsUsed + 1,
              walletBalance: isWallet ? Math.max(0, (m.walletBalance ?? m.walletTotal ?? 0) - debitAmount) : m.walletBalance,
              usageHistory: [
                {
                  id: uid("mu"),
                  membershipId: m.id,
                  customerId: data.customerId,
                  serviceId: data.serviceIds[0] ?? "",
                  appointmentId: apt.id,
                  usedAt: data.date,
                  sessionsUsed: 1,
                  staffId: data.staffId,
                  notes: isWallet
                    ? `Wallet debited ₹${debitAmount} with booking ${apt.reference}`
                    : `Auto-redeemed sitting with booking ${apt.reference}`,
                },
                ...m.usageHistory,
              ],
            };
          }
          return m;
        });

        if (options?.createInvoice !== false && data.totalAmount > 0 && !options?.useMembershipId) {
          const items = pkg
            ? [{ id: uid("li"), description: `${pkg.name} (Package)`, itemType: "package" as const, refId: pkg.id, qty: 1, unitPrice: pkg.packagePrice, total: pkg.packagePrice }]
            : data.serviceIds.map((sid) => {
                const srv = prev.services.find((s) => s.id === sid);
                return {
                  id: uid("li"),
                  description: `${srv?.name ?? "Spa Service"} (${srv?.duration ?? 60} min)`,
                  itemType: "service" as const,
                  refId: sid,
                  qty: 1,
                  unitPrice: srv?.price ?? 0,
                  total: srv?.price ?? 0,
                };
              });

          const calc = calculateInvoiceTotals({
            items,
            discountAmount: 0,
            taxRate: prev.settings.taxRate,
            taxInclusive: prev.settings.taxInclusive,
          });
          const paid = Math.min(calc.total, data.advancePaid ?? 0);
          const due = Math.max(0, calc.total - paid);
          const inv: Invoice = {
            id: uid("inv"),
            invoiceNo: `${prev.settings.invoicePrefix}${501 + prev.invoices.length}`,
            customerId: data.customerId,
            appointmentId: apt.id,
            date: todayISO(),
            items,
            subtotal: calc.subtotal,
            discountAmount: 0,
            taxRate: prev.settings.taxRate,
            taxAmount: calc.taxAmount,
            total: calc.total,
            paidAmount: paid,
            dueAmount: due,
            status: due === 0 ? "Paid" : paid > 0 ? "Partial" : "Pending",
            createdAt: now,
          };
          nextInvoices.unshift(inv);

          if (paid > 0) {
            nextTxns.unshift({
              id: uid("txn"),
              invoiceId: inv.id,
              date: todayISO(),
              time: format(new Date(), "HH:mm"),
              amount: paid,
              method: options?.advanceMethod ?? "Cash",
              type: paid >= calc.total ? "Full" : "Advance",
              recordedBy: data.source === "online" ? "Online Portal" : activeUser?.name ?? "Admin",
            });
          }
        }

        const notif: AppNotification = {
          id: uid("ntf"),
          category: "Appointment",
          title: data.source === "online" ? "New Online Booking Received" : "Appointment Scheduled",
          message: `${customer?.name ?? "Guest"} booked ${itemLabel || firstSrv?.name || "spa session"} with ${staffMember?.name ?? "Staff"} on ${data.date} at ${data.startTime}.`,
          channels: ["in_system", "email", "sms_whatsapp"],
          targetCustomerId: data.customerId,
          refId: apt.id,
          read: false,
          createdAt: now,
        };

        return {
          ...prev,
          appointments: [apt, ...prev.appointments],
          invoices: nextInvoices,
          transactions: nextTxns,
          customerMemberships: nextMemberships,
          notifications: [notif, ...prev.notifications],
          activityLogs: [
            makeLog(
              data.source === "online" ? "public" : "appointments",
              data.source === "online" ? "Online Booking" : "Booking Created",
              `${apt.reference}: ${customer?.name ?? "Guest"} (${itemLabel})`,
              data.source === "online" ? "Online Portal" : undefined
            ),
            ...prev.activityLogs,
          ].slice(0, 120),
        };
      });

      return { ok: true, appointment: apt };
    },
    [state.appointments, state.staff, state.leaves, state.customers, state.services, state.packages, state.customerMemberships, commit, activeUser, makeLog]
  );

  const updateAppointment = useCallback(
    (id: string, patch: Partial<Appointment>): { ok: boolean; error?: string } => {
      const existing = state.appointments.find((a) => a.id === id);
      if (!existing) return { ok: false, error: "Appointment not found." };
      const merged = { ...existing, ...patch };
      if (patch.date || patch.startTime || patch.endTime || patch.staffId || patch.customerId) {
        const conflict = checkAppointmentConflict({
          appointments: state.appointments,
          staff: state.staff,
          leaves: state.leaves,
          staffId: merged.staffId,
          customerId: merged.customerId,
          date: merged.date,
          startTime: merged.startTime,
          endTime: merged.endTime,
          excludeId: id,
        });
        if (conflict.conflict) return { ok: false, error: conflict.reason };
      }

      const rescheduled =
        (patch.date && patch.date !== existing.date) ||
        (patch.startTime && patch.startTime !== existing.startTime);

      commit((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === id ? { ...merged, updatedAt: new Date().toISOString() } : a
        ),
        notifications: rescheduled
          ? [
              {
                id: uid("ntf"),
                category: "Appointment",
                title: "Appointment Rescheduled",
                message: `${existing.reference} moved to ${merged.date} at ${merged.startTime}.`,
                channels: ["in_system", "email", "sms_whatsapp"],
                targetCustomerId: merged.customerId,
                refId: id,
                read: false,
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ]
          : prev.notifications,
        activityLogs: [
          makeLog("appointments", rescheduled ? "Rescheduled" : "Booking Updated", `Updated ${existing.reference}.`),
          ...prev.activityLogs,
        ].slice(0, 120),
      }));
      return { ok: true };
    },
    [state.appointments, state.staff, state.leaves, commit, makeLog]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus, cancelReason?: string, createRefund?: boolean) => {
      commit((prev) => {
        const apt = prev.appointments.find((a) => a.id === id);
        if (!apt) return prev;
        const cust = prev.customers.find((c) => c.id === apt.customerId);
        const linkedInv = prev.invoices.find((i) => i.appointmentId === id);

        const nextCustomers =
          status === "Completed"
            ? prev.customers.map((c) =>
                c.id === apt.customerId
                  ? {
                      ...c,
                      lastVisit: apt.date,
                      loyaltyPoints: c.loyaltyPoints + Math.round(apt.totalAmount / 50),
                      status: "Active" as const,
                    }
                  : c
              )
            : prev.customers;

        const nextRefunds =
          status === "Cancelled" && createRefund && linkedInv && linkedInv.paidAmount > 0
            ? [
                {
                  id: uid("ref"),
                  invoiceId: linkedInv.id,
                  customerId: apt.customerId,
                  amount: linkedInv.paidAmount,
                  method: "UPI" as PaymentMethod,
                  reason: cancelReason || `Cancellation refund for ${apt.reference}`,
                  date: todayISO(),
                  status: "Pending" as const,
                  processedBy: activeUser?.name ?? "Admin",
                },
                ...prev.refunds,
              ]
            : prev.refunds;

        const nextNotifications =
          status === "Cancelled"
            ? [
                {
                  id: uid("ntf"),
                  category: "Appointment" as NotificationCategory,
                  title: "Appointment Cancelled",
                  message: `${apt.reference} (${cust?.name ?? "Guest"}) was cancelled.${cancelReason ? ` Reason: ${cancelReason}` : ""}`,
                  channels: ["in_system", "email"] as NotificationChannel[],
                  targetCustomerId: apt.customerId,
                  refId: id,
                  read: false,
                  createdAt: new Date().toISOString(),
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        return {
          ...prev,
          appointments: prev.appointments.map((a) =>
            a.id === id
              ? { ...a, status, cancelReason: cancelReason ?? a.cancelReason, updatedAt: new Date().toISOString() }
              : a
          ),
          customers: nextCustomers,
          refunds: nextRefunds,
          notifications: nextNotifications,
          activityLogs: [
            makeLog("appointments", "Status Updated", `Marked ${apt.reference} as ${status}.`),
            ...prev.activityLogs,
          ].slice(0, 120),
        };
      });
    },
    [commit, activeUser, makeLog]
  );

  const deleteAppointment = useCallback((id: string) => {
    commit((prev) => {
      const target = prev.appointments.find((a) => a.id === id);
      return {
        ...prev,
        appointments: prev.appointments.filter((a) => a.id !== id),
        activityLogs: [makeLog("appointments", "Booking Deleted", `Deleted ${target?.reference ?? id}.`), ...prev.activityLogs].slice(0, 120),
      };
    });
  }, [commit, makeLog]);

  // --- GLOBAL LIVE SESSION TIMER ENGINE ---
  const startSessionTimer = useCallback(
    (id: string, durationSeconds: number, roomLabel?: string) => {
      const now = Date.now();
      const ends = now + Math.max(5, durationSeconds) * 1000;
      commit((prev) => {
        const apt = prev.appointments.find((a) => a.id === id);
        if (!apt) return prev;
        const cust = prev.customers.find((c) => c.id === apt.customerId);
        return {
          ...prev,
          appointments: prev.appointments.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status: "In Progress" as AppointmentStatus,
                  roomLabel: roomLabel ?? a.roomLabel ?? "Room 1",
                  sessionTimerStartedAt: new Date(now).toISOString(),
                  sessionTimerEndsAt: new Date(ends).toISOString(),
                  sessionTimerDurationSec: Math.max(5, durationSeconds),
                  sessionTimerPausedRemainingSec: undefined,
                  sessionTimerStatus: "running",
                  sessionTimerNotified: false,
                  updatedAt: new Date(now).toISOString(),
                }
              : a
          ),
          activityLogs: [
            makeLog(
              "appointments",
              "Timer Started",
              `Started ${Math.round(durationSeconds / 60 * 10) / 10} min session timer for ${cust?.name ?? "Guest"} (${apt.reference}).`
            ),
            ...prev.activityLogs,
          ].slice(0, 120),
        };
      });
      setNowMs(now);
    },
    [commit, makeLog]
  );

  const pauseSessionTimer = useCallback(
    (id: string) => {
      const now = Date.now();
      commit((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => {
          if (a.id !== id || a.sessionTimerStatus !== "running" || !a.sessionTimerEndsAt) return a;
          const remaining = Math.max(0, Math.ceil((Date.parse(a.sessionTimerEndsAt) - now) / 1000));
          return {
            ...a,
            sessionTimerStatus: "paused",
            sessionTimerPausedRemainingSec: remaining,
            updatedAt: new Date(now).toISOString(),
          };
        }),
      }));
    },
    [commit]
  );

  const resumeSessionTimer = useCallback(
    (id: string) => {
      const now = Date.now();
      commit((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => {
          if (a.id !== id || a.sessionTimerStatus !== "paused") return a;
          const rem = Math.max(1, a.sessionTimerPausedRemainingSec ?? 60);
          return {
            ...a,
            sessionTimerStatus: "running",
            sessionTimerEndsAt: new Date(now + rem * 1000).toISOString(),
            sessionTimerPausedRemainingSec: undefined,
            sessionTimerNotified: false,
            updatedAt: new Date(now).toISOString(),
          };
        }),
      }));
      setNowMs(now);
    },
    [commit]
  );

  const extendSessionTimer = useCallback(
    (id: string, extraSeconds: number) => {
      const now = Date.now();
      commit((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => {
          if (a.id !== id) return a;
          if (a.sessionTimerStatus === "paused") {
            return {
              ...a,
              sessionTimerPausedRemainingSec: (a.sessionTimerPausedRemainingSec ?? 0) + extraSeconds,
              sessionTimerDurationSec: (a.sessionTimerDurationSec ?? 0) + extraSeconds,
            };
          }
          const baseEnd = a.sessionTimerEndsAt && Date.parse(a.sessionTimerEndsAt) > now ? Date.parse(a.sessionTimerEndsAt) : now;
          return {
            ...a,
            sessionTimerEndsAt: new Date(baseEnd + extraSeconds * 1000).toISOString(),
            sessionTimerDurationSec: (a.sessionTimerDurationSec ?? 0) + extraSeconds,
            sessionTimerStatus: "running",
            sessionTimerNotified: false,
            updatedAt: new Date(now).toISOString(),
          };
        }),
      }));
      setNowMs(now);
    },
    [commit]
  );

  const stopSessionTimer = useCallback(
    (id: string, markCompleted = true) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const apt = prev.appointments.find((a) => a.id === id);
        if (!apt) return prev;
        const nextCustomers = markCompleted
          ? prev.customers.map((c) =>
              c.id === apt.customerId
                ? {
                    ...c,
                    lastVisit: apt.date,
                    loyaltyPoints: c.loyaltyPoints + Math.round(apt.totalAmount / 50),
                    status: "Active" as const,
                  }
                : c
            )
          : prev.customers;
        return {
          ...prev,
          customers: nextCustomers,
          appointments: prev.appointments.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status: markCompleted ? "Completed" : a.status,
                  sessionTimerStatus: "completed",
                  sessionTimerEndsAt: undefined,
                  sessionTimerPausedRemainingSec: undefined,
                  updatedAt: now,
                }
              : a
          ),
          activityLogs: [
            makeLog("appointments", markCompleted ? "Session Completed" : "Timer Stopped", `Ended session timer for ${apt.reference}.`),
            ...prev.activityLogs,
          ].slice(0, 120),
        };
      });
    },
    [commit, makeLog]
  );

  // Tick every second only when there is a running timer
  const hasRunningTimer = useMemo(
    () => state.appointments.some((a) => a.sessionTimerStatus === "running"),
    [state.appointments]
  );

  useEffect(() => {
    if (!hydrated || !hasRunningTimer) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [hydrated, hasRunningTimer]);

  // Automatically trigger notification + chime + toast when any timer reaches 00:00
  useEffect(() => {
    if (!hydrated) return;
    const newlyExpired = state.appointments.filter(
      (a) =>
        a.sessionTimerStatus === "running" &&
        a.sessionTimerEndsAt &&
        !a.sessionTimerNotified &&
        nowMs >= Date.parse(a.sessionTimerEndsAt)
    );
    if (newlyExpired.length === 0) return;

    playSpaChime();
    newlyExpired.forEach((apt) => {
      const cust = state.customers.find((c) => c.id === apt.customerId);
      const stf = state.staff.find((s) => s.id === apt.staffId);
      const srvName = state.services.find((s) => s.id === apt.serviceIds[0])?.name ?? "Spa Session";
      toast.warning(`Time Up: ${cust?.name ?? "Client"} (${apt.roomLabel ?? "Room"}) — ${srvName}`, {
        duration: 12000,
      });
      void stf;
    });

    setState((prev) => {
      const expiredIds = new Set(newlyExpired.map((x) => x.id));
      const newNotifs: AppNotification[] = newlyExpired.map((apt) => {
        const cust = prev.customers.find((c) => c.id === apt.customerId);
        const stf = prev.staff.find((s) => s.id === apt.staffId);
        const srvName = prev.services.find((s) => s.id === apt.serviceIds[0])?.name ?? "Spa Session";
        return {
          id: uid("ntf"),
          category: "Appointment",
          title: `Session Time Completed — ${cust?.name ?? "Client"}`,
          message: `${cust?.name ?? "Client"}'s ${srvName} session with ${stf?.name ?? "Therapist"} (${apt.roomLabel ?? "Room"}) has finished. Please attend or extend the timer.`,
          channels: ["in_system", "sms_whatsapp"],
          targetCustomerId: apt.customerId,
          refId: apt.id,
          read: false,
          createdAt: new Date().toISOString(),
        };
      });
      return {
        ...prev,
        lastUpdated: new Date().toISOString(),
        appointments: prev.appointments.map((a) =>
          expiredIds.has(a.id)
            ? { ...a, sessionTimerStatus: "overdue", sessionTimerNotified: true }
            : a
        ),
        notifications: [...newNotifs, ...prev.notifications],
        activityLogs: [
          ...newlyExpired.map((apt) =>
            makeLog("appointments", "Timer Ended", `Session time completed for ${apt.reference}.`)
          ),
          ...prev.activityLogs,
        ].slice(0, 120),
      };
    });
  }, [nowMs, hydrated, state.appointments, state.customers, state.staff, state.services, makeLog]);

  // --- MEMBERSHIPS ---
  const addMembershipPlan = useCallback((data: Omit<MembershipPlan, "id">) => {
    commit((prev) => ({
      ...prev,
      membershipPlans: [...prev.membershipPlans, { ...data, id: uid("plan") }],
      activityLogs: [makeLog("memberships", "Plan Created", `Created plan "${data.name}".`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const updateMembershipPlan = useCallback((id: string, patch: Partial<MembershipPlan>) => {
    commit((prev) => ({
      ...prev,
      membershipPlans: prev.membershipPlans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, [commit]);

  const deleteMembershipPlan = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      membershipPlans: prev.membershipPlans.filter((p) => p.id !== id),
    }));
  }, [commit]);

  const assignMembership = useCallback(
    (data: {
      customerId: string;
      planId: string;
      startDate: string;
      paymentMethod: PaymentMethod;
      pricePaid: number;
      membershipCode?: string;
      tier?: PlanTier;
      provideType?: MembershipProvideType;
      sessionsTotal?: number | null;
      walletTotal?: number;
      notes?: string;
    }): CustomerMembership => {
      const plan = state.membershipPlans.find((p) => p.id === data.planId) ?? state.membershipPlans[0];
      const customer = state.customers.find((c) => c.id === data.customerId);
      const expiryDate = format(addDays(parseISO(data.startDate), plan.durationDays), "yyyy-MM-dd");
      const code =
        data.membershipCode?.trim() ||
        `${state.settings.membershipIdPrefix}${1001 + state.customerMemberships.length + Math.floor(Math.random() * 10)}`;
      const isFuture = data.startDate > todayISO();
      const provideType: MembershipProvideType = data.provideType ?? plan.provideType ?? "sitting";
      const tier: PlanTier = data.tier ?? plan.tier ?? "Classic";
      const walletCredit =
        provideType === "wallet"
          ? data.walletTotal ?? plan.walletCreditAmount ?? data.pricePaid
          : undefined;
      const cm: CustomerMembership = {
        id: uid("cm"),
        membershipCode: code,
        customerId: data.customerId,
        planId: plan.id,
        tier,
        provideType,
        purchaseDate: todayISO(),
        startDate: data.startDate,
        expiryDate,
        status: isFuture ? "Upcoming" : "Active",
        pricePaid: data.pricePaid,
        sessionsTotal: provideType === "wallet" ? null : data.sessionsTotal !== undefined ? data.sessionsTotal : plan.usageLimit,
        sessionsUsed: 0,
        walletTotal: walletCredit,
        walletBalance: walletCredit,
        paymentMethod: data.paymentMethod,
        notes: data.notes,
        renewalHistory: [],
        usageHistory: [],
      };

      commit((prev) => {
        const items = [{ id: uid("li"), description: `${plan.name} Membership (${code})`, itemType: "membership" as const, refId: plan.id, qty: 1, unitPrice: data.pricePaid, total: data.pricePaid }];
        const calc = calculateInvoiceTotals({ items, discountAmount: 0, taxRate: prev.settings.taxRate, taxInclusive: prev.settings.taxInclusive });
        const inv: Invoice = {
          id: uid("inv"),
          invoiceNo: `${prev.settings.invoicePrefix}${501 + prev.invoices.length}`,
          customerId: data.customerId,
          membershipId: cm.id,
          date: todayISO(),
          items,
          subtotal: calc.subtotal,
          discountAmount: 0,
          taxRate: prev.settings.taxRate,
          taxAmount: calc.taxAmount,
          total: calc.total,
          paidAmount: calc.total,
          dueAmount: 0,
          status: "Paid",
          createdAt: new Date().toISOString(),
        };
        const txn: PaymentTransaction = {
          id: uid("txn"),
          invoiceId: inv.id,
          date: todayISO(),
          time: format(new Date(), "HH:mm"),
          amount: calc.total,
          method: data.paymentMethod,
          type: "Full",
          recordedBy: activeUser?.name ?? "Admin",
        };
        return {
          ...prev,
          customerMemberships: [cm, ...prev.customerMemberships],
          invoices: [inv, ...prev.invoices],
          transactions: [txn, ...prev.transactions],
          notifications: [
            {
              id: uid("ntf"),
              category: "Membership",
              title: "New Membership Activated",
              message: `${customer?.name ?? "Customer"} enrolled in ${plan.name} (${code}) valid until ${expiryDate}.`,
              channels: ["in_system", "email", "sms_whatsapp"],
              targetCustomerId: data.customerId,
              refId: cm.id,
              read: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ],
          activityLogs: [makeLog("memberships", "Membership Assigned", `Assigned ${plan.name} (${code}) to ${customer?.name ?? "Customer"}.`), ...prev.activityLogs].slice(0, 120),
        };
      });
      return cm;
    },
    [state.membershipPlans, state.customers, state.settings, state.customerMemberships.length, commit, activeUser, makeLog]
  );

  const renewMembership = useCallback(
    (membershipId: string, paymentMethod: PaymentMethod, amount?: number) => {
      commit((prev) => {
        const mem = prev.customerMemberships.find((m) => m.id === membershipId);
        if (!mem) return prev;
        const plan = prev.membershipPlans.find((p) => p.id === mem.planId);
        if (!plan) return prev;
        const cust = prev.customers.find((c) => c.id === mem.customerId);
        const renewAmount = amount ?? plan.price;
        const baseDate = mem.expiryDate >= todayISO() ? parseISO(mem.expiryDate) : new Date();
        const newExpiry = format(addDays(baseDate, plan.durationDays), "yyyy-MM-dd");

        const items = [{ id: uid("li"), description: `Renewal: ${plan.name} (${mem.membershipCode})`, itemType: "membership" as const, refId: plan.id, qty: 1, unitPrice: renewAmount, total: renewAmount }];
        const calc = calculateInvoiceTotals({ items, discountAmount: 0, taxRate: prev.settings.taxRate, taxInclusive: prev.settings.taxInclusive });
        const inv: Invoice = {
          id: uid("inv"),
          invoiceNo: `${prev.settings.invoicePrefix}${501 + prev.invoices.length}`,
          customerId: mem.customerId,
          membershipId: mem.id,
          date: todayISO(),
          items,
          subtotal: calc.subtotal,
          discountAmount: 0,
          taxRate: prev.settings.taxRate,
          taxAmount: calc.taxAmount,
          total: calc.total,
          paidAmount: calc.total,
          dueAmount: 0,
          status: "Paid",
          createdAt: new Date().toISOString(),
        };
        const txn: PaymentTransaction = {
          id: uid("txn"),
          invoiceId: inv.id,
          date: todayISO(),
          time: format(new Date(), "HH:mm"),
          amount: calc.total,
          method: paymentMethod,
          type: "Renewal",
          recordedBy: activeUser?.name ?? "Admin",
        };

        return {
          ...prev,
          customerMemberships: prev.customerMemberships.map((m) =>
            m.id === membershipId
              ? {
                  ...m,
                  expiryDate: newExpiry,
                  status: "Active",
                  pricePaid: m.pricePaid + renewAmount,
                  sessionsTotal: plan.usageLimit === null ? null : (m.sessionsTotal ?? 0) + plan.usageLimit,
                  renewalHistory: [
                    {
                      id: uid("rn"),
                      membershipId: m.id,
                      renewedOn: todayISO(),
                      previousExpiry: m.expiryDate,
                      newExpiry,
                      amount: renewAmount,
                      paymentMethod,
                      invoiceId: inv.id,
                      handledBy: activeUser?.name ?? "Admin",
                    },
                    ...m.renewalHistory,
                  ],
                }
              : m
          ),
          invoices: [inv, ...prev.invoices],
          transactions: [txn, ...prev.transactions],
          notifications: [
            {
              id: uid("ntf"),
              category: "Membership",
              title: "Membership Renewed",
              message: `${cust?.name ?? "Customer"}'s ${plan.name} (${mem.membershipCode}) renewed until ${newExpiry}.`,
              channels: ["in_system", "email", "sms_whatsapp"],
              targetCustomerId: mem.customerId,
              refId: mem.id,
              read: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ],
          activityLogs: [makeLog("memberships", "Membership Renewed", `Renewed ${mem.membershipCode} until ${newExpiry}.`), ...prev.activityLogs].slice(0, 120),
        };
      });
    },
    [commit, activeUser, makeLog]
  );

  const cancelMembership = useCallback((membershipId: string) => {
    commit((prev) => ({
      ...prev,
      customerMemberships: prev.customerMemberships.map((m) =>
        m.id === membershipId ? { ...m, status: "Cancelled" } : m
      ),
      activityLogs: [makeLog("memberships", "Membership Cancelled", `Cancelled membership ${membershipId}.`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const deleteMembership = useCallback((membershipId: string) => {
    commit((prev) => ({
      ...prev,
      customerMemberships: prev.customerMemberships.filter((m) => m.id !== membershipId),
    }));
  }, [commit]);

  const redeemMembershipSession = useCallback(
    (membershipId: string, serviceId: string, staffId?: string, notes?: string): { ok: boolean; error?: string } => {
      const mem = state.customerMemberships.find((m) => m.id === membershipId);
      if (!mem) return { ok: false, error: "Membership not found." };
      if (mem.status === "Cancelled") return { ok: false, error: "Cannot redeem from a cancelled membership." };
      if (daysUntilExpiry(mem.expiryDate) < 0) return { ok: false, error: "Membership has expired. Renew first to use benefits." };
      if (mem.sessionsTotal !== null && mem.sessionsUsed >= mem.sessionsTotal) {
        return { ok: false, error: `Usage limit reached (${mem.sessionsUsed}/${mem.sessionsTotal} sessions used).` };
      }

      const srv = state.services.find((s) => s.id === serviceId);
      commit((prev) => ({
        ...prev,
        customerMemberships: prev.customerMemberships.map((m) =>
          m.id === membershipId
            ? {
                ...m,
                sessionsUsed: m.sessionsUsed + 1,
                usageHistory: [
                  {
                    id: uid("mu"),
                    membershipId,
                    customerId: m.customerId,
                    serviceId,
                    usedAt: todayISO(),
                    sessionsUsed: 1,
                    staffId,
                    notes,
                  },
                  ...m.usageHistory,
                ],
              }
            : m
        ),
        activityLogs: [makeLog("memberships", "Session Redeemed", `Redeemed ${srv?.name ?? "service"} under ${mem.membershipCode}.`), ...prev.activityLogs].slice(0, 120),
      }));
      return { ok: true };
    },
    [state.customerMemberships, state.services, commit, makeLog]
  );

  const runExpiryNotifications = useCallback((): number => {
    const targets = state.customerMemberships.filter((m) => {
      if (m.status === "Cancelled") return false;
      const d = daysUntilExpiry(m.expiryDate);
      return d <= 30 && d >= -7;
    });
    if (targets.length === 0) return 0;

    commit((prev) => {
      const generated: AppNotification[] = targets.map((m) => {
        const cust = prev.customers.find((c) => c.id === m.customerId);
        const plan = prev.membershipPlans.find((p) => p.id === m.planId);
        const d = daysUntilExpiry(m.expiryDate);
        return {
          id: uid("ntf"),
          category: "Membership",
          title: d < 0 ? `Membership Expired: ${cust?.name ?? "Guest"}` : `Expiry Reminder (${d}d left): ${cust?.name ?? "Guest"}`,
          message:
            d < 0
              ? `${plan?.name ?? "Plan"} (${m.membershipCode}) expired ${Math.abs(d)} day(s) ago.`
              : `${plan?.name ?? "Plan"} (${m.membershipCode}) expires in ${d} day(s) on ${m.expiryDate}. Reminder queued via In-System, Email & WhatsApp.`,
          channels: ["in_system", "email", "sms_whatsapp"],
          targetCustomerId: m.customerId,
          refId: m.id,
          read: false,
          createdAt: new Date().toISOString(),
        };
      });
      return { ...prev, notifications: [...generated, ...prev.notifications] };
    });
    return targets.length;
  }, [state.customerMemberships, commit]);

  // --- BILLING ---
  const createInvoice = useCallback(
    (data: {
      customerId: string;
      appointmentId?: string;
      membershipId?: string;
      date?: string;
      items: Invoice["items"];
      discountCode?: string;
      discountAmount?: number;
      paidAmount?: number;
      paymentMethod?: PaymentMethod;
      notes?: string;
    }): Invoice => {
      const calc = calculateInvoiceTotals({
        items: data.items,
        discountAmount: data.discountAmount ?? 0,
        taxRate: state.settings.taxRate,
        taxInclusive: state.settings.taxInclusive,
      });
      const paid = Math.min(calc.total, data.paidAmount ?? 0);
      const due = Math.max(0, calc.total - paid);
      const inv: Invoice = {
        id: uid("inv"),
        invoiceNo: `${state.settings.invoicePrefix}${501 + state.invoices.length}`,
        customerId: data.customerId,
        appointmentId: data.appointmentId,
        membershipId: data.membershipId,
        date: data.date ?? todayISO(),
        items: data.items,
        subtotal: calc.subtotal,
        discountCode: data.discountCode,
        discountAmount: calc.discountAmount,
        taxRate: state.settings.taxRate,
        taxAmount: calc.taxAmount,
        total: calc.total,
        paidAmount: paid,
        dueAmount: due,
        status: due === 0 ? "Paid" : paid > 0 ? "Partial" : "Pending",
        notes: data.notes,
        createdAt: new Date().toISOString(),
      };

      commit((prev) => ({
        ...prev,
        invoices: [inv, ...prev.invoices],
        transactions:
          paid > 0
            ? [
                {
                  id: uid("txn"),
                  invoiceId: inv.id,
                  date: inv.date,
                  time: format(new Date(), "HH:mm"),
                  amount: paid,
                  method: data.paymentMethod ?? "Cash",
                  type: paid >= calc.total ? "Full" : "Partial",
                  recordedBy: activeUser?.name ?? "Admin",
                },
                ...prev.transactions,
              ]
            : prev.transactions,
        activityLogs: [makeLog("billing", "Invoice Created", `Generated ${inv.invoiceNo} for ₹${inv.total}.`), ...prev.activityLogs].slice(0, 120),
      }));
      return inv;
    },
    [state.settings, state.invoices.length, commit, activeUser, makeLog]
  );

  const recordPayment = useCallback(
    (
      invoiceId: string,
      amount: number,
      method: PaymentMethod,
      type?: PaymentTransaction["type"],
      referenceNo?: string,
      notes?: string
    ) => {
      commit((prev) => {
        const inv = prev.invoices.find((i) => i.id === invoiceId);
        if (!inv) return prev;
        const paidAmount = Math.min(inv.total, inv.paidAmount + amount);
        const dueAmount = Math.max(0, inv.total - paidAmount);
        const status: Invoice["status"] = dueAmount === 0 ? "Paid" : paidAmount > 0 ? "Partial" : "Pending";
        const txn: PaymentTransaction = {
          id: uid("txn"),
          invoiceId,
          date: todayISO(),
          time: format(new Date(), "HH:mm"),
          amount,
          method,
          type: type ?? (dueAmount === 0 ? "Full" : "Partial"),
          referenceNo,
          notes,
          recordedBy: activeUser?.name ?? "Admin",
        };
        return {
          ...prev,
          invoices: prev.invoices.map((i) =>
            i.id === invoiceId ? { ...i, paidAmount, dueAmount, status } : i
          ),
          transactions: [txn, ...prev.transactions],
          activityLogs: [makeLog("billing", "Payment Recorded", `Collected ₹${amount} via ${method} on ${inv.invoiceNo}.`), ...prev.activityLogs].slice(0, 120),
        };
      });
    },
    [commit, activeUser, makeLog]
  );

  const updateInvoiceStatus = useCallback((invoiceId: string, status: Invoice["status"]) => {
    commit((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) => (i.id === invoiceId ? { ...i, status } : i)),
    }));
  }, [commit]);

  const deleteInvoice = useCallback((invoiceId: string) => {
    commit((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== invoiceId),
      transactions: prev.transactions.filter((t) => t.invoiceId !== invoiceId),
    }));
  }, [commit]);

  const createRefund = useCallback((data: Omit<RefundRecord, "id" | "processedBy">) => {
    commit((prev) => ({
      ...prev,
      refunds: [{ ...data, id: uid("ref"), processedBy: activeUser?.name ?? "Admin" }, ...prev.refunds],
      invoices: prev.invoices.map((i) => (i.id === data.invoiceId && data.status === "Processed" ? { ...i, status: "Refunded" } : i)),
      activityLogs: [makeLog("billing", "Refund Logged", `Recorded ₹${data.amount} refund via ${data.method}.`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, activeUser, makeLog]);

  const updateRefund = useCallback((id: string, patch: Partial<RefundRecord>) => {
    commit((prev) => ({
      ...prev,
      refunds: prev.refunds.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, [commit]);

  const deleteRefund = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      refunds: prev.refunds.filter((r) => r.id !== id),
    }));
  }, [commit]);

  const addPromoCode = useCallback((data: Omit<PromoCode, "id">) => {
    commit((prev) => ({
      ...prev,
      promoCodes: [...prev.promoCodes, { ...data, id: uid("prm") }],
    }));
  }, [commit]);

  const updatePromoCode = useCallback((id: string, patch: Partial<PromoCode>) => {
    commit((prev) => ({
      ...prev,
      promoCodes: prev.promoCodes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, [commit]);

  const deletePromoCode = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      promoCodes: prev.promoCodes.filter((p) => p.id !== id),
    }));
  }, [commit]);

  // --- STAFF & LEAVES ---
  const addStaff = useCallback((data: Omit<StaffMember, "id">) => {
    commit((prev) => ({
      ...prev,
      staff: [...prev.staff, { ...data, id: uid("stf") }],
      activityLogs: [makeLog("staff", "Staff Added", `Added staff member ${data.name}.`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const updateStaff = useCallback((id: string, patch: Partial<StaffMember>) => {
    commit((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, [commit]);

  const deleteStaff = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
  }, [commit]);

  const addLeave = useCallback((data: Omit<StaffLeave, "id">) => {
    commit((prev) => ({
      ...prev,
      leaves: [{ ...data, id: uid("lv") }, ...prev.leaves],
      activityLogs: [makeLog("staff", "Leave Recorded", `Added ${data.type} leave (${data.startDate} to ${data.endDate}).`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const updateLeave = useCallback((id: string, patch: Partial<StaffLeave>) => {
    commit((prev) => ({
      ...prev,
      leaves: prev.leaves.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }, [commit]);

  const deleteLeave = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      leaves: prev.leaves.filter((l) => l.id !== id),
    }));
  }, [commit]);

  // --- NOTIFICATIONS & INQUIRIES ---
  const pushNotification = useCallback(
    (data: {
      category: NotificationCategory;
      title: string;
      message: string;
      channels?: NotificationChannel[];
      targetCustomerId?: string;
      refId?: string;
    }) => {
      commit((prev) => ({
        ...prev,
        notifications: [
          {
            id: uid("ntf"),
            category: data.category,
            title: data.title,
            message: data.message,
            channels: data.channels ?? ["in_system"],
            targetCustomerId: data.targetCustomerId,
            refId: data.refId,
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
    },
    [commit]
  );

  const markNotificationRead = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, [commit]);

  const markAllNotificationsRead = useCallback(() => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [commit]);

  const deleteNotification = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  }, [commit]);

  const clearNotifications = useCallback(() => {
    commit((prev) => ({ ...prev, notifications: [] }));
  }, [commit]);

  const updateNotificationTemplate = useCallback((id: string, patch: Partial<NotificationTemplate>) => {
    commit((prev) => ({
      ...prev,
      notificationTemplates: prev.notificationTemplates.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, [commit]);

  const addInquiry = useCallback((data: Omit<ContactInquiry, "id" | "createdAt" | "status">) => {
    commit((prev) => ({
      ...prev,
      inquiries: [{ ...data, id: uid("inq"), createdAt: new Date().toISOString(), status: "New" }, ...prev.inquiries],
      notifications: [
        {
          id: uid("ntf"),
          category: "Contact",
          title: "New Website Inquiry",
          message: `${data.name}: "${data.subject}"`,
          channels: ["in_system", "email"],
          read: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
  }, [commit]);

  const updateInquiryStatus = useCallback((id: string, status: ContactInquiry["status"]) => {
    commit((prev) => ({
      ...prev,
      inquiries: prev.inquiries.map((i) => (i.id === id ? { ...i, status } : i)),
    }));
  }, [commit]);

  const deleteInquiry = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      inquiries: prev.inquiries.filter((i) => i.id !== id),
    }));
  }, [commit]);

  // --- EXPENSES ---
  const addExpenseCategory = useCallback((data: Omit<ExpenseCategory, "id">) => {
    commit((prev) => ({
      ...prev,
      expenseCategories: [...prev.expenseCategories, { ...data, id: uid("ec") }],
    }));
  }, [commit]);

  const updateExpenseCategory = useCallback((id: string, patch: Partial<ExpenseCategory>) => {
    commit((prev) => ({
      ...prev,
      expenseCategories: prev.expenseCategories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, [commit]);

  const deleteExpenseCategory = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      expenseCategories: prev.expenseCategories.filter((c) => c.id !== id),
    }));
  }, [commit]);

  const addExpense = useCallback((data: Omit<Expense, "id" | "createdBy">) => {
    commit((prev) => ({
      ...prev,
      expenses: [{ ...data, id: uid("exp"), createdBy: activeUser?.name ?? "Admin" }, ...prev.expenses],
      activityLogs: [makeLog("expenses", "Expense Added", `Added ₹${data.amount} expense: ${data.title}.`), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, activeUser, makeLog]);

  const updateExpense = useCallback((id: string, patch: Partial<Expense>) => {
    commit((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }, [commit]);

  const deleteExpense = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, [commit]);

  // --- ROLES & USERS ---
  const addRole = useCallback((data: Omit<Role, "id">) => {
    commit((prev) => ({
      ...prev,
      roles: [...prev.roles, { ...data, id: uid("role") }],
    }));
  }, [commit]);

  const updateRole = useCallback((id: string, patch: Partial<Role>) => {
    commit((prev) => ({
      ...prev,
      roles: prev.roles.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, [commit]);

  const deleteRole = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      roles: prev.roles.filter((r) => r.id !== id || r.isSystem),
    }));
  }, [commit]);

  const addUser = useCallback((data: Omit<AppUser, "id" | "lastLogin">) => {
    commit((prev) => ({
      ...prev,
      users: [...prev.users, { ...data, id: uid("user"), lastLogin: new Date().toISOString() }],
    }));
  }, [commit]);

  const updateUser = useCallback((id: string, patch: Partial<AppUser>) => {
    commit((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
  }, [commit]);

  const deleteUser = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== id),
    }));
  }, [commit]);

  // --- SETTINGS ---
  const updateSettings = useCallback((patch: Partial<SystemSettings>) => {
    commit((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      activityLogs: [makeLog("settings", "Settings Updated", "Updated system configuration."), ...prev.activityLogs].slice(0, 120),
    }));
  }, [commit, makeLog]);

  const value: SpaContextValue = {
    state,
    hydrated,
    nowMs,
    activeUser,
    activeRole,
    can,
    setActiveUser,
    refreshTimestamp,
    resetDemoData,
    exportBackupJSON,
    importBackupJSON,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addCustomerNote,
    deleteCustomerNote,
    addServiceCategory,
    updateServiceCategory,
    deleteServiceCategory,
    addService,
    updateService,
    deleteService,
    addPackage,
    updatePackage,
    deletePackage,
    createAppointment,
    updateAppointment,
    updateAppointmentStatus,
    deleteAppointment,
    startSessionTimer,
    pauseSessionTimer,
    resumeSessionTimer,
    extendSessionTimer,
    stopSessionTimer,
    addMembershipPlan,
    updateMembershipPlan,
    deleteMembershipPlan,
    assignMembership,
    renewMembership,
    cancelMembership,
    deleteMembership,
    redeemMembershipSession,
    runExpiryNotifications,
    createInvoice,
    recordPayment,
    updateInvoiceStatus,
    deleteInvoice,
    createRefund,
    updateRefund,
    deleteRefund,
    addPromoCode,
    updatePromoCode,
    deletePromoCode,
    addStaff,
    updateStaff,
    deleteStaff,
    addLeave,
    updateLeave,
    deleteLeave,
    pushNotification,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
    updateNotificationTemplate,
    addInquiry,
    updateInquiryStatus,
    deleteInquiry,
    addExpenseCategory,
    updateExpenseCategory,
    deleteExpenseCategory,
    addExpense,
    updateExpense,
    deleteExpense,
    addRole,
    updateRole,
    deleteRole,
    addUser,
    updateUser,
    deleteUser,
    updateSettings,
  };

  return <SpaContext.Provider value={value}>{children}</SpaContext.Provider>;
}

export function useSpa() {
  const ctx = useContext(SpaContext);
  if (!ctx) throw new Error("useSpa must be used within SpaProvider");
  return ctx;
}
