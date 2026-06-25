/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Check } from 'lucide-react';
import { useData } from '../hooks/useData';
import { useToast } from './Toast';
import { Category } from '../types';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryToEdit?: Category | null;
}

const categorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(20, 'Name cannot exceed 20 characters'),
  icon: z.string().min(1, 'Please select an icon'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Please specify a valid hex color code'),
  monthly_budget: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().positive('Budget must be greater than 0').nullable().optional()
  ),
});

type CategoryFormValues = {
  name: string;
  icon: string;
  color: string;
  monthly_budget: number | null | undefined;
};

const PRESET_EMOJIS = [
  '🍔', '⛽', '💊', '✈️', '🛍️', '🧾', '📦', '🏠', '🚗', '🎮', '🎓', '🏋️', '🎨', '🍿', '👔', '📱', '🐱', '☕', '👶', '🔧', '🌳', '❤️'
];

const PRESET_COLORS = [
  '#ef4444', // Red
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#84cc16', // Lime
  '#f43f5e', // Rose
  '#6b7280', // Gray
];

export const CategoryModal: React.FC<CategoryModalProps> = ({ isOpen, onClose, categoryToEdit }) => {
  const { addCategory, updateCategory } = useData();
  const toast = useToast();

  const isEditMode = !!categoryToEdit;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema) as any,
    defaultValues: {
      name: '',
      icon: '📦',
      color: '#10b981',
      monthly_budget: undefined,
    },
  });

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  useEffect(() => {
    if (isOpen) {
      if (categoryToEdit) {
        reset({
          name: categoryToEdit.name,
          icon: categoryToEdit.icon,
          color: categoryToEdit.color,
          monthly_budget: categoryToEdit.monthly_budget || undefined,
        });
      } else {
        reset({
          name: '',
          icon: '📦',
          color: '#10b981',
          monthly_budget: undefined,
        });
      }
    }
  }, [isOpen, categoryToEdit, reset]);

  if (!isOpen) return null;

  const onSubmitForm = async (values: CategoryFormValues) => {
    try {
      const payload = {
        name: values.name,
        icon: values.icon,
        color: values.color,
        monthly_budget: values.monthly_budget ? Number(values.monthly_budget) : null,
      };

      if (isEditMode && categoryToEdit) {
        await updateCategory(categoryToEdit.id, payload);
      } else {
        await addCategory(payload);
      }

      onClose();
      reset();
    } catch (err: any) {
      toast.error('Operation Failed', err.message || 'Check your inputs and try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div 
        className="relative bg-[#161616] border border-[#262626] rounded-xl w-full max-w-md overflow-hidden shadow-2xl animate-slide-in"
        id="category-modal"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#262626]">
          <h3 className="text-sm font-bold text-neutral-100 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#10b981]"></span>
            {isEditMode ? 'Configure Category' : 'Create Custom Category'}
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
        <form onSubmit={handleSubmit(onSubmitForm)} className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto">
          
          {/* Category Name */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Category Name <span className="text-[#10b981]">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Subscriptions, Laundry"
              {...register('name')}
              disabled={categoryToEdit?.is_default && isEditMode} // Default names shouldn't be edited
              className={`w-full bg-[#0a0a0a] border border-[#262626] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#10b981]/50 transition-all ${
                categoryToEdit?.is_default && isEditMode ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            />
            {categoryToEdit?.is_default && isEditMode && (
              <p className="text-[10px] text-zinc-500 mt-1">Default category names cannot be modified.</p>
            )}
            {errors.name && (
              <p className="text-xs text-rose-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Emoji Selector */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Select Emoji/Icon <span className="text-[#10b981]">*</span>
            </label>
            <div className="grid grid-cols-6 gap-1.5 p-2 bg-[#0a0a0a] rounded-lg border border-[#262626]">
              {PRESET_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setValue('icon', emoji)}
                  disabled={categoryToEdit?.is_default && isEditMode}
                  className={`h-8 text-lg flex items-center justify-center rounded hover:bg-[#1a1a1a] transition-colors cursor-pointer ${
                    selectedIcon === emoji ? 'bg-[#262626] border border-[#10b981]' : ''
                  } ${categoryToEdit?.is_default && isEditMode ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            {errors.icon && (
              <p className="text-xs text-rose-500 mt-1">{errors.icon.message}</p>
            )}
          </div>

          {/* Color Selector */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Brand Color <span className="text-[#10b981]">*</span>
            </label>
            <div className="grid grid-cols-6 gap-1.5 p-2 bg-[#0a0a0a] rounded-lg border border-[#262626]">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue('color', color)}
                  disabled={categoryToEdit?.is_default && isEditMode}
                  className={`h-6 rounded hover:scale-105 transition-transform relative cursor-pointer ${
                    categoryToEdit?.is_default && isEditMode ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                >
                  {selectedColor === color && (
                    <span className="absolute inset-0 flex items-center justify-center text-black font-bold text-xs bg-white/20 rounded">
                      ✓
                    </span>
                  )}
                </button>
              ))}
            </div>
            {/* Custom HEX Color input */}
            <div className="flex items-center gap-2 mt-2">
              <input
                type="color"
                value={selectedColor}
                onChange={(e) => setValue('color', e.target.value)}
                disabled={categoryToEdit?.is_default && isEditMode}
                className={`h-8 w-10 bg-[#0a0a0a] border border-[#262626] rounded p-0.5 cursor-pointer ${
                  categoryToEdit?.is_default && isEditMode ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              />
              <input
                type="text"
                placeholder="#10b981"
                value={selectedColor}
                onChange={(e) => setValue('color', e.target.value)}
                disabled={categoryToEdit?.is_default && isEditMode}
                className={`flex-1 bg-[#0a0a0a] border border-[#262626] rounded-lg px-3 py-1.5 text-xs text-white uppercase font-mono focus:outline-none focus:border-[#10b981] ${
                  categoryToEdit?.is_default && isEditMode ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              />
            </div>
            {errors.color && (
              <p className="text-xs text-rose-500 mt-1">{errors.color.message}</p>
            )}
          </div>

          {/* Monthly Budget Setting */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
              Monthly Budget limit (PKR, Optional)
            </label>
            <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
              <span className="absolute left-3 top-2 text-zinc-500 text-xs font-semibold">Rs</span>
              <input
                type="number"
                placeholder="e.g. 15000"
                {...register('monthly_budget')}
                className="w-full bg-transparent pl-8 pr-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
            </div>
            <p className="text-[9px] text-zinc-500 mt-1">Leave empty if you don't wish to set a strict budget goal for this category.</p>
            {errors.monthly_budget && (
              <p className="text-xs text-rose-500 mt-1">{errors.monthly_budget.message}</p>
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
              <span>{isSubmitting ? 'Saving...' : isEditMode ? 'Save Config' : 'Create'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
