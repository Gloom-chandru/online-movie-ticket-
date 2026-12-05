import { User } from '@/types';

export interface MockCredentialAccount extends User {
  password: string;
  label: string;
}

export const MOCK_ACCOUNTS: MockCredentialAccount[] = [
  {
    id: 'user-demo-1',
    name: 'Timur Rakhimov',
    email: 'timur@novastreams.uz',
    phone: '+998 90 123 45 67',
    role: 'USER',
    cityId: 'bukhara',
    createdAt: '2026-08-12T10:00:00Z',
    password: 'Password@123',
    label: 'Bukhara Moviegoer',
  },
  {
    id: 'admin-demo-1',
    name: 'Madina Karimova',
    email: 'admin@novastreams.uz',
    phone: '+998 90 999 00 11',
    role: 'ADMIN',
    cityId: 'bukhara',
    createdAt: '2026-01-05T08:00:00Z',
    password: 'Password@123',
    label: 'Bukhara Network Admin',
  },
];
