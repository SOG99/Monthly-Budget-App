-- First, let's identify any orphaned trip_expenses
WITH orphaned_expenses AS (
    SELECT DISTINCT te.trip_id, te.user_id, te.month, te.year, MIN(te.name) as name
    FROM public.trip_expenses te 
    LEFT JOIN public.trips t ON t.id = te.trip_id 
        AND t.month = te.month 
        AND t.year = te.year
    WHERE t.id IS NULL
    GROUP BY te.trip_id, te.user_id, te.month, te.year
)
INSERT INTO public.trips (id, user_id, name, month, year)
SELECT 
    gen_random_uuid() as id, -- Generate new UUID instead of using existing trip_id
    user_id,
    name,
    month,
    year
FROM orphaned_expenses
ON CONFLICT DO NOTHING;

-- Update trip_expenses to point to the correct trips
UPDATE public.trip_expenses te
SET trip_id = t.id
FROM public.trips t
WHERE te.month = t.month 
AND te.year = t.year
AND te.user_id = t.user_id
AND NOT EXISTS (
    SELECT 1 FROM public.trips t2 
    WHERE t2.id = te.trip_id 
    AND t2.month = te.month 
    AND t2.year = te.year
);

-- Add foreign key constraint if it doesn't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'trip_expenses_trip_id_fkey'
    ) THEN
        ALTER TABLE public.trip_expenses
        ADD CONSTRAINT trip_expenses_trip_id_fkey
        FOREIGN KEY (trip_id) REFERENCES public.trips(id)
        ON DELETE CASCADE;
    END IF;
END $$;
