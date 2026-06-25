/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContextType {
  toasts: ToastMessage[];
  showToast: (type: ToastMessage['type'], title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: ToastMessage['type'], title: string, message?: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast: ToastMessage = { id, type, title, message };
    
    setToasts((prev) => [...prev, newToast]);

    // Auto remove after 4 seconds
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const success = useCallback((title: string, message?: string) => showToast('success', title, message), [showToast]);
  const error = useCallback((title: string, message?: string) => showToast('error', title, message), [showToast]);
  const info = useCallback((title: string, message?: string) => showToast('info', title, message), [showToast]);
  const warning = useCallback((title: string, message?: string) => showToast('warning', title, message), [showToast]);

  return (
    <ToastContext.Provider value={{ toasts, showToast, success, error, info, warning, removeToast }}>
      {children}
      
      {/* Toast container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => {
          let Icon = Info;
          let iconColor = 'text-blue-400';
          let borderClass = 'border-[#262626] bg-[#161616]/95';

          if (toast.type === 'success') {
            Icon = CheckCircle;
            iconColor = 'text-[#10b981]';
            borderClass = 'border-[#10b981]/20 bg-[#161616]/95 shadow-md shadow-[#10b981]/5';
          } else if (toast.type === 'error') {
            Icon = AlertCircle;
            iconColor = 'text-rose-450';
            borderClass = 'border-rose-950/30 bg-[#161616]/95 shadow-md shadow-rose-950/5';
          } else if (toast.type === 'warning') {
            Icon = AlertTriangle;
            iconColor = 'text-amber-450';
            borderClass = 'border-amber-950/30 bg-[#161616]/95 shadow-md shadow-amber-950/5';
          }

          return (
            <div
              key={toast.id}
              className={`flex gap-3 p-3.5 rounded-lg border text-white pointer-events-auto shadow-xl backdrop-blur-md transition-all duration-300 animate-slide-in ${borderClass}`}
              id={`toast-${toast.id}`}
            >
              <div className="shrink-0 mt-0.5">
                <Icon className={`h-4.5 w-4.5 ${iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-neutral-100">{toast.title}</p>
                {toast.message && (
                  <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{toast.message}</p>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="shrink-0 p-0.5 text-zinc-500 hover:text-zinc-300 transition-colors self-start rounded hover:bg-[#262626] cursor-pointer"
                aria-label="Close toast"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
