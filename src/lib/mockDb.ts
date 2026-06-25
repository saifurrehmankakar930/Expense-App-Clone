/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Category, Expense, Profile } from '../types';

// Seed default categories
const DEFAULT_CATEGORIES = [
  { name: 'Food', icon: '🍔', color: '#ef4444' },
  { name: 'Petrol', icon: '⛽', color: '#f59e0b' },
  { name: 'Health', icon: '💊', color: '#3b82f6' },
  { name: 'Travel', icon: '✈️', color: '#8b5cf6' },
  { name: 'Shopping', icon: '🛍️', color: '#ec4899' },
  { name: 'Bills', icon: '🧾', color: '#06b6d4' },
  { name: 'Other', icon: '📦', color: '#6b7280' },
];

export const seedDefaultCategories = (userId: string): Category[] => {
  return DEFAULT_CATEGORIES.map((cat, idx) => ({
    id: `cat-default-${idx}`,
    user_id: userId,
    name: cat.name,
    icon: cat.icon,
    color: cat.color,
    is_default: true,
    monthly_budget: cat.name === 'Food' ? 15000 : cat.name === 'Bills' ? 25000 : null,
    created_at: new Date().toISOString(),
    is_hidden: false,
  }));
};

// Seed realistic expenses for the last 6 months
export const seedExpenses = (userId: string, categories: Category[]): Expense[] => {
  const expenses: Expense[] = [];
  const currentDate = new Date();
  
  // Find category IDs
  const foodCat = categories.find(c => c.name === 'Food')?.id || '';
  const petrolCat = categories.find(c => c.name === 'Petrol')?.id || '';
  const healthCat = categories.find(c => c.name === 'Health')?.id || '';
  const travelCat = categories.find(c => c.name === 'Travel')?.id || '';
  const shoppingCat = categories.find(c => c.name === 'Shopping')?.id || '';
  const billsCat = categories.find(c => c.name === 'Bills')?.id || '';
  const otherCat = categories.find(c => c.name === 'Other')?.id || '';

  const notesMap: Record<string, string[]> = {
    [foodCat]: ['KFC Dinner', 'Groceries', 'Local tea spot', 'Lunch with friends', 'Supermarket run'],
    [petrolCat]: ['Fuel refill', 'Car fuel', 'Bike petrol'],
    [healthCat]: ['Medicines', 'Doctor checkup', 'Multivitamins'],
    [travelCat]: ['Uber ride', 'Careem booking', 'Train ticket'],
    [shoppingCat]: ['New clothes', 'Shoes', 'Electronics', 'Gift'],
    [billsCat]: ['Electricity bill', 'Internet bill', 'Sui Gas bill', 'Mobile balance recharge'],
    [otherCat]: ['Laundry services', 'Stationery', 'Miscellaneous expenses'],
  };

  const getRandNote = (catId: string) => {
    const list = notesMap[catId] || ['Spent money'];
    return list[Math.floor(Math.random() * list.length)];
  };

  // Generate for past 6 months
  for (let m = 5; m >= 0; m--) {
    const monthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - m, 15);
    
    // Number of expenses per month
    const expenseCount = m === 0 ? 12 : 8; // More for current month
    
    for (let i = 0; i < expenseCount; i++) {
      // Pick random category from non-hidden ones
      const cat = categories[Math.floor(Math.random() * categories.length)];
      if (!cat) continue;
      
      // Amount generation based on category
      let amount = 500;
      if (cat.name === 'Food') amount = Math.floor(Math.random() * 3000) + 300;
      else if (cat.name === 'Petrol') amount = Math.floor(Math.random() * 4000) + 1000;
      else if (cat.name === 'Health') amount = Math.floor(Math.random() * 5000) + 200;
      else if (cat.name === 'Travel') amount = Math.floor(Math.random() * 10000) + 1500;
      else if (cat.name === 'Shopping') amount = Math.floor(Math.random() * 12000) + 1000;
      else if (cat.name === 'Bills') amount = Math.floor(Math.random() * 25000) + 4000;
      else amount = Math.floor(Math.random() * 1500) + 100;

      // Random day in that month
      const day = m === 0 
        ? Math.floor(Math.random() * currentDate.getDate()) + 1 // Up to today
        : Math.floor(Math.random() * 28) + 1;
        
      const expDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), day);
      
      // Format as YYYY-MM-DD
      const yearStr = expDate.getFullYear();
      const monthStr = String(expDate.getMonth() + 1).padStart(2, '0');
      const dayStr = String(expDate.getDate()).padStart(2, '0');
      const formattedDate = `${yearStr}-${monthStr}-${dayStr}`;

      expenses.push({
        id: `exp-${m}-${i}-${Math.random().toString(36).substr(2, 5)}`,
        user_id: userId,
        category_id: cat.id,
        amount,
        note: getRandNote(cat.id),
        expense_date: formattedDate,
        created_at: expDate.toISOString(),
      });
    }
  }

  // Sort by date desc
  return expenses.sort((a, b) => new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime());
};

