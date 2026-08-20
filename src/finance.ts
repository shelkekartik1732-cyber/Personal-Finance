import type { FilterType, SortOption, Transaction } from './types';

export const formatCurrency = (amount: number, currency = 'INR') =>
  amount.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  });

export const transactionDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`);

export function totals(transactions: Transaction[]) {
  return transactions.reduce((result, transaction) => {
    if (transaction.type === 'income') result.income += transaction.amount;
    else result.expense += Math.abs(transaction.amount);
    return result;
  }, { income: 0, expense: 0 });
}

export function currentMonthTransactions(transactions: Transaction[]) {
  const now = new Date();
  return transactions.filter((transaction) => {
    const date = transactionDate(transaction.date);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  });
}

export function cashFlowByMonth(transactions: Transaction[]) {
  const grouped = new Map<string, { name: string; income: number; expense: number }>();
  transactions.forEach((transaction) => {
    const date = transactionDate(transaction.date);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const entry = grouped.get(key) || { name: date.toLocaleString('en-US', { month: 'short', year: '2-digit' }), income: 0, expense: 0 };
    if (transaction.type === 'income') entry.income += transaction.amount;
    else entry.expense += Math.abs(transaction.amount);
    grouped.set(key, entry);
  });
  return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
}

export function filterAndSortTransactions(
  transactions: Transaction[],
  searchQuery: string,
  filterType: FilterType,
  filterCategory: string,
  sortBy: SortOption
) {
  const query = searchQuery.trim().toLowerCase();
  let result = transactions.filter((transaction) => {
    const matchesSearch =
      !query ||
      `${transaction.title} ${transaction.category} ${transaction.type} ${transaction.date}`.toLowerCase().includes(query);
    const matchesType = filterType === 'all' || transaction.type === filterType;
    const matchesCategory = filterCategory === 'all' || transaction.category === filterCategory;
    return matchesSearch && matchesType && matchesCategory;
  });

  result = [...result].sort((a, b) => {
    if (sortBy === 'date-desc') return b.date.localeCompare(a.date) || Number(b.id) - Number(a.id);
    if (sortBy === 'date-asc') return a.date.localeCompare(b.date) || Number(a.id) - Number(b.id);
    if (sortBy === 'amount-desc') return Math.abs(b.amount) - Math.abs(a.amount);
    return Math.abs(a.amount) - Math.abs(b.amount);
  });

  return result;
}
