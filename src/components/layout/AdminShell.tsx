"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  CalendarDays,
  CreditCard,
  ReceiptIndianRupee,
  UserCheck,
  Bell,
  Wallet,
  BarChart3,
  ShieldCheck,
  Settings,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Globe,
  Menu,
  X,
  CheckCheck,
  ArrowRight,
  Flower2,
  Timer,
  TrendingUp,
} from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import type { ModuleKey } from "@/types";
import { cn, formatDateTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/Primitives";
import { ActiveTimerDock } from "@/components/appointments/ActiveTimerDock";

interface NavGroup {
  label: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    module: ModuleKey;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, module: "dashboard" }],
  },
  {
    label: "Services & Bookings",
    items: [
      { href: "/admin/appointments", label: "Appointments", icon: CalendarDays, module: "appointments" },
      { href: "/admin/services", label: "Services & Packages", icon: Sparkles, module: "services" },
      { href: "/admin/memberships", label: "Memberships", icon: CreditCard, module: "memberships" },
    ],
  },
  {
    label: "Clients & Staff",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users, module: "customers" },
      { href: "/admin/staff", label: "Staff & Therapists", icon: UserCheck, module: "staff" },
    ],
  },
  {
    label: "Finance & Insights",
    items: [
      { href: "/admin/sales", label: "Sales & Collections", icon: TrendingUp, module: "billing" },
      { href: "/admin/billing", label: "Billing & Payments", icon: ReceiptIndianRupee, module: "billing" },
      { href: "/admin/expenses", label: "Expenses", icon: Wallet, module: "expenses" },
      { href: "/admin/reports", label: "Reports & Worksheets", icon: BarChart3, module: "reports" },
    ],
  },
  {
    label: "System & Access",
    items: [
      { href: "/admin/notifications", label: "Notifications", icon: Bell, module: "notifications" },
      { href: "/admin/roles", label: "Roles & Access", icon: ShieldCheck, module: "roles" },
      { href: "/admin/settings", label: "Settings", icon: Settings, module: "settings" },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    activeUser,
    activeRole,
    can,
    setActiveUser,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSpa();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const activeTimerCount = useMemo(
    () =>
      state.appointments.filter(
        (a) =>
          a.sessionTimerStatus === "running" ||
          a.sessionTimerStatus === "paused" ||
          a.sessionTimerStatus === "overdue"
      ).length,
    [state.appointments]
  );

  const overdueTimerCount = useMemo(
    () => state.appointments.filter((a) => a.sessionTimerStatus === "overdue").length,
    [state.appointments]
  );

  const pageTitle = useMemo(() => {
    if (pathname === "/admin") return "Welcome to Dashboard";
    if (pathname.startsWith("/admin/customers")) return "Customer Management";
    if (pathname.startsWith("/admin/services")) return "Services & Packages";
    if (pathname.startsWith("/admin/appointments")) return "Appointments & Booking";
    if (pathname.startsWith("/admin/memberships")) return "Membership Management";
    if (pathname.startsWith("/admin/sales")) return "Sales & Collections";
    if (pathname.startsWith("/admin/billing")) return "Payment & Billing";
    if (pathname.startsWith("/admin/staff")) return "Staff & Therapists";
    if (pathname.startsWith("/admin/notifications")) return "Notifications & Reminders";
    if (pathname.startsWith("/admin/expenses")) return "Expense Management";
    if (pathname.startsWith("/admin/reports")) return "Worksheets & Reports";
    if (pathname.startsWith("/admin/roles")) return "Roles & Access Control";
    if (pathname.startsWith("/admin/settings")) return "System Settings";
    return "Admin Dashboard";
  }, [pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; title: string; subtitle: string; href: string }[] = [];

    state.customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.mobile.includes(q) || c.email.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((c) => results.push({ type: "Customer", title: c.name, subtitle: c.mobile, href: "/admin/customers" }));

    state.appointments
      .filter((a) => a.reference.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((a) => results.push({ type: "Booking", title: a.reference, subtitle: `${a.date} · ${a.status}`, href: "/admin/appointments" }));

    state.services
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((s) => results.push({ type: "Service", title: s.name, subtitle: `₹${s.price} · ${s.duration} min`, href: "/admin/services" }));

    state.customerMemberships
      .filter((m) => m.membershipCode.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((m) => results.push({ type: "Membership", title: m.membershipCode, subtitle: m.expiryDate, href: "/admin/memberships" }));

    state.staff
      .filter((st) => st.name.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((st) => results.push({ type: "Staff", title: st.name, subtitle: st.designation, href: "/admin/staff" }));

    return results.slice(0, 8);
  }, [searchQuery, state.customers, state.appointments, state.services, state.customerMemberships, state.staff]);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#ede9e2]">
      {/* Brand header */}
      <div className={cn("flex items-center justify-between px-5 py-5", collapsed && "px-3 justify-center")}>
        <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#16110d] text-[#e7be82] flex items-center justify-center shrink-0">
            <Flower2 className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-bold text-[12.5px] tracking-tight text-[#171412] leading-tight whitespace-nowrap">
                {state.settings.businessName}
              </div>
              <div className="text-[10px] font-medium text-[#9a9086] tracking-wide uppercase">
                Spa Management
              </div>
            </div>
          )}
        </Link>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            className="hidden lg:flex w-7 h-7 rounded-full hover:bg-[#f5f3ee] items-center justify-center text-[#6f665d] cursor-pointer"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden w-8 h-8 rounded-full hover:bg-[#f5f3ee] flex items-center justify-center text-[#6f665d]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          title="Expand sidebar"
          className="hidden lg:flex mx-auto mb-2 w-8 h-8 rounded-full bg-[#f5f3ee] items-center justify-center text-[#6f665d] cursor-pointer"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {NAV_GROUPS.map((group, gi) => {
          const visibleItems = group.items.filter((item) => can(item.module, "view"));
          if (visibleItems.length === 0) return null;
          return (
            <div key={gi} className="space-y-1">
              {group.label && !collapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#a89e94]">
                  {group.label}
                </div>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] font-medium transition-all",
                      collapsed && "justify-center px-0 w-10 h-10 mx-auto",
                      isActive
                        ? "bg-[#fdf4e8] text-[#c88a38] font-semibold"
                        : "text-[#6f665d] hover:bg-[#f7f5f1] hover:text-[#171412]"
                    )}
                  >
                    <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#c88a38]" : "text-[#8e8378]")} />
                    {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                    {!collapsed && item.module === "notifications" && unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#d4556b] text-white">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom section matching visual reference: staff avatars + quick link to public website */}
      {!collapsed && (
        <div className="p-4 border-t border-[#f0ece5] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex -space-x-2">
              {state.staff.slice(0, 4).map((st) => (
                <div key={st.id} title={`${st.name} (${st.status})`}>
                  <Avatar src={st.avatar} name={st.name} size="sm" online={st.status === "Active"} />
                </div>
              ))}
              {state.staff.length > 4 && (
                <Link
                  href="/admin/staff"
                  className="w-7 h-7 rounded-full bg-[#f5f3ee] border border-white flex items-center justify-center text-[10px] font-semibold text-[#6f665d]"
                >
                  +{state.staff.length - 4}
                </Link>
              )}
            </div>
            <span className="text-[10px] font-medium text-[#2e8b57]">● Live Team</span>
          </div>

          <Link
            href="/"
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#f7f5f1] hover:bg-[#efeae2] border border-[#ebe5dc] text-xs font-semibold text-[#171412] transition"
          >
            <span className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-[#c88a38]" />
              Public Booking Site
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#9a9086]" />
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f5f1] flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen",
          collapsed ? "w-[74px]" : "w-[268px]"
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[265px] h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-[#16110d]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar matching visual reference */}
        <header className="sticky top-0 z-30 bg-[#f7f5f1]/90 backdrop-blur-md px-4 lg:px-7 pt-4 pb-3">
          <div className="bg-white rounded-2xl border border-[#ede9e2] px-4 lg:px-6 py-3 flex items-center justify-between gap-4 shadow-[0_2px_12px_rgba(22,17,13,0.03)]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden w-9 h-9 rounded-full bg-[#f5f3ee] flex items-center justify-center text-[#171412]"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg lg:text-xl font-bold tracking-tight text-[#171412] truncate">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Global Search */}
              <div className="relative hidden md:block w-52 xl:w-72">
                <Search className="w-4 h-4 text-[#9a9086] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Search clients, bookings, services..."
                  className="w-full bg-[#f8f6f2] border border-[#ebe5dc] rounded-full pl-10 pr-4 py-2 text-xs text-[#171412] placeholder:text-[#9a9086] focus:outline-none focus:bg-white focus:border-[#c88a38] transition"
                />
                {searchFocused && searchQuery.trim() && (
                  <div className="absolute right-0 mt-2 w-full bg-white rounded-2xl border border-[#ede9e2] shadow-xl overflow-hidden z-50">
                    {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-[#9a9086]">No matches found.</div>
                    ) : (
                      searchResults.map((r, i) => (
                        <button
                          key={i}
                          type="button"
                          onMouseDown={() => {
                            router.push(r.href);
                            setSearchQuery("");
                          }}
                          className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#faf8f4] text-left border-b border-[#f5f2ec] last:border-0 cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#171412]">{r.title}</div>
                            <div className="text-[11px] text-[#9a9086]">{r.subtitle}</div>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#f5f3ee] text-[#6f665d]">
                            {r.type}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Active Room Timer Pill */}
              {activeTimerCount > 0 && (
                <Link
                  href="/admin"
                  className={cn(
                    "hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition whitespace-nowrap",
                    overdueTimerCount > 0
                      ? "bg-[#fdecee] border-[#f7d0d7] text-[#d4556b] animate-pulse"
                      : "bg-[#fdf4e8] border-[#f2dfc0] text-[#b87a28]"
                  )}
                >
                  <Timer className="w-3.5 h-3.5" />
                  {overdueTimerCount > 0
                    ? `${overdueTimerCount} Time Up`
                    : `${activeTimerCount} Active`}
                </Link>
              )}

              {/* Paired Icon Pill (Bell + Settings) matching screenshot */}
              <div className="flex items-center bg-[#f8f6f2] border border-[#ebe5dc] rounded-full p-1">
                <div className="relative">
                  <button
                    onClick={() => {
                      setNotifOpen((o) => !o);
                      setRoleMenuOpen(false);
                    }}
                    title="Notifications"
                    className="relative w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-[#5a5149] cursor-pointer transition"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#d4556b]" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-3xl border border-[#ede9e2] shadow-2xl overflow-hidden z-50">
                      <div className="px-5 py-3.5 border-b border-[#f0ece5] flex items-center justify-between">
                        <span className="text-sm font-bold text-[#171412]">
                          Notifications ({unreadCount} unread)
                        </span>
                        <button
                          onClick={() => markAllNotificationsRead()}
                          className="text-[11px] font-semibold text-[#c88a38] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" /> Mark all
                        </button>
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-[#f5f2ec]">
                        {state.notifications.slice(0, 6).map((n) => (
                          <button
                            key={n.id}
                            onClick={() => markNotificationRead(n.id)}
                            className={cn(
                              "w-full text-left px-5 py-3 hover:bg-[#faf8f4] transition cursor-pointer",
                              !n.read && "bg-[#fdf8f0]"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-[#171412]">{n.title}</span>
                              {!n.read && <span className="w-2 h-2 rounded-full bg-[#c88a38] mt-1 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[#6f665d] mt-1 line-clamp-2">{n.message}</p>
                            <span className="text-[10px] text-[#a89e94] mt-1 block">
                              {formatDateTime(n.createdAt)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <Link
                        href="/admin/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block text-center py-3 text-xs font-semibold text-[#16110d] bg-[#faf8f4] hover:bg-[#f2ede5] border-t border-[#f0ece5]"
                      >
                        View all notifications →
                      </Link>
                    </div>
                  )}
                </div>

                {can("settings", "view") && (
                  <Link
                    href="/admin/settings"
                    title="Settings"
                    className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-[#5a5149] transition"
                  >
                    <Settings className="w-4 h-4" />
                  </Link>
                )}
              </div>

              {/* User Profile + Live Role Switcher */}
              <div className="relative">
                <button
                  onClick={() => {
                    setRoleMenuOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-full hover:bg-[#f8f6f2] transition cursor-pointer"
                >
                  <Avatar src={activeUser?.avatar} name={activeUser?.name ?? "Admin"} size="md" />
                  <div className="hidden sm:block text-left">
                    <div className="text-xs font-bold text-[#171412] leading-tight">
                      {activeUser?.name}
                    </div>
                    <div className="text-[10px] text-[#9a9086] leading-tight">
                      {activeRole?.name}
                    </div>
                  </div>
                </button>

                {roleMenuOpen && (
                  <div className="absolute right-0 mt-3 w-64 bg-white rounded-3xl border border-[#ede9e2] shadow-2xl overflow-hidden z-50 p-2">
                    <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#a89e94]">
                      Switch Active Role (Demo)
                    </div>
                    {state.users.map((u) => {
                      const r = state.roles.find((role) => role.id === u.roleId);
                      const isCurrent = u.id === activeUser?.id;
                      return (
                        <button
                          key={u.id}
                          onClick={() => {
                            setActiveUser(u.id);
                            setRoleMenuOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-left transition cursor-pointer",
                            isCurrent ? "bg-[#fdf4e8]" : "hover:bg-[#f7f5f1]"
                          )}
                        >
                          <Avatar src={u.avatar} name={u.name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#171412] truncate">{u.name}</div>
                            <div className="text-[10px] text-[#6f665d] truncate">{r?.name}</div>
                          </div>
                          {isCurrent && <span className="w-2 h-2 rounded-full bg-[#c88a38]" />}
                        </button>
                      );
                    })}
                    <div className="border-t border-[#f0ece5] mt-2 pt-2">
                      <Link
                        href="/"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-semibold text-[#171412] hover:bg-[#f7f5f1]"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#c88a38]" />
                        Open Public Website
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 lg:px-7 pb-24 pt-1">{children}</main>
      </div>
      <ActiveTimerDock />
    </div>
  );
}
