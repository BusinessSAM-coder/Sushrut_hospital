import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CreditCard, RotateCcw, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { PatientSearch } from "@/components/patient-search";
import { PatientCard } from "@/components/patient-card";
import { PAYMENT_MODES, inr, statusTone, type Patient, type PaymentMode } from "@/lib/billing-mock";
import { billsForPatient, recordSettlement } from "@/lib/billing-api";

export const Route = createFileRoute("/billing/settlement")({
  head: () => ({ meta: [{ title: "Bill Settlement — MediCore HMS" }] }),
  component: SettlementPage,
});

function SettlementPage() {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [selectedBill, setSelectedBill] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [mode, setMode] = useState<PaymentMode>("Cash");
  const [ref, setRef] = useState("");
  const [bank, setBank] = useState("");
  const [remark, setRemark] = useState("");

  const qc = useQueryClient();
  const { data: bills = [] } = useQuery({
    queryKey: ["patient-bills", patient?.uhid],
    queryFn: () => (patient ? billsForPatient(patient.uhid) : Promise.resolve([])),
    enabled: !!patient,
  });

  const paid = bills.filter((b) => b.status === "Paid");
  const credit = bills.filter((b) => b.balance > 0 && b.status !== "Cancelled");
  const target = credit.find((b) => b.billNo === selectedBill) ?? null;

  const onlineModes: PaymentMode[] = ["Card", "UPI", "Cheque", "NEFT/RTGS", "Insurance"];
  const needsRef = onlineModes.includes(mode);

  const mut = useMutation({
    mutationFn: recordSettlement,
    onSuccess: () => {
      toast.success(`Settlement of ${inr(amount)} recorded`);
      qc.invalidateQueries({ queryKey: ["patient-bills"] });
      qc.invalidateQueries({ queryKey: ["bills"] });
      qc.invalidateQueries({ queryKey: ["patient-search"] });
      reset();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const settle = () => {
    if (!target) return toast.error("Select a pending bill");
    if (amount <= 0) return toast.error("Enter settlement amount");
    if (amount > target.balance) return toast.error("Amount exceeds pending balance");
    if (needsRef && !ref.trim()) return toast.error("Transaction reference is required");
    mut.mutate({ billNo: target.billNo, amount, mode, reference: ref || undefined, remark });
  };

  const reset = () => {
    setSelectedBill(null); setAmount(0); setMode("Cash"); setRef(""); setBank(""); setRemark("");
  };

  return (
    <DashboardLayout title="Bill Settlement" subtitle="Settle pending OPD bills across any payment mode.">
      <Card>
        <CardContent className="p-4">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Search Patient</Label>
          <div className="mt-1.5"><PatientSearch onSelect={setPatient} /></div>
        </CardContent>
      </Card>

      {patient && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <PatientCard patient={patient} showOutstanding />

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Credit / Pending Bills</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead>Bill No</TableHead>
                      <TableHead>Bill Date</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {credit.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No pending bills.</TableCell></TableRow>}
                    {credit.map((b) => (
                      <TableRow key={b.billNo} className={selectedBill === b.billNo ? "bg-primary/5" : "cursor-pointer"} onClick={() => { setSelectedBill(b.billNo); setAmount(b.balance); }}>
                        <TableCell><input type="radio" checked={selectedBill === b.billNo} onChange={() => setSelectedBill(b.billNo)} /></TableCell>
                        <TableCell className="font-mono text-xs">{b.billNo}</TableCell>
                        <TableCell>{b.billDate}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums text-amber-600 dark:text-amber-400">{inr(b.balance)}</TableCell>
                        <TableCell><Badge variant="outline" className={statusTone[b.status]}>{b.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Paid Bills</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bill No</TableHead>
                      <TableHead className="text-right">Bill Amt</TableHead>
                      <TableHead className="text-right">Concession</TableHead>
                      <TableHead className="text-right">Net</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paid.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No paid bills yet.</TableCell></TableRow>}
                    {paid.map((b) => (
                      <TableRow key={b.billNo}>
                        <TableCell className="font-mono text-xs">{b.billNo}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.amount)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.concession)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.netAmount)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.paid)}</TableCell>
                        <TableCell>{b.billDate}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          <Card className="h-fit lg:sticky lg:top-20">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CreditCard className="h-4 w-4 text-primary" />Settlement</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                {target ? (
                  <>
                    <p className="text-muted-foreground text-xs">Settling</p>
                    <p className="font-mono">{target.billNo}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Balance <span className="font-semibold text-foreground">{inr(target.balance)}</span></p>
                  </>
                ) : <p className="text-xs text-muted-foreground">Select a pending bill to settle.</p>}
              </div>
              <div className="grid gap-1.5">
                <Label>Settlement Amount</Label>
                <Input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} className="h-10 text-right tabular-nums" />
              </div>
              <div className="grid gap-1.5">
                <Label>Payment Mode</Label>
                <Select value={mode} onValueChange={(v) => setMode(v as PaymentMode)}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_MODES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {needsRef && (
                <>
                  <div className="grid gap-1.5">
                    <Label>Transaction Ref. No</Label>
                    <Input value={ref} onChange={(e) => setRef(e.target.value)} className="h-10" placeholder="e.g. UPI/CHQ #" />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Bank Name</Label>
                    <Input value={bank} onChange={(e) => setBank(e.target.value)} className="h-10" />
                  </div>
                </>
              )}
              <div className="grid gap-1.5">
                <Label>Remark</Label>
                <Textarea value={remark} onChange={(e) => setRemark(e.target.value)} rows={2} />
              </div>
              <div className="flex gap-2 pt-1">
                <Button className="flex-1" disabled={mut.isPending} onClick={settle}><CheckCircle2 className="mr-1 h-4 w-4" />Settle</Button>
                <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
