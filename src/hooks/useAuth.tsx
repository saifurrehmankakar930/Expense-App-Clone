/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MockDatabase, seedDefaultCategories, seedExpenses } from '../lib/mockDb';
import { Profile } from '../types';
import { useToast } from '../components/Toast';

interface UserSession {
  id: string;
  email: string;
  full_name?: string;
}

interface AuthContextType {
  user: UserSession | null;
  profile: Profile | null;
  loading: boolean;
  connectionMode: 'supabase' | 'local';
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const connectionMode = isSupabaseConfigured ? 'supabase' : 'local';

  // Fetch profiles table for Supabase
  const fetchSupabaseProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          // Profile doesn't exist yet, let's create it
          const { data: userData } = await supabase.auth.getUser();
          const newProfile: Profile = {
            id: userId,
            full_name: userData?.user?.user_metadata?.full_name || '',
            created_at: new Date().toISOString(),
          };
          const { error: insertError } = await supabase.from('profiles').insert([newProfile]);
          if (insertError) throw insertError;
          return newProfile;
        }
        throw error;
      }
      return data;
    } catch (err: any) {
      console.error('Error fetching profiles:', err);
      return null;
    }
  }, []);

  // Sync auth state
  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      // Supabase mode
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            full_name: session.user.user_metadata?.full_name,
          });
          const prof = await fetchSupabaseProfile(session.user.id);
          setProfile(prof);
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            full_name: session.user.user_metadata?.full_name,
          });
          const prof = await fetchSupabaseProfile(session.user.id);
          setProfile(prof);
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      // Local mode
      const storedUsers = JSON.parse(localStorage.getItem('expenseflow_registered_users') || '[]');
      if (storedUsers.length === 0) {
        const demoUser = {
          id: 'usr-demo',
          email: 'demo@example.com',
          password: 'password123',
          full_name: 'Demo Account',
        };
        storedUsers.push(demoUser);
        localStorage.setItem('expenseflow_registered_users', JSON.stringify(storedUsers));
        
        // Seed default categories and expenses in localStorage
        const cats = seedDefaultCategories('usr-demo');
        localStorage.setItem('expenseflow_categories', JSON.stringify(cats));

        const exps = seedExpenses('usr-demo', cats);
        localStorage.setItem('expenseflow_expenses', JSON.stringify(exps));
      }

      const localUser = MockDatabase.getCurrentUser();
      if (localUser) {
        setUser(localUser);
        let prof = MockDatabase.getProfile(localUser.id);
        if (!prof) {
          prof = {
            id: localUser.id,
            full_name: localUser.full_name,
            created_at: new Date().toISOString(),
          };
          MockDatabase.saveProfile(prof);
        }
        setProfile(prof);
      }
      setLoading(false);
    }
  }, [fetchSupabaseProfile]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    if (isSupabaseConfigured && supabase) {
      const prof = await fetchSupabaseProfile(user.id);
      setProfile(prof);
    } else {
      const prof = MockDatabase.getProfile(user.id);
      setProfile(prof);
    }
  }, [user, fetchSupabaseProfile]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success('Successfully Signed In!', 'Welcome back to ExpenseFlow.');
      } else {
        // Simulated local database sign-in
        const storedUsers = JSON.parse(localStorage.getItem('expenseflow_registered_users') || '[]');
        const existingUser = storedUsers.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
        
        if (!existingUser || existingUser.password !== password) {
          throw new Error('Invalid email or password.');
        }

        const authenticatedUser = {
          id: existingUser.id,
          email: existingUser.email,
          full_name: existingUser.full_name,
        };

        MockDatabase.setCurrentUser(authenticatedUser);
        setUser(authenticatedUser);
        
        const prof = MockDatabase.getProfile(existingUser.id) || {
          id: existingUser.id,
          full_name: existingUser.full_name,
          created_at: new Date().toISOString(),
        };
        MockDatabase.saveProfile(prof);
        setProfile(prof);

        toast.success('Signed in successfully (Local Demo Mode)');
      }
    } catch (err: any) {
      toast.error('Authentication Failed', err.message || 'Check your credentials and try again.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (email: string, password: string, fullName: string) => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });
        if (error) throw error;
        toast.success('Sign Up Successful!', 'Check your inbox for a verification email.');
      } else {
        // Local database sign-up
        const storedUsers = JSON.parse(localStorage.getItem('expenseflow_registered_users') || '[]');
        if (storedUsers.some((u: any) => u.email.toLowerCase() === email.toLowerCase())) {
          throw new Error('An account with this email already exists.');
        }

        const newUserId = `usr-${Math.random().toString(36).substr(2, 9)}`;
        const newUser = {
          id: newUserId,
          email,
          password,
          full_name: fullName,
        };

        storedUsers.push(newUser);
        localStorage.setItem('expenseflow_registered_users', JSON.stringify(storedUsers));

        // Auto sign-in
        const authenticatedUser = {
          id: newUserId,
          email,
          full_name: fullName,
        };

        // Seed user's categories and expenses in MockDatabase
        const cats = seedDefaultCategories(newUserId);
        localStorage.setItem('expenseflow_categories', JSON.stringify([
          ...JSON.parse(localStorage.getItem('expenseflow_categories') || '[]'),
          ...cats
        ]));

        const exps = seedExpenses(newUserId, cats);
        localStorage.setItem('expenseflow_expenses', JSON.stringify([
          ...JSON.parse(localStorage.getItem('expenseflow_expenses') || '[]'),
          ...exps
        ]));

        MockDatabase.setCurrentUser(authenticatedUser);
        setUser(authenticatedUser);

        const prof = {
          id: newUserId,
          full_name: fullName,
          created_at: new Date().toISOString(),
        };
        MockDatabase.saveProfile(prof);
        setProfile(prof);

        toast.success('Account created successfully (Local Demo Mode)', 'Welcome to ExpenseFlow!');
      }
    } catch (err: any) {
      toast.error('Registration Failed', err.message || 'Please verify the form and try again.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
          },
        });
        if (error) throw error;
      } else {
        // Simulated Google login
        const mockEmail = 'google.user@gmail.com';
        const mockFullName = 'Google Test User';
        
        let storedUsers = JSON.parse(localStorage.getItem('expenseflow_registered_users') || '[]');
        let existingUser = storedUsers.find((u: any) => u.email === mockEmail);

        if (!existingUser) {
          const newUserId = 'usr-google-demo';
          existingUser = {
            id: newUserId,
            email: mockEmail,
            password: 'oauth_token_google',
            full_name: mockFullName,
          };
          storedUsers.push(existingUser);
          localStorage.setItem('expenseflow_registered_users', JSON.stringify(storedUsers));
          
          const cats = seedDefaultCategories(newUserId);
          localStorage.setItem('expenseflow_categories', JSON.stringify([
            ...JSON.parse(localStorage.getItem('expenseflow_categories') || '[]'),
            ...cats
          ]));

          const exps = seedExpenses(newUserId, cats);
          localStorage.setItem('expenseflow_expenses', JSON.stringify([
            ...JSON.parse(localStorage.getItem('expenseflow_expenses') || '[]'),
            ...exps
          ]));
        }

        const authenticatedUser = {
          id: existingUser.id,
          email: existingUser.email,
          full_name: existingUser.full_name,
        };

        MockDatabase.setCurrentUser(authenticatedUser);
        setUser(authenticatedUser);

        const prof = {
          id: existingUser.id,
          full_name: mockFullName,
          created_at: new Date().toISOString(),
        };
        MockDatabase.saveProfile(prof);
        setProfile(prof);

        toast.success('Google Login Simulated (Local Demo Mode)', `Welcome, ${mockFullName}!`);
      }
    } catch (err: any) {
      toast.error('OAuth Failed', err.message || 'Could not complete Google authentication.');
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
      } else {
        MockDatabase.setCurrentUser(null);
      }
      setUser(null);
      setProfile(null);
      toast.info('Signed Out', 'You have been logged out of your session.');
    } catch (err: any) {
      toast.error('Sign Out Failed', err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        connectionMode,
        login,
        signup,
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
