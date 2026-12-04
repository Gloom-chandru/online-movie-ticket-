import { INITIAL_MOCK_BOOKINGS } from '@/data/mockBookings';
import { MOCK_COUPONS } from '@/data/mockCoupons';
import { cinemaService } from '@/services/cinemaService';
import { readStorage, writeStorage } from '@/services/storage';
import { BookedSeatSummary, Booking, Coupon, PaymentMethod } from '@/types';

/**
 * Booking & Coupon Service Layer (Mock implementation)
 * ----------------------------------------------------
 * Replace with transactional PostgreSQL + Prisma booking endpoints.
 */

const STORAGE_BOOKINGS_KEY = 'cinebook_bookings_v2';
const STORAGE_COUPONS_KEY = 'cinebook_coupons_v1';

function getInitializedBookings(): Booking[] {
  const cached = readStorage<Booking[] | null>(STORAGE_BOOKINGS_KEY, null);
  if (cached) return cached;
  writeStorage(STORAGE_BOOKINGS_KEY, INITIAL_MOCK_BOOKINGS);
  return INITIAL_MOCK_BOOKINGS;
}

function getInitializedCoupons(): Coupon[] {
  const cached = readStorage<Coupon[] | null>(STORAGE_COUPONS_KEY, null);
  if (cached) return cached;
  writeStorage(STORAGE_COUPONS_KEY, MOCK_COUPONS);
  return MOCK_COUPONS;
}

export const bookingService = {
  getAllBookings(): Booking[] {
    return getInitializedBookings();
  },

  getBookingsByUser(userId: string): Booking[] {
    return getInitializedBookings().filter((b) => b.userId === userId);
  },

  getBookingsByTheatre(theatreId: string): Booking[] {
    return getInitializedBookings().filter((b) => b.theatreId === theatreId);
  },

  getBookingById(id: string): Booking | undefined {
    return getInitializedBookings().find((b) => b.id === id || b.bookingRef === id);
  },

  getCoupons(): Coupon[] {
    return getInitializedCoupons();
  },

  saveCoupon(coupon: Coupon): Coupon[] {
    const list = getInitializedCoupons();
    const idx = list.findIndex((c) => c.code === coupon.code);
    const updated = idx >= 0 ? list.map((c, i) => (i === idx ? coupon : c)) : [coupon, ...list];
    writeStorage(STORAGE_COUPONS_KEY, updated);
    return updated;
  },

  validateCoupon(
    code: string,
    subtotal: number
  ): { valid: true; discount: number; coupon: Coupon } | { valid: false; error: string } {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { valid: false, error: 'Please enter a coupon code.' };
    }
    const coupon = getInitializedCoupons().find(
      (c) => c.code.toUpperCase() === normalized && c.active
    );
    if (!coupon) {
      return { valid: false, error: 'Invalid or expired coupon code.' };
    }
    if (subtotal < coupon.minOrder) {
      return {
        valid: false,
        error: `Minimum ticket subtotal of ₹${coupon.minOrder} required for ${coupon.code}.`,
      };
    }

    let discount =
      coupon.discountType === 'flat'
        ? coupon.value
        : Math.round((subtotal * coupon.value) / 100);

    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }

    return { valid: true, discount, coupon };
  },

  createBooking(input: {
    userId: string;
    showtimeId: string;
    movieId: string;
    movieTitle: string;
    moviePoster: string | null;
    theatreId: string;
    theatreName: string;
    screenName: string;
    cityName: string;
    date: string;
    time: string;
    format: string;
    seats: BookedSeatSummary[];
    subtotal: number;
    convenienceFee: number;
    taxes: number;
    discount: number;
    couponCode?: string;
    totalAmount: number;
    paymentMethod: PaymentMethod;
  }): Booking {
    const refRandom = Math.floor(1000 + Math.random() * 9000);
    const formatSlug = input.format.split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    const bookingRef = `CB-${refRandom}-${formatSlug}`;
    const id = `bk-${Date.now()}`;

    const qrPayload = JSON.stringify({
      ref: bookingRef,
      movie: input.movieTitle,
      theatre: input.theatreName,
      screen: input.screenName,
      date: input.date,
      time: input.time,
      seats: input.seats.map((s) => s.id),
      verifiedBy: 'CineBook-QR-v1',
    });

    const newBooking: Booking = {
      id,
      bookingRef,
      ...input,
      paymentStatus: 'PAID',
      bookingStatus: 'UPCOMING',
      createdAt: new Date().toISOString(),
      qrPayload,
    };

    const existing = getInitializedBookings();
    writeStorage(STORAGE_BOOKINGS_KEY, [newBooking, ...existing]);
    cinemaService.markSeatsOccupied(
      input.showtimeId,
      input.seats.map((s) => s.id)
    );

    return newBooking;
  },

  cancelBooking(bookingId: string): Booking[] {
    const existing = getInitializedBookings();
    const target = existing.find((b) => b.id === bookingId);
    const updated = existing.map((b) => {
      if (b.id !== bookingId) return b;
      return {
        ...b,
        bookingStatus: 'CANCELLED' as const,
        paymentStatus: 'REFUNDED' as const,
      };
    });
    writeStorage(STORAGE_BOOKINGS_KEY, updated);
    if (target) {
      cinemaService.releaseSeats(
        target.showtimeId,
        target.seats.map((s) => s.id)
      );
    }
    return updated;
  },
};
