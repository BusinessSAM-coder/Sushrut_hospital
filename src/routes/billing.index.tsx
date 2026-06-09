import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Receipt, Percent, Undo2, ArrowRight } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const modules = [
  { title: "Bill List", desc: "Search, view, print and cancel OPD bills.", icon: FileText, url: "/billing/list", tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  { title: "Bill Settlement", desc: "Settle pending and credit bills with any payment mode.", icon: Receipt, url: "/billing/settlement", tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  { title: "Bill Concession", desc: "Apply discounts with approval and audit trail.", icon: Percent, url: "/billing/concession", tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { title: "Bill Refund", desc: "Process partial or full refunds against bills/services.", icon: Undo2, url: "/billing/refund", tone: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
] as const;

export const Route = createFileRoute("/billing/")({
  head: () => ({ meta: [{ title: "Billing — MediCore HMS" }] }),
  component: BillingHub,
});

function BillingHub() {
  return (
    <DashboardLayout title="Billing" subtitle="OPD billing workflows: list, settlement, concession and refund.">
      <div className="grid gap-4 sm:grid-cols-2">
        {modules.map((m) => (
          <Link key={m.url} to={m.url} className="group">
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${m.tone}`}>
                  <m.icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-base">{m.title}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">{m.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </CardHeader>
              <CardContent className="pt-0 text-xs text-muted-foreground">
                Open module →
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </DashboardLayout>
  );
}
