import { User } from '@/types';

export interface MockCredentialAccount extends User {
  password: string;
  label: string;
}

export const MOCK_ACCOUNTS: MockCredentialAccount[] = [
  {
    id: 'user-demo-1',
    name: 'Aarav Sundar',
    email: 'aarav@cinebook.demo',
    phone: '+91 98400 11223',
    role: 'USER',
    cityId: 'chennai',
    createdAt: '2026-08-12T10:00:00Z',
    password: 'Password@123',
    label: 'Standard Moviegoer',
  },
  {
    id: 'admin-demo-1',
    name: 'Priya Narayanan',
    email: 'admin@cinebook.demo',
    phone: '+91 98400 99001',
    role: 'ADMIN',
    cityId: 'chennai',
    createdAt: '2026-01-05T08:00:00Z',
    password: 'Password@123',
    label: 'Platform Admin',
  },
  {
    id: 'partner-chennai-1',
    name: 'PVR Luxe Partner Desk',
    email: 'partner@cinebook.demo',
    phone: '+91 98400 77889',
    role: 'THEATRE_PARTNER',
    cityId: 'chennai',
    partnerTheatreId: 'pvr-luxe-chennai',
    createdAt: '2026-02-18T09:30:00Z',
    password: 'Password@123',
    label: 'Theatre Partner (PVR Luxe)',
  },
];
