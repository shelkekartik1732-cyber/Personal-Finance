import { Home, PieChart, Wallet, Settings } from 'lucide-react';
import type { ReactNode } from 'react';

export function BottomNav({ currentView, onNavigate }: { currentView: string; onNavigate: (view: any) => void }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-around p-2 pb-safe z-40">
      <NavItem icon={<Home className="w-5 h-5" />} label="Home" active={currentView === 'dashboard'} onClick={() => onNavigate('dashboard')} />
      <NavItem icon={<PieChart className="w-5 h-5" />} label="Analytics" active={currentView === 'analytics'} onClick={() => onNavigate('analytics')} />
      <NavItem icon={<Wallet className="w-5 h-5" />} label="Wallet" active={currentView === 'wallet'} onClick={() => onNavigate('wallet')} />
      <NavItem icon={<Settings className="w-5 h-5" />} label="Settings" active={currentView === 'settings'} onClick={() => onNavigate('settings')} />
    </nav>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: ReactNode; label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 p-2 flex-1 rounded-lg transition-colors ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}
