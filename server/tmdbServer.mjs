import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';

/**
 * CineBook Server-Side TMDB API Proxy & Caching Service
 * -----------------------------------------------------
 * - Keeps TMDB_API_KEY and TMDB_ACCESS_TOKEN strictly server-side.
 * - Configures region=IN and watch_region=IN by default.
 * - Implements in-memory TTL cache + rate-limit handling (429 backoff).
 * - Periodically refreshes now-playing, upcoming, and popular lists.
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
const DEFAULT_REGION = process.env.TMDB_REGION || 'IN';

const cache = new Map();
const LIST_TTL_MS = 30 * 60 * 1000; // 30 minutes
const DETAIL_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

function isConfigured() {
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
  if (!isConfigured()) {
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

  const response = await fetch(url, { headers });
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
  if (!isConfigured()) return;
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
    console.warn('[CineBook TMDB Refresh] Deferred:', err.message);
  }
}

// Refresh cached discovery lists every 30 minutes when credentials are configured
setInterval(refreshCoreLists, LIST_TTL_MS).unref();

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, max-age=120',
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = reqUrl.pathname;

  try {
    if (pathname === '/api/movies/health') {
      return sendJson(res, 200, {
        ok: true,
        tmdbConfigured: isConfigured(),
        region: DEFAULT_REGION,
        cacheEntries: cache.size,
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/movies/now-playing') {
      const page = reqUrl.searchParams.get('page') || '1';
      const result = await tmdbFetch('/movie/now_playing', { region: DEFAULT_REGION, page });
      return sendJson(res, 200, { ...result.data, region: DEFAULT_REGION, fetchedAt: new Date().toISOString() });
    }

    if (pathname === '/api/movies/upcoming') {
      const page = reqUrl.searchParams.get('page') || '1';
      const result = await tmdbFetch('/movie/upcoming', { region: DEFAULT_REGION, page });
      return sendJson(res, 200, { ...result.data, region: DEFAULT_REGION, fetchedAt: new Date().toISOString() });
    }

    if (pathname === '/api/movies/popular') {
      const page = reqUrl.searchParams.get('page') || '1';
      const result = await tmdbFetch('/movie/popular', { region: DEFAULT_REGION, page });
      return sendJson(res, 200, { ...result.data, region: DEFAULT_REGION, fetchedAt: new Date().toISOString() });
    }

    if (pathname === '/api/movies/discover') {
      const params = Object.fromEntries(reqUrl.searchParams.entries());
      const result = await tmdbFetch('/discover/movie', {
        region: DEFAULT_REGION,
        watch_region: DEFAULT_REGION,
        ...params,
      });
      return sendJson(res, 200, { ...result.data, region: DEFAULT_REGION, fetchedAt: new Date().toISOString() });
    }

    if (pathname === '/api/movies/search') {
      const query = reqUrl.searchParams.get('query') || '';
      const page = reqUrl.searchParams.get('page') || '1';
      const result = await tmdbFetch('/search/movie', {
        query,
        region: DEFAULT_REGION,
        include_adult: 'false',
        page,
      });
      return sendJson(res, 200, { ...result.data, region: DEFAULT_REGION, fetchedAt: new Date().toISOString() });
    }

    const detailMatch = pathname.match(/^\/api\/movies\/(\d+)$/);
    if (detailMatch) {
      const tmdbId = detailMatch[1];
      const result = await tmdbFetch(
        `/movie/${tmdbId}`,
        { append_to_response: 'credits,videos,watch/providers,release_dates,similar' },
        DETAIL_TTL_MS
      );
      const inProviders = result.data?.['watch/providers']?.results?.[DEFAULT_REGION] || null;
      return sendJson(res, 200, {
        ...result.data,
        watchProvidersIN: inProviders,
        region: DEFAULT_REGION,
        fetchedAt: new Date().toISOString(),
      });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || 'Internal TMDB proxy error',
      tmdbConfigured: isConfigured(),
    });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `[CineBook API Server] Listening on http://127.0.0.1:${PORT} (TMDB configured: ${isConfigured()})`
  );
  refreshCoreLists();
});
