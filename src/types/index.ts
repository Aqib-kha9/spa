// Complete TypeScript schema for all 13 modules of the Spa & Massage Parlour Management System

export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Checked-In"
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "No-Show";

export type BookingSource = "online" | "counter" | "walk-in";

export type PaymentMethod =
  | "Cash"
  | "UPI"
  | "Debit/Credit Card"
  | "Online Payment Gateway"
  | "Bank Transfer";

export type MembershipValidity =
  | "Monthly"
  | "Quarterly"
  | "Half-Yearly"
  | "Yearly"
  | "Custom";

export type MembershipStatus =
  | "Active"
  | "Expiring Soon"
  | "Expired"
  | "Upcoming"
  | "Cancelled";

export type CustomerTag = "Regular" | "VIP" | "New" | "Inactive";

export type StaffRoleTitle =
  | "Senior Therapist"
  | "Therapist"
  | "Receptionist"
  | "Spa Manager"
  | "Owner / Admin";

export type ModuleKey =
  | "dashboard"
  | "customers"
  | "services"
  | "appointments"
  | "memberships"
  | "billing"
  | "staff"
  | "notifications"
  | "expenses"
  | "reports"
  | "roles"
  | "settings";

export interface PermissionSet {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
}

export interface Role {
  id: string;
  name: string;
  slug: string;
  description: string;
  isSystem?: boolean;
  permissions: Record<ModuleKey, PermissionSet>;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: string;
  staffId?: string;
  avatar: string;
  status: "Active" | "Inactive";
  lastLogin: string;
}

export interface CustomerNote {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  gender: "Female" | "Male" | "Other";
  dob?: string;
  address?: string;
  preferredStaffId?: string;
  preferences: string;
  allergies?: string;
  tags: CustomerTag[];
  loyaltyPoints: number;
  joinedDate: string;
  lastVisit?: string;
  notes: CustomerNote[];
  status: "Active" | "Inactive";
}

export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface SpaService {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  benefits: string[];
  duration: number; // minutes
  price: number;
  taxable: boolean;
  eligibleStaffIds: string[];
  onlineBookingEnabled: boolean;
  available: boolean;
  featured?: boolean;
  image: string;
}

export interface ServicePackage {
  id: string;
  name: string;
  description: string;
  serviceIds: string[];
  packagePrice: number;
  duration: number; // total minutes
  onlineBookingEnabled: boolean;
  available: boolean;
  eligibleStaffIds: string[];
  featured?: boolean;
  image: string;
}

export interface WorkingHoursDay {
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  isOff: boolean;
  start: string; // HH:mm
  end: string; // HH:mm
}

