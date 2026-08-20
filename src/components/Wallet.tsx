import { ArrowUpRight, IndianRupee, Pencil, Trash2, Plus } from 'lucide-react';
import { useState } from 'react';
import { createWalletCard, deleteWalletCard } from '../api';
import { currentMonthTransactions, formatCurrency, totals } from '../finance';
import type { Transaction, WalletCard } from '../types';
import { EmptyState } from './Dashboard';

const cardGradients: Record<string, string> = {
  indigo: 'from-indigo-500 to-purple-600',
  emerald: 'from-emerald-500 to-teal-600',
  rose: 'from-rose-500 to-pink-600',
  amber: 'from-amber-500 to-orange-600',
};

export function Wallet({
  onAddTransaction,
  transactions,
  walletCards,
  currency,
  onEdit,
  onDelete,
  onWalletCardsChange,
  userId,
}: {
  onAddTransaction: () => void;
  transactions: Transaction[];
  walletCards: WalletCard[];
  currency: string;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
  onWalletCardsChange: (cards: WalletCard[]) => void;
  userId: number;
}) {
  const all = totals(transactions);
  const month = totals(currentMonthTransactions(transactions));
  const balance = all.income - all.expense;
  const primaryCard = walletCards.find((card) => card.is_primary) || walletCards[0];
  const [showAddCard, setShowAddCard] = useState(false);
  const [newCardName, setNewCardName] = useState('');
  const [newCardType, setNewCardType] = useState<WalletCard['card_type']>('debit');
  const [newCardLastFour, setNewCardLastFour] = useState('');
  const [cardError, setCardError] = useState('');

  const handleAddCard = async () => {
    setCardError('');
    try {
      const created = await createWalletCard(userId, {
        name: newCardName.trim(),
        card_type: newCardType,
        last_four: newCardLastFour,
        color: 'emerald',
      });
      onWalletCardsChange([...walletCards, created]);
      setNewCardName('');
      setNewCardLastFour('');
      setShowAddCard(false);
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Unable to add card');
    }
  };

  const handleDeleteCard = async (card: WalletCard) => {
    if (card.is_primary) return;
    if (!window.confirm(`Delete ${card.name}?`)) return;
    await deleteWalletCard(card.id, userId);
    onWalletCardsChange(walletCards.filter((item) => item.id !== card.id));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">My Wallet</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Your balance is calculated from transaction history.</p>
        </div>
        <button
          onClick={onAddTransaction}
          className="flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
        >
          <ArrowUpRight className="w-4 h-4" />
          Add Transaction
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          className={`lg:col-span-2 rounded-3xl p-6 shadow-lg bg-gradient-to-br ${
            cardGradients[primaryCard?.color || 'indigo'] || cardGradients.indigo
          } text-white h-56 flex flex-col justify-between`}
        >
          <div className="flex items-start justify-between gap-4">
            <span className="font-semibold tracking-wider text-sm text-indigo-100">{primaryCard?.name || 'Primary Wallet'}</span>
            {primaryCard?.last_four && <span className="text-sm text-indigo-100">**** {primaryCard.last_four}</span>}
          </div>
          <div>
            <h3 className="text-3xl font-bold tracking-tight mb-2">{formatCurrency(balance, currency)}</h3>
            <p className="text-sm text-indigo-100">Available balance from all transactions</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">This Month</h3>
          <div className="mt-5 space-y-4">
            <div>
              <p className="text-sm text-slate-500">Income</p>
              <p className="font-bold text-emerald-600">{formatCurrency(month.income, currency)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Spent</p>
              <p className="font-bold text-rose-600">{formatCurrency(month.expense, currency)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-6 gap-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Wallet Cards</h3>
          <button
            onClick={() => setShowAddCard((value) => !value)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400"
          >
            <Plus className="w-4 h-4" />
            Add Card
          </button>
        </div>
        {showAddCard && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
            <input
              value={newCardName}
              onChange={(event) => setNewCardName(event.target.value)}
              placeholder="Card name"
              className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm outline-none dark:text-slate-200"
            />
            <select
              value={newCardType}
              onChange={(event) => setNewCardType(event.target.value as WalletCard['card_type'])}
              className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm outline-none dark:text-slate-200"
            >
              <option value="debit">Debit</option>
              <option value="credit">Credit</option>
              <option value="cash">Cash</option>
            </select>
            <input
              value={newCardLastFour}
              onChange={(event) => setNewCardLastFour(event.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Last 4 digits"
              className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm outline-none dark:text-slate-200"
            />
            <button onClick={handleAddCard} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold">
              Save Card
            </button>
          </div>
        )}
        {cardError && <p className="text-sm text-rose-600 mb-4">{cardError}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {walletCards.map((card) => (
            <div
              key={card.id}
              className={`rounded-2xl p-5 text-white bg-gradient-to-br ${cardGradients[card.color] || cardGradients.indigo}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{card.name}</p>
                  <p className="text-sm text-white/80 capitalize mt-1">{card.card_type}</p>
                </div>
                {!card.is_primary && (
                  <button onClick={() => handleDeleteCard(card)} className="text-white/80 hover:text-white text-sm">
                    Remove
                  </button>
                )}
              </div>
              <p className="mt-8 text-lg font-bold">{card.last_four ? `**** ${card.last_four}` : 'No card number saved'}</p>
              {card.is_primary && <p className="text-sm text-white/80 mt-2">Primary • {formatCurrency(balance, currency)}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Transaction History</h3>
        <div className="space-y-4">
          {transactions.map((transaction) => (
            <div key={transaction.id} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={
                    transaction.type === 'income'
                      ? 'p-3 rounded-xl bg-emerald-50 text-emerald-600'
                      : 'p-3 rounded-xl bg-rose-50 text-rose-600'
                  }
                >
                  {transaction.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : <IndianRupee className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{transaction.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {transaction.category} • {transaction.date}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <p className={transaction.type === 'income' ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>
                  {transaction.type === 'income' ? '+' : '-'}
                  {formatCurrency(Math.abs(transaction.amount), currency)}
                </p>
                <button onClick={() => onEdit(transaction)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (window.confirm('Delete this transaction?')) onDelete(transaction.id);
                  }}
                  className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {!transactions.length && <EmptyState message="No transactions to show." />}
        </div>
      </div>
    </div>
  );
}
