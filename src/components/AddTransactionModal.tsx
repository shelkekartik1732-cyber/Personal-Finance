import { X, IndianRupee } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { NewTransaction, Transaction } from '../types';

export function AddTransactionModal({
  isOpen,
  onClose,
  onAdd,
  onUpdate,
  transaction,
  categories,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (tx: NewTransaction) => Promise<void>;
  onUpdate?: (tx: NewTransaction) => Promise<void>;
  transaction?: Transaction | null;
  categories: string[];
}) {
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = Boolean(transaction);

  useEffect(() => {
    if (!isOpen) return;
    if (transaction) {
      setType(transaction.type);
      setAmount(String(Math.abs(transaction.amount)));
      setTitle(transaction.title);
      setCategory(transaction.category);
      setDate(transaction.date);
    } else {
      setType('expense');
      setAmount('');
      setTitle('');
      setCategory('');
      setDate(new Date().toISOString().slice(0, 10));
    }
    setError('');
  }, [isOpen, transaction]);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || !title || !category || !date) return;

    setError('');
    setIsSubmitting(true);
    try {
      const payload: NewTransaction = {
        title,
        category,
        amount: parsedAmount,
        type,
        transaction_date: date,
      };
      if (isEditing && onUpdate) await onUpdate(payload);
      else await onAdd(payload);
      onClose();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to save transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
      <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{isEditing ? 'Edit Transaction' : 'Add Transaction'}</h2>
          <button onClick={onClose} type="button" className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form className="p-5 space-y-5" onSubmit={handleSubmit}>
          <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl">
            <label className="flex-1 cursor-pointer">
              <input type="radio" name="type" value="expense" checked={type === 'expense'} onChange={() => setType('expense')} className="peer sr-only" />
              <div className="text-center py-2 rounded-lg text-sm font-semibold text-slate-500 peer-checked:bg-white peer-checked:dark:bg-slate-700 peer-checked:text-rose-600 dark:peer-checked:text-rose-400 peer-checked:shadow-sm transition-all">
                Expense
              </div>
            </label>
            <label className="flex-1 cursor-pointer">
              <input type="radio" name="type" value="income" checked={type === 'income'} onChange={() => setType('income')} className="peer sr-only" />
              <div className="text-center py-2 rounded-lg text-sm font-semibold text-slate-500 peer-checked:bg-white peer-checked:dark:bg-slate-700 peer-checked:text-emerald-600 dark:peer-checked:text-emerald-400 peer-checked:shadow-sm transition-all">
                Income
              </div>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Amount</label>
            <div className="relative">
              <IndianRupee className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 text-lg font-semibold outline-none dark:text-slate-200 transition-all placeholder:text-slate-400"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Amazon Shopping"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 text-sm outline-none dark:text-slate-200 transition-all placeholder:text-slate-400"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 text-sm outline-none dark:text-slate-200 transition-all appearance-none"
                required
              >
                <option value="">Select...</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 text-sm outline-none dark:text-slate-200 transition-all"
                required
              />
            </div>
          </div>

          <div className="pt-2">
            {error && <p className="mb-3 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
            <button
              disabled={isSubmitting}
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 text-white py-3 rounded-xl text-sm font-semibold transition-all shadow-sm"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Transaction' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
