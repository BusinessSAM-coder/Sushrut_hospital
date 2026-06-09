import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Printer, Ban, Eye, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { inr, statusTone, type Bill } from "@/lib/billing-mock";
import { cancelBill, listBills } from "@/lib/billing-api";

export const Route = createFileRoute("/billing/list")({
  head: () => ({ meta: [{ title: "Bill List — MediCore HMS" }] }),
  component: BillListPage,
});

function BillListPage() {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("2026-05-01");
  const [to, setTo] = useState("2026-05-31");
  const [view, setView] = useState<Bill | null>(null);
  const [cancel, setCancel] = useState<Bill | null>(null);

  const qc = useQueryClient();
  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["bills", { from, to }],
    queryFn: () => listBills({ from, to }),
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return bills;
    return bills.filter((b) =>
      b.patientName.toLowerCase().includes(term) ||
      b.uhid.toLowerCase().includes(term) ||
      b.opdNo.toLowerCase().includes(term) ||
      b.billNo.includes(term),
    );
  }, [bills, q]);

  const cancelMut = useMutation({
    mutationFn: (billNo: string) => cancelBill(billNo),
    onSuccess: (_d, billNo) => {
      toast.success(`Bill ${billNo} cancelled`);
      qc.invalidateQueries({ queryKey: ["bills"] });
      setCancel(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reset = () => { setQ(""); setFrom("2026-05-01"); setTo("2026-05-31"); };

  return (
    <DashboardLayout title="Bill List" subtitle="Search and manage OPD bills.">
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-[1fr_auto_auto_auto_auto] md:items-end">
          <div className="grid gap-1.5">
            <Label htmlFor="q">Search Patient</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name / UHID / OPD / Bill No" className="h-10 pl-8" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="from">From Date</Label>
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="to">To Date</Label>
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10" />
          </div>
          <Button className="h-10" onClick={() => qc.invalidateQueries({ queryKey: ["bills"] })}>Show</Button>
          <Button variant="outline" className="h-10" onClick={reset}><RotateCcw className="mr-1 h-4 w-4" />Reset</Button>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Actions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>UHID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>OPD No.</TableHead>
                <TableHead>Bill Date</TableHead>
                <TableHead>Bill No.</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">Loading…</TableCell></TableRow>}
              {!isLoading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">No bills match the filters.</TableCell></TableRow>
              )}
              {filtered.map((b) => (
                <TableRow key={b.billNo}>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setView(b)} aria-label="View"><Eye className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => toast.success(`Printing bill ${b.billNo}`)} aria-label="Print"><Printer className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-rose-600 hover:text-rose-700" disabled={b.status === "Cancelled" || b.status === "Refunded"} onClick={() => setCancel(b)} aria-label="Cancel"><Ban className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline" className={statusTone[b.status]}>{b.status}</Badge></TableCell>
                  <TableCell className="font-mono text-xs">{b.uhid}</TableCell>
                  <TableCell>{b.patientName}</TableCell>
                  <TableCell className="font-mono text-xs">{b.opdNo}</TableCell>
                  <TableCell>{b.billDate}</TableCell>
                  <TableCell className="font-mono text-xs">{b.billNo}</TableCell>
                  <TableCell className="text-right tabular-nums">{inr(b.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Bill #{view?.billNo}</DialogTitle>
            <DialogDescription>{view?.patientName} · {view?.uhid} · {view?.billDate}</DialogDescription>
          </DialogHeader>
          {view && (
            <div className="space-y-3">
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {view.services.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>{s.name}</TableCell>
                        <TableCell className="text-right">{s.qty}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(s.price * s.qty)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-muted-foreground">Amount</span><span className="text-right tabular-nums">{inr(view.amount)}</span>
                <span className="text-muted-foreground">Concession</span><span className="text-right tabular-nums">- {inr(view.concession)}</span>
                <span className="text-muted-foreground">Paid</span><span className="text-right tabular-nums">{inr(view.paid)}</span>
                <span className="font-semibold">Balance</span><span className="text-right font-semibold tabular-nums">{inr(view.balance)}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setView(null)}>Close</Button>
            <Button onClick={() => { toast.success(`Printing bill ${view?.billNo}`); setView(null); }}><Printer className="mr-1 h-4 w-4" />Print</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancel} onOpenChange={(o) => !o && setCancel(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel bill {cancel?.billNo}?</DialogTitle>
            <DialogDescription>This action will be logged in the audit trail and cannot be undone from this screen.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancel(null)}>Keep bill</Button>
            <Button variant="destructive" disabled={cancelMut.isPending} onClick={() => cancel && cancelMut.mutate(cancel.billNo)}>Cancel bill</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
