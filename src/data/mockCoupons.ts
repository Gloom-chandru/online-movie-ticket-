import { Coupon, OfferItem } from '@/types';

export const MOCK_COUPONS: Coupon[] = [
  {
    code: 'BUKHARA15',
    description: '15,000 UZS off on bookings above 80,000 UZS',
    discountType: 'flat',
    value: 15000,
    minOrder: 80000,
    active: true,
  },
  {
    code: 'BESTVIEW20',
    description: '20% off up to 35,000 UZS on Smart Seat bookings',
    discountType: 'percent',
    value: 20,
    maxDiscount: 35000,
    minOrder: 50000,
    active: true,
  },
  {
    code: 'KINO4K',
    description: '25% off up to 45,000 UZS on Kino Theatre 4K Dolby 7.1 shows',
    discountType: 'percent',
    value: 25,
    maxDiscount: 45000,
    minOrder: 90000,
    active: true,
  },
  {
    code: 'ARK2K',
    description: 'Flat 20,000 UZS off on Ark Cinema bookings above 90,000 UZS',
    discountType: 'flat',
    value: 20000,
    minOrder: 90000,
    active: true,
  },
];

export const MOCK_OFFERS: OfferItem[] = [
  {
    id: 'offer-1',
    title: 'Smart Seat Bukhara Privilege',
    subtitle: 'Enjoy 20% off up to 35,000 UZS when you reserve seats curated by Smart Seat Finder.',
    code: 'BESTVIEW20',
    badge: '20% OFF',
    validUntil: '31 Dec 2026',
    accentHex: '#F84464',
  },
  {
    id: 'offer-2',
    title: 'Kino Theatre 4K Dolby 7.1 Gala',
    subtitle: 'Save 25% up to 45,000 UZS on evening 4K screenings at Kino Theatre.',
    code: 'KINO4K',
    badge: '4K PREMIUM',
    validUntil: '31 Dec 2026',
    accentHex: '#E11D48',
  },
  {
    id: 'offer-3',
    title: 'Ark Cinema Evening Pass',
    subtitle: 'Instant 20,000 UZS off on bookings above 90,000 UZS at Ark Cinema.',
    code: 'ARK2K',
    badge: '20,000 UZS OFF',
    validUntil: '31 Dec 2026',
    accentHex: '#16A34A',
  },
  {
    id: 'offer-4',
    title: 'Bukhara Welcome Credit',
    subtitle: 'Flat 15,000 UZS savings on tickets above 80,000 UZS.',
    code: 'BUKHARA15',
    badge: '15,000 UZS OFF',
    validUntil: '31 Dec 2026',
    accentHex: '#F84464',
  },
];
