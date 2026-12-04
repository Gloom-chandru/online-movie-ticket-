import { MOCK_ACCOUNTS, MockCredentialAccount } from '@/data/mockUsers';
import { readStorage, removeStorage, writeStorage } from '@/services/storage';
import { User } from '@/types';

/**
 * Auth Service Layer (Mock implementation)
 * ---------------------------------------
 * Replace with JWT / Google OAuth endpoints in Node.js + Express backend.
 */

const STORAGE_SESSION_KEY = 'novastreams_auth_user_uz_v1';
const STORAGE_USERS_KEY = 'novastreams_users_uz_v1';

function getRegisteredAccounts(): MockCredentialAccount[] {
  const cached = readStorage<MockCredentialAccount[] | null>(STORAGE_USERS_KEY, null);
  if (cached && cached.length > 0) {
    // Preserve existing user accounts while ensuring Bukhara partner/admin demo accounts exist
    const existingEmails = new Set(cached.map((a) => a.email.toLowerCase()));
    const missing = MOCK_ACCOUNTS.filter((m) => !existingEmails.has(m.email.toLowerCase()));
    const merged = missing.length > 0 ? [...cached, ...missing] : cached;
    return merged.map((a) => ({ ...a, cityId: 'bukhara' }));
  }
  writeStorage(STORAGE_USERS_KEY, MOCK_ACCOUNTS);
  return MOCK_ACCOUNTS;
}

function stripPassword(account: MockCredentialAccount): User {
  const { password: _pw, label: _lbl, ...user } = account;
  return user;
}

export const authService = {
  getCurrentUser(): User | null {
    const raw = readStorage<User | null>(STORAGE_SESSION_KEY, null);
    if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !raw.name.trim()) {
      return null;
    }
    return { ...raw, cityId: 'bukhara' };
  },

  getAllUsers(): User[] {
    return getRegisteredAccounts().map(stripPassword);
  },

  login(email: string, password: string): { ok: true; user: User } | { ok: false; error: string } {
    const normalized = email.trim().toLowerCase();
    const accounts = getRegisteredAccounts();
    const found = accounts.find((a) => a.email.toLowerCase() === normalized);
    if (!found) {
      return { ok: false, error: 'No NOVA Streams account found for this email.' };
    }
    if (found.password !== password) {
      return { ok: false, error: 'Incorrect password. Try Password@123 for demo accounts.' };
    }
    const user = stripPassword(found);
    writeStorage(STORAGE_SESSION_KEY, user);
    return { ok: true, user };
  },

  loginAsDemo(email: string): User | null {
    const accounts = getRegisteredAccounts();
    const found = accounts.find((a) => a.email === email);
    if (!found) return null;
    const user = stripPassword(found);
    writeStorage(STORAGE_SESSION_KEY, user);
    return user;
  },

  loginWithGoogleMock(): User {
    const accounts = getRegisteredAccounts();
    const base = accounts[0];
    const user = stripPassword(base);
    writeStorage(STORAGE_SESSION_KEY, user);
    return user;
  },

  register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    cityId: string;
  }): { ok: true; user: User } | { ok: false; error: string } {
    const accounts = getRegisteredAccounts();
    const exists = accounts.some(
      (a) => a.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const created: MockCredentialAccount = {
      id: `user-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      role: 'USER',
      cityId: 'bukhara',
      createdAt: new Date().toISOString(),
      password: payload.password,
      label: 'Moviegoer',
    };
    writeStorage(STORAGE_USERS_KEY, [created, ...accounts]);
    const user = stripPassword(created);
    writeStorage(STORAGE_SESSION_KEY, user);
    return { ok: true, user };
  },

  updateProfile(userId: string, updates: Partial<Pick<User, 'name' | 'phone' | 'cityId'>>): User | null {
    const accounts = getRegisteredAccounts();
    const updatedAccounts = accounts.map((acc) =>
      acc.id === userId ? { ...acc, ...updates } : acc
    );
    writeStorage(STORAGE_USERS_KEY, updatedAccounts);
    const updated = updatedAccounts.find((a) => a.id === userId);
    if (!updated) return null;
    const clean = stripPassword(updated);
    const current = this.getCurrentUser();
    if (current && current.id === userId) {
      writeStorage(STORAGE_SESSION_KEY, clean);
    }
    return clean;
  },

  logout(): void {
    removeStorage(STORAGE_SESSION_KEY);
  },
};
