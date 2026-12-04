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
  {
    id: 'partner-ark-1',
    name: 'Ark Cinema Desk',
    email: 'ark@novastreams.uz',
    phone: '+998 65 224 11 22',
    role: 'THEATRE_PARTNER',
    cityId: 'bukhara',
    partnerTheatreId: 'ark-cinema-bukhara',
    createdAt: '2026-02-18T09:30:00Z',
    password: 'Password@123',
    label: 'Partner (Ark Cinema)',
  },
  {
    id: 'partner-kino-1',
    name: 'Kino Theatre Desk',
    email: 'kino@novastreams.uz',
    phone: '+998 65 224 88 99',
    role: 'THEATRE_PARTNER',
    cityId: 'bukhara',
    partnerTheatreId: 'kino-theatre-bukhara',
    createdAt: '2026-02-18T09:30:00Z',
    password: 'Password@123',
    label: 'Partner (Kino Theatre)',
  },
];
