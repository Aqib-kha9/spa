"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, X, AlertTriangle, Search } from "lucide-react";
import { cn, getInitials, statusBadgeClass } from "@/lib/utils";

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "gold";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 rounded-full cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap";
  const variants = {
    primary: "bg-[#16110d] text-white hover:bg-[#2b2119] shadow-sm",
    secondary: "bg-white text-[#171412] border border-[#e6e0d6] hover:bg-[#f5f3ee]",
    ghost: "text-[#6f665d] hover:bg-[#f5f3ee] hover:text-[#171412]",
    danger: "bg-[#fdecee] text-[#d4556b] border border-[#f7d0d7] hover:bg-[#fad8de]",
    gold: "bg-[#fdf4e8] text-[#b87a28] border border-[#f4dfc0] hover:bg-[#faecd6]",
  };
  const sizes = {
    sm: "text-xs px-3.5 py-1.5",
    md: "text-sm px-5 py-2.5",
    lg: "text-sm px-6 py-3",
  };
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const hasCustomBg = className ? /\bbg-/.test(className) : false;
  return (
    <div
      className={cn(
        hasCustomBg ? "" : "bg-white",
        "rounded-3xl border border-[#ede9e2] shadow-[0_2px_16px_rgba(22,17,13,0.03)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function KpiCard({
  icon,
  tone = "green",
  value,
  label,
  sublabel,
  href,
  onClick,
}: {
  icon: React.ReactNode;
  tone?: "green" | "amber" | "rose" | "blue" | "lavender";
  value: string | number;
  label: string;
  sublabel?: string;
  href?: string;
  onClick?: () => void;
}) {
  const tones = {
    green: "bg-[#ebf6ee] text-[#2e8b57]",
    amber: "bg-[#fdf2e4] text-[#c88a38]",
    rose: "bg-[#fdecee] text-[#d4556b]",
    blue: "bg-[#eaf3fe] text-[#3b82c6]",
    lavender: "bg-[#f2eefc] text-[#7b57c2]",
  };

  const inner = (
    <div className="bg-white rounded-2xl border border-[#ede9e2] p-5 hover:border-[#dfd6c8] transition-all duration-200 hover:shadow-[0_6px_24px_rgba(22,17,13,0.05)] flex flex-col justify-between h-full">
      <div className="flex items-start gap-3.5">
        <div className={cn("w-11 h-11 rounded-full flex items-center justify-center shrink-0", tones[tone])}>
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-2xl font-bold tracking-tight text-[#171412] leading-tight truncate">{value}</div>
          <div className="text-xs font-medium text-[#6f665d] mt-1">{label}</div>
          {sublabel && <div className="text-[11px] text-[#9a9086] mt-0.5 leading-snug">{sublabel}</div>}
        </div>
      </div>
      {(href || onClick) && (
        <div className="mt-4 pt-3 border-t border-[#f3efe8] flex items-center justify-between text-xs font-medium text-[#6f665d] group-hover:text-[#171412]">
          <span>See Details</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="group block h-full">
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button onClick={onClick} className="group block w-full text-left h-full cursor-pointer">
        {inner}
      </button>
    );
  }
  return inner;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        statusBadgeClass(status),
        className
      )}
    >
      {status}
    </span>
  );
}

