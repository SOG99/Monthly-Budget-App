-- Create standard_expenses table
CREATE TABLE public.standard_expenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.standard_expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own standard expenses"
  ON public.standard_expenses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own standard expenses"
  ON public.standard_expenses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own standard expenses"
  ON public.standard_expenses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own standard expenses"
  ON public.standard_expenses FOR DELETE
  USING (auth.uid() = user_id);

-- Create trigger for updating timestamps
CREATE TRIGGER update_standard_expenses_updated_at
  BEFORE UPDATE ON public.standard_expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
