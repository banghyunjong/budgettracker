-- Monthly budgets table
CREATE TABLE public.monthly_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    total_budget NUMERIC(12,2) NOT NULL,
    confirmed BOOLEAN DEFAULT false,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, year, month)
);

-- Budget allocations by category
CREATE TABLE public.budget_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    budget_id UUID NOT NULL REFERENCES public.monthly_budgets(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id),
    allocated_amount NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(budget_id, category_id)
);

-- Enable RLS
ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_allocations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for monthly_budgets
CREATE POLICY "Users can manage their own budgets"
ON public.monthly_budgets FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for budget_allocations
CREATE POLICY "Users can manage their own budget allocations"
ON public.budget_allocations FOR ALL
TO authenticated
USING (
    budget_id IN (
        SELECT id FROM public.monthly_budgets WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    budget_id IN (
        SELECT id FROM public.monthly_budgets WHERE user_id = auth.uid()
    )
);

-- Indexes
CREATE INDEX idx_monthly_budgets_user_date ON public.monthly_budgets(user_id, year, month);
CREATE INDEX idx_budget_allocations_budget ON public.budget_allocations(budget_id);
