import { INITIAL_MOCK_BOOKINGS } from '@/data/mockBookings';
import { MOCK_COUPONS } from '@/data/mockCoupons';
import { cinemaService } from '@/services/cinemaService';
import { readStorage, writeStorage } from '@/services/storage';
import { Booking, BookedSeatSummary, Coupon, PaymentMethod, PaymentProviderId } from '@/types';

const STORAGE_BOOKINGS_KEY = 'cinebook_bookings_uz_v4';
const STORAGE_COUPONS_KEY = 'cinebook_coupons_uz_v4';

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
        error: `Minimum ticket subtotal of ${coupon.minOrder.toLocaleString()} UZS required for ${coupon.code}.`,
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

  /**
   * Double-booking-safe reservation:
   * 1. Verifies seats are not already occupied locally.
   * 2. Calls server POST /api/bookings (PostgreSQL transaction + BookingSeat unique constraint) when server is running.
   */
  async createPendingBooking(input: {
    userId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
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
    paymentProvider: PaymentProviderId;
    paymentMethod: PaymentMethod;
    lockId?: string;
  }): Promise<{ ok: true; booking: Booking } | { ok: false; error: string }> {
    const showCheck = cinemaService.getShowtimeById(input.showtimeId);
    if (showCheck) {
      const takenSet = new Set([
        ...showCheck.showtime.occupiedSeatIds,
        ...showCheck.showtime.lockedSeatIds,
        ...showCheck.showtime.unavailableSeatIds,
      ]);
      const conflictSeats = input.seats.filter((s) => takenSet.has(s.id)).map((s) => s.id);
      if (conflictSeats.length > 0) {
        return {
          ok: false,
          error: `Selected seat(s) already occupied: ${conflictSeats.join(', ')}. Please pick other seats.`,
        };
      }
    }

    const refRandom = Math.floor(1000 + Math.random() * 9000);
    const bookingRef = `NS-BUK-${refRandom}`;
    const id = `bk-${Date.now()}`;

    // Secure QR payload: booking reference & screening ref only (no customer PII or payment credentials)
    const qrPayload = JSON.stringify({
      ref: bookingRef,
      theatre: input.theatreName,
      screen: input.screenName,
      date: input.date,
      time: input.time,
      seats: input.seats.map((s) => s.id),
      currency: 'UZS',
    });

    const pendingBooking: Booking = {
      id,
      bookingRef,
      userId: input.userId,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      showtimeId: input.showtimeId,
      movieId: input.movieId,
      movieTitle: input.movieTitle,
      moviePoster: input.moviePoster,
      theatreId: input.theatreId,
      theatreName: input.theatreName,
      screenName: input.screenName,
      cityName: 'Bukhara, Uzbekistan',
      date: input.date,
      time: input.time,
      format: input.format,
      seats: input.seats,
      subtotal: input.subtotal,
      convenienceFee: input.convenienceFee,
      taxes: input.taxes,
      discount: input.discount,
      couponCode: input.couponCode,
      totalAmount: input.totalAmount,
      currency: 'UZS',
      paymentProvider: input.paymentProvider,
      paymentMethod: input.paymentMethod,
      lockId: input.lockId,
      paymentStatus: 'PENDING',
      bookingStatus: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString(),
      qrPayload,
    };

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingBooking),
      });
      if (res.status === 409) {
        const errJson = (await res.json()) as { error?: string };
        return {
          ok: false,
          error: errJson.error ?? 'One or more seats were just reserved by another guest.',
        };
      }
      if (res.ok) {
        const json = (await res.json()) as { booking?: Booking };
        if (json.booking) {
          pendingBooking.qrPayload = json.booking.qrPayload;
        }
      }
    } catch {
      // Backend server offline; continue with local persistence
    }

    const existing = getInitializedBookings();
    writeStorage(STORAGE_BOOKINGS_KEY, [pendingBooking, ...existing]);
    return { ok: true, booking: pendingBooking };
  },

  confirmBookingAfterVerification(
    bookingId: string,
    transactionId?: string | null,
    serverQrPayload?: string
  ): Booking | undefined {
    const existing = getInitializedBookings();
    let confirmed: Booking | undefined;
    const updated = existing.map((b) => {
      if (b.id !== bookingId) return b;
      confirmed = {
        ...b,
        paymentStatus: 'SUCCESS',
        bookingStatus: 'CONFIRMED',
        transactionId: transactionId ?? b.transactionId,
        qrPayload: serverQrPayload ?? b.qrPayload,
        emailDispatchedAt: new Date().toISOString(),
      };
      return confirmed;
    });
    writeStorage(STORAGE_BOOKINGS_KEY, updated);
    if (confirmed) {
      cinemaService.markSeatsOccupied(
        confirmed.showtimeId,
        confirmed.seats.map((s) => s.id)
      );
    }
    return confirmed;
  },

  markBookingPaymentFailed(bookingId: string): void {
    const existing = getInitializedBookings();
    const updated = existing.map((b) =>
      b.id === bookingId ? { ...b, paymentStatus: 'FAILED' as const } : b
    );
    writeStorage(STORAGE_BOOKINGS_KEY, updated);
  },

  expireBooking(bookingId: string): void {
    const existing = getInitializedBookings();
    const target = existing.find((b) => b.id === bookingId);
    const updated = existing.map((b) =>
      b.id === bookingId
        ? { ...b, bookingStatus: 'EXPIRED' as const, paymentStatus: 'EXPIRED' as const }
        : b
    );
    writeStorage(STORAGE_BOOKINGS_KEY, updated);
    if (target) {
      cinemaService.releaseSeats(
        target.showtimeId,
        target.seats.map((s) => s.id)
      );
    }
  },

  applyRefundStatus(
    bookingId: string,
    status: 'REFUND_PENDING' | 'REFUNDED',
    paymentStatus: 'PARTIALLY_REFUNDED' | 'REFUNDED'
  ): Booking[] {
    const existing = getInitializedBookings();
    const target = existing.find((b) => b.id === bookingId);
    const updated = existing.map((b) =>
      b.id === bookingId ? { ...b, bookingStatus: status, paymentStatus } : b
    );
    writeStorage(STORAGE_BOOKINGS_KEY, updated);
    if (target && status === 'REFUNDED') {
      cinemaService.releaseSeats(
        target.showtimeId,
        target.seats.map((s) => s.id)
      );
    }
    return updated;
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
    fetch(`/api/bookings/${encodeURIComponent(bookingId)}/cancel`, { method: 'POST' }).catch(
      () => {}
    );
    return updated;
  },
};
