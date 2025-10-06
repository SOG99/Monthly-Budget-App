# Monthly Budget App

A modern, feature-rich budget tracking application built with React, TypeScript, and Supabase.

## Features

- **Monthly Expense Tracking**: Track your income and expenses on a monthly basis
- **Standard Monthly Expenses**: Manage recurring expenses with built-in split functionality
- **Trip Expenses**: Plan and track trip-specific expenses
- **Expense Categories**: Organize expenses with customizable categories and colors
- **Split Expenses**: Split expenses 50/50 with automatic calculations
- **Visual Analytics**: View expense distribution through interactive pie charts
- **Dark Theme**: Modern dark teal theme with neon accents

## Tech Stack

- **Frontend**: React + TypeScript
- **Styling**: Tailwind CSS + Shadcn UI
- **Backend**: Supabase (PostgreSQL)
- **Build Tool**: Vite
- **Charts**: Recharts

## Getting Started

1. Clone the repository
```bash
git clone https://github.com/SOG99/Monthly-Budget-App.git
cd monthly-budget-app
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
Create a `.env` file in the root directory with your Supabase credentials:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

4. Run the development server
```bash
npm run dev
```

## Features in Detail

### Standard Monthly Expenses
- Predefined categories for common expenses
- Split functionality for shared expenses
- Visual indicators for paid/unpaid status
- Running total calculation

### Trip Expenses
- Create and manage trip-specific expenses
- Month-specific trip organization
- Split functionality for shared trip expenses
- Categorized expense tracking per trip

### Expense Analytics
- Interactive pie chart for expense distribution
- Category-wise expense breakdown
- Monthly totals and savings calculation
- Split-aware calculations

## License

MIT License - feel free to use this project for personal or commercial purposes.
