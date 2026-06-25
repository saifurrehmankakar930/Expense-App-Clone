/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Receipt, Mail, Lock, LogIn, ChevronRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const Login: React.FC = () => {
  const { login, loginWithGoogle, connectionMode } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleDemoSignIn = async () => {
    setApiError(null);
    try {
      await login('demo@example.com', 'password123');
      navigate('/');
    } catch (err: any) {
      setApiError(err.message || 'Failed to initialize demo session. Please try again.');
    }
  };

  const onSubmitForm = async (values: LoginFormValues) => {
    setApiError(null);
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (err: any) {
      setApiError(err.message || 'Incorrect email or password. Please try again.');
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await loginWithGoogle();
      // Google sign-in redirect happens automatically if using real Supabase.
      // If mock, we navigate instantly.
      if (connectionMode === 'local') {
        navigate('/');
      }
    } catch (err: any) {
      toast.error('Google Auth Failed', err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Background visual details */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Connection warning banner */}
      {connectionMode === 'local' && (
        <div className="fixed top-0 left-0 w-full bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-center text-xs text-amber-400 flex items-center justify-center gap-2 font-medium z-50">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Running in Local Preview. Anyone can log in with a fake email & pass (or Google login).</span>
        </div>
      )}

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex items-center justify-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#10b981] flex items-center justify-center shadow-md">
            <Receipt className="h-5 w-5 text-[#0a0a0a] stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xl font-black text-white tracking-tight">Expense<span className="text-[#10b981]">Flow</span></span>
            <p className="text-[9px] text-zinc-500 font-mono tracking-wider uppercase">Your Personal Budget Guardian</p>
          </div>
        </div>
        <h2 className="mt-6 text-center text-xl font-bold tracking-tight text-neutral-100">
          Sign In to your account
        </h2>
        <p className="mt-1.5 text-center text-xs text-zinc-400">
          Or{' '}
          <Link to="/signup" className="font-bold text-[#10b981] hover:text-emerald-400 transition-colors">
            create a new account for free
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-[#161616] border border-[#262626] rounded-xl p-5 shadow-sm">
          
          {apiError && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit(onSubmitForm)}>
            {/* Email */}
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
                Email Address
              </label>
              <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
                <Mail className="absolute left-4 top-3.5 text-zinc-500 h-4 w-4" />
                <input
                  type="email"
                  placeholder="name@example.com"
                  {...register('email')}
                  className="w-full bg-transparent pl-11 pr-4 py-3 text-xs text-white focus:outline-none placeholder:text-zinc-650"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                  Password
                </label>
              </div>
              <div className="relative rounded-lg border border-[#262626] bg-[#0a0a0a] focus-within:border-[#10b981]/50 transition-all">
                <Lock className="absolute left-4 top-3.5 text-zinc-500 h-4 w-4" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password')}
                  className="w-full bg-transparent pl-11 pr-12 py-3 text-xs text-white focus:outline-none placeholder:text-zinc-650"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-500 mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-[#10b981] hover:bg-emerald-400 text-neutral-950 font-bold py-3 px-4 rounded-lg text-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
              <LogIn className="h-4 w-4" />
            </button>

            {connectionMode === 'local' && (
              <button
                type="button"
                onClick={handleDemoSignIn}
                className="w-full mt-2 flex items-center justify-center gap-2 bg-[#0a0a0a] hover:bg-[#151515] border border-emerald-500/20 hover:border-[#10b981]/50 text-[#10b981] font-bold py-3 px-4 rounded-lg text-xs transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Instant Demo Login (One-Click)</span>
              </button>
            )}
          </form>

          {/* Divider */}
          <div className="mt-5 relative flex items-center justify-center">
            <div className="absolute inset-x-0 h-px bg-[#262626]"></div>
            <span className="relative px-3 bg-[#161616] text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
              Or Connect With
            </span>
          </div>

          {/* Google Sign In */}
          <div className="mt-5">
            <button
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 bg-[#0a0a0a] hover:bg-[#1a1a1a] text-zinc-250 border border-[#262626] font-bold py-2.5 px-4 rounded-lg text-xs transition-colors cursor-pointer"
            >
              {/* Google SVG Icon */}
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
