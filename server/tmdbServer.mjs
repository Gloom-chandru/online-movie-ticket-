import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { URL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { Server as SocketIOServer } from 'socket.io';
import { getProvider, listProviderConfigs } from './payments/providers.mjs';
import {
  appendAuditLog,
  computeAuthoritativeBookingPricing,
  hasShowScheduleOverlap,
  readCatalogState,
  sanitizeAuditPayload,
  validateScreenUpdateAgainstBookings,
  writeCatalogState,
} from './catalogStore.mjs';

/**
 * NOVA Streams Uzbekistan Backend Server (Node.js + Prisma + Payments + TMDB)
 * ---------------------------------------------------------------------------
 * - Location locked to Bukhara, Uzbekistan (Ark Cinema & Kino Theatre), UZS, Asia/Tashkent.
 * - Transactional Seat Locking (SEAT_LOCKS) with automatic TTL expiry.
 * - Server-side PaymentProvider abstraction (Uzum, Octo, GlobalPay, Click, Payme + Sandbox Mock).
 * - Signed webhook verification, idempotency keys, audit logging (PAYMENT_EVENTS), refunds.
 * - Configures TMDB API region to UZ (Uzbekistan) and deduplicates by tmdb_id.
 */

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT || 5174);
const TMDB_BASE = 'https://api.themoviedb.org/3';
const DEFAULT_REGION =
  process.env.TMDB_REGION && process.env.TMDB_REGION !== 'IN' ? process.env.TMDB_REGION : 'UZ';
const SEAT_LOCK_MINUTES = Number(process.env.SEAT_LOCK_MINUTES || 10);
const DEFAULT_CANCELLATION_FEE_BPS = Number(process.env.CANCELLATION_FEE_BPS || 1000); // 10% configurable

const prisma = new PrismaClient();
let postgresReady = false;

const FALLBACK_DB_PATH = path.resolve(process.cwd(), 'server', '.cinebook-bookings.json');
const FALLBACK_ECOSYSTEM_PATH = path.resolve(process.cwd(), 'server', '.novastreams-payments.json');
const FALLBACK_USERS_PATH = path.resolve(process.cwd(), 'server', '.novastreams-users.json');
const SESSION_COOKIE_NAME = 'ns_session';
const AUTH_SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET ||
  process.env.QR_SIGNING_SECRET ||
  'novastreams-bukhara-rbac-session-2026';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const [, salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function defaultSeedUsers() {
  return [
    {
      id: 'user-demo-1',
      name: 'Timur Rakhimov',
      email: 'timur@novastreams.uz',
      phone: '+998 90 123 45 67',
      passwordHash: hashPassword('Password@123'),
      role: 'USER',
      cityId: 'bukhara',
      createdAt: '2026-08-12T10:00:00Z',
    },
    {
      id: 'admin-demo-1',
      name: 'Madina Karimova',
      email: 'admin@novastreams.uz',
      phone: '+998 90 999 00 11',
      passwordHash: hashPassword('Password@123'),
      role: 'ADMIN',
      cityId: 'bukhara',
      createdAt: '2026-01-05T08:00:00Z',
    },
  ];
}

function readFallbackUsers() {
  try {
    if (!fs.existsSync(FALLBACK_USERS_PATH)) {
      const seeded = defaultSeedUsers();
      fs.writeFileSync(FALLBACK_USERS_PATH, JSON.stringify(seeded, null, 2));
      return seeded;
    }
    const parsed = JSON.parse(fs.readFileSync(FALLBACK_USERS_PATH, 'utf8'));
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = defaultSeedUsers();
      fs.writeFileSync(FALLBACK_USERS_PATH, JSON.stringify(seeded, null, 2));
      return seeded;
    }
    // Enforce strictly two roles: USER and ADMIN
    return parsed
      .filter((u) => u.role === 'USER' || u.role === 'ADMIN')
      .map((u) => ({ ...u, cityId: 'bukhara' }));
  } catch {
    return defaultSeedUsers();
  }
}

function writeFallbackUsers(users) {
  fs.writeFileSync(FALLBACK_USERS_PATH, JSON.stringify(users, null, 2));
}

function sanitizeUser(u) {
  if (!u) return null;
  const role = u.role === 'ADMIN' ? 'ADMIN' : 'USER';
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || '+998 90 000 00 00',
    role,
    cityId: 'bukhara',
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt || new Date().toISOString(),
  };
}

function signSessionToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', AUTH_SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.sub || !data.exp || Date.now() > Number(data.exp)) return null;
    return data;
  } catch {
    return null;
  }
}

function extractSessionToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie || '';
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === SESSION_COOKIE_NAME) return decodeURIComponent(val);
  }
  return '';
}

async function dbFindUserByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return null;
  if (postgresReady) {
    try {
      const user = await prisma.user.findUnique({ where: { email: normalized } });
      if (user) return user;
    } catch {
      // Fallback store read below
    }
  }
  return readFallbackUsers().find((u) => u.email.toLowerCase() === normalized) || null;
}

async function dbFindUserById(id) {
  if (!id) return null;
  if (postgresReady) {
    try {
      const user = await prisma.user.findUnique({ where: { id } });
      if (user) return user;
    } catch {
      // Fallback store read below
    }
  }
  return readFallbackUsers().find((u) => u.id === id) || null;
}

async function dbListUsers() {
  if (postgresReady) {
    try {
      const rows = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
      return rows.map(sanitizeUser);
    } catch {
      // Fallback
    }
  }
  return readFallbackUsers().map(sanitizeUser);
}

async function dbCreatePublicUser({ name, email, phone, password }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const passwordHash = hashPassword(password);
  const newUser = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(name).trim(),
    email: normalizedEmail,
    phone: String(phone || '+998 90 000 00 00').trim(),
    passwordHash,
    role: 'USER',
    cityId: 'bukhara',
    createdAt: new Date().toISOString(),
  };
  if (postgresReady) {
    try {
      const created = await prisma.user.create({
        data: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          countryCode: '+998',
          passwordHash,
          role: 'USER',
          cityId: 'bukhara',
        },
      });
      return created;
    } catch {
      // Sync to fallback JSON store
    }
  }
  const existing = readFallbackUsers();
  writeFallbackUsers([newUser, ...existing]);
  return newUser;
}

async function dbUpdateUserRole(userId, nextRole) {
  if (nextRole !== 'USER' && nextRole !== 'ADMIN') return null;
  if (postgresReady) {
    try {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { role: nextRole },
      });
      return sanitizeUser(updated);
    } catch {
      // Fallback update
    }
  }
  const users = readFallbackUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], role: nextRole };
  writeFallbackUsers(users);
  return sanitizeUser(users[idx]);
}

async function resolveSessionUser(req) {
  const token = extractSessionToken(req);
  const verified = verifySessionToken(token);
  if (!verified) return null;
  // Always retrieve authoritative role from DB/store — never trust token or client role values
  const user = await dbFindUserById(verified.sub);
  if (!user) return null;
  return sanitizeUser(user);
}

async function requireAuth(req, res) {
  const user = await resolveSessionUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Authentication required. Please log in.' });
    return null;
  }
  return user;
}

async function requireAdmin(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'ADMIN') {
    sendJson(res, 403, { error: 'Access Denied: Administrator privileges required.' });
    return null;
  }
  return user;
}

function sendJsonWithCookie(res, status, payload, cookieValue) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (cookieValue !== undefined) {
    headers['Set-Cookie'] = cookieValue;
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

// Simple in-memory sliding-window rate limiter per IP
const rateBuckets = new Map();
function checkRateLimit(req, limit = 60, windowMs = 60_000) {
  const ip = req.socket?.remoteAddress || '127.0.0.1';
  const now = Date.now();
  const entry = rateBuckets.get(ip) || [];
  const recent = entry.filter((t) => now - t < windowMs);
  recent.push(now);
  rateBuckets.set(ip, recent);
  return recent.length <= limit;
}

function readFallbackBookings() {
  try {
    if (!fs.existsSync(FALLBACK_DB_PATH)) return [];
    return JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, 'utf8'));
  } catch {
    return [];
  }
}

function writeFallbackBookings(bookings) {
  try {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(bookings, null, 2), 'utf8');
  } catch {
    // Ignore disk write issues
  }
}

function readPaymentState() {
  try {
    if (!fs.existsSync(FALLBACK_ECOSYSTEM_PATH)) {
      return { seatLocks: [], payments: [], refunds: [], paymentEvents: [] };
    }
    const parsed = JSON.parse(fs.readFileSync(FALLBACK_ECOSYSTEM_PATH, 'utf8'));
    return {
      seatLocks: Array.isArray(parsed.seatLocks) ? parsed.seatLocks : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      refunds: Array.isArray(parsed.refunds) ? parsed.refunds : [],
      paymentEvents: Array.isArray(parsed.paymentEvents) ? parsed.paymentEvents : [],
    };
  } catch {
    return { seatLocks: [], payments: [], refunds: [], paymentEvents: [] };
  }
}

function writePaymentState(state) {
  try {
    fs.writeFileSync(FALLBACK_ECOSYSTEM_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore disk write issues
  }
}

function expireStaleLocksInState(state) {
  const now = Date.now();
  let changed = false;
  state.seatLocks = state.seatLocks.map((lk) => {
    if (lk.lockStatus === 'ACTIVE' && new Date(lk.expiresAt).getTime() <= now) {
      changed = true;
      return { ...lk, lockStatus: 'EXPIRED' };
    }
    return lk;
  });
  if (changed) writePaymentState(state);
  return state;
}

function buildSecureQrPayload(bookingRef, showtimeId, seats, date, time, theatreName) {
  const secret = process.env.QR_SIGNING_SECRET || 'novastreams-bukhara-qr-key';
  const digest = crypto
    .createHmac('sha256', secret)
    .update(`${bookingRef}:${showtimeId}:${seats.join(',')}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
  // Never store customer PII or payment credentials in QR code
  return JSON.stringify({
    ref: bookingRef,
    sig: digest,
    theatre: theatreName,
    date,
    time,
    seats,
    currency: 'UZS',
  });
}

function assertNoSensitiveCardFields(body) {
  const forbidden = ['cardNumber', 'card_number', 'pan', 'cvv', 'cvc', 'otp', 'pin'];
  for (const key of forbidden) {
    if (body && Object.prototype.hasOwnProperty.call(body, key) && body[key]) {
      return `Security policy rejects raw credential field "${key}". Use provider-hosted checkout.`;
    }
  }
  return null;
}

async function checkPostgresConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    postgresReady = true;
    console.log('[NOVA Streams DB] PostgreSQL connected via Prisma.');
  } catch (err) {
    postgresReady = false;
    console.warn(
      '[NOVA Streams DB] PostgreSQL unavailable, using safe local persistence fallback:',
      err.code || err.message
    );
  }
}

const cache = new Map();
const LIST_TTL_MS = 30 * 60 * 1000;
const DETAIL_TTL_MS = 2 * 60 * 60 * 1000;

function isTmdbConfigured() {
  return Boolean(process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_KEY);
}

function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data, ttlMs) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

async function tmdbFetch(endpoint, queryParams = {}, ttlMs = LIST_TTL_MS, retries = 1) {
  if (!isTmdbConfigured()) {
    const err = new Error('TMDB credentials not configured on server');
    err.statusCode = 503;
    throw err;
  }

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  for (const [k, v] of Object.entries(queryParams)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  if (!process.env.TMDB_ACCESS_TOKEN && process.env.TMDB_API_KEY) {
    url.searchParams.set('api_key', process.env.TMDB_API_KEY);
  }

  const cacheKey = url.toString();
  const cached = getCache(cacheKey);
  if (cached) return { data: cached, fromCache: true };

  const headers = { Accept: 'application/json' };
  if (process.env.TMDB_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${process.env.TMDB_ACCESS_TOKEN}`;
  }

  let response;
  try {
    response = await fetch(url, { headers });
  } catch (networkErr) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 400));
      return tmdbFetch(endpoint, queryParams, ttlMs, retries - 1);
    }
    const err = new Error(`TMDB network unavailable: ${networkErr.message}`);
    err.statusCode = 503;
    throw err;
  }

  if (response.status === 429 && retries > 0) {
    const retryAfter = Number(response.headers.get('retry-after') || 2);
    await new Promise((r) => setTimeout(r, Math.min(retryAfter, 5) * 1000));
    return tmdbFetch(endpoint, queryParams, ttlMs, retries - 1);
  }

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`TMDB error ${response.status}: ${text}`);
    err.statusCode = response.status;
    throw err;
  }

  const data = await response.json();
  setCache(cacheKey, data, ttlMs);
  return { data, fromCache: false };
}

