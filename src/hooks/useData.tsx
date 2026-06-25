/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MockDatabase } from '../lib/mockDb';
import { Category, Expense, ExpenseWithCategory } from '../types';
import { useAuth } from './useAuth';
import { useToast } from '../components/Toast';

interface DataContextType {
  expenses: ExpenseWithCategory[];
  categories: Category[];
  loading: boolean;
  addExpense: (expense: Omit<Expense, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateExpense: (id: string, updates: Partial<Omit<Expense, 'id' | 'user_id' | 'created_at'>>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addCategory: (category: Omit<Category, 'id' | 'user_id' | 'created_at' | 'is_default'>) => Promise<void>;
  updateCategory: (id: string, updates: Partial<Omit<Category, 'id' | 'user_id' | 'created_at'>>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  toggleCategoryHidden: (id: string, isHidden: boolean) => Promise<void>;
  refreshAllData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync data from database/local
  const refreshAllData = useCallback(async () => {
    if (!user) {
      setExpenses([]);
      setCategories([]);
      setLoading(false);
      return;
    }

    try {
      if (isSupabaseConfigured && supabase) {
        // 1. Fetch categories
        const { data: catData, error: catError } = await supabase
          .from('categories')
          .select('*')
          .eq('user_id', user.id);

        if (catError) throw catError;

        let userCats: Category[] = catData || [];

        // If user has zero categories, seed defaults automatically
        if (userCats.length === 0) {
          const defaults = [
            { name: 'Food', icon: '🍔', color: '#ef4444', is_default: true, monthly_budget: 15000 },
            { name: 'Petrol', icon: '⛽', color: '#f59e0b', is_default: true, monthly_budget: null },
            { name: 'Health', icon: '💊', color: '#3b82f6', is_default: true, monthly_budget: null },
            { name: 'Travel', icon: '✈️', color: '#8b5cf6', is_default: true, monthly_budget: null },
            { name: 'Shopping', icon: '🛍️', color: '#ec4899', is_default: true, monthly_budget: null },
            { name: 'Bills', icon: '🧾', color: '#06b6d4', is_default: true, monthly_budget: 25000 },
            { name: 'Other', icon: '📦', color: '#6b7280', is_default: true, monthly_budget: null },
          ];

          const rowsToInsert = defaults.map((d) => ({
            user_id: user.id,
            name: d.name,
            icon: d.icon,
            color: d.color,
            is_default: d.is_default,
            monthly_budget: d.monthly_budget,
          }));

          const { data: insertedCats, error: seedError } = await supabase
            .from('categories')
            .insert(rowsToInsert)
            .select();

          if (seedError) throw seedError;
          userCats = insertedCats || [];
        }

        setCategories(userCats);

        // 2. Fetch expenses
        const { data: expData, error: expError } = await supabase
          .from('expenses')
          .select('*')
          .eq('user_id', user.id)
          .order('expense_date', { ascending: false });

        if (expError) throw expError;

        // Map categories back
        const catMap = new Map(userCats.map((c) => [c.id, c]));
        const formattedExp = (expData || []).map((e: any) => ({
          ...e,
          amount: Number(e.amount),
          category: catMap.get(e.category_id) as Category,
        })) as ExpenseWithCategory[];

        setExpenses(formattedExp);
      } else {
        // Mock Mode
        const cats = MockDatabase.getCategories(user.id);
        setCategories(cats);

        const exps = MockDatabase.getExpenses(user.id) as ExpenseWithCategory[];
        setExpenses(exps);
      }
    } catch (err: any) {
      console.error('Data sync error:', err);
      toast.error('Database Connection Error', err.message || 'Could not fetch your financial data.');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  // Load initial data
  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  // Create a mapping of category ID to Category for rapid access
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  // ADD EXPENSE
  const addExpense = async (newExp: Omit<Expense, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;

    const tempId = `temp-${Date.now()}`;
    const selectedCategory = categoryMap.get(newExp.category_id);

    // Create optimistic expense
    const optimisticExp: ExpenseWithCategory = {
      id: tempId,
      user_id: user.id,
      amount: newExp.amount,
      category_id: newExp.category_id,
      note: newExp.note,
      expense_date: newExp.expense_date,
      created_at: new Date().toISOString(),
      category: selectedCategory || {
        id: newExp.category_id,
        user_id: user.id,
        name: 'Loading...',
        icon: '⏳',
        color: '#6b7280',
        is_default: false,
        monthly_budget: null,
        created_at: '',
      },
    };

    // Update state optimistically
    setExpenses((prev) => [optimisticExp, ...prev]);

    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('expenses')
          .insert([
            {
              user_id: user.id,
              category_id: newExp.category_id,
              amount: newExp.amount,
              note: newExp.note,
              expense_date: newExp.expense_date,
            },
          ])
          .select()
          .single();

        if (error) throw error;

        // Replace optimistic entry with real database record
        setExpenses((prev) =>
          prev.map((e) =>
            e.id === tempId
              ? ({
                  ...data,
                  amount: Number(data.amount),
                  category: selectedCategory,
                } as ExpenseWithCategory)
              : e
          )
        );
      } else {
        // Mock local DB
        const saved = MockDatabase.saveExpense({
          id: `exp-${Math.random().toString(36).substr(2, 9)}`,
          user_id: user.id,
          amount: newExp.amount,
          category_id: newExp.category_id,
          note: newExp.note,
          expense_date: newExp.expense_date,
          created_at: new Date().toISOString(),
        });

        setExpenses((prev) =>
          prev.map((e) => (e.id === tempId ? (saved as ExpenseWithCategory) : e))
        );
      }
      toast.success('Expense Added', 'Your budget has been updated.');
    } catch (err: any) {
      // Rollback on error
      setExpenses((prev) => prev.filter((e) => e.id !== tempId));
      toast.error('Could Not Add Expense', err.message || 'Please try again.');
    }
  };

  // UPDATE EXPENSE
  const updateExpense = async (
    id: string,
    updates: Partial<Omit<Expense, 'id' | 'user_id' | 'created_at'>>
  ) => {
    if (!user) return;

    // Cache current state for rollback
    const originalExpenses = [...expenses];

    // Optimistically update
    setExpenses((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          const updatedCatId = updates.category_id ?? e.category_id;
          const updatedCategory = categoryMap.get(updatedCatId) ?? e.category;
          return {
            ...e,
            ...updates,
            category: updatedCategory,
          } as ExpenseWithCategory;
        }
        return e;
      })
    );

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('expenses')
          .update(updates)
          .eq('id', id);

        if (error) throw error;
      } else {
        const original = originalExpenses.find((e) => e.id === id);
        if (original) {
          MockDatabase.saveExpense({
            id,
            user_id: user.id,
            amount: updates.amount ?? original.amount,
            category_id: updates.category_id ?? original.category_id,
            note: updates.note !== undefined ? updates.note : original.note,
            expense_date: updates.expense_date ?? original.expense_date,
            created_at: original.created_at,
          });
        }
      }
      toast.success('Expense Updated', 'Your changes have been saved.');
    } catch (err: any) {
      // Rollback
      setExpenses(originalExpenses);
      toast.error('Could Not Update Expense', err.message || 'Please try again.');
    }
  };

