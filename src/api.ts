import type { NewTransaction, Transaction, TransactionResponse, User, WalletCard } from './types';

const apiBaseUrl = import.meta.env.VITE_API_URL || '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message || `Request failed with status ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function fromApi(transaction: TransactionResponse): Transaction {
  return {
    ...transaction,
    id: String(transaction.id),
    amount: transaction.type === 'expense' ? -Number(transaction.amount) : Number(transaction.amount),
  };
}

export async function getTransactions(userId: number): Promise<Transaction[]> {
  return (await request<TransactionResponse[]>(`/transactions?user_id=${userId}`)).map(fromApi);
}

export async function createTransaction(transaction: NewTransaction, userId: number): Promise<Transaction> {
  return fromApi(
    await request<TransactionResponse>('/transactions', {
      method: 'POST',
      body: JSON.stringify({ ...transaction, user_id: userId }),
    })
  );
}

export async function updateTransaction(
  id: string,
  transaction: NewTransaction,
  userId: number
): Promise<Transaction> {
  return fromApi(
    await request<TransactionResponse>(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...transaction, user_id: userId }),
    })
  );
}

export async function deleteTransaction(id: string, userId: number): Promise<void> {
  await request<void>(`/transactions/${id}?user_id=${userId}`, { method: 'DELETE' });
}

export async function getCategories(): Promise<string[]> {
  return request<string[]>('/categories');
}

export async function getWalletCards(userId: number): Promise<WalletCard[]> {
  return request<WalletCard[]>(`/wallet-cards?user_id=${userId}`);
}

export async function createWalletCard(
  userId: number,
  data: Pick<WalletCard, 'name' | 'card_type' | 'last_four' | 'color'>
): Promise<WalletCard> {
  return request<WalletCard>('/wallet-cards', {
    method: 'POST',
    body: JSON.stringify({ ...data, user_id: userId }),
  });
}

export async function updateWalletCard(
  id: number,
  userId: number,
  data: Pick<WalletCard, 'name' | 'card_type' | 'last_four' | 'color'>
): Promise<WalletCard> {
  return request<WalletCard>(`/wallet-cards/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...data, user_id: userId }),
  });
}

export async function deleteWalletCard(id: number, userId: number): Promise<void> {
  await request<void>(`/wallet-cards/${id}?user_id=${userId}`, { method: 'DELETE' });
}

export const signUp = (name: string, email: string, password: string) =>
  request<User>('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) });

export const login = (email: string, password: string) =>
  request<User>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
export const forgotPassword = (email: string) => request<{ success: boolean; message: string; otp: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
export const verifyOtp = (email: string, otp: string) => request<{ success: boolean; message: string }>('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) });
export const resetPassword = (email: string, otp: string, password: string) => request<{ success: boolean; message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, password }) });

export const getUser = (id: number) => request<User>(`/users/${id}`);

export const updateUser = (id: number, data: Omit<User, 'id'>) =>
  request<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export async function uploadAvatar(id: number, file: File): Promise<User> {
  const form = new FormData(); form.append('avatar', file);
  const response = await fetch(`${apiBaseUrl}/users/${id}/avatar`, { method: 'POST', body: form });
  if (!response.ok) { const body = await response.json().catch(() => null) as { message?: string } | null; throw new Error(body?.message || 'Unable to upload image'); }
  const body = await response.json() as User | { user: User };
  return 'user' in body ? body.user : body;
}