async function refreshCoreLists() {
  if (!isTmdbConfigured()) return;
  try {
    await Promise.all([
      tmdbFetch('/movie/now_playing', { region: DEFAULT_REGION, page: 1 }),
      tmdbFetch('/movie/upcoming', { region: DEFAULT_REGION, page: 1 }),
      tmdbFetch('/movie/popular', { region: DEFAULT_REGION, page: 1 }),
      tmdbFetch('/discover/movie', {
        watch_region: DEFAULT_REGION,
        with_watch_monetization_types: 'flatrate|rent|buy|ads',
        sort_by: 'popularity.desc',
      }),
    ]);
  } catch (err) {
    console.warn('[NOVA Streams TMDB Refresh] Deferred:', err.message);
  }
}

setInterval(refreshCoreLists, LIST_TTL_MS).unref();

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

async function readRawAndJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const rawBody = Buffer.concat(chunks).toString('utf8');
  if (!rawBody) return { rawBody: '', body: {} };
  return { rawBody, body: JSON.parse(rawBody) };
}

const BUKHARA_LOCATION = {
  country: 'Uzbekistan',
  countryCode: 'UZ',
  region: 'Bukhara',
  city: 'Bukhara',
  cityId: 'bukhara',
  currency: 'UZS',
  timezone: 'Asia/Tashkent',
  phoneCode: '+998',
};

