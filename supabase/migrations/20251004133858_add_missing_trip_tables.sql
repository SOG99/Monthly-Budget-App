-- Add month and year to trips table if they don't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'trips' AND column_name = 'month') THEN
        ALTER TABLE public.trips 
        ADD COLUMN month INTEGER NOT NULL DEFAULT EXTRACT(MONTH FROM CURRENT_DATE);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'trips' AND column_name = 'year') THEN
        ALTER TABLE public.trips 
        ADD COLUMN year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE);
    END IF;
END $$;

-- Add missing columns to trip_expenses if they don't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'trip_expenses' AND column_name = 'is_shared') THEN
        ALTER TABLE public.trip_expenses 
        ADD COLUMN is_shared BOOLEAN NOT NULL DEFAULT false;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'trip_expenses' AND column_name = 'shared_percentage') THEN
        ALTER TABLE public.trip_expenses 
        ADD COLUMN shared_percentage DECIMAL(5, 2) DEFAULT 50.00;
    END IF;
END $$;

-- Create or update RLS policies for trips
DROP POLICY IF EXISTS "Users can view their own trips" ON public.trips;
DROP POLICY IF EXISTS "Users can create their own trips" ON public.trips;
DROP POLICY IF EXISTS "Users can update their own trips" ON public.trips;
DROP POLICY IF EXISTS "Users can delete their own trips" ON public.trips;

CREATE POLICY "Users can view their own trips"
    ON public.trips FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own trips"
    ON public.trips FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own trips"
    ON public.trips FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own trips"
    ON public.trips FOR DELETE
    USING (auth.uid() = user_id);

-- Create or update RLS policies for trip_expenses
DROP POLICY IF EXISTS "Users can view their own trip expenses" ON public.trip_expenses;
DROP POLICY IF EXISTS "Users can create their own trip expenses" ON public.trip_expenses;
DROP POLICY IF EXISTS "Users can update their own trip expenses" ON public.trip_expenses;
DROP POLICY IF EXISTS "Users can delete their own trip expenses" ON public.trip_expenses;

CREATE POLICY "Users can view their own trip expenses"
    ON public.trip_expenses FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own trip expenses"
    ON public.trip_expenses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own trip expenses"
    ON public.trip_expenses FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own trip expenses"
    ON public.trip_expenses FOR DELETE
    USING (auth.uid() = user_id);
