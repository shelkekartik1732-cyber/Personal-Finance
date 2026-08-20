export interface Transaction {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  type: 'income' | 'expense';
}

export interface NewTransaction {
  title: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  transaction_date: string;
}

export interface TransactionResponse {
  id: number;
  title: string;
  category: string;
  amount: number | string;
  date: string;
  type: 'income' | 'expense';
}
export interface UserSettings {
  currency?: string;
  notifications?: boolean;
  darkMode?: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
  settings: UserSettings;
}

export interface WalletCard {
  id: number;
  user_id: number;
  name: string;
  card_type: 'debit' | 'credit' | 'cash';
  last_four: string;
  color: string;
  is_primary: boolean;
}

export type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';
export type FilterType = 'all' | 'income' | 'expense';
