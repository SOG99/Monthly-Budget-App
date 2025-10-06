-- Add split-related columns to trip_expenses table
ALTER TABLE public.trip_expenses
ADD COLUMN IF NOT EXISTS is_shared BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS shared_percentage DECIMAL(5, 2) DEFAULT 50.00;

-- Update existing rows to have default values
UPDATE public.trip_expenses
SET is_shared = false, shared_percentage = 50.00
WHERE is_shared IS NULL OR shared_percentage IS NULL;

