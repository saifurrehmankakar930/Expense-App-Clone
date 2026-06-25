/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  ChevronDown, 
  Download, 
  Trash2, 
  Edit3, 
  Calendar, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  AlertTriangle,
  X,
  RefreshCw,
  MoreVertical,
  Check,
  Tag,
  Printer,
  LayoutGrid,
  List
} from 'lucide-react';
import { useData } from '../hooks/useData';
import { formatCurrency, formatDate } from '../utils/format';
import { ExpenseModal } from '../components/ExpenseModal';
import { PrintPreviewModal } from '../components/PrintPreviewModal';
import { ListSkeleton } from '../components/Skeleton';
import { Expense, Category } from '../types';
import { useToast } from '../components/Toast';

export const Expenses: React.FC = () => {
  const { expenses, categories, deleteExpense, loading } = useData();
  const toast = useToast();

  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');

  // Printing State
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printType, setPrintType] = useState<'receipt' | 'report'>('receipt');
  const [activePrintReceipt, setActivePrintReceipt] = useState<any>(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Sort State
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Edit Expense modal state
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Deletion confirmation overlay state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Toggle category in multi-select filter
  const handleCategoryToggle = (id: string) => {
    setSelectedCategoryIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      } else {
        return [...prev, id];
      }
    });
    setCurrentPage(1); // Reset to first page
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategoryIds([]);
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  // Filter & Sort Logic
  const filteredAndSortedExpenses = useMemo(() => {
    let result = [...expenses];

    // 1. Filter by search term (notes field)
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (exp) => exp.note && exp.note.toLowerCase().includes(term)
      );
    }

    // 2. Filter by category multi-select
    if (selectedCategoryIds.length > 0) {
      result = result.filter((exp) => selectedCategoryIds.includes(exp.category_id));
    }

    // 3. Filter by start date
    if (startDate !== '') {
      result = result.filter((exp) => exp.expense_date >= startDate);
    }

    // 4. Filter by end date
    if (endDate !== '') {
      result = result.filter((exp) => exp.expense_date <= endDate);
    }

    // 5. Sort
    result.sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime();
      }
      if (sortBy === 'date_asc') {
        return new Date(a.expense_date).getTime() - new Date(b.expense_date).getTime();
      }
      if (sortBy === 'amount_desc') {
        return b.amount - a.amount;
      }
      if (sortBy === 'amount_asc') {
        return a.amount - b.amount;
      }
      return 0;
    });

    return result;
  }, [expenses, searchTerm, selectedCategoryIds, startDate, endDate, sortBy]);

  // Print Single Receipt
  const handlePrintReceipt = (exp: any) => {
    setActivePrintReceipt(exp);
    setPrintType('receipt');
    setPrintModalOpen(true);
  };

  // Print filtered ledger list
  const handlePrintRegistry = () => {
    if (filteredAndSortedExpenses.length === 0) {
      toast.warning('No Records Found', 'There are no active filtered transactions to print.');
      return;
    }
    setPrintType('report');
    setPrintModalOpen(true);
  };

  // Pagination Logic
  const totalItems = filteredAndSortedExpenses.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const currentItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedExpenses.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedExpenses, currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Export to CSV Function
  const handleExportCSV = () => {
    if (filteredAndSortedExpenses.length === 0) {
      toast.warning('No Records Found', 'There are no active filtered transactions to export.');
      return;
    }

    try {
      // CSV Headers
      const headers = ['ID', 'Date', 'Category', 'Note', 'Amount (PKR)'];
      
      // Rows
      const rows = filteredAndSortedExpenses.map((exp) => [
        exp.id,
        exp.expense_date,
        exp.category?.name || 'Other',
        exp.note || '',
        exp.amount,
      ]);

      // Construct content
      const csvContent = 
        'data:text/csv;charset=utf-8,' + 
        [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');

      // Create download element
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      
      const filename = `expenseflow_export_${new Date().toISOString().split('T')[0]}.csv`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      
      link.click();
      document.body.removeChild(link);
      
      toast.success('CSV Export Triggered', `Downloaded ${filteredAndSortedExpenses.length} records.`);
    } catch (err: any) {
      toast.error('CSV Export Failed', err.message);
    }
  };

  // Trigger inline delete
  const handleDeleteConfirm = async (id: string) => {
    try {
      await deleteExpense(id);
      setDeletingId(null);
    } catch (err: any) {
      toast.error('Deletion Failed', err.message);
    }
  };

  // Render Category pills
  const activeCategories = useMemo(() => categories.filter(c => !c.is_hidden), [categories]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 bg-neutral-900 border border-neutral-800 rounded-xl w-1/3 animate-pulse"></div>
        <div className="h-12 bg-neutral-900 border border-neutral-800 rounded-xl w-full animate-pulse"></div>
        <ListSkeleton count={10} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Expenses Ledger</h2>
          <p className="text-xs text-neutral-400">Search, filter, edit, and export your transaction registry.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          {/* Toggle View Mode */}
          <div className="inline-flex rounded-lg border border-[#262626] bg-[#0a0a0a] p-1 h-10">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'list' 
                  ? 'bg-[#262626] text-[#10b981]' 
                  : 'text-zinc-400 hover:text-white'
              }`}
              title="List View"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">List</span>
            </button>
            <button
              onClick={() => setViewMode('card')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'card' 
                  ? 'bg-[#262626] text-[#10b981]' 
                  : 'text-zinc-400 hover:text-white'
              }`}
              title="Card View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cards</span>
            </button>
          </div>

          <button
            onClick={handlePrintRegistry}
            className="flex items-center justify-center gap-1.5 bg-[#161616] hover:bg-[#1a1a1a] border border-[#262626] hover:border-zinc-700 text-zinc-300 font-bold px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer h-10"
            title="Print entire filtered registry report"
          >
            <Printer className="h-4 w-4 text-[#10b981]" />
            <span>Print Report</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-2 bg-[#161616] hover:bg-[#1a1a1a] border border-[#262626] hover:border-zinc-700 text-zinc-300 font-bold px-4 py-2.5 rounded-lg text-xs transition-colors cursor-pointer h-10"
          >
            <Download className="h-4 w-4 text-[#10b981]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-[#161616] border border-[#262626] rounded-xl p-4.5 space-y-4 shadow-sm">
        
        {/* Search and Sort row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          
          {/* Search */}
          <div className="relative md:col-span-2 rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
            <Search className="absolute left-4 top-3 h-4.5 w-4.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search note or description..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent pl-11 pr-4 py-2.5 text-xs text-white focus:outline-none placeholder:text-zinc-600"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-3 text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort selection */}
          <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent px-4 py-2.5 text-xs text-zinc-300 focus:outline-none cursor-pointer appearance-none"
            >
              <option value="date_desc" className="bg-[#161616]">Newest Date First</option>
              <option value="date_asc" className="bg-[#161616]">Oldest Date First</option>
              <option value="amount_desc" className="bg-[#161616]">Amount: High to Low</option>
              <option value="amount_asc" className="bg-[#161616]">Amount: Low to High</option>
            </select>
            <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-zinc-500 pointer-events-none" />
          </div>

        </div>

        {/* Custom date range row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1 border-t border-[#262626]">
          
          {/* Start Date */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest w-16">From Date</span>
            <div className="relative flex-1 rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          {/* End Date */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest w-16">To Date</span>
            <div className="relative flex-1 rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          {/* Quick Clear button */}
          {(searchTerm || selectedCategoryIds.length > 0 || startDate || endDate) && (
            <button
              onClick={handleClearFilters}
              className="flex items-center justify-center gap-1.5 text-xs text-rose-400 font-bold hover:text-rose-300 transition-colors self-center py-2 h-9 border border-rose-950/30 rounded-lg bg-rose-950/10 hover:bg-rose-950/20 px-4"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Clear All Active Filters</span>
            </button>
          )}

        </div>

        {/* Category Pill Filters (Multi-Select) */}
        <div className="space-y-1.5 pt-2">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Multi-Filter Categories:</span>
          <div className="flex flex-wrap gap-2 pt-1 max-h-32 overflow-y-auto pr-1">
            {activeCategories.map((cat) => {
              const isSelected = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryToggle(cat.id)}
                  style={{ 
                    borderColor: isSelected ? cat.color : '#262626',
                    backgroundColor: isSelected ? `${cat.color}15` : '#0a0a0a',
                    color: isSelected ? '#ffffff' : '#a1a1aa'
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-all hover:brightness-110 active:scale-95`}
                >
                  <span className="text-xs">{cat.icon}</span>
                  <span>{cat.name}</span>
                  {isSelected && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cat.color }}></span>}
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* REGISTRY LEDGER CONTAINER */}
      <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-sm">
        
        {/* Pagination Info Header */}
        <div className="px-6 py-3.5 border-b border-[#262626] bg-[#161616] flex items-center justify-between text-xs text-zinc-400 font-semibold">
          <span>
            {totalItems === 0 
              ? 'No ledger listings' 
              : `Showing ${Math.min(totalItems, (currentPage - 1) * itemsPerPage + 1)}-${Math.min(totalItems, currentPage * itemsPerPage)} of ${totalItems} transactions`}
          </span>
          {selectedCategoryIds.length > 0 && (
            <span className="text-[#10b981] font-mono text-[10px] bg-[#10b98115] border border-[#10b98120] px-2 py-0.5 rounded">
              Filtered ({selectedCategoryIds.length} cats)
            </span>
          )}
        </div>

        {/* Ledger items list */}
        {currentItems.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center justify-center gap-4 text-zinc-500 bg-[#161616]">
            <div className="h-11 w-11 rounded-full bg-[#0a0a0a] border border-[#262626] flex items-center justify-center text-xl">🔍</div>
            <div>
              <p className="text-sm font-semibold text-zinc-300">No transactions match your filters</p>
              <p className="text-xs text-zinc-500 mt-1 max-w-xs leading-relaxed mx-auto">Try clearing your search text or removing category constraint filters to reload records.</p>
            </div>
            {(searchTerm || selectedCategoryIds.length > 0 || startDate || endDate) && (
              <button
                onClick={handleClearFilters}
                className="bg-[#262626] hover:bg-zinc-800 border border-[#262626] text-zinc-200 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Reset Filter Options
              </button>
            )}
          </div>
        ) : viewMode === 'card' ? (
          /* GRID CARD VIEW MODE */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4.5 bg-[#161616] border-t border-[#262626]">
            {currentItems.map((exp) => (
              <div 
                key={exp.id} 
                className="bg-[#0a0a0a] border border-[#262626] rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-zinc-700 transition-all group relative overflow-hidden"
              >
                {/* Deletion Confirmation inline drawer for card */}
                {deletingId === exp.id ? (
                  <div className="absolute inset-0 bg-[#1e1414] border-l-4 border-rose-500 z-10 p-4 flex flex-col justify-between animate-fade-in">
                    <div className="flex items-start gap-2 text-xs text-rose-400 font-semibold leading-relaxed">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>Permanently delete this transaction of {formatCurrency(exp.amount)}?</span>
                    </div>
                    <div className="flex gap-2 self-end">
                      <button
                        onClick={() => setDeletingId(null)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleDeleteConfirm(exp.id)}
                        className="bg-rose-500 hover:bg-rose-400 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Top Section: Category and Date */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div 
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-base border shrink-0 border-[#262626]"
                      style={{ 
                        backgroundColor: `${exp.category?.color || '#262626'}12`, 
                        borderColor: `${exp.category?.color || '#262626'}30` 
                      }}
                    >
                      {exp.category?.icon || '📦'}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 font-mono" style={{ color: exp.category?.color }}>
                        {exp.category?.name || 'Other'}
                      </span>
                      <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                        {formatDate(exp.expense_date)}
                      </p>
                    </div>
                  </div>

                  {/* Print / Edit / Delete Card Actions */}
                  <div className="flex gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handlePrintReceipt(exp)}
                      className="p-1.5 text-zinc-500 hover:text-[#10b981] hover:bg-[#161616] rounded-md transition-colors cursor-pointer"
                      title="Print receipt"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setExpenseToEdit(exp);
                        setIsEditOpen(true);
                      }}
                      className="p-1.5 text-zinc-500 hover:text-white hover:bg-[#161616] rounded-md transition-colors cursor-pointer"
                      title="Edit expense"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingId(exp.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-[#161616] rounded-md transition-colors cursor-pointer"
                      title="Delete expense"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Note/Description */}
                <div className="flex-1">
                  <p className="text-xs font-semibold text-zinc-300 leading-relaxed break-words">
                    {exp.note || <span className="text-zinc-600 italic">No description provided</span>}
                  </p>
                </div>

                {/* Bottom Section: Amount */}
                <div className="flex items-end justify-between pt-2 border-t border-[#161616]">
                  <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-widest">Transaction Value</span>
                  <div className="text-right">
                    <span className="text-base font-extrabold text-white font-mono tracking-tight">
                      {formatCurrency(exp.amount)}
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono font-bold uppercase ml-1">PKR</span>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          /* TRADITIONAL LIST VIEW MODE */
          <div className="divide-y divide-[#262626]">
            {currentItems.map((exp) => (
              <div 
                key={exp.id} 
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-4.5 hover:bg-[#1a1a1a] transition-colors group relative"
              >
                {/* Deletion Confirmation inline drawer */}
                {deletingId === exp.id ? (
                  <div className="absolute inset-0 bg-[#1e1414] border-l-4 border-rose-500 z-10 p-4 flex items-center justify-between animate-fade-in">
                    <div className="flex items-center gap-2.5 text-xs text-rose-400 font-semibold">
                      <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
                      <span>Permanently delete this transaction of {formatCurrency(exp.amount)}?</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setDeletingId(null)}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleDeleteConfirm(exp.id)}
                        className="bg-rose-500 hover:bg-rose-400 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Left: icon & note */}
                <div className="flex items-center gap-4">
                  <div 
                    className="h-9 w-9 rounded-xl flex items-center justify-center text-lg border shrink-0 border-[#262626]"
                    style={{ 
                      backgroundColor: `${exp.category?.color || '#262626'}12`, 
                      borderColor: `${exp.category?.color || '#262626'}30` 
                    }}
                  >
                    {exp.category?.icon || '📦'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors truncate max-w-[280px]">
                      {exp.note || exp.category?.name || 'Unspecified Expense'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-500 mt-1 font-mono">
                      <span>{formatDate(exp.expense_date)}</span>
                      <span>•</span>
                      <span className="text-zinc-400 font-bold uppercase">{exp.category?.name || 'Other'}</span>
                    </div>
                  </div>
                </div>

                {/* Right: amount & modifiers */}
                <div className="flex items-center justify-between sm:justify-end gap-6 mt-4 sm:mt-0 pt-3 sm:pt-0 border-t border-[#262626] sm:border-transparent">
                  {/* Amount */}
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-bold text-zinc-200 font-mono">{formatCurrency(exp.amount)}</p>
                    <p className="text-[9px] text-zinc-500 font-mono mt-0.5">PKR</p>
                  </div>

                  {/* Actions (Inline Print, Edit & Delete icons) */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => handlePrintReceipt(exp)}
                      className="p-2 text-zinc-500 hover:text-[#10b981] hover:bg-[#262626] rounded-lg transition-colors cursor-pointer"
                      title="Print receipt"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setExpenseToEdit(exp);
                        setIsEditOpen(true);
                      }}
                      className="p-2 text-zinc-500 hover:text-white hover:bg-[#262626] rounded-lg transition-colors cursor-pointer"
                      title="Edit transaction"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeletingId(exp.id)}
                      className="p-2 text-zinc-500 hover:text-rose-400 hover:bg-[#262626] rounded-lg transition-colors cursor-pointer"
                      title="Delete transaction"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

        {/* PAGINATION NAVIGATION FOOTER */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-[#262626] bg-[#161616] flex items-center justify-between">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="flex items-center gap-1 text-xs text-zinc-450 hover:text-white font-bold disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Prev</span>
            </button>
            <div className="flex gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pageNo = idx + 1;
                const isCurrent = pageNo === currentPage;
                return (
                  <button
                    key={pageNo}
                    onClick={() => handlePageChange(pageNo)}
                    className={`h-7 w-7 text-xs font-mono font-bold rounded-lg transition-colors ${
                      isCurrent 
                        ? 'bg-[#10b981] text-black' 
                        : 'bg-[#262626] text-zinc-400 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    {pageNo}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 text-xs text-zinc-450 hover:text-white font-bold disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

      </div>

      {/* REUSABLE MODALS */}
      <ExpenseModal 
        isOpen={isEditOpen} 
        onClose={() => {
          setIsEditOpen(false);
          setExpenseToEdit(null);
        }} 
        expenseToEdit={expenseToEdit} 
      />

      <PrintPreviewModal
        isOpen={printModalOpen}
        onClose={() => {
          setPrintModalOpen(false);
          setActivePrintReceipt(null);
        }}
        type={printType}
        expense={activePrintReceipt}
        expenses={filteredAndSortedExpenses}
      />
    </div>
  );
};
