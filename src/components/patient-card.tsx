import { Phone, User2 } from "lucide-react";
import type { Patient } from "@/lib/billing-mock";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { inr } from "@/lib/billing-mock";

export function PatientCard({ patient, showOutstanding = false }: { patient: Patient; showOutstanding?: boolean }) {
  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <User2 className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-[180px]">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-base font-semibold">{patient.name}</p>
          <Badge variant="secondary" className="rounded-full">{patient.uhid}</Badge>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{patient.gender} · {patient.age}Y</span>
          <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{patient.mobile}</span>
          <span>Doctor: {patient.doctor}</span>
        </div>
      </div>
      {showOutstanding && (
        <div className="rounded-lg border bg-card px-3 py-2 text-right">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Outstanding</p>
          <p className={`text-base font-semibold ${patient.outstanding > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
            {inr(patient.outstanding)}
          </p>
        </div>
      )}
    </Card>
  );
}
