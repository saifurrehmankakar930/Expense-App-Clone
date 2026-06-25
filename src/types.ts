/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Profile {
  id: string;
  full_name: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  is_default: boolean;
  monthly_budget: number | null;
  created_at: string;
  is_hidden?: boolean; // client-side preference to hide default categories
}

export interface Expense {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  note: string | null;
  expense_date: string; // YYYY-MM-DD
  created_at: string;
  // Joined field for display
  category?: Category;
}

export interface ExpenseWithCategory extends Expense {
  category: Category;
}

export interface MonthlyBudget {
  category_id: string;
  amount: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}
