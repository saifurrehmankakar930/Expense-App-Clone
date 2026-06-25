/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  EyeOff, 
  Eye, 
  AlertTriangle, 
  CheckCircle, 
  Flame,
  TrendingUp,
  Sliders,
  DollarSign,
  Briefcase
} from 'lucide-react';
import { useData } from '../hooks/useData';
import { formatCurrency } from '../utils/format';
import { CategoryModal } from '../components/CategoryModal';
import { useToast } from '../components/Toast';
import { Category } from '../types';

export const Categories: React.FC = () => {
  const { categories, expenses, deleteCategory, toggleCategoryHidden } = useData();
  const toast = useToast();

  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showHidden, setShowHidden] = useState(false);

  // Current Date Helper
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  // Compute stats per category for the current month
  const categoryStats = useMemo(() => {
    const statsMap: Record<string, { totalSpent: number; count: number }> = {};

    // Initialize all categories with 0
    categories.forEach((cat) => {
      statsMap[cat.id] = { totalSpent: 0, count: 0 };
    });

    // Populate from current month's expenses
    expenses.forEach((exp) => {
      const expDate = new Date(exp.expense_date);
      if (
        expDate.getFullYear() === currentYear &&
        expDate.getMonth() === currentMonth
      ) {
        if (statsMap[exp.category_id]) {
          statsMap[exp.category_id].totalSpent += exp.amount;
          statsMap[exp.category_id].count += 1;
        } else {
          // Fallback if category was deleted but expense remains
          statsMap[exp.category_id] = { totalSpent: exp.amount, count: 1 };
        }
      }
    });

    return statsMap;
  }, [categories, expenses, currentYear, currentMonth]);

  // Overall Wallet Budget metrics
  const walletStats = useMemo(() => {
    let totalBudget = 0;
    let totalSpent = 0;
    let overBudgetCount = 0;

    categories.forEach((cat) => {
      // Ignore hidden categories in current month's budget calculation
      if (cat.is_hidden) return;

      if (cat.monthly_budget) {
        totalBudget += cat.monthly_budget;
        
        const spent = categoryStats[cat.id]?.totalSpent || 0;
        totalSpent += spent;

        if (spent > cat.monthly_budget) {
          overBudgetCount += 1;
        }
      }
    });

    return {
      totalBudget,
      totalSpent,
      overBudgetCount,
    };
  }, [categories, categoryStats]);

  // Filter list based on visibility preference
  const visibleCategories = useMemo(() => {
    return categories.filter((cat) => showHidden ? true : !cat.is_hidden);
  }, [categories, showHidden]);

  const handleDeleteClick = async (id: string, name: string) => {
    try {
      await deleteCategory(id);
    } catch (err: any) {
      toast.error('Deletion Failed', err.message);
    }
  };

  const handleToggleHiddenClick = async (cat: Category) => {
    try {
      const targetState = !cat.is_hidden;
      await toggleCategoryHidden(cat.id, targetState);
      toast.info(
        targetState ? 'Category Hidden' : 'Category Restored',
        `"${cat.name}" has been ${targetState ? 'hidden from dropdowns and dashboard graphs' : 'restored to active listing'}.`
      );
    } catch (err: any) {
      toast.error('Toggle Failed', err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white font-sans">Categories & Budgets</h2>
          <p className="text-xs text-neutral-400">Establish custom spend channels and track monthly limits.</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Hide/Show toggle button */}
          <button
            onClick={() => setShowHidden(!showHidden)}
            className="px-4 py-2.5 rounded-lg border border-[#262626] hover:border-zinc-700 bg-[#161616] hover:bg-[#1a1a1a] text-zinc-300 font-bold text-xs transition-colors"
          >
            {showHidden ? 'Hide Hidden Categories' : 'Manage Hidden Categories'}
          </button>

          {/* Add Category button */}
          <button
            onClick={() => {
              setCategoryToEdit(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 bg-[#10b981] hover:bg-emerald-400 text-neutral-950 font-bold px-4 py-2.5 rounded-lg text-xs transition-all active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* OVERALL MONTHLY PROGRESS SUMMARY CARD */}
      {walletStats.totalBudget > 0 && (
        <div className="bg-[#161616] border border-[#262626] rounded-xl p-5 relative overflow-hidden shadow-sm">
          {/* Subtle warning glow if any category is over budget */}
          {walletStats.overBudgetCount > 0 && (
            <div className="absolute right-0 top-0 w-36 h-36 bg-rose-500/5 rounded-full blur-2xl pointer-events-none"></div>
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#10b981]" />
                <span>Monthly Budget Summary</span>
              </h3>
              <p className="text-[10px] text-zinc-500 mt-1">Calculated across all configured and active budgets</p>
            </div>

            <div className="text-right">
              <span className="text-xs text-zinc-500">Total Spent: </span>
              <span className="text-base font-bold font-mono text-white">{formatCurrency(walletStats.totalSpent)}</span>
              <span className="text-xs text-zinc-500"> / {formatCurrency(walletStats.totalBudget)}</span>
            </div>
          </div>

          {/* Wallet Progress Bar */}
          {(() => {
            const percentage = Math.min(100, (walletStats.totalSpent / walletStats.totalBudget) * 100);
            let barColor = 'bg-[#10b981]';
            if (percentage >= 100) barColor = 'bg-rose-500';
            else if (percentage >= 80) barColor = 'bg-amber-500';

            return (
              <div className="space-y-2">
                <div className="w-full bg-[#0a0a0a] h-3 rounded-full overflow-hidden border border-[#262626]">
                  <div 
                    className={`h-full ${barColor} rounded-full transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                
                <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold font-mono">
                  <span>{percentage.toFixed(0)}% of your limit spent</span>
                  
                  {walletStats.overBudgetCount > 0 ? (
                    <span className="text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{walletStats.overBudgetCount} category over limit!</span>
                    </span>
                  ) : (
                    <span className="text-[#10b981] flex items-center gap-1">
                      <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>All budgets in good health</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* OVERALL BUDGET WARNING BANNER (Notifications) */}
      {walletStats.overBudgetCount > 0 && (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-400 shadow-md">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <h4 className="font-bold text-neutral-200">Budget Limit Notification!</h4>
            <p className="text-rose-400/90 text-[11px]">
              You have exceeded your monthly spending limit on <b>{walletStats.overBudgetCount}</b> categories this month. Review your expenditures in the highlighted categories below to keep your wallet in check.
            </p>
          </div>
        </div>
      )}

      {/* CATEGORIES GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleCategories.map((cat) => {
          const stats = categoryStats[cat.id] || { totalSpent: 0, count: 0 };
          const hasBudget = cat.monthly_budget !== null && cat.monthly_budget > 0;
          
          let budgetPercent = 0;
          let progressColor = 'bg-[#10b981]';
          let borderHoverColor = 'hover:border-zinc-700';

          if (hasBudget && cat.monthly_budget) {
            budgetPercent = (stats.totalSpent / cat.monthly_budget) * 100;
            if (budgetPercent > 100) {
              progressColor = 'bg-rose-500';
              borderHoverColor = 'hover:border-rose-950/40 border-rose-950/20';
            } else if (budgetPercent >= 80) {
              progressColor = 'bg-amber-500';
              borderHoverColor = 'hover:border-amber-950/40 border-amber-950/20';
            }
          }

          return (
            <div 
              key={cat.id}
              className={`bg-[#161616] border rounded-xl p-4.5 shadow-sm transition-all flex flex-col justify-between gap-4 ${borderHoverColor} ${
                cat.is_hidden ? 'opacity-50 border-neutral-900/60' : 'border-[#262626]'
              }`}
            >
              {/* Top Row: Icon/Name & Badges */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="h-9 w-9 rounded-xl flex items-center justify-center text-xl border shrink-0 border-[#262626]"
                    style={{ backgroundColor: `${cat.color}15`, borderColor: `${cat.color}30` }}
                  >
                    {cat.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
                      <span>{cat.name}</span>
                      {cat.is_hidden && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#0a0a0a] text-zinc-500 font-mono">Hidden</span>
                      )}
                    </h4>
                    <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{stats.count} transaction{stats.count !== 1 ? 's' : ''} this month</p>
                  </div>
                </div>

                {/* Edit & Delete Controls */}
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setCategoryToEdit(cat);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 text-zinc-500 hover:text-[#10b981] hover:bg-[#262626] rounded-lg transition-colors"
                    title="Edit category & budget"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleToggleHiddenClick(cat)}
                    className="p-1.5 text-zinc-500 hover:text-amber-400 hover:bg-[#262626] rounded-lg transition-colors"
                    title={cat.is_hidden ? 'Restore category' : 'Hide category'}
                  >
                    {cat.is_hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  {!cat.is_default && (
                    <button
                      onClick={() => handleDeleteClick(cat.id, cat.name)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-[#262626] rounded-lg transition-colors"
                      title="Delete category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Middle Row: Spending metrics */}
              <div className="pt-1">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Month-To-Date Spend</span>
                <span className="text-xl font-bold font-mono text-white mt-0.5 block">
                  {formatCurrency(stats.totalSpent)}
                </span>
              </div>

              {/* Bottom Row: Budget Progress bar */}
              {hasBudget ? (
                <div className="space-y-1.5 pt-2 border-t border-[#262626]">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono font-semibold">
                    <span>Limit: {formatCurrency(cat.monthly_budget || 0)}</span>
                    <span className={budgetPercent > 100 ? 'text-rose-400 font-bold' : 'text-zinc-450'}>
                      {budgetPercent.toFixed(0)}% used
                    </span>
                  </div>

                  <div className="w-full bg-[#0a0a0a] h-2 rounded-full overflow-hidden border border-[#262626]">
                    <div 
                      className={`h-full ${progressColor} rounded-full transition-all duration-300`}
                      style={{ width: `${Math.min(100, budgetPercent)}%` }}
                    ></div>
                  </div>

                  {budgetPercent > 100 && (
                    <div className="flex items-center gap-1 text-[9px] text-rose-400 font-bold font-mono">
                      <Flame className="h-3 w-3 animate-pulse" />
                      <span>Over budget by {formatCurrency(stats.totalSpent - (cat.monthly_budget || 0))}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="pt-3 border-t border-[#262626] flex items-center justify-between text-[10px] text-zinc-500 font-mono italic">
                  <span>No budget limit set.</span>
                  <button
                    onClick={() => {
                      setCategoryToEdit(cat);
                      setIsModalOpen(true);
                    }}
                    className="text-[#10b981] hover:text-emerald-400 hover:underline not-italic font-sans font-bold"
                  >
                    Set Budget
                  </button>
                </div>
              )}

            </div>
          );
        })}
      </div>

      {/* SYSTEM CATEGORY MODAL */}
      <CategoryModal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setCategoryToEdit(null);
        }} 
        categoryToEdit={categoryToEdit} 
      />
    </div>
  );
};
