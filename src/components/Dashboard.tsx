import { ArrowDownRight, ArrowUpRight, IndianRupee, CreditCard, Plus, Pencil, Trash2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { ReactNode } from 'react';
import { cashFlowByMonth, currentMonthTransactions, formatCurrency, totals } from '../finance';
import type { Transaction } from '../types';

export function Dashboard({
  onAddTransaction,
  transactions,
  currency,
  onEdit,
  onDelete,
}: {
  onAddTransaction: () => void;
  transactions: Transaction[];
  currency: string;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const allTotals = totals(transactions);
  const monthTotals = totals(currentMonthTransactions(transactions));
  const cashFlow = cashFlowByMonth(transactions);
  const balance = allTotals.income - allTotals.expense;
  const savings = balance;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">Dashboard Overview</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Track your finances and view your latest cash flow.</p>
        </div>
        <button
          onClick={onAddTransaction}
          className="flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Transaction
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard title="Total Balance" amount={formatCurrency(balance, currency)} icon={<IndianRupee className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />} />
        <StatCard title="Monthly Income" amount={formatCurrency(monthTotals.income, currency)} icon={<ArrowUpRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />} />
        <StatCard title="Monthly Expense" amount={formatCurrency(monthTotals.expense, currency)} icon={<ArrowDownRight className="w-6 h-6 text-rose-600 dark:text-rose-400" />} />
        <StatCard title="Total Savings" amount={formatCurrency(savings, currency)} icon={<CreditCard className="w-6 h-6 text-blue-600 dark:text-blue-400" />} />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Cash Flow Analytics</h3>
          <div className="h-[280px] md:h-[320px] w-full">
            {cashFlow.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashFlow} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => formatCurrency(value, currency)} />
                  <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                  <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={3} fill="url(#colorIncome)" />
                  <Area type="monotone" dataKey="expense" name="Expense" stroke="#f43f5e" strokeWidth={3} fill="url(#colorExpense)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No cash flow data yet." />
            )}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Recent Activity</h3>
          <div className="flex-1 space-y-5 overflow-y-auto pr-2">
            {transactions.slice(0, 8).map((transaction) => (
              <div key={transaction.id}>
                <TransactionRow
                  transaction={transaction}
                  currency={currency}
                  onEdit={() => onEdit(transaction)}
                  onDelete={() => onDelete(transaction.id)}
                />
              </div>
            ))}
            {!transactions.length && <EmptyState message="No recent activity." />}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, amount, icon }: { title: string; amount: string; icon: ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl w-fit">{icon}</div>
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-4">{title}</p>
      <h4 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{amount}</h4>
    </div>
  );
}

function TransactionRow({
  transaction,
  currency,
  onEdit,
  onDelete,
}: {
  transaction: Transaction;
  currency: string;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}) {
  const income = transaction.type === 'income';
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm truncate">{transaction.title}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {transaction.category} • {transaction.date}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className={income ? 'font-semibold text-sm text-emerald-600' : 'font-semibold text-sm text-rose-600'}>
          {income ? '+' : '-'}
          {formatCurrency(Math.abs(transaction.amount), currency)}
        </span>
        <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" aria-label="Edit transaction">
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            if (window.confirm('Delete this transaction?')) onDelete();
          }}
          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-500"
          aria-label="Delete transaction"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 text-center">{message}</div>;
}
