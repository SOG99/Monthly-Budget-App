import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Users } from "lucide-react";
import { toast } from "sonner";

interface TransactionListProps {
  month: number;
  year: number;
}

export function TransactionList({ month, year }: TransactionListProps) {
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    loadTransactions();
  }, [month, year]);

  const loadTransactions = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("transactions")
      .select("*, categories(name, type, color)")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year)
      .order("transaction_date", { ascending: false });

    if (data) {
      setTransactions(data);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Failed to delete transaction");
    } else {
      toast.success("Transaction deleted");
      loadTransactions();
    }
  };

  return (
    <Card className="bg-[#0F1F1F] border-[#1C2B2B] shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader>
        <CardTitle className="text-white font-bold tracking-wide">Recent Transactions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {transactions.length === 0 ? (
            <p className="text-gray-300 text-center py-8">No transactions yet</p>
          ) : (
            transactions.map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center justify-between p-3 rounded-lg bg-[#0F1F1F] hover:scale-[1.02] transition-all duration-500 relative"
                style={{
                  boxShadow: `0 0 15px ${transaction.categories?.color}30, inset 0 0 15px ${transaction.categories?.color}20`,
                  border: `1.5px solid ${transaction.categories?.color}`
                }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{transaction.description}</span>
                    {transaction.is_shared && (
                      <Badge variant="outline" className="gap-1">
                        <Users className="h-3 w-3" />
                        {transaction.shared_percentage}%
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="secondary"
                      style={{ 
                        backgroundColor: transaction.categories?.color + '20', 
                        color: transaction.categories?.color,
                        boxShadow: `0 0 10px ${transaction.categories?.color}30`,
                        border: `1px solid ${transaction.categories?.color}50`
                      }}
                    >
                      {transaction.categories?.name}
                    </Badge>
                    <span className="text-xs text-gray-300">
                      {new Date(transaction.transaction_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-lg font-bold ${
                    transaction.categories?.type === 'income' ? 'text-success' : 'text-white'
                  }`}>
                    {transaction.categories?.type === 'income' ? '+' : '-'}€{Number(transaction.amount).toFixed(2)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(transaction.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
