import { Search, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { searchPatients } from "@/lib/billing-api";
import type { Patient } from "@/lib/billing-mock";
import {
  Command, CommandEmpty, CommandGroup, CommandItem, CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface Props {
  onSelect: (p: Patient) => void;
  placeholder?: string;
  value?: string;
}

export function PatientSearch({ onSelect, placeholder = "Search by Patient Name / UHID / Mobile", value }: Props) {
  const [q, setQ] = useState(value ?? "");
  const [debounced, setDebounced] = useState(q);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 200);
    return () => clearTimeout(id);
  }, [q]);

  const { data: results = [], isLoading } = useQuery({
    queryKey: ["patient-search", debounced],
    queryFn: () => searchPatients(debounced),
    staleTime: 30_000,
  });

  const empty = useMemo(() => !isLoading && results.length === 0, [isLoading, results]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className="h-10 rounded-lg pl-8"
          />
        </div>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-0">
        <Command shouldFilter={false}>
          <CommandList>
            {isLoading && <div className="px-3 py-4 text-xs text-muted-foreground">Searching…</div>}
            {empty && <CommandEmpty>No patients found.</CommandEmpty>}
            <CommandGroup heading="Patients">
              {results.map((p) => (
                <CommandItem
                  key={p.uhid}
                  value={p.uhid}
                  onSelect={() => {
                    onSelect(p);
                    setQ(`${p.name} (${p.uhid})`);
                    setOpen(false);
                  }}
                  className="flex items-center gap-3"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.uhid} · {p.gender} · {p.age}Y · {p.mobile}
                    </p>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
