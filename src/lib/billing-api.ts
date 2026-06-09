import { supabase } from "@/integrations/supabase/client";
import type { Bill, BillStatus, Patient, PaymentMode } from "./billing-mock";

interface BillRow {
  bill_no: string; opd_no: string; uhid: string; patient_name: string;
  doctor: string; bill_date: string; amount: number; concession: number;
  net_amount: number; paid: number; balance: number; status: string;
}
interface ServiceRow { id: string; bill_no: string; name: string; price: number; qty: number; refunded: number; }
interface PatientRow { uhid: string; name: string; gender: string; age: number; mobile: string; doctor: string; }

const toBill = (r: BillRow, services: BillService[] = []): Bill => ({
  billNo: r.bill_no, opdNo: r.opd_no, uhid: r.uhid, patientName: r.patient_name,
  doctor: r.doctor, billDate: r.bill_date, amount: Number(r.amount), concession: Number(r.concession),
  netAmount: Number(r.net_amount), paid: Number(r.paid), balance: Number(r.balance),
  status: r.status as BillStatus, services,
});

type BillService = Bill["services"][number];
const toService = (r: ServiceRow): BillService => ({
  id: r.id, name: r.name, price: Number(r.price), qty: r.qty, refunded: Number(r.refunded ?? 0),
});

const toPatient = (r: PatientRow, outstanding = 0): Patient => ({
  uhid: r.uhid, name: r.name, gender: r.gender as Patient["gender"], age: r.age,
  mobile: r.mobile, doctor: r.doctor, outstanding,
});

async function attachServices(billRows: BillRow[]): Promise<Bill[]> {
  if (billRows.length === 0) return [];
  const nos = billRows.map((b) => b.bill_no);
  const { data: svc, error } = await supabase.from("bill_services").select("*").in("bill_no", nos);
  if (error) throw error;
  const byBill: Record<string, BillService[]> = {};
  for (const s of (svc ?? []) as ServiceRow[]) {
    (byBill[s.bill_no] ??= []).push(toService(s));
  }
  return billRows.map((b) => toBill(b, byBill[b.bill_no] ?? []));
}

export async function listBills(opts: { from?: string; to?: string; q?: string }): Promise<Bill[]> {
  let q = supabase.from("bills").select("*").order("bill_date", { ascending: false });
  if (opts.from) q = q.gte("bill_date", opts.from);
  if (opts.to) q = q.lte("bill_date", opts.to);
  const { data, error } = await q;
  if (error) throw error;
  let rows = (data ?? []) as BillRow[];
  if (opts.q?.trim()) {
    const t = opts.q.trim().toLowerCase();
    rows = rows.filter((b) =>
      b.patient_name.toLowerCase().includes(t) ||
      b.uhid.toLowerCase().includes(t) ||
      b.opd_no.toLowerCase().includes(t) ||
      b.bill_no.includes(t),
    );
  }
  return attachServices(rows);
}

export async function billsForPatient(uhid: string): Promise<Bill[]> {
  const { data, error } = await supabase.from("bills").select("*").eq("uhid", uhid).order("bill_date", { ascending: false });
  if (error) throw error;
  return attachServices((data ?? []) as BillRow[]);
}

export async function searchPatients(term: string): Promise<Patient[]> {
  let q = supabase.from("patients").select("*").limit(20);
  const t = term.trim();
  if (t) q = q.or(`name.ilike.%${t}%,uhid.ilike.%${t}%,mobile.ilike.%${t}%`);
  const { data, error } = await q;
  if (error) throw error;
  const patients = (data ?? []) as PatientRow[];
  if (patients.length === 0) return [];
  const uhids = patients.map((p) => p.uhid);
  const { data: bs } = await supabase.from("bills").select("uhid,balance").in("uhid", uhids);
  const totals: Record<string, number> = {};
  for (const b of (bs ?? []) as { uhid: string; balance: number }[]) {
    totals[b.uhid] = (totals[b.uhid] ?? 0) + Number(b.balance);
  }
  return patients.map((p) => toPatient(p, totals[p.uhid] ?? 0));
}

export async function cancelBill(billNo: string) {
  const { error } = await supabase.from("bills").update({ status: "Cancelled" }).eq("bill_no", billNo);
  if (error) throw error;
}

export async function recordSettlement(input: {
  billNo: string; amount: number; mode: PaymentMode; reference?: string; remark?: string;
}) {
  const { data: bill, error: be } = await supabase.from("bills").select("*").eq("bill_no", input.billNo).single();
  if (be) throw be;
  const b = bill as BillRow;
  const newPaid = Number(b.paid) + input.amount;
  const newBalance = Number(b.net_amount) - newPaid;
  const status: BillStatus = newBalance <= 0 ? "Paid" : "Partial";
  const { error: pe } = await supabase.from("bill_payments").insert({
    bill_no: input.billNo, amount: input.amount, mode: input.mode,
    reference: input.reference ?? null,
  });
  if (pe) throw pe;
  const { error: ue } = await supabase.from("bills").update({
    paid: newPaid, balance: Math.max(0, newBalance), status,
  }).eq("bill_no", input.billNo);
  if (ue) throw ue;
}

export async function applyConcession(input: {
  billNo: string; amount: number; authority: string; remark: string;
}) {
  const { data: bill, error: be } = await supabase.from("bills").select("*").eq("bill_no", input.billNo).single();
  if (be) throw be;
  const b = bill as BillRow;
  const newNet = Number(b.amount) - input.amount;
  const newBalance = Math.max(0, newNet - Number(b.paid));
  const status: BillStatus = newBalance <= 0 ? "Paid" : Number(b.paid) > 0 ? "Partial" : "Pending";
  const { error: ce } = await supabase.from("bill_concessions").insert({
    bill_no: input.billNo, amount: input.amount, authority: input.authority, remark: input.remark,
  });
  if (ce) throw ce;
  const { error: ue } = await supabase.from("bills").update({
    concession: input.amount, net_amount: newNet, balance: newBalance, status,
  }).eq("bill_no", input.billNo);
  if (ue) throw ue;
}

export async function processRefund(input: {
  billNo: string;
  items: { serviceId: string; amount: number }[];
  authority: string;
  remark: string;
}) {
  const total = input.items.reduce((s, i) => s + i.amount, 0);
  const { data: bill, error: be } = await supabase.from("bills").select("*").eq("bill_no", input.billNo).single();
  if (be) throw be;
  const b = bill as BillRow;
  const rows = input.items.map((i) => ({
    bill_no: input.billNo, service_id: i.serviceId, amount: i.amount,
    authority: input.authority, remark: input.remark,
  }));
  const { error: re } = await supabase.from("bill_refunds").insert(rows);
  if (re) throw re;
  for (const i of input.items) {
    const { data: svc } = await supabase.from("bill_services").select("refunded").eq("id", i.serviceId).single();
    const prev = svc ? Number((svc as { refunded: number }).refunded ?? 0) : 0;
    await supabase.from("bill_services").update({ refunded: prev + i.amount }).eq("id", i.serviceId);
  }
  const status: BillStatus = total >= Number(b.net_amount) ? "Refunded" : "Partial";
  const newBalance = Math.max(0, Number(b.balance) - total);
  const { error: ue } = await supabase.from("bills").update({ balance: newBalance, status }).eq("bill_no", input.billNo);
  if (ue) throw ue;
}
