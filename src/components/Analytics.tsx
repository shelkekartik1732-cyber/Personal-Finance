import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { formatCurrency, totals, transactionDate } from '../finance';
import type { Transaction } from '../types';
import { EmptyState } from './Dashboard';

const colors = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#0ea5e9'];

export function Analytics({ transactions, currency }: { transactions: Transaction[]; currency: string }) {
  const expenses = transactions.filter((transaction) => transaction.type === 'expense');
  const categories = [...expenses.reduce((map, transaction) => map.set(transaction.category, (map.get(transaction.category) || 0) + Math.abs(transaction.amount)), new Map<string, number>())].map(
    ([name, value], index) => ({ name, value, color: colors[index % colors.length] })
  );
  const weekly = [
    ...expenses
      .reduce((map, transaction) => {
        const date = transactionDate(transaction.date);
        const key = `${date.getFullYear()}-${date.getMonth()}-${Math.ceil(date.getDate() / 7)}`;
        const entry = map.get(key) || { name: `Week ${Math.ceil(date.getDate() / 7)}`, expense: 0 };
        entry.expense += Math.abs(transaction.amount);
        map.set(key, entry);
        return map;
      }, new Map<string, { name: string; expense: number }>())
      .values(),
  ];
  const expenseTotal = totals(transactions).expense;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">Analytics</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Insights based on your transaction history.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Expense by Category</h3>
          <div className="h-[300px] flex items-center justify-center relative">
            {categories.length ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categories} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={5} dataKey="value" stroke="none">
                      {categories.map((category) => (
                        <Cell key={category.name} fill={category.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-sm text-slate-500">Total Expense</span>
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(expenseTotal, currency)}</span>
                </div>
              </>
            ) : (
              <EmptyState message="No expense data yet." />
            )}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Expenses by Week</h3>
          <div className="h-[300px]">
            {weekly.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(value) => formatCurrency(value, currency)} />
                  <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                  <Bar dataKey="expense" name="Expense" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No expense data yet." />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
