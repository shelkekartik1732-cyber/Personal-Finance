import { Home, PieChart, Wallet, Settings, LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import { UserAvatar } from '../user';

export function Sidebar({
  currentView,
  onNavigate,
  onLogout,
  user,
}: {
  currentView: string;
  onNavigate: (view: 'dashboard' | 'analytics' | 'wallet' | 'settings') => void;
  onLogout: () => void;
  user: User;
}) {
  return (
    <aside className="hidden md:flex flex-col w-64 h-full border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-10 relative">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
          <Wallet className="w-8 h-8" />
          FinTrack
        </h1>
      </div>
      <nav className="flex-1 px-4 space-y-2 mt-4">
        <NavItem icon={<Home className="w-5 h-5" />} label="Dashboard" active={currentView === 'dashboard'} onClick={() => onNavigate('dashboard')} />
        <NavItem icon={<PieChart className="w-5 h-5" />} label="Analytics" active={currentView === 'analytics'} onClick={() => onNavigate('analytics')} />
        <NavItem icon={<Wallet className="w-5 h-5" />} label="Wallets" active={currentView === 'wallet'} onClick={() => onNavigate('wallet')} />
        <NavItem icon={<Settings className="w-5 h-5" />} label="Settings" active={currentView === 'settings'} onClick={() => onNavigate('settings')} />
      </nav>
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <UserAvatar user={user} className="w-11 h-11" />
          <div className="min-w-0">
            <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{user.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-3 px-4 py-3 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-colors w-full font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

function NavItem({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
        active
          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400'
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}
