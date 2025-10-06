import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { MonthSelector } from "./MonthSelector";
import { BudgetOverview } from "./BudgetOverview";
import { ExpenseChart } from "./ExpenseChart";
import { TransactionList } from "./TransactionList";
import { StandardExpenses } from "./StandardExpenses";
import { TripExpenses } from "./TripExpenses";
import { CategoryManager } from "./CategoryManager";
import { AddTransactionDialog } from "./AddTransactionDialog";
import { LogOut, Plus } from "lucide-react";
import { toast } from "sonner";

export function Dashboard() {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
  };

  return (
    <div className="min-h-screen bg-[#0A1616] relative">
      <header className="fixed w-full top-0 left-0 right-0 border-b border-[#2A4141] bg-[#1C2B2B] z-50 shadow-lg" style={{ backgroundColor: '#1C2B2B' }}>
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#2A4141] rounded-lg flex items-center justify-center">
              <span className="text-2xl font-bold text-white">€</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-wide">SOT Budget Planner</h1>
              <p className="text-sm text-gray-300">Track your finances effortlessly</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowCategoryManager(true)}
              className="bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
            >
              Manage Categories
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSignOut}
              className="bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 pt-24 pb-8 space-y-8">
        <div className="flex items-center justify-between">
          <MonthSelector
            month={currentMonth}
            year={currentYear}
            onMonthChange={setCurrentMonth}
            onYearChange={setCurrentYear}
          />
          <Button 
            onClick={() => setShowAddTransaction(true)} 
            className="bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide shadow-md"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>
        </div>

        <BudgetOverview month={currentMonth} year={currentYear} />

        <div className="space-y-6">
          <StandardExpenses month={currentMonth} year={currentYear} />
          <TripExpenses month={currentMonth} year={currentYear} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExpenseChart month={currentMonth} year={currentYear} />
          <TransactionList month={currentMonth} year={currentYear} />
        </div>
      </main>

      <AddTransactionDialog
        open={showAddTransaction}
        onOpenChange={setShowAddTransaction}
        month={currentMonth}
        year={currentYear}
      />

      <CategoryManager
        open={showCategoryManager}
        onOpenChange={setShowCategoryManager}
      />
    </div>
  );
}
