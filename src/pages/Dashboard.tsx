/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  DollarSign, 
  ArrowUpRight, 
  Plus, 
  ChevronRight,
  TrendingUpIcon,
  HelpCircle,
  Receipt,
  Clock,
  Briefcase
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { useData } from '../hooks/useData';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatDate } from '../utils/format';
import { CardSkeleton, ChartSkeleton, DonutSkeleton, ListSkeleton } from '../components/Skeleton';
import { ExpenseModal } from '../components/ExpenseModal';
import { Category } from '../types';

export const Dashboard: React.FC = () => {
  const { expenses, categories, loading } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isAddOpen, setIsAddOpen] = useState(false);

  // 1. DATE HELPERS (Local time checks)
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-11
  const todayStr = useMemo(() => {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, [now]);

  // Filter categories to only active ones
  const activeCategories = useMemo(() => categories.filter(c => !c.is_hidden), [categories]);

  // Compute stats once data is fetched
  const stats = useMemo(() => {
    if (loading || expenses.length === 0) {
      return {
        currentMonthTotal: 0,
        prevMonthTotal: 0,
        momChangePercent: 0,
        todayTotal: 0,
        weekTotal: 0,
        avgDailySpend: 0,
        categoryPieData: [],
        monthlyTrendData: [],
        recentExpenses: [],
      };
    }

    // A. Month ranges
    const startOfCurrentMonth = new Date(currentYear, currentMonth, 1);
    const startOfPrevMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfPrevMonth = new Date(currentYear, currentMonth, 0); // Last day of prev month

    let currentMonthSum = 0;
    let prevMonthSum = 0;
    let todaySum = 0;
    let weekSum = 0;

    // Last 7 days threshold for rolling week
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Map categories by ID for quick lookups
    const activeCatMap = new Map<string, Category>(activeCategories.map(c => [c.id, c]));

    // B. Calculate aggregates
    expenses.forEach((exp) => {
      const expDate = new Date(exp.expense_date);
      const expAmount = exp.amount;

      // Filter out hidden categories
      if (exp.category_id && !activeCatMap.has(exp.category_id)) {
        return;
      }

      // 1. Current month
      if (expDate.getFullYear() === currentYear && expDate.getMonth() === currentMonth) {
        currentMonthSum += expAmount;
      }

      // 2. Previous month
      if (
        expDate.getFullYear() === startOfPrevMonth.getFullYear() &&
        expDate.getMonth() === startOfPrevMonth.getMonth()
      ) {
        prevMonthSum += expAmount;
      }

      // 3. Today
      if (exp.expense_date === todayStr) {
        todaySum += expAmount;
      }

      // 4. Roll week (last 7 days)
      if (expDate >= sevenDaysAgo && expDate <= now) {
        weekSum += expAmount;
      }
    });

    // C. MoM Percent Change
    let momPercent = 0;
    if (prevMonthSum > 0) {
      momPercent = ((currentMonthSum - prevMonthSum) / prevMonthSum) * 100;
    } else if (currentMonthSum > 0) {
      momPercent = 100; // infinite growth from 0 base
    }

    // D. Daily average (Current Month)
    const daysPassedInCurrentMonth = now.getDate();
    const dailyAverage = currentMonthSum / daysPassedInCurrentMonth;

    // E. Category Breakdown for current month
    const categorySums: Record<string, { sum: number; color: string; icon: string; name: string }> = {};
    expenses.forEach((exp) => {
      const expDate = new Date(exp.expense_date);
      if (expDate.getFullYear() === currentYear && expDate.getMonth() === currentMonth) {
        const cat = activeCatMap.get(exp.category_id);
        if (cat) {
          if (!categorySums[cat.id]) {
            categorySums[cat.id] = {
              sum: 0,
              color: cat.color,
              icon: cat.icon,
              name: cat.name,
            };
          }
          categorySums[cat.id].sum += exp.amount;
        }
      }
    });

    const pieData = Object.values(categorySums)
      .map(item => ({
        name: `${item.icon} ${item.name}`,
        value: item.sum,
        color: item.color,
      }))
      .sort((a, b) => b.value - a.value);

    // F. Monthly Trend - Last 6 Months (including current)
    const trendMonths: { year: number; month: number; label: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 15);
      const monthLabel = d.toLocaleString('en-US', { month: 'short' });
      trendMonths.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: `${monthLabel} ${d.getFullYear().toString().substring(2)}`,
        amount: 0,
      });
    }

    expenses.forEach((exp) => {
      const expDate = new Date(exp.expense_date);
      const expYear = expDate.getFullYear();
      const expMonth = expDate.getMonth();

      const trendIdx = trendMonths.findIndex(
        t => t.year === expYear && t.month === expMonth
      );
      if (trendIdx >= 0) {
        trendMonths[trendIdx].amount += exp.amount;
      }
    });

    const barData = trendMonths.map(t => ({
      name: t.label,
      Spend: t.amount,
    }));

    // G. Recent 5 Transactions (excluding hidden categories)
    const recent = expenses
      .filter(exp => activeCatMap.has(exp.category_id))
      .slice(0, 5);

    return {
      currentMonthTotal: currentMonthSum,
      prevMonthTotal: prevMonthSum,
      momChangePercent: momPercent,
      todayTotal: todaySum,
      weekTotal: weekSum,
      avgDailySpend: dailyAverage,
      categoryPieData: pieData,
      monthlyTrendData: barData,
      recentExpenses: recent,
    };
  }, [loading, expenses, currentYear, currentMonth, todayStr, now, activeCategories]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 bg-neutral-900 border border-neutral-800 rounded-xl w-1/4 animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ChartSkeleton />
          </div>
          <div>
            <DonutSkeleton />
          </div>
        </div>
        <ListSkeleton count={5} />
      </div>
    );
  }

  // Handle empty state
  const isDatabaseEmpty = expenses.length === 0;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Welcome back, <span className="text-emerald-400">{user?.full_name || 'User'}</span>
          </h2>
          <p className="text-xs text-neutral-400">
            Track and visualize your personal transactions elegantly.
          </p>
        </div>
        
        {/* Date tracker badge */}
        <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-2 text-xs font-mono text-neutral-400 self-start md:self-auto">
          <Calendar className="h-4 w-4 text-emerald-500" />
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {isDatabaseEmpty ? (
        /* Dynamic beautiful empty state */
        <div className="bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-12 text-center max-w-xl mx-auto flex flex-col items-center gap-5 mt-8 shadow-2xl">
          <div className="h-16 w-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Receipt className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-neutral-100">Your Ledger is Empty</h3>
            <p className="text-xs text-neutral-400 mt-2 max-w-sm leading-relaxed">
              Start tracking by adding your very first transaction! Once recorded, real-time MoM trends, donuts, and average daily metrics will populate instantly.
            </p>
          </div>
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-5 py-3 rounded-xl text-xs transition-all shadow-lg shadow-emerald-500/10"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Record First Expense</span>
          </button>
        </div>
      ) : (
        <>
          {/* Top HERO MONTH stats */}
          <div className="bg-[#161616] border border-[#262626] rounded-xl p-5 md:p-6 relative overflow-hidden shadow-md">
            {/* Ambient glows inside card */}
            <div className="absolute right-0 top-0 w-48 h-48 bg-[#10b981]/5 rounded-full blur-[60px]"></div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  This Month's Spending ({new Date().toLocaleString('en-US', { month: 'long' })})
                </span>
                <div className="text-3xl md:text-4xl font-black text-white font-mono tracking-tight pt-1">
                  {formatCurrency(stats.currentMonthTotal)}
                </div>
              </div>

              {/* MOM Badge */}
              <div className="flex flex-col items-start md:items-end gap-1">
                <div className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider">
                  Vs Last Month ({new Date(new Date().getFullYear(), new Date().getMonth() - 1, 15).toLocaleString('en-US', { month: 'short' })})
                </div>
                
                {stats.momChangePercent === 0 && stats.currentMonthTotal === 0 ? (
                  <span className="text-xs text-zinc-400 font-semibold bg-zinc-800 px-3 py-1 rounded-lg border border-[#262626]">
                    No change (Rs 0 base)
                  </span>
                ) : stats.momChangePercent >= 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-400 shadow-sm">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>+{stats.momChangePercent.toFixed(1)}% Up</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#10b98115] border border-[#10b98120] text-xs font-bold text-[#10b981] shadow-sm">
                    <TrendingDown className="h-3.5 w-3.5" />
                    <span>{stats.momChangePercent.toFixed(1)}% Down</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            
            {/* Today */}
            <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 shadow-sm transition-all">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Today's Spend</p>
              <h4 className="text-lg md:text-xl font-bold font-mono text-zinc-200 mt-1 truncate">
                {formatCurrency(stats.todayTotal)}
              </h4>
              <span className="text-[9px] text-zinc-500 font-mono mt-1 block">Cleared today</span>
            </div>

            {/* This Week */}
            <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 shadow-sm transition-all">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Last 7 Days</p>
              <h4 className="text-lg md:text-xl font-bold font-mono text-zinc-200 mt-1 truncate">
                {formatCurrency(stats.weekTotal)}
              </h4>
              <span className="text-[9px] text-zinc-500 font-mono mt-1 block">Rolling weekly sum</span>
            </div>

            {/* Monthly Limit/Target */}
            <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 shadow-sm transition-all">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">This Month</p>
              <h4 className="text-lg md:text-xl font-bold font-mono text-zinc-200 mt-1 truncate">
                {formatCurrency(stats.currentMonthTotal)}
              </h4>
              <span className="text-[9px] text-zinc-500 font-mono mt-1 block">Full month accumulation</span>
            </div>

            {/* Average Daily Velocity */}
            <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 shadow-sm transition-all">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Avg Per Day</p>
              <h4 className="text-lg md:text-xl font-bold font-mono text-[#10b981] mt-1 truncate">
                {formatCurrency(stats.avgDailySpend)}
              </h4>
              <span className="text-[9px] text-zinc-500 font-mono mt-1 block">Current month velocity</span>
            </div>

          </div>

          {/* Graphs / Breakdown section */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            
            {/* Monthly Trend (Bar Chart - 3 cols) */}
            <div className="lg:col-span-3 bg-[#161616] border border-[#262626] rounded-xl p-5 flex flex-col justify-between min-h-[350px]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider">Monthly Spend History</h3>
                <span className="text-[10px] text-neutral-500 font-mono">Last 6 Months (PKR)</span>
              </div>
              <div className="flex-1 w-full text-xs font-mono">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={stats.monthlyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <XAxis dataKey="name" stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} 
                      contentStyle={{ backgroundColor: '#161616', border: '1px solid #262626', borderRadius: '12px', color: '#f5f5f5' }}
                      formatter={(value) => [`Rs ${Number(value).toLocaleString()}`, 'Spend']}
                    />
                    <Bar dataKey="Spend" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Breakdown (Donut - 2 cols) */}
            <div className="lg:col-span-2 bg-[#161616] border border-[#262626] rounded-xl p-5 flex flex-col justify-between min-h-[350px]">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider">Share Per Category</h3>
                <span className="text-[10px] text-neutral-500 font-mono">Current Month</span>
              </div>

              {stats.categoryPieData.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-neutral-500">
                  <div className="text-3xl mb-2">📊</div>
                  <p className="text-xs">No month-to-date categories yet.</p>
                </div>
              ) : (
                <>
                  <div className="flex-1 w-full h-48 relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                           data={stats.categoryPieData}
                           cx="50%"
                           cy="50%"
                           innerRadius={60}
                           outerRadius={75}
                           paddingAngle={3}
                           dataKey="value"
                        >
                          {stats.categoryPieData.map((entry: any, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#161616', border: '1px solid #262626', borderRadius: '12px' }}
                          formatter={(value) => [`Rs ${Number(value).toLocaleString()}`, 'Total']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Centered Total label inside donut */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                      <span className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider">Total Sum</span>
                      <span className="text-sm font-bold font-mono text-neutral-200 mt-0.5">
                        {formatCurrency(stats.currentMonthTotal)}
                      </span>
                    </div>
                  </div>

                  {/* Legend Grid */}
                  <div className="grid grid-cols-2 gap-2 max-h-24 overflow-y-auto pt-2 border-t border-[#262626]/50">
                    {stats.categoryPieData.slice(0, 6).map((entry: any, index) => {
                      const percent = ((entry.value / stats.currentMonthTotal) * 100).toFixed(0);
                      return (
                        <div key={index} className="flex items-center gap-1.5 text-xs">
                          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }}></span>
                          <span className="text-neutral-400 truncate max-w-[80px]">{entry.name}</span>
                          <span className="text-neutral-500 font-mono text-[10px] ml-auto">{percent}%</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

          </div>

          {/* Recent transactions section */}
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            
            <div className="px-6 py-4.5 border-b border-[#262626] flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-neutral-100 uppercase tracking-widest">Recent Transactions</h3>
                <p className="text-[10px] text-zinc-500 mt-0.5">Showing last 5 completed transactions</p>
              </div>
              <button
                onClick={() => navigate('/expenses')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#10b981] hover:text-emerald-400 transition-colors"
              >
                <span>View Full Registry</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[#262626]">
              {stats.recentExpenses.map((exp) => (
                <div 
                  key={exp.id} 
                  className="flex items-center justify-between px-6 py-3.5 hover:bg-[#1a1a1a] transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    {/* Category color icon container */}
                    <div 
                      className="h-9 w-9 rounded-xl flex items-center justify-center text-lg shadow-sm border border-[#262626]"
                      style={{ backgroundColor: `${exp.category?.color || '#262626'}12`, borderColor: `${exp.category?.color || '#262626'}30` }}
                    >
                      {exp.category?.icon || '📦'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors">
                        {exp.note || exp.category?.name || 'Unspecified Expense'}
                      </p>
                      <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                        {formatDate(exp.expense_date)} • <span className="text-zinc-400 uppercase font-bold">{exp.category?.name || 'Other'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-bold text-zinc-100 font-mono">
                      {formatCurrency(exp.amount)}
                    </span>
                    <p className="text-[9px] text-zinc-500 font-mono uppercase mt-0.5">PKR</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </>
      )}

      {/* Reusable dialog */}
      <ExpenseModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
    </div>
  );
};
