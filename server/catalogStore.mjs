import fs from 'node:fs';
import path from 'node:path';

const CATALOG_PATH = path.resolve(process.cwd(), 'server', '.novastreams-catalog.json');
const SEED_PATH = path.resolve(process.cwd(), 'server', 'seedSnapshot.json');

const SENSITIVE_KEY_RE = /password|hash|secret|token|card|cvv|pan|otp|pin/i;

export function sanitizeAuditPayload(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitizeAuditPayload);
  if (typeof value !== 'object') return value;
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEY_RE.test(k)) continue;
    clean[k] = sanitizeAuditPayload(v);
  }
  return clean;
}

function loadSeedSnapshot() {
  if (!fs.existsSync(SEED_PATH)) {
    return { movies: [], theatres: [], showtimes: [], coupons: [], offers: [] };
  }
  return JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
}

function mergeSeedOffers(coupons = [], promoOffers = []) {
  const byCode = new Map();
  for (const o of promoOffers) {
    byCode.set(o.code, {
      id: o.id || `offer-${o.code.toLowerCase()}`,
      code: o.code,
      title: o.title,
      subtitle: o.subtitle,
      description: o.subtitle,
      discountType: 'flat',
      value: 15000,
      minOrder: 50000,
      badge: o.badge || 'PRIVILEGE',
      validUntil: o.validUntil || '31 Dec 2026',
      accentHex: o.accentHex || '#E11D48',
      active: true,
      publishStatus: 'PUBLISHED',
    });
  }
  for (const c of coupons) {
    const existing = byCode.get(c.code);
    byCode.set(c.code, {
      id: existing?.id || `offer-${c.code.toLowerCase()}`,
      code: c.code,
      title: existing?.title || `${c.code} Privilege`,
      subtitle: existing?.subtitle || c.description,
      description: c.description,
      discountType: c.discountType || 'flat',
      value: Number(c.value || 15000),
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : undefined,
      minOrder: Number(c.minOrder || 40000),
      badge:
        existing?.badge ||
        (c.discountType === 'percent' ? `${c.value}% OFF` : `${Number(c.value).toLocaleString()} UZS OFF`),
      validUntil: existing?.validUntil || '31 Dec 2026',
      accentHex: existing?.accentHex || '#E11D48',
      active: c.active !== false,
      publishStatus: 'PUBLISHED',
    });
  }
  return Array.from(byCode.values());
}

