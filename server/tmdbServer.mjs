import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';
import { PrismaClient } from '@prisma/client';

/**
 * NOVA Streams Uzbekistan Backend Server (Node.js + Prisma + TMDB Proxy)
 * -------------------------------------------------------------------
 * - Enforces single location hierarchy: Uzbekistan -> Bukhara -> Bukhara (UZS).
 * - Enforces strictly two theatres: Ark Cinema (2K / 5.1) & Kino Theatre (4K / 7.1).
 * - Uses PostgreSQL via Prisma with atomic transactions to prevent double booking.
 * - Falls back gracefully to local JSON persistence if PostgreSQL credentials are not yet active.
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
// Always default discovery region to Uzbekistan (UZ)
const DEFAULT_REGION = process.env.TMDB_REGION && process.env.TMDB_REGION !== 'IN' ? process.env.TMDB_REGION : 'UZ';

const prisma = new PrismaClient();
let postgresReady = false;

const FALLBACK_DB_PATH = path.resolve(process.cwd(), 'server', '.cinebook-bookings.json');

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

async function checkPostgresConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    postgresReady = true;
    console.log('[NOVA Streams DB] PostgreSQL connected via Prisma.');
  } catch (err) {
    postgresReady = false;
    console.warn('[NOVA Streams DB] PostgreSQL unavailable, using safe local persistence fallback:', err.code || err.message);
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
    'Cache-Control': 'private, max-age=60',
  });
  res.end(JSON.stringify(payload));
}

async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const BUKHARA_LOCATION = {
  country: 'Uzbekistan',
  countryCode: 'UZ',
  region: 'Bukhara',
  city: 'Bukhara',
  cityId: 'bukhara',
  currency: 'UZS',
};

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = reqUrl.pathname;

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

    // Prevent creation of duplicate or extra theatres
    if (pathname === '/api/theatres' && req.method === 'POST') {
      return sendJson(res, 403, {
        error: 'Only Ark Cinema and Kino Theatre are permitted in Bukhara, Uzbekistan.',
      });
    }

    // Transactional Double-Booking Safe Reservation Endpoint
    if (pathname === '/api/bookings' && req.method === 'GET') {
      if (postgresReady) {
        const rows = await prisma.booking.findMany({
          include: { seats: true, show: { include: { movie: true, screen: true } }, theatre: true },
          orderBy: { createdAt: 'desc' },
        });
        return sendJson(res, 200, { source: 'postgresql', bookings: rows });
      }
      return sendJson(res, 200, { source: 'fallback', bookings: readFallbackBookings() });
    }

    if (pathname === '/api/bookings' && req.method === 'POST') {
      const body = await readRequestBody(req);
      const { showtimeId, seats = [], userId = 'user-demo-1' } = body;

      if (!showtimeId || !Array.isArray(seats) || seats.length === 0) {
        return sendJson(res, 400, { error: 'showtimeId and non-empty seats array are required.' });
      }

      const seatIds = seats.map((s) => s.id);

      if (postgresReady) {
        const result = await prisma.$transaction(async (tx) => {
          const existingTaken = await tx.bookingSeat.findMany({
            where: {
              showId: showtimeId,
              seatId: { in: seatIds },
            },
          });

          if (existingTaken.length > 0) {
            return {
              conflict: true,
              takenIds: existingTaken.map((e) => e.seatId),
            };
          }

          const showRow = await tx.show.findUnique({ where: { id: showtimeId } });
          if (!showRow) {
            return { missingShow: true };
          }

          const created = await tx.booking.create({
            data: {
              bookingRef: body.bookingRef || `CB-${Date.now()}`,
              userId,
              showId: showtimeId,
              theatreId: showRow.theatreId,
              subtotal: Number(body.subtotal || 0),
              convenienceFee: Number(body.convenienceFee || 0),
              taxes: Number(body.taxes || 0),
              discount: Number(body.discount || 0),
              couponCode: body.couponCode || null,
              totalAmount: Number(body.totalAmount || 0),
              currency: 'UZS',
              paymentMethod: String(body.paymentMethod || 'uzcard'),
              qrPayload: String(body.qrPayload || '{}'),
              seats: {
                create: seats.map((s) => ({
                  showId: showtimeId,
                  seatId: s.id,
                  price: Number(s.price || 0),
                })),
              },
            },
            include: { seats: true },
          });

          return { conflict: false, booking: created };
        });

        if (result.conflict) {
          return sendJson(res, 409, {
            error: `Seats already booked: ${result.takenIds.join(', ')}`,
            takenIds: result.takenIds,
          });
        }
        if (result.missingShow) {
          return sendJson(res, 404, { error: 'Show not found in PostgreSQL.' });
        }
        return sendJson(res, 201, { source: 'postgresql', booking: result.booking });
      }

      // Atomic fallback check across persisted bookings
      const existing = readFallbackBookings();
      const takenSet = new Set();
      for (const bk of existing) {
        if (bk.showtimeId === showtimeId && bk.bookingStatus !== 'CANCELLED') {
          for (const s of bk.seats || []) takenSet.add(s.id);
        }
      }
      const conflicts = seatIds.filter((id) => takenSet.has(id));
      if (conflicts.length > 0) {
        return sendJson(res, 409, {
          error: `Seats already reserved: ${conflicts.join(', ')}`,
          takenIds: conflicts,
        });
      }

      const saved = {
        ...body,
        id: body.id || `bk-${Date.now()}`,
        currency: 'UZS',
        createdAt: new Date().toISOString(),
      };
      writeFallbackBookings([saved, ...existing]);
      return sendJson(res, 201, { source: 'fallback', booking: saved });
    }

    const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (cancelMatch && req.method === 'POST') {
      const bookingId = cancelMatch[1];
      if (postgresReady) {
        await prisma.$transaction(async (tx) => {
          await tx.bookingSeat.deleteMany({ where: { bookingId } });
          await tx.booking.update({
            where: { id: bookingId },
            data: { bookingStatus: 'CANCELLED', paymentStatus: 'REFUNDED' },
          });
        });
        return sendJson(res, 200, { ok: true, source: 'postgresql' });
      }
      const updated = readFallbackBookings().map((b) =>
        b.id === bookingId ? { ...b, bookingStatus: 'CANCELLED', paymentStatus: 'REFUNDED' } : b
      );
      writeFallbackBookings(updated);
      return sendJson(res, 200, { ok: true, source: 'fallback' });
    }

    // TMDB Movie Discovery Endpoints (Region: UZ) with graceful fallback
    const safeTmdbList = async (endpoint, params) => {
      try {
        const result = await tmdbFetch(endpoint, params);
        return sendJson(res, 200, { ...result.data, region: DEFAULT_REGION, fetchedAt: new Date().toISOString() });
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

    const detailMatch = pathname.match(/^\/api\/movies\/(\d+)$/);
    if (detailMatch) {
      const tmdbId = detailMatch[1];
      const result = await tmdbFetch(
        `/movie/${tmdbId}`,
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

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || 'Internal server error',
      tmdbConfigured: isTmdbConfigured(),
    });
  }
});

server.listen(PORT, '127.0.0.1', async () => {
  await checkPostgresConnection();
  console.log(
    `[NOVA Streams Uzbekistan Server] http://127.0.0.1:${PORT} | Location: Bukhara, Uzbekistan | TMDB Region: ${DEFAULT_REGION} (configured: ${isTmdbConfigured()})`
  );
  refreshCoreLists();
});