  // DELETE EXPENSE
  const deleteExpense = async (id: string) => {
    const originalExpenses = [...expenses];

    // Optimistically delete
    setExpenses((prev) => prev.filter((e) => e.id !== id));

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('expenses').delete().eq('id', id);
        if (error) throw error;
      } else {
        MockDatabase.deleteExpense(id);
      }
      toast.success('Expense Deleted', 'Transaction removed successfully.');
    } catch (err: any) {
      // Rollback
      setExpenses(originalExpenses);
      toast.error('Could Not Delete Expense', err.message || 'Please try again.');
    }
  };

  // ADD CUSTOM CATEGORY
  const addCategory = async (
    newCat: Omit<Category, 'id' | 'user_id' | 'created_at' | 'is_default'>
  ) => {
    if (!user) return;

    const tempId = `temp-cat-${Date.now()}`;
    const optimisticCat: Category = {
      id: tempId,
      user_id: user.id,
      name: newCat.name,
      icon: newCat.icon,
      color: newCat.color,
      is_default: false,
      monthly_budget: newCat.monthly_budget,
      created_at: new Date().toISOString(),
      is_hidden: false,
    };

    setCategories((prev) => [...prev, optimisticCat]);

    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('categories')
          .insert([
            {
              user_id: user.id,
              name: newCat.name,
              icon: newCat.icon,
              color: newCat.color,
              is_default: false,
              monthly_budget: newCat.monthly_budget,
            },
          ])
          .select()
          .single();

        if (error) throw error;

        setCategories((prev) => prev.map((c) => (c.id === tempId ? data : c)));
      } else {
        const saved = MockDatabase.saveCategory({
          id: `cat-${Math.random().toString(36).substr(2, 9)}`,
          user_id: user.id,
          name: newCat.name,
          icon: newCat.icon,
          color: newCat.color,
          is_default: false,
          monthly_budget: newCat.monthly_budget,
          created_at: new Date().toISOString(),
          is_hidden: false,
        });

        setCategories((prev) => prev.map((c) => (c.id === tempId ? saved : c)));
      }
      toast.success('Category Created', `"${newCat.name}" is now ready to use.`);
    } catch (err: any) {
      setCategories((prev) => prev.filter((c) => c.id !== tempId));
      toast.error('Could Not Create Category', err.message || 'Please try again.');
    }
  };

  // UPDATE CATEGORY (Sets budgets or edits name/icon/color)
  const updateCategory = async (
    id: string,
    updates: Partial<Omit<Category, 'id' | 'user_id' | 'created_at'>>
  ) => {
    if (!user) return;

    const originalCats = [...categories];

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? ({ ...c, ...updates } as Category) : c))
    );

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('categories')
          .update(updates)
          .eq('id', id);

        if (error) throw error;
      } else {
        const original = originalCats.find((c) => c.id === id);
        if (original) {
          MockDatabase.saveCategory({
            ...original,
            ...updates,
          } as Category);
        }
      }
      toast.success('Category Configured', 'Your preferences have been updated.');
      
      // Update joined categories inside cached expenses list
      setExpenses((prev) =>
        prev.map((e) => {
          if (e.category_id === id) {
            return {
              ...e,
              category: {
                ...e.category,
                ...updates,
              } as Category,
            };
          }
          return e;
        })
      );
    } catch (err: any) {
      setCategories(originalCats);
      toast.error('Could Not Save Category', err.message || 'Please try again.');
    }
  };

  // DELETE CUSTOM CATEGORY
  const deleteCategory = async (id: string) => {
    const targetCat = categories.find((c) => c.id === id);
    if (!targetCat) return;

    if (targetCat.is_default) {
      toast.error('Cannot Delete Default Category', 'Default system categories can only be hidden, not deleted.');
      return;
    }

    // Check if any expenses are using this category
    const countUsed = expenses.filter((e) => e.category_id === id).length;
    if (countUsed > 0) {
      toast.error('Category In Use', `You cannot delete this category because it has ${countUsed} recorded expenses. Please re-assign those expenses first.`);
      return;
    }

    const originalCats = [...categories];
    setCategories((prev) => prev.filter((c) => c.id !== id));

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (error) throw error;
      } else {
        MockDatabase.deleteCategory(id);
      }
      toast.success('Category Deleted', `"${targetCat.name}" was removed successfully.`);
    } catch (err: any) {
      setCategories(originalCats);
      toast.error('Could Not Delete Category', err.message || 'Please try again.');
    }
  };

  // HIDE DEFAULT OR CUSTOM CATEGORIES
  const toggleCategoryHidden = async (id: string, isHidden: boolean) => {
    await updateCategory(id, { is_hidden: isHidden });
  };

  return (
    <DataContext.Provider
      value={{
        expenses,
        categories,
        loading,
        addExpense,
        updateExpense,
        deleteExpense,
        addCategory,
        updateCategory,
        deleteCategory,
        toggleCategoryHidden,
        refreshAllData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};