function parseTimeToMinutes(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function buildInitialCatalog() {
  const seed = loadSeedSnapshot();
  const movies = (seed.movies || []).map((m) => ({
    ...m,
    publishStatus: m.publishStatus || 'PUBLISHED',
    isFeatured: Boolean(m.trending),
  }));
  const theatres = (seed.theatres || []).map((t) => ({
    ...t,
    publishStatus: t.publishStatus || 'PUBLISHED',
  }));
  const showtimes = (seed.showtimes || []).map((s) => ({
    ...s,
    publishStatus: s.publishStatus || 'PUBLISHED',
  }));
  const offers = mergeSeedOffers(seed.coupons, seed.offers);
  return {
    movies,
    theatres,
    showtimes,
    offers,
    auditLogs: [],
    notifications: [],
    updatedAt: new Date().toISOString(),
  };
}

export function readCatalogState() {
  try {
    if (!fs.existsSync(CATALOG_PATH)) {
      const initial = buildInitialCatalog();
      fs.writeFileSync(CATALOG_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    const parsed = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
    return {
      movies: Array.isArray(parsed.movies) ? parsed.movies : [],
      theatres: Array.isArray(parsed.theatres) ? parsed.theatres : [],
      showtimes: Array.isArray(parsed.showtimes) ? parsed.showtimes : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    const initial = buildInitialCatalog();
    fs.writeFileSync(CATALOG_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
}

export function writeCatalogState(state) {
  const next = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function appendAuditLog(state, admin, entry) {
  const logItem = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    adminId: admin.id,
    adminEmail: admin.email,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    previousValues: sanitizeAuditPayload(entry.previousValues ?? null),
    updatedValues: sanitizeAuditPayload(entry.updatedValues ?? null),
    createdAt: new Date().toISOString(),
  };
  state.auditLogs = [logItem, ...(state.auditLogs || [])].slice(0, 500);
  return logItem;
}

export function hasShowScheduleOverlap(showtimes, { id, screenId, date, time }) {
  const targetMins = parseTimeToMinutes(time);
  return showtimes.find(
    (s) =>
      s.id !== id &&
      s.screenId === screenId &&
      s.date === date &&
      s.status !== 'cancelled' &&
      s.publishStatus !== 'ARCHIVED' &&
      Math.abs(parseTimeToMinutes(s.time) - targetMins) < 120
  );
}

export function validateScreenUpdateAgainstBookings(screen, newConfig, state, activeBookings, activeLocks) {
  const showIdsOnScreen = new Set(
    state.showtimes.filter((s) => s.screenId === screen.id && s.status !== 'cancelled').map((s) => s.id)
  );
  if (showIdsOnScreen.size === 0) return null;

  const reservedSeats = [];
  for (const bk of activeBookings) {
    if (
      showIdsOnScreen.has(bk.showtimeId) &&
      !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(bk.bookingStatus)
    ) {
      for (const s of bk.seats || []) reservedSeats.push(s.id);
    }
  }
  for (const lk of activeLocks) {
    if (showIdsOnScreen.has(lk.showId) && lk.lockStatus === 'ACTIVE') {
      for (const sid of lk.seatIds || []) reservedSeats.push(sid);
    }
  }
  if (reservedSeats.length === 0) return null;

  const nextRowsSet = new Set(newConfig.rows || screen.rows);
  const nextColsCount = Number(newConfig.seatsPerRow || screen.seatsPerRow);
  const disabledSet = new Set(newConfig.unavailableSeatIds || []);

  for (const seatId of reservedSeats) {
    const match = String(seatId).match(/^R([^-]+)-(\d+)$/);
    if (!match) continue;
    const [, rowLabel, colStr] = match;
    const colNum = Number(colStr);
    if (!nextRowsSet.has(rowLabel) || colNum > nextColsCount || disabledSet.has(seatId)) {
      return `Cannot remove or disable sold/reserved seat "${seatId}" on screen "${screen.name}".`;
    }
  }
  return null;
}

export function validateCouponServerSide(offers, couponCode, subtotal) {
  if (!couponCode) return { discount: 0, coupon: null };
  const normalized = String(couponCode).trim().toUpperCase();
  if (!normalized) return { discount: 0, coupon: null };
  const offer = offers.find(
    (o) =>
      o.code.toUpperCase() === normalized &&
      o.active !== false &&
      (o.publishStatus || 'PUBLISHED') === 'PUBLISHED'
  );
  if (!offer) {
    return { error: `Coupon "${normalized}" is invalid or no longer active.` };
  }
  if (subtotal < Number(offer.minOrder || 0)) {
    return {
      error: `Minimum order of ${Number(offer.minOrder).toLocaleString()} UZS required for ${offer.code}.`,
    };
  }
  let discount =
    offer.discountType === 'flat'
      ? Number(offer.value || 0)
      : Math.round((subtotal * Number(offer.value || 0)) / 100);
  if (offer.maxDiscount && discount > Number(offer.maxDiscount)) {
    discount = Number(offer.maxDiscount);
  }
  return { discount, coupon: offer };
}

export function computeAuthoritativeBookingPricing(state, activeBookings, activeLocks, { showtimeId, seats, couponCode, userId }) {
  const show = state.showtimes.find((s) => s.id === showtimeId);
  if (!show) {
    return { status: 404, error: 'Selected showtime not found.' };
  }
  if ((show.publishStatus || 'PUBLISHED') !== 'PUBLISHED') {
    return { status: 403, error: 'This showtime is not currently published for customer booking.' };
  }
  if (show.status === 'cancelled' || show.status === 'sold_out') {
    return { status: 409, error: `Showtime is ${show.status} and cannot accept bookings.` };
  }

  const theatre = state.theatres.find((t) => t.id === show.theatreId);
  if (!theatre || (theatre.publishStatus || 'PUBLISHED') !== 'PUBLISHED' || theatre.status !== 'ACTIVE') {
    return { status: 403, error: 'Selected theatre is inactive or unpublished.' };
  }
  const screen = theatre.screens.find((sc) => sc.id === show.screenId);
  if (!screen) {
    return { status: 404, error: 'Configured screen not found for this showtime.' };
  }

  const movie = state.movies.find((m) => m.id === show.movieId);
  if (movie && (movie.publishStatus || 'PUBLISHED') !== 'PUBLISHED') {
    return { status: 403, error: 'Movie is unpublished and unavailable for booking.' };
  }

  // Gather all booked + unavailable + other-user locked seats
  const bookedSet = new Set(show.occupiedSeatIds || []);
  for (const bk of activeBookings) {
    if (
      bk.showtimeId === showtimeId &&
      !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(bk.bookingStatus)
    ) {
      for (const s of bk.seats || []) bookedSet.add(s.id);
    }
  }
  const unavailableSet = new Set(show.unavailableSeatIds || []);
  const otherLockedSet = new Set(show.lockedSeatIds || []);
  for (const lk of activeLocks) {
    if (lk.showId === showtimeId && lk.lockStatus === 'ACTIVE' && lk.userId !== userId) {
      for (const sid of lk.seatIds || []) otherLockedSet.add(sid);
    }
  }

  const normalizedSeats = [];
  const seenSeatIds = new Set();
  for (const reqSeat of seats) {
    const sid = typeof reqSeat === 'string' ? reqSeat : reqSeat?.id;
    if (!sid || seenSeatIds.has(sid)) continue;
    seenSeatIds.add(sid);

    const match = String(sid).match(/^R([^-]+)-(\d+)$/);
    if (!match) {
      return { status: 400, error: `Invalid seat identifier: ${sid}` };
    }
    const [, rowLabel, colStr] = match;
    const colNum = Number(colStr);
    if (!screen.rows.includes(rowLabel) || colNum < 1 || colNum > screen.seatsPerRow) {
      return { status: 400, error: `Seat ${sid} does not exist in ${screen.name}.` };
    }
    if (unavailableSet.has(sid)) {
      return { status: 409, error: `Seat ${sid} is marked unavailable.` };
    }
    if (bookedSet.has(sid)) {
      return { status: 409, error: `Seats already reserved: ${sid}`, takenIds: [sid] };
    }
    if (otherLockedSet.has(sid)) {
      return { status: 409, error: `Seat ${sid} is temporarily locked by another customer.`, takenIds: [sid] };
    }

    const category = screen.rowCategories?.[rowLabel] || 'standard';
    const serverPrice = Number(show.prices?.[category] ?? show.prices?.standard ?? 45000);
    normalizedSeats.push({
      id: sid,
      category,
      price: serverPrice,
    });
  }

  if (normalizedSeats.length === 0) {
    return { status: 400, error: 'At least one valid seat is required.' };
  }

  const subtotal = normalizedSeats.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = normalizedSeats.length * 3000;
  const taxes = 0;
  const couponRes = validateCouponServerSide(state.offers, couponCode, subtotal);
  if (couponRes.error) {
    return { status: 400, error: couponRes.error };
  }
  const discount = couponRes.discount || 0;
  const totalAmount = Math.max(0, subtotal + convenienceFee + taxes - discount);

  return {
    status: 200,
    show,
    theatre,
    screen,
    movie,
    normalizedSeats,
    subtotal,
    convenienceFee,
    taxes,
    discount,
    couponCode: couponRes.coupon?.code,
    totalAmount,
  };
}
