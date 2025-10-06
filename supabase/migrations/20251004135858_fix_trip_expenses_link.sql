-- First, let's make sure we have all trip_expenses linked to valid trips
WITH orphaned_expenses AS (
    SELECT DISTINCT trip_id 
    FROM public.trip_expenses te 
    WHERE NOT EXISTS (
        SELECT 1 FROM public.trips t 
        WHERE t.id = te.trip_id 
        AND t.month = te.month 
        AND t.year = te.year
    )
)
INSERT INTO public.trips (id, user_id, name, month, year)
SELECT 
    oe.trip_id,
    te.user_id,
    COALESCE(MIN(te.name), 'Recovered Trip'),
    te.month,
    te.year
FROM orphaned_expenses oe
JOIN public.trip_expenses te ON te.trip_id = oe.trip_id
GROUP BY oe.trip_id, te.user_id, te.month, te.year;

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
