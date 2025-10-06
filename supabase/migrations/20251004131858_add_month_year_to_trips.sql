-- Add month and year columns to trips table
ALTER TABLE public.trips
ADD COLUMN IF NOT EXISTS month INTEGER NOT NULL,
ADD COLUMN IF NOT EXISTS year INTEGER NOT NULL;
