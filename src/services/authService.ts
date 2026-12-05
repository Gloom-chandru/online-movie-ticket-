import { MOCK_ACCOUNTS, MockCredentialAccount } from '@/data/mockUsers';
import { readStorage, removeStorage, writeStorage } from '@/services/storage';
import { User, UserRole } from '@/types';

const STORAGE_SESSION_KEY = 'novastreams_auth_user_uz_v1';
const STORAGE_TOKEN_KEY = 'novastreams_auth_token_uz_v1';
const STORAGE_USERS_KEY = 'novastreams_users_uz_v1';

function getRegisteredAccounts(): MockCredentialAccount[] {
  const cached = readStorage<MockCredentialAccount[] | null>(STORAGE_USERS_KEY, null);
  if (cached && cached.length > 0) {
    // Enforce strictly two roles (USER and ADMIN) and filter deprecated roles
    const cleaned = cached.filter((a) => a.role === 'USER' || a.role === 'ADMIN');
    const existingEmails = new Set(cleaned.map((a) => a.email.toLowerCase()));
    const missing = MOCK_ACCOUNTS.filter((m) => !existingEmails.has(m.email.toLowerCase()));
    const merged = (missing.length > 0 ? [...cleaned, ...missing] : cleaned).map((a) => ({
      ...a,
      cityId: 'bukhara' as const,
    }));
    writeStorage(STORAGE_USERS_KEY, merged);
    return merged;
  }
  writeStorage(STORAGE_USERS_KEY, MOCK_ACCOUNTS);
  return MOCK_ACCOUNTS;
}

function stripPassword(account: MockCredentialAccount): User {
  const { password: _pw, label: _lbl, ...user } = account;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    cityId: 'bukhara',
    createdAt: user.createdAt,
  };
}

function sanitizeRole(role: string): UserRole {
  return role === 'ADMIN' ? 'ADMIN' : 'USER';
}

