import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Euro, TrendingUp, TrendingDown, Wallet } from "lucide-react";

interface BudgetOverviewProps {
  month: number;
  year: number;
}

export function BudgetOverview({ month, year }: BudgetOverviewProps) {
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);

  useEffect(() => {
    loadData();
  }, [month, year]);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Load regular transactions
    const { data: transactions } = await supabase
      .from("transactions")
      .select("*, categories(type)")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year);

    // Load trip expenses
    const { data: tripExpenses } = await supabase
      .from("trip_expenses")
      .select("*")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year)
      .eq("is_paid", true);  // Only count paid trip expenses

    let totalIncome = 0;
    let totalExpenses = 0;

    // Calculate regular transactions
    if (transactions) {
      totalIncome = transactions
        .filter((t: any) => t.categories?.type === "income")
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

      totalExpenses = transactions
        .filter((t: any) => t.categories?.type === "expense")
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);
    }

    // Add trip expenses to total expenses
    if (tripExpenses) {
      const tripExpensesTotal = tripExpenses.reduce((sum: number, t: any) => {
        // If expense is shared, only count the split amount
        const amount = t.is_shared 
          ? (Number(t.amount) * Number(t.shared_percentage)) / 100
          : Number(t.amount);
        return sum + amount;
      }, 0);

      totalExpenses += tripExpensesTotal;
    }

    setIncome(totalIncome);
    setExpenses(totalExpenses);
  };

  const savings = income - expenses;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card className="bg-[#0F1F1F] border-[#1C2B2B] shadow-lg hover:shadow-xl transition-all duration-300">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base font-medium text-gray-300 tracking-wide">Total Income</CardTitle>
          <TrendingUp className="h-4 w-4 text-success" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-white tracking-wide">€{income.toFixed(2)}</div>
        </CardContent>
      </Card>

      <Card className="bg-[#0F1F1F] border-[#1C2B2B] shadow-lg hover:shadow-xl transition-all duration-300">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base font-medium text-gray-300 tracking-wide">Total Expenses</CardTitle>
          <TrendingDown className="h-4 w-4 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-white tracking-wide">€{expenses.toFixed(2)}</div>
        </CardContent>
      </Card>

      <Card className={`bg-[#0F1F1F] border-[#1C2B2B] shadow-lg hover:shadow-xl transition-all duration-300 ${savings >= 0 ? 'bg-[#0F1F1F]' : 'bg-[#1C2B2B]'}`}>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base font-medium text-gray-300 tracking-wide">Net Savings</CardTitle>
          <Euro className={`h-4 w-4 ${savings >= 0 ? 'text-success' : 'text-destructive'}`} />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${savings >= 0 ? 'text-success' : 'text-destructive'}`}>
            €{Math.abs(savings).toFixed(2)}
          </div>
          <p className="text-sm text-gray-300 mt-1 tracking-wide">
            {savings >= 0 ? 'Positive balance' : 'Budget deficit'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
