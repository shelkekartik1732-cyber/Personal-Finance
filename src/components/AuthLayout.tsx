import { Wallet, Sun, Moon } from 'lucide-react';
import React from 'react';

export function AuthLayout({ children, title, subtitle, darkMode, toggleDarkMode }: { children: React.ReactNode; title: string; subtitle?: string; darkMode: boolean; toggleDarkMode: () => void }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 relative transition-colors duration-200">
      <button
        onClick={toggleDarkMode}
        className="absolute top-6 right-6 p-2.5 rounded-full bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm border border-slate-200 dark:border-slate-800"
        aria-label="Toggle Dark Mode"
      >
        {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>
      
      <div className="mb-8 flex items-center gap-3">
        <div className="p-3 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-600/20">
          <Wallet className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">FinTrack</h1>
      </div>
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50 border border-slate-200 dark:border-slate-800 p-8">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 text-center">{title}</h2>
        {subtitle && <p className="text-slate-500 dark:text-slate-400 text-sm text-center mb-8">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