export class MockDatabase {
  private static getStorage<T>(key: string, defaultValue: T): T {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  }

  private static setStorage<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  // AUTH STATE
  static getCurrentUser(): { id: string; email: string; full_name: string } | null {
    return this.getStorage('expenseflow_auth_user', null);
  }

  static setCurrentUser(user: { id: string; email: string; full_name: string } | null) {
    this.setStorage('expenseflow_auth_user', user);
  }

  // PROFILE
  static getProfile(userId: string): Profile | null {
    const profiles = this.getStorage<Profile[]>('expenseflow_profiles', []);
    return profiles.find(p => p.id === userId) || null;
  }

  static saveProfile(profile: Profile): void {
    const profiles = this.getStorage<Profile[]>('expenseflow_profiles', []);
    const idx = profiles.findIndex(p => p.id === profile.id);
    if (idx >= 0) {
      profiles[idx] = profile;
    } else {
      profiles.push(profile);
    }
    this.setStorage('expenseflow_profiles', profiles);
  }

  // CATEGORIES
  static getCategories(userId: string): Category[] {
    let categories = this.getStorage<Category[]>('expenseflow_categories', []);
    
    // Filter categories for this user
    let userCats = categories.filter(c => c.user_id === userId);
    
    // If none exist, seed default categories
    if (userCats.length === 0) {
      userCats = seedDefaultCategories(userId);
      // Merge with any other users' categories
      const otherCats = categories.filter(c => c.user_id !== userId);
      this.setStorage('expenseflow_categories', [...otherCats, ...userCats]);
    }
    
    return userCats;
  }

  static saveCategory(category: Category): Category {
    const categories = this.getStorage<Category[]>('expenseflow_categories', []);
    const idx = categories.findIndex(c => c.id === category.id);
    if (idx >= 0) {
      categories[idx] = category;
    } else {
      categories.push(category);
    }
    this.setStorage('expenseflow_categories', categories);
    return category;
  }

  static deleteCategory(categoryId: string): void {
    const categories = this.getStorage<Category[]>('expenseflow_categories', []);
    const updated = categories.filter(c => c.id !== categoryId);
    this.setStorage('expenseflow_categories', updated);
  }

  // EXPENSES
  static getExpenses(userId: string): Expense[] {
    let expenses = this.getStorage<Expense[]>('expenseflow_expenses', []);
    let userExp = expenses.filter(e => e.user_id === userId);
    
    // If no expenses, seed them
    if (userExp.length === 0) {
      const cats = this.getCategories(userId);
      userExp = seedExpenses(userId, cats);
      const otherExp = expenses.filter(e => e.user_id !== userId);
      this.setStorage('expenseflow_expenses', [...otherExp, ...userExp]);
    }

    // Attach categories
    const cats = this.getCategories(userId);
    const catMap = new Map(cats.map(c => [c.id, c]));
    
    return userExp.map(e => ({
      ...e,
      category: catMap.get(e.category_id),
    })).sort((a, b) => new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime());
  }

  static saveExpense(expense: Expense): Expense {
    const expenses = this.getStorage<Expense[]>('expenseflow_expenses', []);
    const idx = expenses.findIndex(e => e.id === expense.id);
    if (idx >= 0) {
      expenses[idx] = expense;
    } else {
      expenses.push(expense);
    }
    this.setStorage('expenseflow_expenses', expenses);
    
    // Attach category to returned object
    const cats = this.getStorage<Category[]>('expenseflow_categories', []);
    const cat = cats.find(c => c.id === expense.category_id);
    return {
      ...expense,
      category: cat,
    };
  }

  static deleteExpense(expenseId: string): void {
    const expenses = this.getStorage<Expense[]>('expenseflow_expenses', []);
    const updated = expenses.filter(e => e.id !== expenseId);
    this.setStorage('expenseflow_expenses', updated);
  }
}
