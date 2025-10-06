import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X, Users, UserMinus } from "lucide-react";
import { toast } from "sonner";

interface StandardExpense {
  id: string;
  category_id: string;
  name: string;
  amount: number;
  is_paid: boolean;
  is_shared: boolean;
  shared_percentage: number;
}

const STANDARD_EXPENSES = [
  { name: "Rent", defaultAmount: 0, color: "#ef4444" },  // Red
  { name: "Phone & Internet", defaultAmount: 0, color: "#3b82f6" },  // Blue
  { name: "Electricity", defaultAmount: 0, color: "#f59e0b" },  // Amber
  { name: "Water and sewer", defaultAmount: 0, color: "#06b6d4" },  // Cyan
  { name: "Boxing", defaultAmount: 0, color: "#8b5cf6" },  // Violet
  { name: "Gym", defaultAmount: 0, color: "#22c55e" },  // Green
  { name: "Spotify", defaultAmount: 0, color: "#10b981" },  // Emerald
  { name: "Google Storage", defaultAmount: 0, color: "#6366f1" },  // Indigo
  { name: "Metro Card", defaultAmount: 0, color: "#f43f5e" },  // Rose
];

interface StandardExpensesProps {
  month: number;
  year: number;
}

export function StandardExpenses({ month, year }: StandardExpensesProps) {
  const [expenses, setExpenses] = useState<StandardExpense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeStandardCategories();
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [month, year]);

  const initializeStandardCategories = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Check if standard categories exist
    const { data: existingCategories } = await supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .in("name", STANDARD_EXPENSES.map(e => e.name));

    if (!existingCategories || existingCategories.length < STANDARD_EXPENSES.length) {
      // Create missing standard categories
      const existingNames = new Set(existingCategories?.map(c => c.name) || []);
      const missingCategories = STANDARD_EXPENSES.filter(e => !existingNames.has(e.name));

      if (missingCategories.length > 0) {
        const { error } = await supabase.from("categories").insert(
          missingCategories.map(expense => ({
            user_id: user.id,
            name: expense.name,
            type: "expense",
            color: expense.color
          }))
        );

        if (error) {
          toast.error("Failed to create standard categories");
          return;
        }
      }
    }
  };

  const loadExpenses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get all standard categories
    const { data: categories } = await supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .in("name", STANDARD_EXPENSES.map(e => e.name));

    if (!categories) {
      setLoading(false);
      return;
    }

    // Get transactions for these categories this month
    const { data: transactions } = await supabase
      .from("transactions")
      .select("*,amount,is_shared,shared_percentage")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year)
      .in("category_id", categories.map(c => c.id));

    // Prepare the expenses list
    const currentExpenses = categories.map(category => {
      const transaction = transactions?.find(t => t.category_id === category.id);
      return {
        id: transaction?.id || crypto.randomUUID(),
        category_id: category.id,
        name: category.name,
        amount: transaction?.is_shared ? (transaction.amount * 100) / transaction.shared_percentage : (transaction?.amount || 0),
        is_paid: !!transaction,
        is_shared: transaction?.is_shared || false,
        shared_percentage: transaction?.shared_percentage || 50
      };
    });

    setExpenses(currentExpenses);
    setLoading(false);
  };

  const handleAmountChange = (expense: StandardExpense, amount: string) => {
    const numAmount = parseFloat(amount) || 0;
    setExpenses(expenses.map(exp => 
      exp.id === expense.id ? { ...exp, amount: numAmount } : exp
    ));
  };

  const toggleShared = async (expense: StandardExpense) => {
    if (expense.is_paid) return;
    
    const updatedExpense = {
      ...expense,
      is_shared: !expense.is_shared,
      shared_percentage: 50
    };

    setExpenses(expenses.map(exp => 
      exp.id === expense.id ? updatedExpense : exp
    ));
  };

  const togglePaid = async (expense: StandardExpense) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (!expense.is_paid && expense.amount > 0) {
      // Create new transaction
      // Calculate the actual amount to record based on split status
      const recordedAmount = expense.is_shared 
        ? (expense.amount * expense.shared_percentage) / 100  // Only record your share (50%)
        : expense.amount;  // Record full amount if not split

      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        category_id: expense.category_id,
        description: expense.is_shared 
          ? `${expense.name} for ${month + 1}/${year} (Your 50% share of €${expense.amount.toFixed(2)})`
          : `${expense.name} for ${month + 1}/${year}`,
        amount: recordedAmount,
        is_shared: expense.is_shared,
        shared_percentage: expense.shared_percentage,
        transaction_date: new Date(),
        month,
        year
      });

      if (error) {
        toast.error("Failed to record payment");
        return;
      }

      toast.success("Payment recorded");
      loadExpenses(); // Reload to get the new transaction ID
    } else if (expense.is_paid) {
      // Delete the transaction
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", expense.id);

      if (error) {
        toast.error("Failed to remove payment");
        return;
      }

      toast.success("Payment removed");
      loadExpenses();
    } else {
      toast.error("Please enter an amount first");
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <Card className="relative overflow-hidden bg-[#0F1F1F] border-[#1C2B2B] rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader className="relative z-10">
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#2A4141] rounded-lg flex items-center justify-center">
            <span className="text-lg font-bold text-white">€</span>
          </div>
          <span className="text-xl font-bold tracking-wide text-white">Standard Monthly Expenses</span>
          <div className="ml-auto flex items-center gap-2 bg-[#2A4141] px-3 py-1 rounded-lg">
            <span className="text-gray-300">Total:</span>
            <span className="text-white font-bold">€{expenses.reduce((sum, exp) => {
              const amount = exp.is_shared 
                ? ((exp.amount || 0) * exp.shared_percentage) / 100 
                : (exp.amount || 0);
              return sum + amount;
            }, 0).toFixed(2)}</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="space-y-3">
          {expenses.map((expense) => {
            const expenseColor = STANDARD_EXPENSES.find(e => e.name === expense.name)?.color;
            return (
            <div 
              key={expense.id} 
              className={`
                flex items-center justify-between p-4 rounded-xl
                transition-all duration-500
                ${expense.is_paid ? 'bg-[#1C2B2B]' : 'bg-[#0F1F1F]'}
                relative hover:scale-[1.02]
              `}
              style={{ 
                boxShadow: expense.is_paid 
                  ? `0 0 15px ${expenseColor}30, inset 0 0 15px ${expenseColor}10`
                  : `0 0 20px ${expenseColor}40, inset 0 0 20px ${expenseColor}20`,
                border: `1.5px solid ${expenseColor}`,
              }}
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-500"
                  style={{ 
                    backgroundColor: expenseColor + '20',
                    boxShadow: `0 0 10px ${expenseColor}30, inset 0 0 10px ${expenseColor}20`,
                    border: `1px solid ${expenseColor}50`
                  }}
                >
                  <div 
                    className="w-4 h-4 rounded-full" 
                    style={{ backgroundColor: expenseColor }} 
                  />
                </div>
                <div>
                  <span className="font-bold text-lg tracking-wide block text-white">
                    {expense.name}
                  </span>
                  <span className="text-sm text-gray-300">
                    {expense.is_paid 
                      ? expense.is_shared 
                        ? 'Paid (50% split)' 
                        : 'Paid'
                      : expense.is_shared 
                        ? '50% split enabled' 
                        : 'Pending payment'
                    }
                  </span>
                </div>
              </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Input
                        type="number"
                        value={expense.amount || ""}
                        onChange={(e) => handleAmountChange(expense, e.target.value)}
                        className={`
                          w-28 pr-6 transition-all duration-200 bg-[#2A4141] text-white border-white
                          ${expense.is_paid ? 'opacity-80' : 'hover:border-white'}
                        `}
                        readOnly={expense.is_paid}
                        placeholder="0.00"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-300">
                        €
                      </span>
                    </div>
                    {expense.amount > 0 && expense.is_shared && (
                      <div className={`flex items-center gap-1 px-3 py-1 rounded-md border transition-all duration-200 ${
                        expense.is_paid 
                          ? 'bg-green-500/20 border-green-500/30' 
                          : 'bg-[#2A4141] border-white/20'
                      }`}>
                        <span className="text-sm text-gray-300">→</span>
                        <span className="text-sm text-white">€{((expense.amount * expense.shared_percentage) / 100).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className={`
                      transition-all duration-200
                      ${expense.is_shared 
                        ? 'bg-[#2A4141] text-white' 
                        : 'text-gray-300 hover:text-white'
                      }
                    `}
                    onClick={() => toggleShared(expense)}
                    disabled={expense.is_paid}
                  >
                    {expense.is_shared ? (
                      <Users className="h-4 w-4" />
                    ) : (
                      <UserMinus className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant={expense.is_paid ? "default" : "outline"}
                    size="icon"
                    className={`
                      transition-all duration-200
                      ${expense.is_paid 
                        ? 'bg-green-500 hover:bg-green-600' 
                        : 'hover:border-primary hover:text-primary'
                      }
                    `}
                    onClick={() => togglePaid(expense)}
                  >
                    {expense.is_paid ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                  </Button>
                </div>
            </div>
          )})}
        </div>
      </CardContent>
    </Card>
  );
}