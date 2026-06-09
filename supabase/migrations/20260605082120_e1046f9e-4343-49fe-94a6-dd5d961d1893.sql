
CREATE TABLE public.patients (
  uhid text PRIMARY KEY,
  name text NOT NULL,
  gender text NOT NULL,
  age int NOT NULL,
  mobile text NOT NULL,
  doctor text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients TO anon, authenticated;
GRANT ALL ON public.patients TO service_role;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public access" ON public.patients FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.bills (
  bill_no text PRIMARY KEY,
  opd_no text NOT NULL,
  uhid text NOT NULL REFERENCES public.patients(uhid) ON DELETE CASCADE,
  patient_name text NOT NULL,
  doctor text NOT NULL,
  bill_date date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  concession numeric NOT NULL DEFAULT 0,
  net_amount numeric NOT NULL DEFAULT 0,
  paid numeric NOT NULL DEFAULT 0,
  balance numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bills TO anon, authenticated;
GRANT ALL ON public.bills TO service_role;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public access" ON public.bills FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.bill_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no text NOT NULL REFERENCES public.bills(bill_no) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric NOT NULL,
  qty int NOT NULL DEFAULT 1,
  refunded numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_services TO anon, authenticated;
GRANT ALL ON public.bill_services TO service_role;
ALTER TABLE public.bill_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public access" ON public.bill_services FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.bill_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no text NOT NULL REFERENCES public.bills(bill_no) ON DELETE CASCADE,
  amount numeric NOT NULL,
  mode text NOT NULL,
  reference text,
  paid_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_payments TO anon, authenticated;
GRANT ALL ON public.bill_payments TO service_role;
ALTER TABLE public.bill_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public access" ON public.bill_payments FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.bill_concessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no text NOT NULL REFERENCES public.bills(bill_no) ON DELETE CASCADE,
  amount numeric NOT NULL,
  authority text NOT NULL,
  remark text,
  applied_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_concessions TO anon, authenticated;
GRANT ALL ON public.bill_concessions TO service_role;
ALTER TABLE public.bill_concessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public access" ON public.bill_concessions FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.bill_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no text NOT NULL REFERENCES public.bills(bill_no) ON DELETE CASCADE,
  service_id uuid REFERENCES public.bill_services(id) ON DELETE SET NULL,
  amount numeric NOT NULL,
  authority text,
  remark text,
  refunded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_refunds TO anon, authenticated;
GRANT ALL ON public.bill_refunds TO service_role;
ALTER TABLE public.bill_refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public access" ON public.bill_refunds FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX bills_uhid_idx ON public.bills(uhid);
CREATE INDEX bills_date_idx ON public.bills(bill_date);
CREATE INDEX bill_services_bill_no_idx ON public.bill_services(bill_no);
