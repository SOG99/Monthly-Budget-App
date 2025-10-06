import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

interface ExpenseChartProps {
  month: number;
  year: number;
}

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function ExpenseChart({ month, year }: ExpenseChartProps) {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, [month, year]);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Load regular transactions
    const { data: transactions } = await supabase
      .from("transactions")
      .select("*, categories(name, type)")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year);

    // Load trip expenses with their trip names
    const { data: tripExpenses } = await supabase
      .from("trip_expenses")
      .select(`
        *,
        trips:trip_id (
          name
        )
      `)
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year)
      .eq("is_paid", true);  // Only count paid trip expenses

    const expensesByCategory: { [key: string]: number } = {};

    // Add regular transactions
    if (transactions) {
      transactions
        .filter((t: any) => t.categories?.type === "expense")
        .forEach((t: any) => {
          const category = t.categories?.name || "Uncategorized";
          const amount = t.is_shared 
            ? (Number(t.amount) * Number(t.shared_percentage)) / 100 
            : Number(t.amount);
          
          expensesByCategory[category] = (expensesByCategory[category] || 0) + amount;
        });
    }

    // Add trip expenses grouped by trip
    if (tripExpenses) {
      // First, group expenses by trip_id
      const tripGroups = tripExpenses.reduce((groups: { [key: string]: any[] }, expense: any) => {
        if (!groups[expense.trip_id]) {
          groups[expense.trip_id] = [];
        }
        groups[expense.trip_id].push(expense);
        return groups;
      }, {});

      // Get trip names and calculate total for each trip
      const { data: trips } = await supabase
        .from("trips")
        .select("id, name")
        .in("id", Object.keys(tripGroups));

      if (trips) {
        trips.forEach((trip: any) => {
          const tripExpensesList = tripGroups[trip.id];
          if (tripExpensesList) {
            const tripTotal = tripExpensesList.reduce((sum: number, t: any) => {
              const amount = t.is_shared 
                ? (Number(t.amount) * Number(t.shared_percentage)) / 100 
                : Number(t.amount);
              return sum + amount;
            }, 0);

            if (tripTotal > 0) {
              expensesByCategory[`Trip: ${trip.name}`] = tripTotal;
            }
          }
        });
      }
    }

    const chartData = Object.entries(expensesByCategory)
      .map(([name, value]) => ({
        name,
        value: Number(value),
      }))
      .sort((a, b) => b.value - a.value); // Sort by value descending

    setData(chartData);
  };

  if (data.length === 0) {
    return (
      <Card className="bg-[#0F1F1F] border-[#1C2B2B] shadow-lg hover:shadow-xl transition-all duration-300">
        <CardHeader>
          <CardTitle className="text-white font-bold tracking-wide">Expenses by Category</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-gray-300">No expense data for this month</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[#0F1F1F] border-[#1C2B2B] shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader>
        <CardTitle className="text-white font-bold tracking-wide">Expenses by Category</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value: number) => `€${value.toFixed(2)}`} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
