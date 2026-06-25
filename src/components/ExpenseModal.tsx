/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Calendar, DollarSign, PenTool, Check } from 'lucide-react';
import { useData } from '../hooks/useData';
import { useToast } from './Toast';
import { Expense } from '../types';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenseToEdit?: Expense | null;
}

const expenseSchema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  category_id: z.string().min(1, 'Please select a category'),
  expense_date: z.string().min(1, 'Date is required'),
  note: z.string().max(100, 'Note cannot exceed 100 characters').optional().or(z.literal('')),
});

type ExpenseFormValues = {
  amount: number | undefined;
  category_id: string;
  expense_date: string;
  note: string;
};

export const ExpenseModal: React.FC<ExpenseModalProps> = ({ isOpen, onClose, expenseToEdit }) => {
  const { categories, addExpense, updateExpense } = useData();
  const toast = useToast();

  const isEditMode = !!expenseToEdit;

  // Filter out hidden categories so they aren't selectable in dropdown
  const activeCategories = categories.filter(c => !c.is_hidden);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema) as any,
    defaultValues: {
      amount: undefined,
      category_id: '',
      expense_date: new Date().toISOString().split('T')[0],
      note: '',
    },
  });

  // Pre-populate fields if we are in Edit Mode
  useEffect(() => {
    if (isOpen) {
      if (expenseToEdit) {
        reset({
          amount: expenseToEdit.amount,
          category_id: expenseToEdit.category_id,
          expense_date: expenseToEdit.expense_date,
          note: expenseToEdit.note || '',
        });
      } else {
        const firstActiveCat = categories.find(c => !c.is_hidden);
        reset({
          amount: undefined,
          category_id: firstActiveCat?.id || '',
          expense_date: new Date().toISOString().split('T')[0],
          note: '',
        });
      }
    }
  }, [isOpen, expenseToEdit, reset]);

  if (!isOpen) return null;

  const onSubmitForm = async (values: ExpenseFormValues) => {
    try {
      const payload = {
        amount: Number(values.amount),
        category_id: values.category_id,
        expense_date: values.expense_date,
        note: values.note || null,
      };

      if (isEditMode && expenseToEdit) {
        await updateExpense(expenseToEdit.id, payload);
      } else {
        await addExpense(payload);
      }
      
      onClose();
      reset();
    } catch (err: any) {
      toast.error('Operation Failed', err.message || 'Check fields and retry.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div 
        className="relative bg-[#161616] border border-[#262626] rounded-xl w-full max-w-md overflow-hidden shadow-2xl animate-slide-in"
        id="expense-modal"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#262626]">
          <h3 className="text-sm font-bold text-neutral-100 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#10b981]"></span>
            {isEditMode ? 'Edit Transaction' : 'Record New Expense'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white rounded hover:bg-[#262626] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmitForm)} className="p-4 space-y-3.5">
          
          {/* Amount Field */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Amount (PKR) <span className="text-[#10b981]">*</span>
            </label>
            <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
              <span className="absolute left-3 top-2 text-zinc-500 text-xs font-semibold">Rs</span>
              <input
                type="number"
                step="any"
                placeholder="0"
                {...register('amount')}
                className="w-full bg-transparent pl-8 pr-3 py-2 text-sm font-mono font-bold text-white focus:outline-none"
                autoFocus
              />
            </div>
            {errors.amount && (
              <p className="text-xs text-rose-500 mt-1">{errors.amount.message}</p>
            )}
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Category <span className="text-[#10b981]">*</span>
            </label>
            <select
              {...register('category_id')}
              className="w-full bg-[#0a0a0a] border border-[#262626] rounded-lg px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-[#10b981]/50 transition-all cursor-pointer"
            >
              <option value="" disabled>Select category</option>
              {activeCategories.map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-[#161616]">
                  {cat.icon} {cat.name} {cat.monthly_budget ? `(Budget: Rs ${cat.monthly_budget})` : ''}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <p className="text-xs text-rose-500 mt-1">{errors.category_id.message}</p>
            )}
          </div>

          {/* Date Picker */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Transaction Date <span className="text-[#10b981]">*</span>
            </label>
            <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
              <Calendar className="absolute left-3 top-2.5 text-zinc-500 h-3.5 w-3.5" />
              <input
                type="date"
                {...register('expense_date')}
                className="w-full bg-transparent pl-8.5 pr-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              />
            </div>
            {errors.expense_date && (
              <p className="text-xs text-rose-500 mt-1">{errors.expense_date.message}</p>
            )}
          </div>

          {/* Note Input */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Notes / Description (Optional)
            </label>
            <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
              <PenTool className="absolute left-3 top-2.5 text-zinc-500 h-3.5 w-3.5" />
              <input
                type="text"
                placeholder="What was this spend for?"
                {...register('note')}
                className="w-full bg-transparent pl-8.5 pr-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
            {errors.note && (
              <p className="text-xs text-rose-500 mt-1">{errors.note.message}</p>
            )}
          </div>

          {/* Buttons */}
          <div className="flex gap-2.5 pt-3.5 border-t border-[#262626] mt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-[#262626] hover:bg-zinc-850 text-zinc-200 font-bold py-2.5 px-4 rounded-lg text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-[#10b981] hover:bg-emerald-400 text-neutral-950 font-bold py-2.5 px-4 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{isSubmitting ? 'Saving...' : isEditMode ? 'Update' : 'Confirm'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
