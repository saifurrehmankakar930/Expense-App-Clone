/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { 
  User, 
  Database, 
  Settings, 
  Copy, 
  Check, 
  LogOut, 
  ShieldAlert, 
  Info, 
  Receipt,
  Tags,
  Coins,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { formatCurrency } from '../utils/format';
import { useToast } from '../components/Toast';

export const Profile: React.FC = () => {
  const { user, profile, logout, connectionMode } = useAuth();
  const { expenses, categories } = useData();
  const toast = useToast();

  const [copied, setCopied] = useState(false);

  // Stats calculation
  const totalSpend = useMemo(() => {
    return expenses.reduce((acc, exp) => acc + exp.amount, 0);
  }, [expenses]);

  const activeCategoriesCount = useMemo(() => {
    return categories.filter(c => !c.is_hidden).length;
  }, [categories]);

  // SQL Schema text for user to copy-paste
  const sqlSchema = `create table profiles (
  id uuid references auth.users primary key,
  full_name text,
  created_at timestamptz default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  icon text default '📦',
  color text default '#10b981',
  is_default boolean default false,
  monthly_budget numeric,
  created_at timestamptz default now()
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  category_id uuid references categories not null,
  amount numeric not null check (amount > 0),
  note text,
  expense_date date not null default current_date,
  created_at timestamptz default now()
);

-- Enable RLS (Row Level Security)
alter table profiles enable row level security;
alter table categories enable row level security;
alter table expenses enable row level security;

-- Setup RLS Policies: User accesses their own records
create policy "User can view own profile" on profiles for select using (auth.uid() = id);
create policy "User can insert own profile" on profiles for insert with check (auth.uid() = id);
create policy "User can update own profile" on profiles for update using (auth.uid() = id);

create policy "User can manage categories" on categories for all using (auth.uid() = user_id);
create policy "User can manage expenses" on expenses for all using (auth.uid() = user_id);`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    toast.success('SQL Copied to Clipboard!', 'You can now execute this in your Supabase SQL editor.');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* Header section */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Profile & Integrations</h2>
        <p className="text-xs text-neutral-400">Review your account diagnostics, total logs, and database sync status.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: User Card & Stats */}
        <div className="lg:col-span-1 space-y-4">
          
          {/* Main User Card */}
          <div className="bg-[#161616] border border-[#262626] rounded-xl p-5 text-center shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#10b981]"></div>
            
            <div className="mx-auto h-16 w-16 rounded-full bg-[#0a0a0a] flex items-center justify-center text-2xl font-bold text-[#10b981] border border-[#262626] shadow-inner">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email.charAt(0).toUpperCase()}
            </div>
            
            <h3 className="mt-4 text-sm font-bold text-white truncate">{user?.full_name || 'ExpenseFlow User'}</h3>
            <p className="text-[10px] text-zinc-500 font-mono truncate mt-0.5">{user?.email}</p>

            <span className="inline-flex items-center gap-1.5 mt-3 px-2.5 py-1 rounded bg-[#0a0a0a] border border-[#262626] text-[10px] font-bold text-zinc-450">
              User ID: <span className="font-mono text-[9px]">{user?.id.substring(0, 12)}...</span>
            </span>

            {/* Logout button */}
            <button
              onClick={logout}
              className="w-full mt-5 flex items-center justify-center gap-2 bg-[#262626] hover:bg-zinc-800 border border-[#262626] hover:text-rose-450 py-2 px-4 rounded-lg text-xs font-bold transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out Session</span>
            </button>
          </div>

          {/* Quick Metrics stats */}
          <div className="bg-[#161616] border border-[#262626] rounded-xl p-4 shadow-sm divide-y divide-[#262626]">
            
            <div className="pb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#10b981]" />
                <span className="text-xs font-semibold text-zinc-400">Total Transactions Logged</span>
              </div>
              <span className="text-xs font-bold font-mono text-white">{expenses.length}</span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tags className="h-4 w-4 text-[#10b981]" />
                <span className="text-xs font-semibold text-zinc-400">Active Categories</span>
              </div>
              <span className="text-xs font-bold font-mono text-white">{activeCategoriesCount}</span>
            </div>

            <div className="pt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-[#10b981]" />
                <span className="text-xs font-semibold text-zinc-400">All-Time Expenditure</span>
              </div>
              <span className="text-xs font-bold font-mono text-[#10b981]">{formatCurrency(totalSpend)}</span>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: Database configurations */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* DATABASE DIAGNOSTICS CARD */}
          <div className="bg-[#161616] border border-[#262626] rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-widest flex items-center gap-2">
              <Database className="h-4.5 w-4.5 text-[#10b981]" />
              <span>Database Connection Status</span>
            </h3>

            {connectionMode === 'supabase' ? (
              /* CONNECTED SUBAPSE MODE */
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-[#10b98110] border border-[#10b98125] flex items-start gap-3">
                  <div className="h-7 w-7 rounded-full bg-[#10b98115] flex items-center justify-center text-[#10b981] shrink-0 font-bold text-sm">
                    ✓
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#10b981]">Active Live Connection</p>
                    <p className="text-[11px] text-zinc-450 leading-relaxed">
                      Your ExpenseFlow registry is fully authenticated and synchronized in real-time with your postgres database. Profiles, custom transactions, and budget thresholds are securely committed on the cloud.
                    </p>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-zinc-500 space-y-1 pt-3 border-t border-[#262626]">
                  <p>Endpoint URL: <span className="text-zinc-400">{import.meta.env.VITE_SUPABASE_URL}</span></p>
                  <p>Driver Mode: <span className="text-zinc-400">Supabase API v1 (PostgreSQL + RLS)</span></p>
                </div>
              </div>
            ) : (
              /* LOCAL MODE WITH PLAYBOOK */
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/15 flex items-start gap-3 text-xs">
                  <ShieldAlert className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                  <div className="space-y-1 leading-relaxed">
                    <p className="font-bold text-amber-400">Running in Sandbox Mode</p>
                    <p className="text-zinc-450 text-[11px]">
                      The application is saving transaction ledgers in the local browser cache (`localStorage`) because `VITE_SUPABASE_URL` is unconfigured. 
                    </p>
                  </div>
                </div>

                {/* Integration Playbook */}
                <div className="space-y-3 pt-3.5 border-t border-[#262626]">
                  <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-widest flex items-center gap-1.5">
                    <Settings className="h-3.5 w-3.5 text-zinc-500" />
                    <span>How to connect your live database:</span>
                  </h4>
                  
                  <ol className="space-y-2 text-xs text-zinc-450 list-decimal list-inside pl-1 leading-relaxed">
                    <li>
                      Create a free project at{' '}
                      <a 
                        href="https://supabase.com" 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-[#10b981] hover:underline font-bold"
                      >
                        supabase.com
                      </a>
                    </li>
                    <li>
                      Open the <b>SQL Editor</b> in your Supabase dashboard and run the schema code below to create the necessary tables and RLS security policies.
                    </li>
                    <li>
                      Navigate to the <b>Secrets panel</b> in AI Studio Settings, and add these environment keys:
                      <div className="bg-[#0a0a0a] p-2.5 rounded-lg border border-[#262626] font-mono text-[10px] text-zinc-400 mt-1.5 space-y-1">
                        <p>VITE_SUPABASE_URL = <span className="text-[#10b981]">"your-project-endpoint"</span></p>
                        <p>VITE_SUPABASE_ANON_KEY = <span className="text-[#10b981]">"your-anon-api-key"</span></p>
                      </div>
                    </li>
                  </ol>
                </div>

                {/* SQL Code Block */}
                <div className="space-y-2 pt-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Required SQL Schema:</span>
                    <button
                      onClick={handleCopySql}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#10b981] hover:text-emerald-300 bg-[#10b98108] px-2.5 py-1 rounded border border-[#10b98115] transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Copied Schema</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy SQL Code</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] p-3 overflow-x-auto max-h-48 text-[10px] font-mono text-zinc-400 leading-relaxed">
                    <pre>{sqlSchema}</pre>
                  </div>
                </div>

              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
