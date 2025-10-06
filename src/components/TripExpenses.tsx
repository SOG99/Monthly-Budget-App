import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X, Plus, Plane, Trash2, Users, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface TripExpense {
  id: string;
  trip_id: string;
  name: string;
  amount: number;
  is_paid: boolean;
  is_shared: boolean;
  shared_percentage: number;
  color: string;
}

interface Trip {
  id: string;
  name: string;
  created_at: string;
}

const DEFAULT_TRIP_EXPENSES = [
  { name: "Flight Tickets", color: "#3b82f6" },  // Blue
  { name: "Accommodation", color: "#f59e0b" },   // Amber
  { name: "Car Rental", color: "#22c55e" },      // Green
  { name: "Car Gas", color: "#ef4444" },         // Red
  { name: "Train Tickets", color: "#6366f1" },   // Indigo
];

interface TripExpensesProps {
  month: number;
  year: number;
}

export function TripExpenses({ month, year }: TripExpensesProps) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [expenses, setExpenses] = useState<TripExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTripName, setNewTripName] = useState("");
  const [showNewTripDialog, setShowNewTripDialog] = useState(false);
  const [newExpenseName, setNewExpenseName] = useState("");
  const [showNewExpenseDialog, setShowNewExpenseDialog] = useState(false);

  useEffect(() => {
    console.log('Month/Year changed:', { month, year });
    loadTrips();
  }, [month, year]);

  // Separate useEffect for resetting selected trip
  useEffect(() => {
    if (trips.length === 0) {
      setSelectedTrip(null);
    } else if (!selectedTrip) {
      setSelectedTrip(trips[0]);
    }
  }, [trips]);

  useEffect(() => {
    if (selectedTrip) {
      loadExpenses();
    }
  }, [selectedTrip, month, year]);

  const loadTrips = async () => {
    console.log('Loading trips for month:', month, 'year:', year);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('No user found');
      return;
    }
    console.log('User ID:', user.id);

    const { data: trips } = await supabase
      .from("trips")
      .select("*")
      .eq("user_id", user.id)
      .eq("month", month)
      .eq("year", year)
      .order("created_at", { ascending: false });

    console.log('Trips loaded:', trips);
    console.log('SQL query:', {
      user_id: user.id,
      month: month,
      year: year
    });
    if (trips) {
      setTrips(trips);
      if (trips.length > 0 && !selectedTrip) {
        setSelectedTrip(trips[0]);
      }
    }
    setLoading(false);
  };

  const createNewTrip = async () => {
    if (!newTripName.trim()) {
      toast.error("Please enter a trip name");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Create new trip
    const { data: trip, error: tripError } = await supabase
      .from("trips")
      .insert({
        user_id: user.id,
        name: newTripName.trim(),
        month,
        year
      })
      .select()
      .single();

    if (tripError) {
      console.error("Trip creation error:", tripError);
      toast.error(`Failed to create trip: ${tripError.message}`);
      return;
    }

    // Create default expenses for the trip
    const { error: expensesError } = await supabase
      .from("trip_expenses")
      .insert(
        DEFAULT_TRIP_EXPENSES.map(expense => ({
          trip_id: trip.id,
          user_id: user.id,
          name: expense.name,
          amount: 0,
          is_paid: false,
          color: expense.color,
          is_shared: false,
          shared_percentage: 50,
          month,
          year
        }))
      );

    if (expensesError) {
      toast.error("Failed to create trip expenses");
      return;
    }

    setNewTripName("");
    setShowNewTripDialog(false);
    toast.success("Trip created successfully");
    await loadTrips();
    setSelectedTrip(trip);
  };

  const loadExpenses = async () => {
    if (!selectedTrip) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("trip_expenses")
      .select("*")
      .eq("user_id", user.id)
      .eq("trip_id", selectedTrip.id)
      .eq("month", month)
      .eq("year", year);

    if (data) {
      setExpenses(data);
    }
    setLoading(false);
  };

  const handleAmountChange = async (expense: TripExpense, amount: string) => {
    const numAmount = parseFloat(amount) || 0;
    const { error } = await supabase
      .from("trip_expenses")
      .update({ amount: numAmount })
      .eq("id", expense.id);

    if (error) {
      toast.error("Failed to update amount");
    } else {
      setExpenses(expenses.map(exp => 
        exp.id === expense.id ? { ...exp, amount: numAmount } : exp
      ));
    }
  };

  const toggleShared = async (expense: TripExpense) => {
    if (expense.is_paid) return;
    
    const { error } = await supabase
      .from("trip_expenses")
      .update({ 
        is_shared: !expense.is_shared,
        shared_percentage: 50 
      })
      .eq("id", expense.id);

    if (error) {
      toast.error("Failed to update split status");
    } else {
      setExpenses(expenses.map(exp => 
        exp.id === expense.id ? {
          ...exp,
          is_shared: !exp.is_shared,
          shared_percentage: 50
        } : exp
      ));
    }
  };

  const addNewExpense = async () => {
    if (!selectedTrip) return;
    if (!newExpenseName.trim()) {
      toast.error("Please enter an expense name");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Generate a random color from a predefined set
    const colors = ['#3b82f6', '#f59e0b', '#22c55e', '#ef4444', '#6366f1', '#06b6d4', '#8b5cf6', '#ec4899'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const { error } = await supabase
      .from("trip_expenses")
      .insert({
        trip_id: selectedTrip.id,
        user_id: user.id,
        name: newExpenseName.trim(),
        amount: 0,
        is_paid: false,
        color: randomColor,
        is_shared: false,
        shared_percentage: 50,
        month,
        year
      });

    if (error) {
      toast.error("Failed to add new expense");
      return;
    }

    setNewExpenseName("");
    setShowNewExpenseDialog(false);
    toast.success("New expense added");
    loadExpenses();
  };

  const deleteTrip = async (tripId: string) => {
    const { error } = await supabase
      .from("trips")
      .delete()
      .eq("id", tripId);

    if (error) {
      toast.error("Failed to delete trip");
      return;
    }

    toast.success("Trip deleted");
    setSelectedTrip(null);
    loadTrips();
  };

  const togglePaid = async (expense: TripExpense) => {
    const { error } = await supabase
      .from("trip_expenses")
      .update({ 
        is_paid: !expense.is_paid,
        amount: expense.amount,  // Always store the full amount
        is_shared: expense.is_shared,
        shared_percentage: expense.shared_percentage
      })
      .eq("id", expense.id);

    if (error) {
      toast.error("Failed to update status");
    } else {
      setExpenses(expenses.map(exp => 
        exp.id === expense.id ? { 
          ...exp, 
          is_paid: !exp.is_paid,
          // Keep the original full amount in the UI
          amount: expense.amount
        } : exp
      ));
      toast.success(expense.is_paid ? "Payment removed" : "Payment recorded");
    }
  };

  if (loading) {
    return (
      <Card className="relative overflow-hidden">
        <CardHeader className="relative z-10">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                <Plane className="h-5 w-5 text-primary" />
              </div>
              Trip Expenses
            </CardTitle>
            <Dialog open={showNewTripDialog} onOpenChange={setShowNewTripDialog}>
              <DialogTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  New Trip
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Trip</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Input
                      placeholder="Enter trip name..."
                      value={newTripName}
                      onChange={(e) => setNewTripName(e.target.value)}
                    />
                  </div>
                  <Button 
                    onClick={createNewTrip} 
                    className="w-full bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
                  >
                    Create Trip
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            Loading trips...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden bg-[#0F1F1F] border-[#1C2B2B] rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader className="relative z-10">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#2A4141] rounded-lg flex items-center justify-center">
              <Plane className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-wide text-white">Trip Expenses</span>
            {selectedTrip && expenses.length > 0 && (
              <div className="ml-auto flex items-center gap-2 bg-[#2A4141] px-3 py-1 rounded-lg">
                <span className="text-gray-300">Total:</span>
                <span className="text-white font-bold">€{expenses.reduce((sum, exp) => {
                  const amount = exp.is_shared 
                    ? ((exp.amount || 0) * exp.shared_percentage) / 100 
                    : (exp.amount || 0);
                  return sum + amount;
                }, 0).toFixed(2)}</span>
              </div>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <select
                className="px-3 py-1 rounded-lg border border-[#1C2B2B] bg-[#0F1F1F] text-white hover:border-[#2A4141] transition-all duration-200"
                value={selectedTrip?.id || ""}
                onChange={(e) => {
                  const trip = trips.find(t => t.id === e.target.value);
                  setSelectedTrip(trip || null);
                }}
              >
                {trips.map(trip => (
                  <option key={trip.id} value={trip.id}>{trip.name}</option>
                ))}
              </select>
              {selectedTrip && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteTrip(selectedTrip.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Dialog open={showNewExpenseDialog} onOpenChange={setShowNewExpenseDialog}>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      New Expense
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-[#0F1F1F] text-white border-[#1C2B2B] rounded-xl shadow-2xl">
                    <DialogHeader>
                      <DialogTitle>Add New Expense</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Input
                          placeholder="Enter expense name..."
                          className="bg-[#2A4141] text-white border-white"
                          value={newExpenseName}
                          onChange={(e) => setNewExpenseName(e.target.value)}
                        />
                      </div>
                      <Button 
                        onClick={addNewExpense} 
                        className="w-full bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
                      >
                        Add Expense
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                </>
              )}
            </div>
            <Dialog open={showNewTripDialog} onOpenChange={setShowNewTripDialog}>
              <DialogTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  New Trip
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Trip</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Input
                      placeholder="Enter trip name..."
                      value={newTripName}
                      onChange={(e) => setNewTripName(e.target.value)}
                    />
                  </div>
                  <Button 
                    onClick={createNewTrip} 
                    className="w-full bg-[#1C2B2B] text-white border-white font-bold hover:bg-white hover:text-[#1C2B2B] transition-all duration-200 tracking-wide"
                  >
                    Create Trip
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        {selectedTrip ? (
          <div className="space-y-3">
            {expenses.map((expense) => {
              const expenseColor = DEFAULT_TRIP_EXPENSES.find(e => e.name === expense.name)?.color;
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
                    {expense.amount > 0 && (
                      <div className={`flex items-center gap-1 px-3 py-1 rounded-md border transition-all duration-200 ${
                        expense.is_paid 
                          ? 'bg-green-500/20 border-green-500/30' 
                          : 'bg-[#2A4141] border-white/20'
                      }`}>
                        <span className="text-sm text-gray-300">Full: </span>
                        <span className="text-sm text-white">€{expense.amount.toFixed(2)}</span>
                        {expense.is_shared && (
                          <>
                            <span className="text-sm text-gray-300 ml-2">→ Split: </span>
                            <span className="text-sm text-white">€{((expense.amount * expense.shared_percentage) / 100).toFixed(2)}</span>
                          </>
                        )}
                      </div>
                    )}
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
              );
            })}
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            No trips found. Create a new trip to get started.
          </div>
        )}
      </CardContent>
    </Card>
  );
}