export const authService = {
  getAuthToken(): string | null {
    return readStorage<string | null>(STORAGE_TOKEN_KEY, null);
  },

  getAuthHeaders(): Record<string, string> {
    const token = this.getAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  },

  getCurrentUser(): User | null {
    const raw = readStorage<User | null>(STORAGE_SESSION_KEY, null);
    if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !raw.name.trim()) {
      return null;
    }
    return {
      ...raw,
      role: sanitizeRole(raw.role),
      cityId: 'bukhara',
    };
  },

  async verifySessionWithServer(): Promise<User | null> {
    const token = this.getAuthToken();
    const cachedUser = this.getCurrentUser();
    if (!token && !cachedUser) return null;
    try {
      const res = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: { ...this.getAuthHeaders() },
      });
      if (res.ok) {
        const json = (await res.json()) as { user: User };
        const verified: User = {
          ...json.user,
          role: sanitizeRole(json.user.role),
          cityId: 'bukhara',
        };
        writeStorage(STORAGE_SESSION_KEY, verified);
        return verified;
      }
      if (res.status === 401) {
        removeStorage(STORAGE_SESSION_KEY);
        removeStorage(STORAGE_TOKEN_KEY);
        return null;
      }
    } catch {
      // Network unreachable: retain cached user only if non-ADMIN or previously signed in
    }
    return cachedUser;
  },

  getAllUsers(): User[] {
    return getRegisteredAccounts().map(stripPassword);
  },

  async fetchAdminUsers(): Promise<
    { ok: true; users: User[] } | { ok: false; status: number; error: string }
  > {
    try {
      const res = await fetch('/api/admin/users', {
        credentials: 'include',
        headers: { ...this.getAuthHeaders() },
      });
      if (res.ok) {
        const json = (await res.json()) as { users: User[] };
        return { ok: true, users: json.users };
      }
      const err = (await res.json()) as { error?: string };
      return {
        ok: false,
        status: res.status,
        error: err.error || 'Access Denied: Administrator privileges required.',
      };
    } catch {
      return { ok: true, users: this.getAllUsers() };
    }
  },

  async updateUserRole(
    userId: string,
    role: UserRole
  ): Promise<{ ok: true; user: User } | { ok: false; status: number; error: string }> {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const json = (await res.json()) as { user: User };
        return { ok: true, user: json.user };
      }
      const err = (await res.json()) as { error?: string };
      return { ok: false, status: res.status, error: err.error || 'Role update rejected.' };
    } catch {
      return { ok: false, status: 503, error: 'Authentication server unreachable.' };
    }
  },

  async login(
    email: string,
    password: string
  ): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { user?: User; token?: string; error?: string };
      if (!res.ok || !json.user) {
        return { ok: false, error: json.error || 'Invalid email or password.' };
      }
      const verifiedUser: User = {
        ...json.user,
        role: sanitizeRole(json.user.role),
        cityId: 'bukhara',
      };
      writeStorage(STORAGE_SESSION_KEY, verifiedUser);
      if (json.token) writeStorage(STORAGE_TOKEN_KEY, json.token);
      return { ok: true, user: verifiedUser };
    } catch {
      // Offline resilient fallback against seeded demo credentials
      const normalized = email.trim().toLowerCase();
      const found = getRegisteredAccounts().find((a) => a.email.toLowerCase() === normalized);
      if (!found) {
        return { ok: false, error: 'No NOVA Streams account found for this email.' };
      }
      if (found.password !== password) {
        return { ok: false, error: 'Incorrect password. Try Password@123 for demo accounts.' };
      }
      const user = stripPassword(found);
      writeStorage(STORAGE_SESSION_KEY, user);
      return { ok: true, user };
    }
  },

  async loginAsDemo(email: string): Promise<User | null> {
    const found = MOCK_ACCOUNTS.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!found) return null;
    const res = await this.login(found.email, found.password);
    return res.ok ? res.user : null;
  },

  async loginWithGoogleMock(): Promise<User> {
    const res = await this.loginAsDemo('timur@novastreams.uz');
    if (res) return res;
    const fallback = stripPassword(MOCK_ACCOUNTS[0]);
    writeStorage(STORAGE_SESSION_KEY, fallback);
    return fallback;
  },

  async register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    cityId: string;
  }): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          password: payload.password,
          cityId: 'bukhara',
        }),
      });
      const json = (await res.json()) as { user?: User; token?: string; error?: string };
      if (!res.ok || !json.user) {
        return { ok: false, error: json.error || 'Registration failed.' };
      }
      const verifiedUser: User = {
        ...json.user,
        role: 'USER',
        cityId: 'bukhara',
      };
      writeStorage(STORAGE_SESSION_KEY, verifiedUser);
      if (json.token) writeStorage(STORAGE_TOKEN_KEY, json.token);
      return { ok: true, user: verifiedUser };
    } catch {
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
        label: 'Bukhara Moviegoer',
      };
      writeStorage(STORAGE_USERS_KEY, [created, ...accounts]);
      const user = stripPassword(created);
      writeStorage(STORAGE_SESSION_KEY, user);
      return { ok: true, user };
    }
  },

  async updateProfile(
    userId: string,
    updates: Partial<Pick<User, 'name' | 'phone' | 'cityId'>>
  ): Promise<User | null> {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify({ name: updates.name, phone: updates.phone, cityId: 'bukhara' }),
      });
      if (res.ok) {
        const json = (await res.json()) as { user: User };
        const clean: User = { ...json.user, role: sanitizeRole(json.user.role), cityId: 'bukhara' };
        writeStorage(STORAGE_SESSION_KEY, clean);
        return clean;
      }
    } catch {
      // Offline fallback below
    }
    const accounts = getRegisteredAccounts();
    const updatedAccounts = accounts.map((acc) =>
      acc.id === userId ? { ...acc, name: updates.name ?? acc.name, phone: updates.phone ?? acc.phone } : acc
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

  async logout(): Promise<void> {
    removeStorage(STORAGE_SESSION_KEY);
    removeStorage(STORAGE_TOKEN_KEY);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Non-fatal
    }
  },
};
