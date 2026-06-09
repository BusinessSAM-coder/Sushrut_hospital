// Shared types, constants and formatters for the billing module.
// Data fetching lives in src/lib/billing-api.ts (backed by Lovable Cloud).

export type BillStatus = "Paid" | "Pending" | "Cancelled" | "Refunded" | "Partial";

export interface Patient {
  uhid: string;
  name: string;
  gender: "Male" | "Female" | "Other";
  age: number;
  mobile: string;
  doctor: string;
  outstanding: number;
}

export interface BillService {
  id: string;
  name: string;
  price: number;
  qty: number;
  refunded?: number;
}

export interface Bill {
  billNo: string;
  opdNo: string;
  uhid: string;
  patientName: string;
  doctor: string;
  billDate: string;
  amount: number;
  concession: number;
  netAmount: number;
  paid: number;
  balance: number;
  status: BillStatus;
  services: BillService[];
}

export const APPROVAL_AUTHORITIES = [
  "Dr. Rajesh Kumar (Medical Director)",
  "Ms. Anita Desai (Billing Manager)",
  "Mr. Sandeep Joshi (Admin Head)",
  "Dr. Meera Iyer (Senior Consultant)",
];

export const PAYMENT_MODES = ["Cash", "Card", "UPI", "Cheque", "Insurance", "NEFT/RTGS"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const statusTone: Record<BillStatus, string> = {
  Paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  Pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20",
  Partial: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20",
  Cancelled: "bg-muted text-muted-foreground border-border",
  Refunded: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20",
};

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);