function appendPaymentEvent(state, paymentId, eventType, providerReference, verificationStatus, payload) {
  const ev = {
    id: `pe_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    paymentId,
    eventType,
    providerReference: providerReference || null,
    verificationStatus,
    eventPayload: JSON.stringify(payload || {}),
    createdAt: new Date().toISOString(),
  };
  state.paymentEvents.unshift(ev);
  return ev;
}

async function finalizeConfirmedBooking(payment, providerReference) {
  const bookings = readFallbackBookings();
  const state = readPaymentState();
  const targetIdx = bookings.findIndex((b) => b.id === payment.bookingId);
  let updatedBooking = null;

  if (targetIdx >= 0) {
    const current = bookings[targetIdx];
    const seatIds = (current.seats || []).map((s) => s.id);
    const qrPayload = buildSecureQrPayload(
      current.bookingRef,
      current.showtimeId,
      seatIds,
      current.date,
      current.time,
      current.theatreName
    );
    updatedBooking = {
      ...current,
      paymentStatus: 'SUCCESS',
      bookingStatus: 'CONFIRMED',
      transactionId: providerReference || payment.providerTransactionId,
      qrPayload,
      emailDispatchedAt: new Date().toISOString(),
    };
    bookings[targetIdx] = updatedBooking;
    writeFallbackBookings(bookings);
  }

  // Convert active seat locks for this booking/show
  if (updatedBooking) {
    const lockedSeatSet = new Set((updatedBooking.seats || []).map((s) => s.id));
    state.seatLocks = state.seatLocks.map((lk) => {
      if (
        lk.showId === updatedBooking.showtimeId &&
        lk.lockStatus === 'ACTIVE' &&
        lk.seatIds.some((id) => lockedSeatSet.has(id))
      ) {
        return { ...lk, lockStatus: 'CONVERTED' };
      }
      return lk;
    });
  }

  writePaymentState(state);
  if (updatedBooking) {
    emitSyncEvent(
      'seat:availability_changed',
      {
        showId: updatedBooking.showtimeId,
        seatIds: (updatedBooking.seats || []).map((s) => s.id),
        action: 'BOOKED',
      },
      { showId: updatedBooking.showtimeId }
    );
  }
  return updatedBooking;
}

let io = null;

function emitSyncEvent(eventName, payload, opts = {}) {
  if (!io) return;
  const safePayload = sanitizeAuditPayload({
    ...payload,
    timestamp: new Date().toISOString(),
  });
  if (opts.adminOnly) {
    io.to('admin:room').emit(eventName, safePayload);
    return;
  }
  let target = io.to('public:bukhara').to('admin:room');
  if (opts.showId) {
    target = target.to(`show:${opts.showId}`);
  }
  target.emit(eventName, safePayload);
}

function enrichShowtimeAvailability(show, catalogState, bookings, locks) {
  const occupiedSet = new Set(show.occupiedSeatIds || []);
  const lockedSet = new Set(show.lockedSeatIds || []);
  for (const bk of bookings) {
    if (
      bk.showtimeId === show.id &&
      !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(bk.bookingStatus)
    ) {
      for (const s of bk.seats || []) occupiedSet.add(s.id);
    }
  }
  for (const lk of locks) {
    if (lk.showId === show.id && lk.lockStatus === 'ACTIVE') {
      for (const sid of lk.seatIds || []) {
        if (!occupiedSet.has(sid)) lockedSet.add(sid);
      }
    }
  }
  const theatre = catalogState.theatres.find((t) => t.id === show.theatreId);
  const screen = theatre?.screens.find((sc) => sc.id === show.screenId);
  const totalSeats = screen ? screen.rows.length * screen.seatsPerRow : 140;
  const unavailableCount = (show.unavailableSeatIds || []).length;
  const taken = occupiedSet.size + lockedSet.size + unavailableCount;
  const freeRatio = Math.max(0, totalSeats - taken) / Math.max(1, totalSeats);
  let computedStatus = show.status;
  if (show.status !== 'cancelled') {
    computedStatus = freeRatio <= 0.04 ? 'sold_out' : freeRatio < 0.35 ? 'filling_fast' : 'available';
  }
  return {
    ...show,
    occupiedSeatIds: Array.from(occupiedSet),
    lockedSeatIds: Array.from(lockedSet),
    status: computedStatus,
  };
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = reqUrl.pathname;
  if (pathname.startsWith('/socket.io')) return;

  if (!checkRateLimit(req, 1200, 60_000)) {
    return sendJson(res, 429, { error: 'Rate limit exceeded. Please wait before retrying.' });
  }

  try {
    // Location & System Health
    if (pathname === '/api/location' && req.method === 'GET') {
      return sendJson(res, 200, BUKHARA_LOCATION);
    }

    if (pathname === '/api/movies/health') {
      return sendJson(res, 200, {
        ok: true,
        tmdbConfigured: isTmdbConfigured(),
        postgresConnected: postgresReady,
        region: DEFAULT_REGION,
        location: BUKHARA_LOCATION,
        cacheEntries: cache.size,
        timestamp: new Date().toISOString(),
      });
    }

    // ==========================================
    // UNIFIED AUTHENTICATION & RBAC (USER / ADMIN)
    // ==========================================
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) {
        return sendJson(res, 400, { error: 'Email and password are required.' });
      }
      const record = await dbFindUserByEmail(email);
      if (!record || !verifyPassword(password, record.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      const user = sanitizeUser(record);
      const token = signSessionToken(user);
      const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`;
      return sendJsonWithCookie(res, 200, { user, token }, cookie);
    }

    if (pathname === '/api/auth/register' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      // Never allow users to register as ADMIN or pass elevated role
      if (body.role !== undefined && String(body.role).toUpperCase() !== 'USER') {
        return sendJson(res, 403, {
          error: 'Public registration only creates USER accounts. ADMIN privileges cannot be self-assigned.',
        });
      }
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '+998 90 000 00 00').trim();
      const password = String(body.password || '');
      if (!name || !email || password.length < 6) {
        return sendJson(res, 400, { error: 'Name, valid email, and password (min 6 characters) are required.' });
      }
      const existing = await dbFindUserByEmail(email);
      if (existing) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }
      const created = await dbCreatePublicUser({ name, email, phone, password });
      const user = sanitizeUser(created);
      const token = signSessionToken(user);
      const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`;
      return sendJsonWithCookie(res, 201, { user, token }, cookie);
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const user = await requireAuth(req, res);
      if (!user) return;
      return sendJson(res, 200, { user });
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      const clearCookie = `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
      return sendJsonWithCookie(res, 200, { ok: true }, clearCookie);
    }

    if (pathname === '/api/auth/profile' && req.method === 'PATCH') {
      const currentUser = await requireAuth(req, res);
      if (!currentUser) return;
      const { body } = await readRawAndJson(req);
      if (body.role !== undefined && body.role !== currentUser.role) {
        return sendJson(res, 403, { error: 'Access Denied: You cannot modify your own role.' });
      }
      const name = body.name ? String(body.name).trim() : currentUser.name;
      const phone = body.phone ? String(body.phone).trim() : currentUser.phone;
      if (postgresReady) {
        try {
          const updated = await prisma.user.update({
            where: { id: currentUser.id },
            data: { name, phone },
          });
          return sendJson(res, 200, { user: sanitizeUser(updated) });
        } catch {
          // fallback
        }
      }
      const users = readFallbackUsers();
      const idx = users.findIndex((u) => u.id === currentUser.id);
      if (idx >= 0) {
        users[idx] = { ...users[idx], name, phone };
        writeFallbackUsers(users);
        return sendJson(res, 200, { user: sanitizeUser(users[idx]) });
      }
      return sendJson(res, 404, { error: 'User not found.' });
    }

    if (pathname === '/api/admin/users' && req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const users = await dbListUsers();
      return sendJson(res, 200, { users });
    }

    const adminRoleMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/role$/);
    if (adminRoleMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const targetUserId = adminRoleMatch[1];
      const { body } = await readRawAndJson(req);
      const nextRole = String(body.role || '').toUpperCase();
      if (nextRole !== 'USER' && nextRole !== 'ADMIN') {
        return sendJson(res, 400, { error: 'Role must be either USER or ADMIN.' });
      }
      if (targetUserId === admin.id && nextRole !== 'ADMIN') {
        return sendJson(res, 400, { error: 'Administrators cannot remove their own ADMIN role.' });
      }
      const updated = await dbUpdateUserRole(targetUserId, nextRole);
      if (!updated) {
        return sendJson(res, 404, { error: 'Target user not found.' });
      }
      return sendJson(res, 200, { user: updated });
    }

    // ==========================================
    // CENTRALIZED CATALOG, ADMIN CRUD & SYNC APIS
    // ==========================================
    if (pathname === '/api/catalog/snapshot' && req.method === 'GET') {
      const wantsDrafts = reqUrl.searchParams.get('includeDrafts') === 'true';
      const sessionUser = wantsDrafts ? await resolveSessionUser(req) : null;
      const includeUnpublished = Boolean(wantsDrafts && sessionUser?.role === 'ADMIN');

      const catalog = readCatalogState();
      const paymentState = expireStaleLocksInState(readPaymentState());
      const activeLocks = paymentState.seatLocks.filter((lk) => lk.lockStatus === 'ACTIVE');
      const bookings = readFallbackBookings();

      const movies = includeUnpublished
        ? catalog.movies
        : catalog.movies.filter((m) => (m.publishStatus || 'PUBLISHED') === 'PUBLISHED');
      const publishedMovieIds = new Set(movies.map((m) => m.id));

      const theatres = includeUnpublished
        ? catalog.theatres
        : catalog.theatres.filter(
            (t) => (t.publishStatus || 'PUBLISHED') === 'PUBLISHED' && t.status === 'ACTIVE'
          );
      const publishedTheatreIds = new Set(theatres.map((t) => t.id));

      const showtimes = (
        includeUnpublished
          ? catalog.showtimes
          : catalog.showtimes.filter(
              (s) =>
                (s.publishStatus || 'PUBLISHED') === 'PUBLISHED' &&
                s.status !== 'cancelled' &&
                publishedMovieIds.has(s.movieId) &&
                publishedTheatreIds.has(s.theatreId)
            )
      ).map((s) => enrichShowtimeAvailability(s, catalog, bookings, activeLocks));

      const offers = includeUnpublished
        ? catalog.offers
        : catalog.offers.filter(
            (o) => (o.publishStatus || 'PUBLISHED') === 'PUBLISHED' && o.active !== false
          );

      return sendJson(res, 200, {
        source: postgresReady ? 'postgresql+catalog' : 'backend-store',
        movies,
        theatres,
        showtimes,
        offers,
        updatedAt: catalog.updatedAt,
        serverTime: new Date().toISOString(),
      });
    }

    if (pathname === '/api/movies' && req.method === 'GET') {
      const wantsDrafts = reqUrl.searchParams.get('includeDrafts') === 'true';
      const sessionUser = wantsDrafts ? await resolveSessionUser(req) : null;
      const includeUnpublished = Boolean(wantsDrafts && sessionUser?.role === 'ADMIN');
      const catalog = readCatalogState();
      const statusFilter = reqUrl.searchParams.get('status');
      const qFilter = (reqUrl.searchParams.get('q') || '').trim().toLowerCase();
      let list = includeUnpublished
        ? catalog.movies
        : catalog.movies.filter((m) => (m.publishStatus || 'PUBLISHED') === 'PUBLISHED');
      if (statusFilter) list = list.filter((m) => m.status === statusFilter);
      if (qFilter) {
        list = list.filter(
          (m) =>
            m.title.toLowerCase().includes(qFilter) ||
            (m.genres || []).some((g) => g.toLowerCase().includes(qFilter))
        );
      }
      return sendJson(res, 200, { movies: list, updatedAt: catalog.updatedAt });
    }

    if (pathname === '/api/admin/movies' && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const { body } = await readRawAndJson(req);
      if (!body.title || !String(body.title).trim()) {
        return sendJson(res, 400, { error: 'Movie title is required.' });
      }
      const catalog = readCatalogState();
      const today = new Date().toISOString().slice(0, 10);
      const id =
        body.id ||
        `${String(body.title)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
      const publishStatus = ['DRAFT', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'].includes(body.publishStatus)
        ? body.publishStatus
        : 'PUBLISHED';
      const newMovie = {
        id,
        tmdbId: body.tmdbId || undefined,
        title: String(body.title).trim(),
        originalTitle: String(body.originalTitle || body.title).trim(),
        tagline: body.tagline || '',
        synopsis: body.synopsis || `${String(body.title).trim()} theatrical screening in Bukhara.`,
        industry: body.industry || 'International',
        genres: Array.isArray(body.genres) && body.genres.length > 0 ? body.genres : ['Drama'],
        language: body.language || 'English',
        availableLanguages: Array.isArray(body.availableLanguages)
          ? body.availableLanguages
          : [body.language || 'English'],
        dubbedLanguages: Array.isArray(body.dubbedLanguages) ? body.dubbedLanguages : [],
        rating: body.rating !== undefined && body.rating !== null ? Number(body.rating) : null,
        votesCount: body.votesCount || null,
        durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : null,
        releaseDate: body.releaseDate || today,
        releaseDateConfirmed: body.releaseDateConfirmed !== false,
        releaseYear: Number((body.releaseDate || today).slice(0, 4)) || 2026,
        certificate: body.certificate || 'UA',
        status: ['now_showing', 'upcoming', 'streaming'].includes(body.status) ? body.status : 'now_showing',
        trending: Boolean(body.trending ?? body.isFeatured ?? true),
        recommended: Boolean(body.recommended ?? true),
        isFeatured: Boolean(body.isFeatured ?? body.trending ?? false),
        formats: Array.isArray(body.formats) && body.formats.length > 0 ? body.formats : ['4K • Dolby 7.1', '2K • Dolby 5.1'],
        director: body.director || null,
        productionCompanies: Array.isArray(body.productionCompanies) ? body.productionCompanies : [],
        cast: Array.isArray(body.cast) ? body.cast : [],
        trailerYoutubeKey: body.trailerYoutubeKey || null,
        trailerOfficialUrl: body.trailerOfficialUrl || null,
        posterUrl: body.posterUrl || null,
        backdropUrl: body.backdropUrl || null,
        accentHex: body.accentHex || '#E11D48',
        popularityScore: Number(body.popularityScore || 85),
        theatricalCities: Array.isArray(body.theatricalCities) ? body.theatricalCities : ['bukhara'],
        streamingUZ: Array.isArray(body.streamingUZ) ? body.streamingUZ : [],
        similarMovieIds: Array.isArray(body.similarMovieIds) ? body.similarMovieIds : [],
        reviews: [],
        lastUpdatedAt: today,
        dataSource: 'VERIFIED_REFERENCE',
        publishStatus,
      };
      catalog.movies = [newMovie, ...catalog.movies];
      appendAuditLog(catalog, admin, {
        action: 'CREATE',
        entityType: 'MOVIE',
        entityId: newMovie.id,
        previousValues: null,
        updatedValues: { title: newMovie.title, status: newMovie.status, publishStatus },
      });
      writeCatalogState(catalog);

      if (publishStatus === 'PUBLISHED') {
        emitSyncEvent('movie:created', { movie: newMovie });
      } else {
        emitSyncEvent('movie:created', { id: newMovie.id, publishStatus }, { adminOnly: false });
      }
      return sendJson(res, 201, { movie: newMovie });
    }

    const adminMovieMatch = pathname.match(/^\/api\/admin\/movies\/([^/]+)$/);
    if (adminMovieMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const movieId = decodeURIComponent(adminMovieMatch[1]);
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      const idx = catalog.movies.findIndex((m) => m.id === movieId);
      if (idx === -1) return sendJson(res, 404, { error: 'Movie not found.' });
      const prev = catalog.movies[idx];
      const next = {
        ...prev,
        ...body,
        id: prev.id,
        lastUpdatedAt: new Date().toISOString().slice(0, 10),
      };
      catalog.movies[idx] = next;
      appendAuditLog(catalog, admin, {
        action: 'UPDATE',
        entityType: 'MOVIE',
        entityId: movieId,
        previousValues: {
          title: prev.title,
          posterUrl: prev.posterUrl,
          backdropUrl: prev.backdropUrl,
          status: prev.status,
          publishStatus: prev.publishStatus,
          language: prev.language,
        },
        updatedValues: {
          title: next.title,
          posterUrl: next.posterUrl,
          backdropUrl: next.backdropUrl,
          status: next.status,
          publishStatus: next.publishStatus,
          language: next.language,
        },
      });
      writeCatalogState(catalog);

      if ((next.publishStatus || 'PUBLISHED') === 'PUBLISHED') {
        emitSyncEvent('movie:updated', { movie: next });
      } else {
        emitSyncEvent('movie:updated', { id: next.id, publishStatus: next.publishStatus });
      }
      return sendJson(res, 200, { movie: next });
    }

    const adminMoviePublishMatch = pathname.match(/^\/api\/admin\/movies\/([^/]+)\/publish$/);
    if (adminMoviePublishMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const movieId = decodeURIComponent(adminMoviePublishMatch[1]);
      const { body } = await readRawAndJson(req);
      const publishStatus = String(body.publishStatus || '').toUpperCase();
      if (!['DRAFT', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'].includes(publishStatus)) {
        return sendJson(res, 400, { error: 'Invalid publishStatus. Use DRAFT, PUBLISHED, UNPUBLISHED, or ARCHIVED.' });
      }
      const catalog = readCatalogState();
      const idx = catalog.movies.findIndex((m) => m.id === movieId);
      if (idx === -1) return sendJson(res, 404, { error: 'Movie not found.' });
      const prev = catalog.movies[idx];
      const next = { ...prev, publishStatus, lastUpdatedAt: new Date().toISOString().slice(0, 10) };
      catalog.movies[idx] = next;
      appendAuditLog(catalog, admin, {
        action: publishStatus === 'PUBLISHED' ? 'PUBLISH' : 'UNPUBLISH',
        entityType: 'MOVIE',
        entityId: movieId,
        previousValues: { publishStatus: prev.publishStatus || 'PUBLISHED' },
        updatedValues: { publishStatus },
      });
      writeCatalogState(catalog);
      emitSyncEvent('movie:updated', {
        id: movieId,
        publishStatus,
        movie: publishStatus === 'PUBLISHED' ? next : undefined,
      });
      return sendJson(res, 200, { movie: next });
    }

    const adminMovieStreamingMatch = pathname.match(/^\/api\/admin\/movies\/([^/]+)\/streaming$/);
    if (adminMovieStreamingMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const movieId = decodeURIComponent(adminMovieStreamingMatch[1]);
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      const idx = catalog.movies.findIndex((m) => m.id === movieId);
      if (idx === -1) return sendJson(res, 404, { error: 'Movie not found.' });
      const prev = catalog.movies[idx];
      const streamingUZ = Array.isArray(body.streamingUZ) ? body.streamingUZ : prev.streamingUZ;
      const next = {
        ...prev,
        streamingUZ,
        status: body.status || prev.status,
        lastUpdatedAt: new Date().toISOString().slice(0, 10),
      };
      catalog.movies[idx] = next;
      appendAuditLog(catalog, admin, {
        action: 'UPDATE_STREAMING',
        entityType: 'STREAMING',
        entityId: movieId,
        previousValues: { streamingUZ: prev.streamingUZ },
        updatedValues: { streamingUZ },
      });
      writeCatalogState(catalog);
      emitSyncEvent('streaming:updated', { movieId, streamingUZ });
      emitSyncEvent('movie:updated', { movie: next });
      return sendJson(res, 200, { movie: next });
    }

    if (adminMovieMatch && req.method === 'DELETE') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const movieId = decodeURIComponent(adminMovieMatch[1]);
      const catalog = readCatalogState();
      const prev = catalog.movies.find((m) => m.id === movieId);
      if (!prev) return sendJson(res, 404, { error: 'Movie not found.' });
      catalog.movies = catalog.movies.filter((m) => m.id !== movieId);
      // Unpublish future shows for deleted movie without touching historical confirmed bookings
      catalog.showtimes = catalog.showtimes.map((s) =>
        s.movieId === movieId ? { ...s, publishStatus: 'UNPUBLISHED', status: 'cancelled' } : s
      );
      appendAuditLog(catalog, admin, {
        action: 'DELETE',
        entityType: 'MOVIE',
        entityId: movieId,
        previousValues: { title: prev.title },
        updatedValues: null,
      });
      writeCatalogState(catalog);
      emitSyncEvent('movie:deleted', { id: movieId });
      return sendJson(res, 200, { ok: true, id: movieId });
    }

    // THEATRES & SCREENS
    if (pathname === '/api/theatres' && req.method === 'GET') {
      const wantsDrafts = reqUrl.searchParams.get('includeDrafts') === 'true';
      const sessionUser = wantsDrafts ? await resolveSessionUser(req) : null;
      const includeUnpublished = Boolean(wantsDrafts && sessionUser?.role === 'ADMIN');
      const catalog = readCatalogState();
      const theatres = includeUnpublished
        ? catalog.theatres
        : catalog.theatres.filter(
            (t) => (t.publishStatus || 'PUBLISHED') === 'PUBLISHED' && t.status === 'ACTIVE'
          );
      return sendJson(res, 200, { theatres, updatedAt: catalog.updatedAt });
    }

    // Reject unauthenticated/unauthorized public POST /api/theatres
    if (pathname === '/api/theatres' && req.method === 'POST') {
      return sendJson(res, 403, { error: 'Access Denied: Only authorized ADMIN endpoints can manage theatres.' });
    }

    if (pathname === '/api/admin/theatres' && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const { body } = await readRawAndJson(req);
      if (!body.name || !String(body.name).trim()) {
        return sendJson(res, 400, { error: 'Theatre name is required.' });
      }
      const catalog = readCatalogState();
      const name = String(body.name).trim();
      const id =
        body.id ||
        `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
      const publishStatus = ['DRAFT', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'].includes(body.publishStatus)
        ? body.publishStatus
        : 'PUBLISHED';
      const defaultScreen = {
        id: `${id}-hall-1`,
        theatreId: id,
        name: body.defaultScreenName || 'Hall 1 • Main Auditorium',
        format: body.format || `${body.projectionQuality || '4K'} • ${body.audioSystem || 'Dolby 7.1'}`,
        rows: ['1', '2', '3', '4', '5', '6', '7', '8'],
        seatsPerRow: 12,
        aisleAfterCols: [3, 9],
        aisleAfterRows: [],
        rowCategories: {
          '1': 'standard',
          '2': 'standard',
          '3': 'standard',
          '4': 'gold',
          '5': 'gold',
          '6': 'premium',
          '7': 'premium',
          '8': 'vip',
        },
        screenWidthMeters: 16,
        frontRowDistanceMeters: 5.2,
        rowSpacingMeters: 1.25,
      };
      const newTheatre = {
        id,
        name,
        cityId: 'bukhara',
        area: body.area || 'Central Bukhara',
        address: body.address || 'Bukhara, Uzbekistan',
        distanceKm: Number(body.distanceKm || 2.0),
        audioSystem: body.audioSystem || 'Dolby 7.1',
        projectionQuality: body.projectionQuality || '4K',
        category: body.category || 'Premium',
        status: body.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        isPremiumTier: Boolean(body.isPremiumTier ?? true),
        formats: Array.isArray(body.formats)
          ? body.formats
          : [`${body.projectionQuality || '4K'} • ${body.audioSystem || 'Dolby 7.1'}`],
        facilities: Array.isArray(body.facilities)
          ? body.facilities
          : [body.projectionQuality || '4K', body.audioSystem || 'Dolby 7.1'],
        partnerId: admin.id,
        screens: Array.isArray(body.screens) && body.screens.length > 0 ? body.screens : [defaultScreen],
        publishStatus,
      };
      catalog.theatres = [...catalog.theatres, newTheatre];
      appendAuditLog(catalog, admin, {
        action: 'CREATE',
        entityType: 'THEATRE',
        entityId: newTheatre.id,
        previousValues: null,
        updatedValues: { name: newTheatre.name, address: newTheatre.address, publishStatus },
      });
      writeCatalogState(catalog);
      emitSyncEvent('theatre:created', {
        theatre: publishStatus === 'PUBLISHED' ? newTheatre : undefined,
        id: newTheatre.id,
        publishStatus,
      });
      return sendJson(res, 201, { theatre: newTheatre });
    }

    const adminTheatreMatch = pathname.match(/^\/api\/admin\/theatres\/([^/]+)$/);
    if (adminTheatreMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const theatreId = decodeURIComponent(adminTheatreMatch[1]);
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      const idx = catalog.theatres.findIndex((t) => t.id === theatreId);
      if (idx === -1) return sendJson(res, 404, { error: 'Theatre not found.' });
      const prev = catalog.theatres[idx];
      const next = { ...prev, ...body, id: prev.id };
      catalog.theatres[idx] = next;
      appendAuditLog(catalog, admin, {
        action: 'UPDATE',
        entityType: 'THEATRE',
        entityId: theatreId,
        previousValues: { name: prev.name, status: prev.status, publishStatus: prev.publishStatus, facilities: prev.facilities },
        updatedValues: { name: next.name, status: next.status, publishStatus: next.publishStatus, facilities: next.facilities },
      });
      writeCatalogState(catalog);
      emitSyncEvent('theatre:updated', {
        theatre: (next.publishStatus || 'PUBLISHED') === 'PUBLISHED' ? next : undefined,
        id: theatreId,
        publishStatus: next.publishStatus || 'PUBLISHED',
      });
      return sendJson(res, 200, { theatre: next });
    }

    const adminAddScreenMatch = pathname.match(/^\/api\/admin\/theatres\/([^/]+)\/screens$/);
    if (adminAddScreenMatch && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const theatreId = decodeURIComponent(adminAddScreenMatch[1]);
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      const idx = catalog.theatres.findIndex((t) => t.id === theatreId);
      if (idx === -1) return sendJson(res, 404, { error: 'Theatre not found.' });
      const theatre = catalog.theatres[idx];
      if (!body.name || !String(body.name).trim()) {
        return sendJson(res, 400, { error: 'Screen name is required.' });
      }
      if (theatre.screens.some((s) => s.name.toLowerCase() === String(body.name).trim().toLowerCase())) {
        return sendJson(res, 409, { error: 'A screen with this name already exists in this theatre.' });
      }
      const rowsCount = Math.max(4, Math.min(16, Number(body.rowsCount || 8)));
      const rows = Array.isArray(body.rows)
        ? body.rows
        : Array.from({ length: rowsCount }, (_, i) => String(i + 1));
      const rowCategories = body.rowCategories || Object.fromEntries(rows.map((r, i) => [r, i < 3 ? 'standard' : i < 6 ? 'gold' : 'premium']));
      const newScreen = {
        id: body.id || `${theatreId}-screen-${Date.now().toString(36)}`,
        theatreId,
        name: String(body.name).trim(),
        format: body.format || theatre.formats?.[0] || '4K • Dolby 7.1',
        rows,
        seatsPerRow: Math.max(6, Math.min(20, Number(body.seatsPerRow || 12))),
        aisleAfterCols: Array.isArray(body.aisleAfterCols) ? body.aisleAfterCols : [3, 9],
        aisleAfterRows: Array.isArray(body.aisleAfterRows) ? body.aisleAfterRows : [],
        rowCategories,
        screenWidthMeters: Number(body.screenWidthMeters || 16),
        frontRowDistanceMeters: Number(body.frontRowDistanceMeters || 5.2),
        rowSpacingMeters: Number(body.rowSpacingMeters || 1.25),
      };
      catalog.theatres[idx] = { ...theatre, screens: [...theatre.screens, newScreen] };
      appendAuditLog(catalog, admin, {
        action: 'CREATE_SCREEN',
        entityType: 'SCREEN',
        entityId: newScreen.id,
        previousValues: null,
        updatedValues: { theatreId, name: newScreen.name, rows: rows.length, seatsPerRow: newScreen.seatsPerRow },
      });
      writeCatalogState(catalog);
      emitSyncEvent('theatre:updated', { theatre: catalog.theatres[idx], id: theatreId });
      emitSyncEvent('seat:availability_changed', { screenId: newScreen.id, theatreId, action: 'SCREEN_CREATED' });
      return sendJson(res, 201, { screen: newScreen, theatre: catalog.theatres[idx] });
    }

    const adminScreenMatch = pathname.match(/^\/api\/admin\/screens\/([^/]+)$/);
    if (adminScreenMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const screenId = decodeURIComponent(adminScreenMatch[1]);
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      let foundTheatreIdx = -1;
      let foundScreenIdx = -1;
      for (let ti = 0; ti < catalog.theatres.length; ti++) {
        const si = catalog.theatres[ti].screens.findIndex((s) => s.id === screenId);
        if (si >= 0) {
          foundTheatreIdx = ti;
          foundScreenIdx = si;
          break;
        }
      }
      if (foundTheatreIdx === -1) return sendJson(res, 404, { error: 'Screen not found.' });
      const prevScreen = catalog.theatres[foundTheatreIdx].screens[foundScreenIdx];

      const paymentState = expireStaleLocksInState(readPaymentState());
      const activeLocks = paymentState.seatLocks.filter((lk) => lk.lockStatus === 'ACTIVE');
      const activeBookings = readFallbackBookings();
      const layoutError = validateScreenUpdateAgainstBookings(
        prevScreen,
        body,
        catalog,
        activeBookings,
        activeLocks
      );
      if (layoutError) {
        return sendJson(res, 409, { error: layoutError });
      }

      const nextScreen = { ...prevScreen, ...body, id: prevScreen.id, theatreId: prevScreen.theatreId };
      catalog.theatres[foundTheatreIdx].screens[foundScreenIdx] = nextScreen;
      appendAuditLog(catalog, admin, {
        action: 'UPDATE_SEAT_LAYOUT',
        entityType: 'SCREEN',
        entityId: screenId,
        previousValues: { name: prevScreen.name, rowCategories: prevScreen.rowCategories, seatsPerRow: prevScreen.seatsPerRow },
        updatedValues: { name: nextScreen.name, rowCategories: nextScreen.rowCategories, seatsPerRow: nextScreen.seatsPerRow },
      });
      writeCatalogState(catalog);

      emitSyncEvent('theatre:updated', { theatre: catalog.theatres[foundTheatreIdx], id: nextScreen.theatreId });
      emitSyncEvent('seat:availability_changed', { screenId, theatreId: nextScreen.theatreId, action: 'LAYOUT_UPDATED' });
      return sendJson(res, 200, { screen: nextScreen });
    }

    // SHOWTIMES
    if (pathname === '/api/shows' && req.method === 'GET') {
      const wantsDrafts = reqUrl.searchParams.get('includeDrafts') === 'true';
      const sessionUser = wantsDrafts ? await resolveSessionUser(req) : null;
      const includeUnpublished = Boolean(wantsDrafts && sessionUser?.role === 'ADMIN');
      const catalog = readCatalogState();
      const paymentState = expireStaleLocksInState(readPaymentState());
      const activeLocks = paymentState.seatLocks.filter((lk) => lk.lockStatus === 'ACTIVE');
      const bookings = readFallbackBookings();
      const movieId = reqUrl.searchParams.get('movieId');
      const theatreId = reqUrl.searchParams.get('theatreId');
      const date = reqUrl.searchParams.get('date');

      let shows = includeUnpublished
        ? catalog.showtimes
        : catalog.showtimes.filter(
            (s) => (s.publishStatus || 'PUBLISHED') === 'PUBLISHED' && s.status !== 'cancelled'
          );
      if (movieId) shows = shows.filter((s) => s.movieId === movieId);
      if (theatreId) shows = shows.filter((s) => s.theatreId === theatreId);
      if (date) shows = shows.filter((s) => s.date === date);

      return sendJson(res, 200, {
        showtimes: shows.map((s) => enrichShowtimeAvailability(s, catalog, bookings, activeLocks)),
        updatedAt: catalog.updatedAt,
      });
    }

    const showDetailMatch = pathname.match(/^\/api\/shows\/([^/]+)$/);
    if (showDetailMatch && req.method === 'GET') {
      const showId = decodeURIComponent(showDetailMatch[1]);
      const catalog = readCatalogState();
      const rawShow = catalog.showtimes.find((s) => s.id === showId);
      if (!rawShow) return sendJson(res, 404, { error: 'Showtime not found.' });
      const paymentState = expireStaleLocksInState(readPaymentState());
      const activeLocks = paymentState.seatLocks.filter((lk) => lk.lockStatus === 'ACTIVE');
      const bookings = readFallbackBookings();
      const showtime = enrichShowtimeAvailability(rawShow, catalog, bookings, activeLocks);
      const movie = catalog.movies.find((m) => m.id === showtime.movieId) || null;
      const theatre = catalog.theatres.find((t) => t.id === showtime.theatreId) || null;
      const screen = theatre?.screens.find((sc) => sc.id === showtime.screenId) || null;
      return sendJson(res, 200, { showtime, movie, theatre, screen });
    }

    if (pathname === '/api/admin/shows' && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const { body } = await readRawAndJson(req);
      const { movieId, theatreId, screenId, date, time, prices, language, format, publishStatus = 'PUBLISHED' } = body;
      if (!movieId || !theatreId || !date || !time) {
        return sendJson(res, 400, { error: 'movieId, theatreId, date, and time are required.' });
      }
      const catalog = readCatalogState();
      const theatre = catalog.theatres.find((t) => t.id === theatreId);
      if (!theatre) return sendJson(res, 404, { error: 'Theatre not found.' });
      const screen = theatre.screens.find((sc) => sc.id === (screenId || theatre.screens[0]?.id));
      if (!screen) return sendJson(res, 404, { error: 'Screen not found for theatre.' });
      const movie = catalog.movies.find((m) => m.id === movieId);
      if (!movie) return sendJson(res, 404, { error: 'Movie not found.' });

      const conflict = hasShowScheduleOverlap(catalog.showtimes, {
        id: '__new__',
        screenId: screen.id,
        date,
        time,
      });
      if (conflict) {
        return sendJson(res, 409, {
          error: `Schedule conflict on ${screen.name}: show already scheduled at ${conflict.time} on ${date}.`,
        });
      }

      const newShow = {
        id:
          body.id ||
          `show-${theatre.id}-${screen.id}-${date}-${String(time).replace(':', '')}-${Date.now().toString(36)}`,
        movieId,
        theatreId: theatre.id,
        screenId: screen.id,
        date,
        time,
        format: format || screen.format,
        language: language || movie.language || 'English',
        prices: prices || (theatre.isPremiumTier
          ? { standard: 55000, gold: 75000, premium: 95000, vip: 120000 }
          : { standard: 45000, gold: 55000, premium: 75000, vip: 95000 }),
        occupiedSeatIds: Array.isArray(body.occupiedSeatIds) ? body.occupiedSeatIds : [],
        lockedSeatIds: [],
        unavailableSeatIds: Array.isArray(body.unavailableSeatIds) ? body.unavailableSeatIds : [],
        status: 'available',
        publishStatus: ['DRAFT', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'].includes(publishStatus)
          ? publishStatus
          : 'PUBLISHED',
      };
      catalog.showtimes = [newShow, ...catalog.showtimes];
      appendAuditLog(catalog, admin, {
        action: 'CREATE',
        entityType: 'SHOWTIME',
        entityId: newShow.id,
        previousValues: null,
        updatedValues: { movieId, theatreId: theatre.id, screenId: screen.id, date, time, prices: newShow.prices },
      });
      writeCatalogState(catalog);
      emitSyncEvent('show:created', { showtime: newShow }, { showId: newShow.id });
      return sendJson(res, 201, { showtime: newShow });
    }

    const adminShowMatch = pathname.match(/^\/api\/admin\/shows\/([^/]+)$/);
    if (adminShowMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const showId = decodeURIComponent(adminShowMatch[1]);
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      const idx = catalog.showtimes.findIndex((s) => s.id === showId);
      if (idx === -1) return sendJson(res, 404, { error: 'Showtime not found.' });
      const prev = catalog.showtimes[idx];
      const nextDate = body.date || prev.date;
      const nextTime = body.time || prev.time;
      const nextScreenId = body.screenId || prev.screenId;

      if (nextDate !== prev.date || nextTime !== prev.time || nextScreenId !== prev.screenId) {
        const conflict = hasShowScheduleOverlap(catalog.showtimes, {
          id: showId,
          screenId: nextScreenId,
          date: nextDate,
          time: nextTime,
        });
        if (conflict) {
          return sendJson(res, 409, {
            error: `Schedule conflict: show already exists at ${conflict.time} on ${nextDate}.`,
          });
        }
      }

      const next = {
        ...prev,
        ...body,
        id: prev.id,
        prices: body.prices
          ? {
              standard: Number(body.prices.standard ?? prev.prices.standard),
              gold: Number(body.prices.gold ?? prev.prices.gold),
              premium: Number(body.prices.premium ?? prev.prices.premium),
              vip: Number(body.prices.vip ?? prev.prices.vip),
            }
          : prev.prices,
      };
      catalog.showtimes[idx] = next;
      appendAuditLog(catalog, admin, {
        action: 'UPDATE',
        entityType: 'SHOWTIME',
        entityId: showId,
        previousValues: { date: prev.date, time: prev.time, prices: prev.prices, status: prev.status, publishStatus: prev.publishStatus },
        updatedValues: { date: next.date, time: next.time, prices: next.prices, status: next.status, publishStatus: next.publishStatus },
      });
      writeCatalogState(catalog);
      emitSyncEvent('show:updated', { showtime: next }, { showId });
      if (body.unavailableSeatIds) {
        emitSyncEvent('seat:availability_changed', { showId, action: 'UNAVAILABLE_UPDATED' }, { showId });
      }
      return sendJson(res, 200, { showtime: next });
    }

    const adminShowCancelMatch = pathname.match(/^\/api\/admin\/shows\/([^/]+)\/cancel$/);
    if (adminShowCancelMatch && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const showId = decodeURIComponent(adminShowCancelMatch[1]);
      const { body } = await readRawAndJson(req);
      const reason = body.reason || 'Screening cancelled by cinema administration';
      const catalog = readCatalogState();
      const idx = catalog.showtimes.findIndex((s) => s.id === showId);
      if (idx === -1) return sendJson(res, 404, { error: 'Showtime not found.' });
      const prev = catalog.showtimes[idx];
      const next = { ...prev, status: 'cancelled', publishStatus: 'UNPUBLISHED' };
      catalog.showtimes[idx] = next;

      // Customer notification & refund workflow without mutating historical confirmed booking amounts
      const bookings = readFallbackBookings();
      const affectedBookings = bookings.filter(
        (b) => b.showtimeId === showId && !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(b.bookingStatus)
      );
      const notifiedUserIds = new Set();
      for (const bk of affectedBookings) {
        const uid = bk.userId || 'user-demo-1';
        notifiedUserIds.add(uid);
        catalog.notifications.unshift({
          id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId: uid,
          bookingId: bk.id,
          showId,
          type: 'SHOW_CANCELLED',
          title: `Show Cancelled: ${bk.movieTitle}`,
          message: `Your screening on ${bk.date} at ${bk.time} (${bk.theatreName}) was cancelled (${reason}). A full UZS refund has been initiated for booking ${bk.bookingRef}.`,
          read: false,
          createdAt: new Date().toISOString(),
        });
      }
      catalog.notifications = catalog.notifications.slice(0, 500);

      appendAuditLog(catalog, admin, {
        action: 'CANCEL_SHOW',
        entityType: 'SHOWTIME',
        entityId: showId,
        previousValues: { status: prev.status, publishStatus: prev.publishStatus },
        updatedValues: { status: 'cancelled', publishStatus: 'UNPUBLISHED', affectedBookings: affectedBookings.length, reason },
      });
      writeCatalogState(catalog);

      emitSyncEvent(
        'show:cancelled',
        { showId, movieId: prev.movieId, theatreId: prev.theatreId, reason },
        { showId }
      );
      return sendJson(res, 200, { showtime: next, notifiedCustomers: notifiedUserIds.size });
    }

    // OFFERS & COUPONS
    if (pathname === '/api/offers' && req.method === 'GET') {
      const wantsDrafts = reqUrl.searchParams.get('includeDrafts') === 'true';
      const sessionUser = wantsDrafts ? await resolveSessionUser(req) : null;
      const includeUnpublished = Boolean(wantsDrafts && sessionUser?.role === 'ADMIN');
      const catalog = readCatalogState();
      const offers = includeUnpublished
        ? catalog.offers
        : catalog.offers.filter(
            (o) => (o.publishStatus || 'PUBLISHED') === 'PUBLISHED' && o.active !== false
          );
      return sendJson(res, 200, { offers, updatedAt: catalog.updatedAt });
    }

    if (pathname === '/api/admin/offers' && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const { body } = await readRawAndJson(req);
      const code = String(body.code || '').trim().toUpperCase();
      if (!code) return sendJson(res, 400, { error: 'Offer code is required.' });
      const catalog = readCatalogState();
      const existingIdx = catalog.offers.findIndex((o) => o.code.toUpperCase() === code);
      const offerRecord = {
        id: body.id || (existingIdx >= 0 ? catalog.offers[existingIdx].id : `offer-${Date.now()}`),
        code,
        title: body.title || `${code} Privilege`,
        subtitle: body.subtitle || body.description || `Flat ${Number(body.value || 15000).toLocaleString()} UZS discount`,
        description: body.description || body.subtitle || `Flat ${Number(body.value || 15000).toLocaleString()} UZS discount`,
        discountType: body.discountType === 'percent' ? 'percent' : 'flat',
        value: Number(body.value || 15000),
        maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : undefined,
        minOrder: Number(body.minOrder || 40000),
        badge:
          body.badge ||
          (body.discountType === 'percent'
            ? `${body.value}% OFF`
            : `${Number(body.value || 15000).toLocaleString()} UZS OFF`),
        validUntil: body.validUntil || '31 Dec 2026',
        accentHex: body.accentHex || '#E11D48',
        active: body.active !== false,
        publishStatus: ['DRAFT', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'].includes(body.publishStatus)
          ? body.publishStatus
          : 'PUBLISHED',
      };
      const prev = existingIdx >= 0 ? catalog.offers[existingIdx] : null;
      if (existingIdx >= 0) catalog.offers[existingIdx] = offerRecord;
      else catalog.offers = [offerRecord, ...catalog.offers];

      appendAuditLog(catalog, admin, {
        action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
        entityType: 'OFFER',
        entityId: offerRecord.code,
        previousValues: prev ? { active: prev.active, value: prev.value, publishStatus: prev.publishStatus } : null,
        updatedValues: { code: offerRecord.code, value: offerRecord.value, active: offerRecord.active, publishStatus: offerRecord.publishStatus },
      });
      writeCatalogState(catalog);
      emitSyncEvent('offer:updated', { offer: offerRecord });
      return sendJson(res, existingIdx >= 0 ? 200 : 201, { offer: offerRecord });
    }

    const adminOfferMatch = pathname.match(/^\/api\/admin\/offers\/([^/]+)$/);
    if (adminOfferMatch && req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const key = decodeURIComponent(adminOfferMatch[1]).toUpperCase();
      const { body } = await readRawAndJson(req);
      const catalog = readCatalogState();
      const idx = catalog.offers.findIndex((o) => o.id.toUpperCase() === key || o.code.toUpperCase() === key);
      if (idx === -1) return sendJson(res, 404, { error: 'Offer not found.' });
      const prev = catalog.offers[idx];
      const next = { ...prev, ...body, id: prev.id };
      catalog.offers[idx] = next;
      appendAuditLog(catalog, admin, {
        action: 'UPDATE',
        entityType: 'OFFER',
        entityId: prev.code,
        previousValues: { active: prev.active, publishStatus: prev.publishStatus, value: prev.value },
        updatedValues: { active: next.active, publishStatus: next.publishStatus, value: next.value },
      });
      writeCatalogState(catalog);
      emitSyncEvent('offer:updated', { offer: next });
      return sendJson(res, 200, { offer: next });
    }

    if (adminOfferMatch && req.method === 'DELETE') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const key = decodeURIComponent(adminOfferMatch[1]).toUpperCase();
      const catalog = readCatalogState();
      const prev = catalog.offers.find((o) => o.id.toUpperCase() === key || o.code.toUpperCase() === key);
      if (!prev) return sendJson(res, 404, { error: 'Offer not found.' });
      catalog.offers = catalog.offers.filter((o) => o.id !== prev.id);
      appendAuditLog(catalog, admin, {
        action: 'DELETE',
        entityType: 'OFFER',
        entityId: prev.code,
        previousValues: { code: prev.code, value: prev.value },
        updatedValues: null,
      });
      writeCatalogState(catalog);
      emitSyncEvent('offer:updated', { deletedCode: prev.code, id: prev.id });
      return sendJson(res, 200, { ok: true });
    }

    // AUDIT LOGS & CUSTOMER NOTIFICATIONS
    if (pathname === '/api/admin/audit-logs' && req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const catalog = readCatalogState();
      const limit = Math.min(200, Math.max(10, Number(reqUrl.searchParams.get('limit') || 100)));
      return sendJson(res, 200, { auditLogs: (catalog.auditLogs || []).slice(0, limit) });
    }

    if (pathname === '/api/notifications' && req.method === 'GET') {
      const sessionUser = await requireAuth(req, res);
      if (!sessionUser) return;
      const catalog = readCatalogState();
      const mine = (catalog.notifications || []).filter((n) => n.userId === sessionUser.id);
      return sendJson(res, 200, { notifications: mine });
    }

    const notifReadMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
    if (notifReadMatch && req.method === 'PATCH') {
      const sessionUser = await requireAuth(req, res);
      if (!sessionUser) return;
      const notifId = notifReadMatch[1];
      const catalog = readCatalogState();
      catalog.notifications = (catalog.notifications || []).map((n) =>
        n.id === notifId && n.userId === sessionUser.id ? { ...n, read: true } : n
      );
      writeCatalogState(catalog);
      return sendJson(res, 200, { ok: true });
    }

    // ==========================================
    // SEAT LOCKING ENDPOINTS (SEAT_LOCKS)
    // ==========================================
    if (pathname === '/api/seats/locks' && req.method === 'GET') {
      const showId = reqUrl.searchParams.get('showId') || '';
      const state = expireStaleLocksInState(readPaymentState());
      const active = state.seatLocks.filter(
        (lk) => lk.lockStatus === 'ACTIVE' && (!showId || lk.showId === showId)
      );
      return sendJson(res, 200, { locks: active });
    }

    if (pathname === '/api/seats/lock' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      const { showId, seatIds = [], userId = 'user-demo-1', ttlMinutes = SEAT_LOCK_MINUTES } = body;
      if (!showId || !Array.isArray(seatIds) || seatIds.length === 0) {
        return sendJson(res, 400, { error: 'showId and seatIds are required to lock seats.' });
      }

      const state = expireStaleLocksInState(readPaymentState());
      const bookings = readFallbackBookings();

      // Check permanent booked seats (CONFIRMED / UPCOMING / COMPLETED / PAID)
      const bookedSet = new Set();
      for (const bk of bookings) {
        if (
          bk.showtimeId === showId &&
          !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(bk.bookingStatus)
        ) {
          for (const s of bk.seats || []) bookedSet.add(s.id);
        }
      }

      // Check active locks belonging to other users
      const activeOtherLocked = new Set();
      for (const lk of state.seatLocks) {
        if (lk.showId === showId && lk.lockStatus === 'ACTIVE' && lk.userId !== userId) {
          for (const sid of lk.seatIds) activeOtherLocked.add(sid);
        }
      }

      const conflicts = seatIds.filter((id) => bookedSet.has(id) || activeOtherLocked.has(id));
      if (conflicts.length > 0) {
        return sendJson(res, 409, {
          error: `Seats unavailable or temporarily locked by another customer: ${conflicts.join(', ')}`,
          conflictSeats: conflicts,
        });
      }

      // Release prior active locks for same user + show before issuing fresh lock
      state.seatLocks = state.seatLocks.map((lk) =>
        lk.showId === showId && lk.userId === userId && lk.lockStatus === 'ACTIVE'
          ? { ...lk, lockStatus: 'RELEASED' }
          : lk
      );

      const lockRecord = {
        id: `lock_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        showId,
        seatIds,
        userId,
        expiresAt: new Date(Date.now() + Math.max(1, Number(ttlMinutes)) * 60_000).toISOString(),
        lockStatus: 'ACTIVE',
        createdAt: new Date().toISOString(),
      };
      state.seatLocks.unshift(lockRecord);
      writePaymentState(state);
      emitSyncEvent('seat:availability_changed', { showId, seatIds, action: 'LOCKED' }, { showId });

      if (postgresReady) {
        // Best-effort PostgreSQL SeatLock sync when DB is configured
        try {
          await prisma.$transaction(
            seatIds.map((seatId) =>
              prisma.seatLock.create({
                data: {
                  showId,
                  seatId,
                  userId,
                  expiresAt: new Date(lockRecord.expiresAt),
                  lockStatus: 'ACTIVE',
                },
              })
            )
          );
        } catch {
          // Non-fatal when local seed rows differ from client show IDs
        }
      }

      return sendJson(res, 201, { lock: lockRecord });
    }

    if (pathname === '/api/seats/release' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      const { lockId, showId, userId } = body;
      const state = readPaymentState();
      state.seatLocks = state.seatLocks.map((lk) => {
        if (lockId && lk.id === lockId && lk.lockStatus === 'ACTIVE') {
          return { ...lk, lockStatus: 'RELEASED' };
        }
        if (!lockId && showId && userId && lk.showId === showId && lk.userId === userId && lk.lockStatus === 'ACTIVE') {
          return { ...lk, lockStatus: 'RELEASED' };
        }
        return lk;
      });
      writePaymentState(state);
      emitSyncEvent('seat:availability_changed', { showId, action: 'RELEASED' }, { showId });
      return sendJson(res, 200, { ok: true });
    }

    // ==========================================
    // PAYMENT PROVIDERS & TRANSACTIONS
    // ==========================================
    if (pathname === '/api/payments/providers' && req.method === 'GET') {
      return sendJson(res, 200, {
        currency: 'UZS',
        country: 'Uzbekistan',
        providers: listProviderConfigs(),
      });
    }

    if (pathname === '/api/payments' && req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const state = readPaymentState();
      return sendJson(res, 200, {
        payments: state.payments,
        refunds: state.refunds,
        events: state.paymentEvents,
      });
    }

    if (pathname === '/api/payments/create' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      const securityViolation = assertNoSensitiveCardFields(body);
      if (securityViolation) {
        return sendJson(res, 400, { error: securityViolation });
      }

      const {
        bookingId,
        bookingRef,
        provider: requestedProvider = 'payme',
        paymentMethod = 'payme',
        amount,
        customerName = '',
        customerEmail = '',
        customerPhone = '',
        idempotencyKey,
        returnUrl,
      } = body;

      if (!bookingId || !amount || Number(amount) <= 0) {
        return sendJson(res, 400, { error: 'Valid bookingId and UZS amount are required.' });
      }

      const state = readPaymentState();
      if (idempotencyKey) {
        const existingTx = state.payments.find((p) => p.idempotencyKey === idempotencyKey);
        if (existingTx) {
          return sendJson(res, 200, { idempotent: true, payment: existingTx });
        }
      }

      let adapter = getProvider(requestedProvider);
      if (!adapter || !adapter.supportsMethod(paymentMethod)) {
        // Select approved gateway supporting requested payment method or sandbox mock
        adapter = getProvider('sandbox_mock');
      }

      const paymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const initResult = await adapter.createPayment({
        paymentId,
        bookingId,
        bookingRef: bookingRef || bookingId,
        amount: Number(amount),
        paymentMethod,
        returnUrl,
      });

      const txRecord = {
        id: paymentId,
        bookingId,
        bookingRef: bookingRef || bookingId,
        customerName,
        customerEmail,
        customerPhone,
        provider: requestedProvider,
        paymentMethod,
        providerTransactionId: initResult.providerTransactionId,
        idempotencyKey: idempotencyKey || `idem_${paymentId}`,
        amount: Number(amount),
        currency: 'UZS',
        paymentStatus: initResult.paymentStatus,
        sandboxMode: initResult.sandboxMode,
        hostedCheckoutUrl: initResult.hostedCheckoutUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        events: [],
      };

      const ev = appendPaymentEvent(
        state,
        paymentId,
        'PAYMENT_CREATED',
        txRecord.providerTransactionId,
        'INITIATED',
        { provider: requestedProvider, method: paymentMethod, amount: txRecord.amount, currency: 'UZS' }
      );
      txRecord.events.push(ev);

      state.payments.unshift(txRecord);
      writePaymentState(state);

      return sendJson(res, 201, {
        payment: txRecord,
        hostedCheckoutUrl: initResult.hostedCheckoutUrl,
        sandboxSignature: adapter.signPayload(
          JSON.stringify({
            paymentId,
            providerTransactionId: txRecord.providerTransactionId,
            amount: txRecord.amount,
            status: 'SUCCESS',
          })
        ),
        note: initResult.note,
      });
    }

    // Signed server-to-server webhook callback
    const webhookMatch = pathname.match(/^\/api\/payments\/webhook\/([^/]+)$/);
    if (webhookMatch && req.method === 'POST') {
      const providerId = webhookMatch[1];
      const { rawBody, body } = await readRawAndJson(req);
      const adapter = getProvider(providerId) || getProvider('sandbox_mock');
      const hookRes = await adapter.handleWebhook(req.headers, rawBody, body);

      const state = readPaymentState();
      const txIdx = state.payments.findIndex(
        (p) => p.id === body.paymentId || p.providerTransactionId === body.providerTransactionId
      );

      if (!hookRes.accepted) {
        if (txIdx >= 0) {
          const ev = appendPaymentEvent(
            state,
            state.payments[txIdx].id,
            'WEBHOOK_REJECTED',
            body.providerTransactionId,
            'INVALID_SIGNATURE',
            { error: hookRes.error }
          );
          state.payments[txIdx].events.unshift(ev);
          writePaymentState(state);
        }
        return sendJson(res, 401, { error: hookRes.error });
      }

      if (txIdx === -1) {
        return sendJson(res, 404, { error: 'Payment transaction not found.' });
      }

      const tx = state.payments[txIdx];
      if (Number(hookRes.amount) !== Number(tx.amount)) {
        const ev = appendPaymentEvent(
          state,
          tx.id,
          'WEBHOOK_AMOUNT_MISMATCH',
          tx.providerTransactionId,
          'FAILED',
          { expected: tx.amount, received: hookRes.amount }
        );
        tx.events.unshift(ev);
        tx.paymentStatus = 'FAILED';
        tx.failureMessage = 'Payment amount validation failed.';
        tx.updatedAt = new Date().toISOString();
        writePaymentState(state);
        return sendJson(res, 400, { error: 'Payment amount mismatch.' });
      }

      if (tx.paymentStatus === 'SUCCESS') {
        return sendJson(res, 200, { idempotent: true, payment: tx });
      }

      tx.paymentStatus = hookRes.status === 'SUCCESS' ? 'SUCCESS' : 'FAILED';
      tx.failureMessage = hookRes.status === 'SUCCESS' ? undefined : hookRes.reason || 'Provider declined.';
      tx.updatedAt = new Date().toISOString();
      const ev = appendPaymentEvent(
        state,
        tx.id,
        'WEBHOOK_VERIFIED',
        tx.providerTransactionId,
        tx.paymentStatus,
        hookRes
      );
      tx.events.unshift(ev);
      state.payments[txIdx] = tx;
      writePaymentState(state);

      let confirmedBooking = null;
      if (tx.paymentStatus === 'SUCCESS') {
        confirmedBooking = await finalizeConfirmedBooking(tx, tx.providerTransactionId);
      }

      return sendJson(res, 200, { verified: tx.paymentStatus === 'SUCCESS', payment: tx, booking: confirmedBooking });
    }

    // Server-side verification endpoint (Never trusts client redirects blindly)
    const verifyMatch = pathname.match(/^\/api\/payments\/([^/]+)\/verify$/);
    if (verifyMatch && req.method === 'POST') {
      const paymentId = verifyMatch[1];
      const { body } = await readRawAndJson(req);
      const simulateOutcome = body.simulateOutcome || 'success';

      const state = readPaymentState();
      const txIdx = state.payments.findIndex((p) => p.id === paymentId);
      if (txIdx === -1) {
        return sendJson(res, 404, { error: 'Payment transaction not found.' });
      }

      const tx = state.payments[txIdx];
      if (tx.paymentStatus === 'SUCCESS') {
        const bookings = readFallbackBookings();
        const existingBk = bookings.find((b) => b.id === tx.bookingId);
        return sendJson(res, 200, { idempotent: true, verified: true, payment: tx, booking: existingBk });
      }

      const adapter = getProvider(tx.provider) || getProvider('sandbox_mock');
      const verification = await adapter.verifyPayment(tx, tx.amount, simulateOutcome);

      tx.paymentStatus = verification.status;
      tx.failureMessage = verification.verified ? undefined : verification.reason;
      tx.updatedAt = new Date().toISOString();
      const ev = appendPaymentEvent(
        state,
        tx.id,
        verification.verified ? 'SERVER_VERIFY_SUCCESS' : 'SERVER_VERIFY_FAILED',
        tx.providerTransactionId,
        verification.status,
        verification
      );
      tx.events.unshift(ev);
      state.payments[txIdx] = tx;
      writePaymentState(state);

      if (!verification.verified) {
        return sendJson(res, verification.status === 'PROCESSING' ? 202 : 402, {
          verified: false,
          payment: tx,
          error: verification.reason,
        });
      }

      const confirmedBooking = await finalizeConfirmedBooking(tx, verification.providerReference);
      return sendJson(res, 200, { verified: true, payment: tx, booking: confirmedBooking });
    }

    // ==========================================
    // REFUNDS & CANCELLATIONS
    // ==========================================
    if (pathname === '/api/refunds/request' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      const { bookingId, reason = 'Customer requested cancellation' } = body;
      if (!bookingId) {
        return sendJson(res, 400, { error: 'bookingId is required.' });
      }

      const bookings = readFallbackBookings();
      const bkIdx = bookings.findIndex((b) => b.id === bookingId);
      if (bkIdx === -1) {
        return sendJson(res, 404, { error: 'Booking not found.' });
      }
      const bk = bookings[bkIdx];
      const state = readPaymentState();
      const txIdx = state.payments.findIndex(
        (p) => p.bookingId === bookingId && (p.paymentStatus === 'SUCCESS' || p.paymentStatus === 'PAID')
      );
      const tx = txIdx >= 0 ? state.payments[txIdx] : null;

      const cancellationFee = Math.round((bk.totalAmount * DEFAULT_CANCELLATION_FEE_BPS) / 10000);
      const refundAmount = Math.max(0, bk.totalAmount - cancellationFee);

      const adapter = getProvider(tx?.provider || bk.paymentProvider || 'sandbox_mock') || getProvider('sandbox_mock');
      const refundRes = await adapter.refundPayment(tx || { id: bookingId }, refundAmount, reason);

      const refundRecord = {
        id: `ref_${Date.now()}`,
        paymentId: tx?.id || bookingId,
        bookingId: bk.id,
        bookingRef: bk.bookingRef,
        refundAmount,
        cancellationFee,
        refundReference: refundRes.refundReference,
        reason,
        refundStatus: refundRes.accepted ? 'COMPLETED' : 'REQUESTED',
        createdAt: new Date().toISOString(),
      };
      state.refunds.unshift(refundRecord);

      if (tx && txIdx >= 0) {
        if (refundRes.accepted) {
          tx.paymentStatus = cancellationFee > 0 ? 'PARTIALLY_REFUNDED' : 'REFUNDED';
        }
        tx.updatedAt = new Date().toISOString();
        const ev = appendPaymentEvent(
          state,
          tx.id,
          refundRes.accepted ? 'REFUND_COMPLETED' : 'REFUND_REQUESTED',
          refundRecord.refundReference,
          refundRecord.refundStatus,
          refundRecord
        );
        tx.events.unshift(ev);
        state.payments[txIdx] = tx;
      }

      bookings[bkIdx] = {
        ...bk,
        bookingStatus: refundRes.accepted ? 'REFUNDED' : 'REFUND_PENDING',
        paymentStatus: refundRes.accepted ? (cancellationFee > 0 ? 'PARTIALLY_REFUNDED' : 'REFUNDED') : bk.paymentStatus,
      };
      writeFallbackBookings(bookings);
      writePaymentState(state);

      return sendJson(res, 200, { refund: refundRecord, booking: bookings[bkIdx], note: refundRes.note });
    }

    const approveRefundMatch = pathname.match(/^\/api\/refunds\/([^/]+)\/approve$/);
    if (approveRefundMatch && req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const refundId = approveRefundMatch[1];
      const state = readPaymentState();
      const idx = state.refunds.findIndex((r) => r.id === refundId);
      if (idx === -1) return sendJson(res, 404, { error: 'Refund request not found.' });

      state.refunds[idx].refundStatus = 'COMPLETED';
      const bookings = readFallbackBookings();
      const bkIdx = bookings.findIndex((b) => b.id === state.refunds[idx].bookingId);
      if (bkIdx >= 0) {
        bookings[bkIdx].bookingStatus = 'REFUNDED';
        bookings[bkIdx].paymentStatus =
          state.refunds[idx].cancellationFee > 0 ? 'PARTIALLY_REFUNDED' : 'REFUNDED';
        writeFallbackBookings(bookings);
      }
      const txIdx = state.payments.findIndex((p) => p.id === state.refunds[idx].paymentId);
      if (txIdx >= 0) {
        state.payments[txIdx].paymentStatus =
          state.refunds[idx].cancellationFee > 0 ? 'PARTIALLY_REFUNDED' : 'REFUNDED';
        state.payments[txIdx].updatedAt = new Date().toISOString();
        const ev = appendPaymentEvent(
          state,
          state.payments[txIdx].id,
          'ADMIN_REFUND_APPROVED',
          state.refunds[idx].refundReference,
          'COMPLETED',
          state.refunds[idx]
        );
        state.payments[txIdx].events.unshift(ev);
      }
      writePaymentState(state);
      return sendJson(res, 200, { refund: state.refunds[idx] });
    }

    // ==========================================
    // BOOKINGS (PENDING_PAYMENT + DOUBLE-BOOKING SAFE)
    // ==========================================
    if (pathname === '/api/bookings' && req.method === 'GET') {
      const sessionUser = await requireAuth(req, res);
      if (!sessionUser) return;
      if (postgresReady) {
        try {
          const rows = await prisma.booking.findMany({
            where: sessionUser.role === 'ADMIN' ? undefined : { userId: sessionUser.id },
            include: { seats: true, show: { include: { movie: true, screen: true } }, theatre: true },
            orderBy: { createdAt: 'desc' },
          });
          return sendJson(res, 200, { source: 'postgresql', bookings: rows });
        } catch {
          // fallback
        }
      }
      const allBookings = readFallbackBookings();
      const filtered =
        sessionUser.role === 'ADMIN'
          ? allBookings
          : allBookings.filter(
              (b) => b.userId === sessionUser.id || (b.userEmail && b.userEmail === sessionUser.email)
            );
      return sendJson(res, 200, { source: 'fallback', bookings: filtered });
    }

    if (pathname === '/api/bookings' && req.method === 'POST') {
      const { body } = await readRawAndJson(req);
      const securityViolation = assertNoSensitiveCardFields(body);
      if (securityViolation) {
        return sendJson(res, 400, { error: securityViolation });
      }

      const sessionUser = await resolveSessionUser(req);
      const effectiveUserId = sessionUser?.id || body.userId || 'user-demo-1';
      const { showtimeId, seats = [] } = body;
      if (!showtimeId || !Array.isArray(seats) || seats.length === 0) {
        return sendJson(res, 400, { error: 'showtimeId and non-empty seats array are required.' });
      }

      const existing = readFallbackBookings();
      const paymentState = expireStaleLocksInState(readPaymentState());
      const activeLocks = paymentState.seatLocks.filter((lk) => lk.lockStatus === 'ACTIVE');
      const catalog = readCatalogState();
      const catalogHasShow = catalog.showtimes.some((s) => s.id === showtimeId);

      let savedPayload = null;
      if (catalogHasShow) {
        const computed = computeAuthoritativeBookingPricing(catalog, existing, activeLocks, {
          showtimeId,
          seats,
          couponCode: body.couponCode,
          userId: effectiveUserId,
        });
        if (computed.status !== 200) {
          return sendJson(res, computed.status, {
            error: computed.error,
            takenIds: computed.takenIds,
          });
        }
        const seatIds = computed.normalizedSeats.map((s) => s.id);
        const bookingRef = body.bookingRef || `NS-BUK-${Math.floor(1000 + Math.random() * 9000)}`;
        savedPayload = {
          ...body,
          id: body.id || `bk-${Date.now()}`,
          bookingRef,
          userId: effectiveUserId,
          showtimeId,
          movieId: computed.movie?.id || body.movieId,
          movieTitle: computed.movie?.title || body.movieTitle,
          moviePoster: computed.movie?.posterUrl ?? body.moviePoster ?? null,
          theatreId: computed.theatre.id,
          theatreName: computed.theatre.name,
          screenName: computed.screen.name,
          cityName: 'Bukhara, Uzbekistan',
          date: computed.show.date,
          time: computed.show.time,
          format: computed.show.format,
          seats: computed.normalizedSeats,
          subtotal: computed.subtotal,
          convenienceFee: computed.convenienceFee,
          taxes: computed.taxes,
          discount: computed.discount,
          couponCode: computed.couponCode,
          totalAmount: computed.totalAmount,
          currency: 'UZS',
          bookingStatus: body.bookingStatus || 'PENDING_PAYMENT',
          paymentStatus: body.paymentStatus || 'PENDING',
          qrPayload: buildSecureQrPayload(
            bookingRef,
            showtimeId,
            seatIds,
            computed.show.date,
            computed.show.time,
            computed.theatre.name
          ),
          createdAt: new Date().toISOString(),
        };
      } else {
        const seatIds = seats.map((s) => (typeof s === 'string' ? s : s.id));
        const takenSet = new Set();
        for (const bk of existing) {
          if (
            bk.showtimeId === showtimeId &&
            !['CANCELLED', 'EXPIRED', 'REFUNDED'].includes(bk.bookingStatus)
          ) {
            for (const s of bk.seats || []) takenSet.add(s.id);
          }
        }
        for (const lk of activeLocks) {
          if (lk.showId === showtimeId && lk.userId !== effectiveUserId) {
            for (const sid of lk.seatIds || []) takenSet.add(sid);
          }
        }
        const conflicts = seatIds.filter((id) => takenSet.has(id));
        if (conflicts.length > 0) {
          return sendJson(res, 409, {
            error: `Seats already reserved: ${conflicts.join(', ')}`,
            takenIds: conflicts,
          });
        }
        const bookingRef = body.bookingRef || `NS-BUK-${Math.floor(1000 + Math.random() * 9000)}`;
        savedPayload = {
          ...body,
          id: body.id || `bk-${Date.now()}`,
          bookingRef,
          userId: effectiveUserId,
          currency: 'UZS',
          bookingStatus: body.bookingStatus || 'PENDING_PAYMENT',
          paymentStatus: body.paymentStatus || 'PENDING',
          qrPayload: buildSecureQrPayload(
            bookingRef,
            showtimeId,
            seatIds,
            body.date || '',
            body.time || '',
            body.theatreName || ''
          ),
          createdAt: new Date().toISOString(),
        };
      }

      writeFallbackBookings([savedPayload, ...existing]);
      emitSyncEvent(
        'seat:availability_changed',
        {
          showId: showtimeId,
          seatIds: (savedPayload.seats || []).map((s) => s.id),
          action: 'RESERVED',
        },
        { showId: showtimeId }
      );
      return sendJson(res, 201, { source: postgresReady ? 'postgresql+sync' : 'backend-store', booking: savedPayload });
    }

    const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (cancelMatch && req.method === 'POST') {
      const bookingId = cancelMatch[1];
      const updated = readFallbackBookings().map((b) =>
        b.id === bookingId ? { ...b, bookingStatus: 'CANCELLED', paymentStatus: 'REFUNDED' } : b
      );
      writeFallbackBookings(updated);
      return sendJson(res, 200, { ok: true });
    }

    // TMDB Movie Discovery Endpoints (Region: UZ) with graceful fallback
    const safeTmdbList = async (endpoint, params) => {
      try {
        const result = await tmdbFetch(endpoint, params);
        return sendJson(res, 200, {
          ...result.data,
          region: DEFAULT_REGION,
          fetchedAt: new Date().toISOString(),
        });
      } catch (err) {
        return sendJson(res, 200, {
          page: 1,
          results: [],
          total_pages: 0,
          total_results: 0,
          region: DEFAULT_REGION,
          fallback: true,
          warning: err.message,
          fetchedAt: new Date().toISOString(),
        });
      }
    };

    if (pathname === '/api/movies/now-playing') {
      const page = reqUrl.searchParams.get('page') || '1';
      return safeTmdbList('/movie/now_playing', { region: DEFAULT_REGION, page });
    }

    if (pathname === '/api/movies/upcoming') {
      const page = reqUrl.searchParams.get('page') || '1';
      return safeTmdbList('/movie/upcoming', { region: DEFAULT_REGION, page });
    }

    if (pathname === '/api/movies/popular') {
      const page = reqUrl.searchParams.get('page') || '1';
      return safeTmdbList('/movie/popular', { region: DEFAULT_REGION, page });
    }

    if (pathname === '/api/movies/discover') {
      const params = Object.fromEntries(reqUrl.searchParams.entries());
      return safeTmdbList('/discover/movie', {
        region: DEFAULT_REGION,
        watch_region: DEFAULT_REGION,
        ...params,
      });
    }

    if (pathname === '/api/movies/search') {
      const query = reqUrl.searchParams.get('query') || '';
      const page = reqUrl.searchParams.get('page') || '1';
      return safeTmdbList('/search/movie', {
        query,
        region: DEFAULT_REGION,
        include_adult: 'false',
        page,
      });
    }

    const detailMatch = pathname.match(/^\/api\/movies\/([^/]+)$/);
    if (detailMatch) {
      const movieKey = decodeURIComponent(detailMatch[1]);
      if (['now-playing', 'upcoming', 'popular', 'discover', 'search', 'health'].includes(movieKey)) {
        return sendJson(res, 404, { error: 'Not found' });
      }
      const catalog = readCatalogState();
      const catalogMovie = catalog.movies.find(
        (m) => m.id === movieKey || (m.tmdbId && String(m.tmdbId) === movieKey)
      );
      if (catalogMovie) {
        if ((catalogMovie.publishStatus || 'PUBLISHED') !== 'PUBLISHED') {
          const sessionUser = await resolveSessionUser(req);
          if (sessionUser?.role !== 'ADMIN') {
            return sendJson(res, 404, { error: 'Movie not published.' });
          }
        }
        return sendJson(res, 200, { movie: catalogMovie, source: 'catalog' });
      }
      if (/^\d+$/.test(movieKey)) {
        const result = await tmdbFetch(
          `/movie/${movieKey}`,
          { append_to_response: 'credits,videos,watch/providers,release_dates,similar' },
          DETAIL_TTL_MS
        );
        const uzProviders = result.data?.['watch/providers']?.results?.[DEFAULT_REGION] || null;
        return sendJson(res, 200, {
          ...result.data,
          watchProvidersUZ: uzProviders,
          region: DEFAULT_REGION,
          fetchedAt: new Date().toISOString(),
        });
      }
      return sendJson(res, 404, { error: 'Movie not found.' });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || 'Internal server error',
      tmdbConfigured: isTmdbConfigured(),
    });
  }
});

io = new SocketIOServer(server, {
  path: '/socket.io',
  cors: { origin: true, credentials: true },
  transports: ['websocket', 'polling'],
});

io.on('connection', async (socket) => {
  socket.join('public:bukhara');
  const rawToken =
    socket.handshake.auth?.token ||
    extractSessionToken({ headers: socket.handshake.headers || {} });
  const verified = verifySessionToken(rawToken);
  if (verified) {
    const user = await dbFindUserById(verified.sub);
    if (user?.role === 'ADMIN') {
      socket.join('admin:room');
    }
    if (user?.id) {
      socket.join(`user:${user.id}`);
    }
  }

  socket.on('room:join_show', (showId) => {
    if (typeof showId === 'string' && showId.trim()) {
      socket.join(`show:${showId.trim()}`);
    }
  });

  socket.on('room:leave_show', (showId) => {
    if (typeof showId === 'string' && showId.trim()) {
      socket.leave(`show:${showId.trim()}`);
    }
  });
});

server.listen(PORT, '127.0.0.1', async () => {
  await checkPostgresConnection();
  readCatalogState();
  console.log(
    `[NOVA Streams Uzbekistan Server] http://127.0.0.1:${PORT} | Socket.IO Ready | Location: Bukhara, Uzbekistan | TZ: Asia/Tashkent | TMDB Region: ${DEFAULT_REGION}`
  );
  refreshCoreLists();
});