export interface StaffLeave {
  id: string;
  staffId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  type: "Casual" | "Sick" | "Vacation" | "Emergency";
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface StaffMember {
  id: string;
  name: string;
  designation: StaffRoleTitle;
  mobile: string;
  email: string;
  avatar: string;
  specialization: string;
  assignedServiceIds: string[];
  workingHours: WorkingHoursDay[];
  status: "Active" | "On Leave" | "Inactive";
  joinDate: string;
  commissionRate: number; // %
  rating: number;
  bio: string;
}

export type PlanTier = "Classic" | "Premium" | "Exotic";

export type MembershipProvideType = "sitting" | "wallet";

export type SessionTimerStatus = "idle" | "running" | "paused" | "overdue" | "completed";

export interface Appointment {
  id: string;
  reference: string;
  customerId: string;
  serviceIds: string[];
  packageId?: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  duration: number; // minutes
  source: BookingSource;
  status: AppointmentStatus;
  totalAmount: number;
  advancePaid: number;
  paymentMode?: PaymentMethod;
  membershipId?: string;
  notes?: string;
  cancelReason?: string;
  roomLabel?: string;
  sessionTimerStartedAt?: string;
  sessionTimerEndsAt?: string;
  sessionTimerDurationSec?: number;
  sessionTimerPausedRemainingSec?: number;
  sessionTimerStatus?: SessionTimerStatus;
  sessionTimerNotified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  tier: PlanTier;
  provideType: MembershipProvideType;
  description: string;
  validity: MembershipValidity;
  durationDays: number;
  price: number;
  walletCreditAmount?: number;
  includedServiceIds: string[];
  benefits: string[];
  usageLimit: number | null; // null = unlimited
  discountPercent: number;
  active: boolean;
  featured?: boolean;
}

export interface MembershipRenewalRecord {
  id: string;
  membershipId: string;
  renewedOn: string;
  previousExpiry: string;
  newExpiry: string;
  amount: number;
  paymentMethod: PaymentMethod;
  invoiceId?: string;
  handledBy: string;
}

export interface MembershipUsageRecord {
  id: string;
  membershipId: string;
  customerId: string;
  serviceId: string;
  appointmentId?: string;
  usedAt: string;
  sessionsUsed: number;
  staffId?: string;
  notes?: string;
}

export interface CustomerMembership {
  id: string;
  membershipCode: string; // unique e.g. MM-2026-1001
  customerId: string;
  planId: string;
  tier: PlanTier;
  provideType: MembershipProvideType;
  purchaseDate: string; // YYYY-MM-DD
  startDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  status: "Active" | "Upcoming" | "Expired" | "Cancelled";
  pricePaid: number;
  sessionsTotal: number | null;
  sessionsUsed: number;
  walletTotal?: number;
  walletBalance?: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  renewalHistory: MembershipRenewalRecord[];
  usageHistory: MembershipUsageRecord[];
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  itemType: "service" | "package" | "membership" | "product" | "other";
  refId?: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface PaymentTransaction {
  id: string;
  invoiceId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  amount: number;
  method: PaymentMethod;
  type: "Advance" | "Full" | "Partial" | "Renewal" | "Refund";
  referenceNo?: string;
  notes?: string;
  recordedBy: string;
}

export interface RefundRecord {
  id: string;
  invoiceId: string;
  customerId: string;
  amount: number;
  method: PaymentMethod;
  reason: string;
  date: string;
  status: "Processed" | "Pending";
  processedBy: string;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  customerId: string;
  appointmentId?: string;
  membershipId?: string;
  date: string; // YYYY-MM-DD
  items: InvoiceLineItem[];
  subtotal: number;
  discountCode?: string;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  status: "Paid" | "Partial" | "Pending" | "Refunded" | "Cancelled";
  notes?: string;
  createdAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  minAmount: number;
  active: boolean;
  expiryDate: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface Expense {
  id: string;
  title: string;
  categoryId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  vendor?: string;
  description?: string;
  status: "Paid" | "Pending";
  receiptName?: string;
  receiptDataUrl?: string;
  createdBy: string;
}

export type NotificationCategory = "Appointment" | "Membership" | "Admin" | "Contact";
export type NotificationChannel = "in_system" | "email" | "sms_whatsapp";

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  channels: NotificationChannel[];
  targetCustomerId?: string;
  refId?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationTemplate {
  id: string;
  key: string;
  name: string;
  category: NotificationCategory;
  subject: string;
  body: string;
  channels: {
    in_system: boolean;
    email: boolean;
    sms_whatsapp: boolean;
  };
  enabled: boolean;
  timingLabel: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: string;
  staffId?: string;
  module: ModuleKey | "public";
  action: string;
  details: string;
  timestamp: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  status: "New" | "Replied" | "Resolved";
}

export interface SystemSettings {
  businessName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  mapsEmbedUrl: string;
  mapsDirectionsUrl: string;
  currencySymbol: string;
  operatingHours: WorkingHoursDay[];
  slotDurationMinutes: number;
  bufferMinutes: number;
  advanceBookingDays: number;
  cancellationCutoffHours: number;
  autoConfirmOnlineBookings: boolean;
  membershipIdPrefix: string;
  expiryReminderDays: number[];
  gracePeriodDays: number;
  taxName: string;
  taxRate: number;
  taxInclusive: boolean;
  invoicePrefix: string;
  invoiceFooter: string;
  paymentMethods: Record<PaymentMethod, boolean>;
  upiId: string;
  notificationEmailSender: string;
  whatsappProviderEnabled: boolean;
  smsProviderEnabled: boolean;
  dailySummaryTime: string;
}

export interface SpaState {
  customers: Customer[];
  serviceCategories: ServiceCategory[];
  services: SpaService[];
  packages: ServicePackage[];
  staff: StaffMember[];
  leaves: StaffLeave[];
  appointments: Appointment[];
  membershipPlans: MembershipPlan[];
  customerMemberships: CustomerMembership[];
  invoices: Invoice[];
  transactions: PaymentTransaction[];
  refunds: RefundRecord[];
  promoCodes: PromoCode[];
  expenseCategories: ExpenseCategory[];
  expenses: Expense[];
  notifications: AppNotification[];
  notificationTemplates: NotificationTemplate[];
  roles: Role[];
  users: AppUser[];
  activeUserId: string;
  activityLogs: ActivityLog[];
  inquiries: ContactInquiry[];
  settings: SystemSettings;
  lastUpdated: string;
}
