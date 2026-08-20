import { Bell, Search, Sun, Moon } from 'lucide-react';
import type { FilterType, SortOption, User } from '../types';
import { UserAvatar } from '../user';

export function Header({
  darkMode,
  toggleDarkMode,
  searchQuery,
  onSearchChange,
  user,
  sortBy,
  onSortChange,
  filterType,
  onFilterTypeChange,
  filterCategory,
  onFilterCategoryChange,
  categories,
}: {
  darkMode: boolean;
  toggleDarkMode: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  user: User | null;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  filterType: FilterType;
  onFilterTypeChange: (value: FilterType) => void;
  filterCategory: string;
  onFilterCategoryChange: (value: string) => void;
  categories: string[];
}) {
  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between p-4 md:px-6 md:py-5 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 gap-3">
      <div className="flex items-center justify-between md:hidden gap-3">
        <h1 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">FinTrack</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleDarkMode}
            className="p-2.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
            aria-label="Toggle Dark Mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {user && <UserAvatar user={user} className="w-9 h-9" />}
        </div>
      </div>
      <div className="relative w-full md:flex-1 md:max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search transactions..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-slate-100 dark:bg-slate-800/50 border-none focus:ring-2 focus:ring-indigo-500 text-sm outline-none dark:text-slate-200 transition-shadow"
        />
      </div>
      <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
        <select
          value={filterType}
          onChange={(event) => onFilterTypeChange(event.target.value as FilterType)}
          className="bg-slate-100 dark:bg-slate-800/50 text-sm rounded-full px-3 py-2 outline-none dark:text-slate-200"
        >
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select
          value={filterCategory}
          onChange={(event) => onFilterCategoryChange(event.target.value)}
          className="bg-slate-100 dark:bg-slate-800/50 text-sm rounded-full px-3 py-2 outline-none dark:text-slate-200 max-w-[160px]"
        >
          <option value="all">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(event) => onSortChange(event.target.value as SortOption)}
          className="bg-slate-100 dark:bg-slate-800/50 text-sm rounded-full px-3 py-2 outline-none dark:text-slate-200"
        >
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="amount-desc">Highest amount</option>
          <option value="amount-asc">Lowest amount</option>
        </select>
      </div>
      <div className="hidden md:flex items-center gap-3 md:gap-5 shrink-0">
        <button
          onClick={toggleDarkMode}
          className="p-2.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          aria-label="Toggle Dark Mode"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors relative hidden sm:block">
          <Bell className="w-5 h-5" />
          {user?.settings?.notifications !== false && (
            <span className="absolute top-2 right-2.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white dark:border-slate-900" />
          )}
        </button>
        <div className="hidden sm:block min-w-0 text-right">
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-[140px]">{user?.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[140px]">{user?.email}</p>
        </div>
        <div className="border-2 border-white dark:border-slate-800 overflow-hidden shadow-sm shrink-0 rounded-full">
          {user && <UserAvatar user={user} className="w-10 h-10" />}
        </div>
      </div>
    </header>
  );
}
