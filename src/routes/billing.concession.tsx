import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Percent, RotateCcw, Save } from "lucide-react";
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
import { APPROVAL_AUTHORITIES, inr, statusTone, type Patient } from "@/lib/billing-mock";
import { applyConcession, billsForPatient } from "@/lib/billing-api";

export const Route = createFileRoute("/billing/concession")({
  head: () => ({ meta: [{ title: "Bill Concession — MediCore HMS" }] }),
  component: ConcessionPage,
});

function ConcessionPage() {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [selectedBill, setSelectedBill] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [percent, setPercent] = useState<number>(0);
  const [authority, setAuthority] = useState("");
  const [remark, setRemark] = useState("");

  const qc = useQueryClient();
  const { data: patientBills = [] } = useQuery({
    queryKey: ["patient-bills", patient?.uhid],
    queryFn: () => (patient ? billsForPatient(patient.uhid) : Promise.resolve([])),
    enabled: !!patient,
  });

  const target = patientBills.find((b) => b.billNo === selectedBill) ?? null;
  const netAfter = target ? Math.max(0, target.amount - amount) : 0;

  const updateAmount = (v: number) => {
    setAmount(v);
    if (target && target.amount > 0) setPercent(Number(((v / target.amount) * 100).toFixed(2)));
  };
  const updatePercent = (p: number) => {
    setPercent(p);
    if (target) setAmount(Number(((target.amount * p) / 100).toFixed(2)));
  };

  const mut = useMutation({
    mutationFn: applyConcession,
    onSuccess: () => {
      toast.success(`Concession of ${inr(amount)} applied`);
      qc.invalidateQueries({ queryKey: ["patient-bills"] });
      qc.invalidateQueries({ queryKey: ["bills"] });
      reset();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const save = () => {
    if (!target) return toast.error("Select a bill");
    if (amount < 0) return toast.error("Concession cannot be negative");
    if (amount > target.amount) return toast.error("Concession exceeds bill amount");
    if (percent > 100) return toast.error("Concession % cannot exceed 100");
    if (!authority) return toast.error("Approval authority is required");
    if (!remark.trim()) return toast.error("Remark is required");
    mut.mutate({ billNo: target.billNo, amount, authority, remark });
  };

  const reset = () => { setSelectedBill(null); setAmount(0); setPercent(0); setAuthority(""); setRemark(""); };

  return (
    <DashboardLayout title="Bill Concession" subtitle="Apply discounts with approval and audit trail.">
      <Card>
        <CardContent className="p-4">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Search Patient</Label>
          <div className="mt-1.5"><PatientSearch onSelect={setPatient} /></div>
        </CardContent>
      </Card>

      {patient && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <PatientCard patient={patient} />
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Bill Listing</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead>Bill No</TableHead>
                      <TableHead>Bill Date</TableHead>
                      <TableHead className="text-right">Bill Amt</TableHead>
                      <TableHead className="text-right">Concession</TableHead>
                      <TableHead className="text-right">Net Amt</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {patientBills.length === 0 && <TableRow><TableCell colSpan={9} className="py-8 text-center text-sm text-muted-foreground">No bills found.</TableCell></TableRow>}
                    {patientBills.map((b) => (
                      <TableRow key={b.billNo} className={selectedBill === b.billNo ? "bg-primary/5" : "cursor-pointer"} onClick={() => { setSelectedBill(b.billNo); setAmount(b.concession); setPercent(b.amount > 0 ? Number(((b.concession / b.amount) * 100).toFixed(2)) : 0); }}>
                        <TableCell><input type="radio" checked={selectedBill === b.billNo} onChange={() => setSelectedBill(b.billNo)} /></TableCell>
                        <TableCell className="font-mono text-xs">{b.billNo}</TableCell>
                        <TableCell>{b.billDate}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.amount)}</TableCell>
                        <TableCell className="text-right tabular-nums text-amber-600 dark:text-amber-400">{inr(b.concession)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.netAmount)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.paid)}</TableCell>
                        <TableCell className="text-right tabular-nums">{b.balance ? inr(b.balance) : "-"}</TableCell>
                        <TableCell><Badge variant="outline" className={statusTone[b.status]}>{b.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          <Card className="h-fit lg:sticky lg:top-20">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Percent className="h-4 w-4 text-primary" />Apply Concession</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                {target ? (
                  <>
                    <p className="text-xs text-muted-foreground">Bill</p>
                    <p className="font-mono">{target.billNo}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Bill Amount <span className="font-semibold text-foreground">{inr(target.amount)}</span></p>
                  </>
                ) : <p className="text-xs text-muted-foreground">Select a bill from the list.</p>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="grid gap-1.5">
                  <Label>Amount</Label>
                  <Input type="number" value={amount || ""} onChange={(e) => updateAmount(Number(e.target.value))} className="h-10 text-right tabular-nums" />
                </div>
                <div className="grid gap-1.5">
                  <Label>%</Label>
                  <Input type="number" value={percent || ""} onChange={(e) => updatePercent(Number(e.target.value))} className="h-10 text-right tabular-nums" />
                </div>
              </div>
              <div className="rounded-lg border bg-card p-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Net Payable</span><span className="font-semibold tabular-nums">{inr(netAfter)}</span></div>
              </div>
              <div className="grid gap-1.5">
                <Label>Approval Authority</Label>
                <Select value={authority} onValueChange={setAuthority}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="Select approver" /></SelectTrigger>
                  <SelectContent>{APPROVAL_AUTHORITIES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Remark</Label>
                <Textarea rows={2} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Reason for concession" />
              </div>
              <div className="flex gap-2 pt-1">
                <Button className="flex-1" disabled={mut.isPending} onClick={save}><Save className="mr-1 h-4 w-4" />Save</Button>
                <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
