import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Undo2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { PatientSearch } from "@/components/patient-search";
import { PatientCard } from "@/components/patient-card";
import { APPROVAL_AUTHORITIES, inr, statusTone, type Patient } from "@/lib/billing-mock";
import { billsForPatient, processRefund } from "@/lib/billing-api";

export const Route = createFileRoute("/billing/refund")({
  head: () => ({ meta: [{ title: "Bill Refund — MediCore HMS" }] }),
  component: RefundPage,
});

function RefundPage() {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [from, setFrom] = useState("2026-05-01");
  const [to, setTo] = useState("2026-05-31");
  const [scope, setScope] = useState<"bill" | "service">("bill");
  const [selectedBill, setSelectedBill] = useState<string | null>(null);
  const [refundMap, setRefundMap] = useState<Record<string, number>>({});
  const [selectedServices, setSelectedServices] = useState<Record<string, boolean>>({});
  const [authority, setAuthority] = useState("");
  const [remark, setRemark] = useState("");

  const qc = useQueryClient();
  const { data: allBills = [] } = useQuery({
    queryKey: ["patient-bills", patient?.uhid],
    queryFn: () => (patient ? billsForPatient(patient.uhid) : Promise.resolve([])),
    enabled: !!patient,
  });

  const patientBills = useMemo(
    () => allBills.filter((b) => b.billDate >= from && b.billDate <= to && b.status !== "Cancelled"),
    [allBills, from, to],
  );

  const target = patientBills.find((b) => b.billNo === selectedBill) ?? null;
  const totalRefund = target
    ? target.services.reduce((sum, s) => sum + (selectedServices[s.id] ? (refundMap[s.id] ?? s.price * s.qty) : 0), 0)
    : 0;
  const balance = target ? target.netAmount - totalRefund : 0;

  const pickBill = (billNo: string) => {
    setSelectedBill(billNo);
    setRefundMap({});
    setSelectedServices({});
  };

  const mut = useMutation({
    mutationFn: processRefund,
    onSuccess: () => {
      toast.success(`Refund of ${inr(totalRefund)} processed`);
      qc.invalidateQueries({ queryKey: ["patient-bills"] });
      qc.invalidateQueries({ queryKey: ["bills"] });
      reset();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const submit = () => {
    if (!target) return toast.error("Select a bill");
    const services = target.services.filter((s) => selectedServices[s.id]);
    if (services.length === 0) return toast.error("Select at least one service");
    if (totalRefund <= 0) return toast.error("Refund amount must be greater than 0");
    if (totalRefund > target.netAmount) return toast.error("Refund cannot exceed bill amount");
    if (!authority) return toast.error("Refund authority required");
    if (!remark.trim()) return toast.error("Remark required");
    mut.mutate({
      billNo: target.billNo,
      items: services.map((s) => ({ serviceId: s.id, amount: refundMap[s.id] ?? s.price * s.qty })),
      authority,
      remark,
    });
  };

  const reset = () => {
    setSelectedBill(null); setRefundMap({}); setSelectedServices({}); setAuthority(""); setRemark("");
  };

  return (
    <DashboardLayout title="Bill Refund" subtitle="Process partial or full refunds against OPD bills and services.">
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-[1.4fr_auto_auto_auto] md:items-end">
          <div className="grid gap-1.5">
            <Label>Search Patient</Label>
            <PatientSearch onSelect={setPatient} />
          </div>
          <div className="grid gap-1.5">
            <Label>From Date</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10" />
          </div>
          <div className="grid gap-1.5">
            <Label>To Date</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10" />
          </div>
          <div className="grid gap-1.5">
            <Label>Scope</Label>
            <Tabs value={scope} onValueChange={(v) => setScope(v as "bill" | "service")}>
              <TabsList className="h-10">
                <TabsTrigger value="bill">Bill Wise</TabsTrigger>
                <TabsTrigger value="service">Service Wise</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {patient && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <PatientCard patient={patient} showOutstanding />

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Bills</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead>Bill No</TableHead>
                      <TableHead>Bill Date</TableHead>
                      <TableHead className="text-right">Bill Amt</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {patientBills.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No bills in selected range.</TableCell></TableRow>}
                    {patientBills.map((b) => (
                      <TableRow key={b.billNo} className={selectedBill === b.billNo ? "bg-primary/5" : "cursor-pointer"} onClick={() => pickBill(b.billNo)}>
                        <TableCell><input type="radio" checked={selectedBill === b.billNo} onChange={() => pickBill(b.billNo)} /></TableCell>
                        <TableCell className="font-mono text-xs">{b.billNo}</TableCell>
                        <TableCell>{b.billDate}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(b.amount)}</TableCell>
                        <TableCell>{b.doctor}</TableCell>
                        <TableCell><Badge variant="outline" className={statusTone[b.status]}>{b.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {target && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Services — {target.billNo}</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10"></TableHead>
                        <TableHead>Service Name</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Refund Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {target.services.map((s) => {
                        const max = s.price * s.qty;
                        const checked = !!selectedServices[s.id];
                        return (
                          <TableRow key={s.id}>
                            <TableCell>
                              <Checkbox checked={checked} onCheckedChange={(c) => {
                                setSelectedServices((m) => ({ ...m, [s.id]: !!c }));
                                if (c && refundMap[s.id] == null) setRefundMap((m) => ({ ...m, [s.id]: max }));
                              }} />
                            </TableCell>
                            <TableCell>{s.name}</TableCell>
                            <TableCell className="text-right tabular-nums">{inr(s.price)}</TableCell>
                            <TableCell className="text-right">{s.qty}</TableCell>
                            <TableCell className="text-right">
                              <Input
                                type="number"
                                disabled={!checked}
                                value={refundMap[s.id] ?? ""}
                                onChange={(e) => {
                                  const v = Math.min(max, Math.max(0, Number(e.target.value)));
                                  setRefundMap((m) => ({ ...m, [s.id]: v }));
                                }}
                                className="ml-auto h-9 w-28 text-right tabular-nums"
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </div>

          <Card className="h-fit lg:sticky lg:top-20">
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Undo2 className="h-4 w-4 text-primary" />Refund Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="rounded-lg border bg-card p-3 space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Bill Amount</span><span className="tabular-nums">{inr(target?.netAmount ?? 0)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Refund Amount</span><span className="tabular-nums text-rose-600 dark:text-rose-400">- {inr(totalRefund)}</span></div>
                <div className="flex justify-between border-t pt-1.5 font-semibold"><span>Balance</span><span className="tabular-nums">{inr(Math.max(0, balance))}</span></div>
              </div>
              <div className="grid gap-1.5">
                <Label>Refund Authority</Label>
                <Select value={authority} onValueChange={setAuthority}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="Select authority" /></SelectTrigger>
                  <SelectContent>{APPROVAL_AUTHORITIES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Remark</Label>
                <Textarea rows={2} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Reason for refund" />
              </div>
              <div className="flex gap-2 pt-1">
                <Button className="flex-1" disabled={mut.isPending} onClick={submit}><Save className="mr-1 h-4 w-4" />Refund</Button>
                <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
