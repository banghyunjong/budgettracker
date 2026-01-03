-- Add missing columns to installments table
ALTER TABLE public.installments
ADD COLUMN IF NOT EXISTS monthly_amount NUMERIC(12,2),
ADD COLUMN IF NOT EXISTS end_date DATE,
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Update monthly_amount for existing records (calculate from total_amount / term_months)
UPDATE public.installments
SET monthly_amount = CEIL(total_amount::numeric / term_months)
WHERE monthly_amount IS NULL;

-- Update end_date for existing records (calculate from start_date + term_months)
UPDATE public.installments
SET end_date = start_date + (term_months || ' months')::interval
WHERE end_date IS NULL;

-- Make monthly_amount and end_date NOT NULL after populating data
ALTER TABLE public.installments
ALTER COLUMN monthly_amount SET NOT NULL,
ALTER COLUMN end_date SET NOT NULL;
