import { useState, useEffect, useMemo, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { BottomNav } from './components/BottomNav';
import { Login } from './components/Login';
import { SignUp } from './components/SignUp';
import { ForgotPassword } from './components/ForgotPassword';
import { Analytics } from './components/Analytics';
import { Wallet } from './components/Wallet';
import { Settings } from './components/Settings';
import { AddTransactionModal } from './components/AddTransactionModal';
import {
  createTransaction,
  deleteTransaction,
  getCategories,
  getTransactions,
  getUser,
  getWalletCards,
  updateTransaction,
  updateUser,
} from './api';
import { filterAndSortTransactions } from './finance';
import { FilterType, NewTransaction, SortOption, Transaction, User, WalletCard } from './types';

export type ViewState = 'login' | 'signup' | 'forgot-password' | 'dashboard' | 'analytics' | 'wallet' | 'settings';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('login');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [walletCards, setWalletCards] = useState<WalletCard[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    const id = Number(localStorage.getItem('fintrack_user_id'));
    if (!id) {
      setSessionChecked(true);
      return;
    }
    getUser(id)
      .then((user) => {
        setCurrentUser(user);
        setCurrentView('dashboard');
        if (user.settings?.darkMode !== undefined) setDarkMode(Boolean(user.settings.darkMode));
      })
      .catch(() => localStorage.removeItem('fintrack_user_id'))
      .finally(() => setSessionChecked(true));
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    Promise.all([getTransactions(currentUser.id), getWalletCards(currentUser.id), getCategories()])
      .then(([nextTransactions, nextCards, nextCategories]) => {
        setTransactions(nextTransactions);
        setWalletCards(nextCards);
        setCategories(nextCategories);
      })
      .catch(console.error);
  }, [currentUser]);

  const currency = currentUser?.settings?.currency || 'INR';

  const persistSettings = useCallback(
    async (settings: User['settings']) => {
      if (!currentUser) return;
      const updated = await updateUser(currentUser.id, {
        name: currentUser.name,
        email: currentUser.email,
        avatar_url: currentUser.avatar_url,
        settings: { ...currentUser.settings, ...settings },
      });
      setCurrentUser(updated);
    },
    [currentUser]
  );

  const toggleDarkMode = useCallback(async () => {
    const next = !darkMode;
    setDarkMode(next);
    if (currentUser) {
      try {
        await persistSettings({ darkMode: next });
      } catch (error) {
        console.error(error);
      }
    }
  }, [currentUser, darkMode, persistSettings]);

  const visibleTransactions = useMemo(
    () => filterAndSortTransactions(transactions, searchQuery, filterType, filterCategory, sortBy),
    [transactions, searchQuery, filterType, filterCategory, sortBy]
  );

  const handleAddTransaction = async (transaction: NewTransaction) => {
    if (!currentUser) throw new Error('Please sign in first');
    const created = await createTransaction(transaction, currentUser.id);
    setTransactions((prev) => [created, ...prev]);
  };

  const handleUpdateTransaction = async (transaction: NewTransaction) => {
    if (!currentUser || !editingTransaction) throw new Error('Please sign in first');
    const updated = await updateTransaction(editingTransaction.id, transaction, currentUser.id);
    setTransactions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!currentUser) throw new Error('Please sign in first');
    await deleteTransaction(id, currentUser.id);
    setTransactions((prev) => prev.filter((item) => item.id !== id));
  };

  const onAuthenticated = (user: User) => {
    localStorage.setItem('fintrack_user_id', String(user.id));
    setCurrentUser(user);
    if (user.settings?.darkMode !== undefined) setDarkMode(Boolean(user.settings.darkMode));
    setCurrentView('dashboard');
  };

  const logout = () => {
    localStorage.removeItem('fintrack_user_id');
    setCurrentUser(null);
    setTransactions([]);
    setWalletCards([]);
    setCurrentView('login');
  };

  if (!sessionChecked) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  if (!currentUser && currentView !== 'signup' && currentView !== 'forgot-password') {
    return (
      <Login
        onNavigate={setCurrentView}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        onAuthenticated={onAuthenticated}
        notice={authNotice}
      />
    );
  }

  if (currentView === 'signup') {
    return (
      <SignUp
        onNavigate={setCurrentView}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  if (currentView === 'forgot-password') {
    return <ForgotPassword onNavigate={setCurrentView} darkMode={darkMode} toggleDarkMode={toggleDarkMode} onPasswordReset={() => setAuthNotice('Password updated successfully. Please sign in.')} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-200 text-slate-900 dark:text-slate-50 font-sans selection:bg-indigo-200 dark:selection:bg-indigo-900">
      <Sidebar currentView={currentView} onNavigate={setCurrentView} onLogout={logout} user={currentUser!} />
      <div className="flex-1 flex flex-col h-full relative w-full max-w-full">
        <Header
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          user={currentUser}
          sortBy={sortBy}
          onSortChange={setSortBy}
          filterType={filterType}
          onFilterTypeChange={setFilterType}
          filterCategory={filterCategory}
          onFilterCategoryChange={setFilterCategory}
          categories={categories}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 pb-24 md:pb-8 relative">
          {currentView === 'dashboard' && (
            <Dashboard
              onAddTransaction={() => setIsAddModalOpen(true)}
              transactions={visibleTransactions}
              currency={currency}
              onEdit={(transaction) => {
                setEditingTransaction(transaction);
                setIsAddModalOpen(true);
              }}
              onDelete={handleDeleteTransaction}
            />
          )}
          {currentView === 'analytics' && <Analytics transactions={visibleTransactions} currency={currency} />}
          {currentView === 'wallet' && (
            <Wallet
              onAddTransaction={() => setIsAddModalOpen(true)}
              transactions={visibleTransactions}
              walletCards={walletCards}
              currency={currency}
              onEdit={(transaction) => {
                setEditingTransaction(transaction);
                setIsAddModalOpen(true);
              }}
              onDelete={handleDeleteTransaction}
              onWalletCardsChange={setWalletCards}
              userId={currentUser!.id}
            />
          )}
          {currentView === 'settings' && (
            <Settings
              toggleDarkMode={toggleDarkMode}
              darkMode={darkMode}
              onSignOut={logout}
              user={currentUser!}
              onUserChange={setCurrentUser}
            />
          )}
        </main>
        <BottomNav currentView={currentView} onNavigate={setCurrentView} />
      </div>
      <AddTransactionModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTransaction(null);
        }}
        onAdd={handleAddTransaction}
        onUpdate={handleUpdateTransaction}
        transaction={editingTransaction}
        categories={categories}
      />
    </div>
  );
}
