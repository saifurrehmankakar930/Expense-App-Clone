/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Receipt, 
  Plus, 
  Tags, 
  User, 
  LogOut, 
  Database, 
  AlertCircle,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from './Toast';
import { ExpenseModal } from './ExpenseModal';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, connectionMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error(err);
    }
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Expenses', path: '/expenses', icon: Receipt },
    { name: 'Categories', path: '/categories', icon: Tags },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-neutral-100 flex flex-col md:flex-row pb-24 md:pb-0">
      {/* DB Connection Status Toast Banner (Only show warning if in local mode, once in top right) */}
      {connectionMode === 'local' && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-center text-xs text-amber-400 flex items-center justify-center gap-2 font-medium w-full absolute top-0 left-0 z-40">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Local Demo Mode active. Storing transactions locally. Set Supabase variables to go live.</span>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[#262626] bg-[#0a0a0a] p-5 shrink-0 h-screen sticky top-0 pt-10">
        {/* Brand */}
        <div className="flex items-center gap-3 mb-8 px-2">
          <div className="h-9 w-9 rounded-xl bg-[#10b981] flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Receipt className="h-5.5 w-5.5 text-black stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              ExpenseFlow
            </h1>
            <span className="text-[9px] text-zinc-500 font-mono tracking-wider uppercase">Finance Hub</span>
          </div>
        </div>

        {/* Connection Mode Badge */}
        <div className="mb-6 px-2">
          {connectionMode === 'supabase' ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#10b98115] border border-[#10b98120] text-[10px] text-[#10b981]">
              <Database className="h-3 w-3" />
              <span className="font-semibold tracking-wide">SUPABASE CONNECTED</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#262626] border border-[#262626] text-[10px] text-amber-400">
              <AlertCircle className="h-3 w-3" />
              <span className="font-semibold tracking-wide">LOCAL SANDBOX MODE</span>
            </div>
          )}
        </div>

        {/* Nav list */}
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#10b98115] text-[#10b981] border border-[#10b98120] shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-[#1a1a1a] border border-transparent'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-[#10b981]' : 'text-zinc-400'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          {/* Quick Add Expense Trigger on Desktop */}
          <button
            onClick={() => setIsExpenseModalOpen(true)}
            className="w-full mt-5 flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#0ea5e9] hover:bg-emerald-400 text-black font-bold px-4 py-2.5 rounded-lg text-xs transition-all shadow-lg shadow-emerald-500/10 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Expense</span>
          </button>
        </nav>

        {/* User Profile Info Footer */}
        {user && (
          <div className="pt-4 border-t border-[#262626] flex flex-col gap-3">
            <div className="flex items-center gap-3 px-2">
              <div className="h-8.5 w-8.5 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold border border-[#262626] text-[#10b981]">
                {user.full_name ? user.full_name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-zinc-200 truncate">{user.full_name || 'User'}</p>
                <p className="text-[10px] text-zinc-500 truncate uppercase tracking-tighter">Premium Plan</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-zinc-500 hover:text-rose-400 hover:bg-rose-500/5 transition-all w-full text-left"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </aside>

      {/* MOBILE HEADER */}
      <header className="md:hidden flex items-center justify-between px-5 py-3 border-b border-[#262626] bg-[#0a0a0a] sticky top-0 z-30 pt-10">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-[#10b981] flex items-center justify-center">
            <Receipt className="h-4.5 w-4.5 text-black stroke-[2.5]" />
          </div>
          <span className="font-bold text-base text-emerald-400 tracking-tight">ExpenseFlow</span>
        </div>
        
        {/* Toggle mobile menu */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1 text-zinc-400 hover:text-white"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5.5 w-5.5" /> : <Menu className="h-5.5 w-5.5" />}
        </button>

        {/* Mobile slide drawer */}
        {mobileMenuOpen && (
          <div className="absolute top-full left-0 w-full bg-[#161616] border-b border-[#262626] p-5 flex flex-col gap-4 animate-slide-in shadow-2xl">
            {user && (
              <div className="flex items-center gap-3 pb-3 border-b border-[#262626]">
                <div className="h-10 w-10 rounded-full bg-zinc-850 flex items-center justify-center text-base font-bold text-[#10b981]">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-200">{user.full_name || 'User'}</p>
                  <p className="text-xs text-zinc-500">{user.email}</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsExpenseModalOpen(true);
                }}
                className="flex items-center justify-center gap-2 bg-[#10b981] text-black font-bold p-3 rounded-xl text-sm"
              >
                <Plus className="h-4.5 w-4.5 stroke-[2.5]" />
                <span>Add Expense</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex items-center justify-center gap-2 border border-[#262626] text-rose-400 p-3 rounded-xl text-sm hover:bg-rose-500/5 mt-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* CORE PAGE CONTENT CONTAINER */}
      <main className="flex-1 px-4 md:px-8 py-6 max-w-7xl mx-auto w-full overflow-x-hidden md:py-8">
        <div className="mt-4 md:mt-0">
          {children}
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-[#161616]/95 backdrop-blur-md border-t border-[#262626] px-4 py-2 flex items-center justify-between z-40 shadow-2xl">
        {navItems.slice(0, 2).map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1.5 flex-1 transition-all ${
                isActive ? 'text-[#10b981]' : 'text-zinc-500 hover:text-zinc-350'
              }`}
            >
              <Icon className="h-5.5 w-5.5" />
              <span className="text-[10px] mt-1 font-medium">{item.name}</span>
            </Link>
          );
        })}

        {/* Central mobile [+] button */}
        <div className="relative -top-4 px-2">
          <button
            onClick={() => setIsExpenseModalOpen(true)}
            className="h-14 w-14 rounded-full bg-[#10b981] hover:bg-emerald-400 text-black flex items-center justify-center shadow-lg shadow-emerald-500/30 active:scale-95 transition-all"
            aria-label="Add transaction"
          >
            <Plus className="h-8 w-8 stroke-[2.5]" />
          </button>
        </div>

        {navItems.slice(2).map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1.5 flex-1 transition-all ${
                isActive ? 'text-[#10b981]' : 'text-zinc-500 hover:text-zinc-350'
              }`}
            >
              <Icon className="h-5.5 w-5.5" />
              <span className="text-[10px] mt-1 font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* SYSTEM EXPENSE DIALOG MODAL */}
      <ExpenseModal isOpen={isExpenseModalOpen} onClose={() => setIsExpenseModalOpen(false)} />
    </div>
  );
};