export function PillTabs<T extends string>({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { value: T; label: string; count?: number }[];
  active: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 border",
              isActive
                ? "bg-[#16110d] text-white border-[#16110d] shadow-sm"
                : "bg-white text-[#6f665d] border-[#e8e2d8] hover:bg-[#f5f3ee] hover:text-[#171412]"
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-full text-[10px]",
                  isActive ? "bg-white/20 text-white" : "bg-[#f5f3ee] text-[#6f665d]"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function CircleAction({
  tone = "blue",
  title,
  onClick,
  children,
}: {
  tone?: "blue" | "green" | "rose" | "amber";
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const tones = {
    blue: "bg-[#eaf3fe] text-[#3b82c6] hover:bg-[#d8e9fd]",
    green: "bg-[#ebf6ee] text-[#2e8b57] hover:bg-[#d6eedd]",
    rose: "bg-[#fdecee] text-[#d4556b] hover:bg-[#fad6dc]",
    amber: "bg-[#fdf2e4] text-[#c88a38] hover:bg-[#f8e3c7]",
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer",
        tones[tone]
      )}
    >
      {children}
    </button>
  );
}

export function Avatar({
  src,
  name,
  size = "md",
  online,
}: {
  src?: string;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  online?: boolean;
}) {
  const sizes = {
    sm: "w-7 h-7 text-[10px]",
    md: "w-9 h-9 text-xs",
    lg: "w-11 h-11 text-sm",
    xl: "w-16 h-16 text-lg",
  };
  return (
    <div className={cn("relative shrink-0 rounded-full", sizes[size])}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          className="w-full h-full object-cover rounded-full border border-[#ede9e2]"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <div className="w-full h-full rounded-full bg-[#fdf2e4] text-[#b87a28] font-semibold flex items-center justify-center border border-[#f2dfc4]">
          {getInitials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white",
            online ? "bg-[#2e8b57]" : "bg-[#d4556b]"
          )}
        />
      )}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Search here...",
  className,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="w-4 h-4 text-[#9a9086] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white border border-[#e8e2d8] rounded-full pl-10 pr-4 py-2 text-sm text-[#171412] placeholder:text-[#9a9086] focus:outline-none focus:border-[#c88a38] focus:ring-2 focus:ring-[#fdf4e8] transition"
      />
    </div>
  );
}

export function Input({
  label,
  error,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-[#5a5149]">{label}</label>}
      <input
        className={cn(
          "w-full bg-[#faf9f6] border border-[#e6e0d6] rounded-xl px-3.5 py-2.5 text-sm text-[#171412] placeholder:text-[#a89e94] focus:outline-none focus:bg-white focus:border-[#c88a38] focus:ring-2 focus:ring-[#fdf4e8] transition",
          error && "border-[#d4556b]",
          className
        )}
        {...props}
      />
      {error && <p className="text-[11px] text-[#d4556b]">{error}</p>}
    </div>
  );
}

export function Select({
  label,
  children,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-[#5a5149]">{label}</label>}
      <select
        className={cn(
          "w-full bg-[#faf9f6] border border-[#e6e0d6] rounded-xl px-3.5 py-2.5 text-sm text-[#171412] focus:outline-none focus:bg-white focus:border-[#c88a38] focus:ring-2 focus:ring-[#fdf4e8] transition",
          className
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Textarea({
  label,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-[#5a5149]">{label}</label>}
      <textarea
        className={cn(
          "w-full bg-[#faf9f6] border border-[#e6e0d6] rounded-xl px-3.5 py-2.5 text-sm text-[#171412] placeholder:text-[#a89e94] focus:outline-none focus:bg-white focus:border-[#c88a38] focus:ring-2 focus:ring-[#fdf4e8] transition resize-y min-h-[80px]",
          className
        )}
        {...props}
      />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 cursor-pointer"
    >
      <span
        className={cn(
          "w-10 h-5.5 rounded-full p-0.5 transition-colors flex items-center",
          checked ? "bg-[#16110d]" : "bg-[#dfd8cd]"
        )}
      >
        <span
          className={cn(
            "w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-4.5" : "translate-x-0"
          )}
        />
      </span>
      {label && <span className="text-xs font-medium text-[#5a5149]">{label}</span>}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-2xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) {
      document.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16110d]/40 backdrop-blur-[2px]">
      <div
        className={cn(
          "bg-white rounded-3xl w-full shadow-2xl border border-[#ede9e2] max-h-[90vh] flex flex-col overflow-hidden",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between px-6 py-5 border-b border-[#f0ece5]">
          <div>
            <h3 className="text-lg font-bold text-[#171412]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6f665d] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f5f3ee] hover:bg-[#ebe6dd] flex items-center justify-center text-[#6f665d] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm Delete",
  message = "Are you sure you want to permanently remove this record? This action cannot be undone.",
  confirmLabel = "Delete",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5 bg-[#fdecee] border border-[#f7d0d7] rounded-2xl p-4">
          <AlertTriangle className="w-5 h-5 text-[#d4556b] shrink-0 mt-0.5" />
          <p className="text-sm text-[#7e2c3b]">{message}</p>
        </div>
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-14 px-6 text-center flex flex-col items-center">
      <div className="w-14 h-14 rounded-full bg-[#f5f3ee] text-[#9a9086] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h4 className="text-sm font-bold text-[#171412]">{title}</h4>
      <p className="text-xs text-[#6f665d] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
