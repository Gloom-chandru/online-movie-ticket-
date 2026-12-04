import { Coupon, OfferItem } from '@/types';

export const MOCK_COUPONS: Coupon[] = [
  {
    code: 'CINE100',
    description: 'Flat ₹100 off on bookings above ₹450',
    discountType: 'flat',
    value: 100,
    minOrder: 450,
    active: true,
  },
  {
    code: 'BESTVIEW20',
    description: '20% off up to ₹180 on Smart Seat bookings',
    discountType: 'percent',
    value: 20,
    maxDiscount: 180,
    minOrder: 300,
    active: true,
  },
  {
    code: 'FIRSTBOOK',
    description: 'Flat ₹150 off on your first CineBook ticket',
    discountType: 'flat',
    value: 150,
    minOrder: 400,
    active: true,
  },
  {
    code: 'IMAX25',
    description: '25% off up to ₹250 on IMAX & Dolby Atmos shows',
    discountType: 'percent',
    value: 25,
    maxDiscount: 250,
    minOrder: 600,
    active: true,
  },
];

export const MOCK_OFFERS: OfferItem[] = [
  {
    id: 'offer-1',
    title: 'Smart Seat Premiere Privilege',
    subtitle: 'Enjoy 20% off up to ₹180 when you reserve seats curated by Smart Seat Finder.',
    code: 'BESTVIEW20',
    badge: '20% OFF',
    validUntil: '31 Dec 2026',
    accentHex: '#D6B46A',
  },
  {
    id: 'offer-2',
    title: 'IMAX & Dolby Atmos Gala',
    subtitle: 'Save 25% up to ₹250 on large-format weekend evening screenings.',
    code: 'IMAX25',
    badge: 'PRIVILEGE',
    validUntil: '31 Dec 2026',
    accentHex: '#E8D5A3',
  },
  {
    id: 'offer-3',
    title: 'First Experience Welcome',
    subtitle: 'Instant ₹150 privilege credit on bookings above ₹400 for new CineBook members.',
    code: 'FIRSTBOOK',
    badge: 'FLAT ₹150',
    validUntil: '31 Dec 2026',
    accentHex: '#79A88A',
  },
  {
    id: 'offer-4',
    title: 'Soirée Cinema Pass',
    subtitle: 'Flat ₹100 savings on bookings of two or more tickets above ₹450.',
    code: 'CINE100',
    badge: 'FLAT ₹100',
    validUntil: '31 Dec 2026',
    accentHex: '#D6B46A',
  },
];
