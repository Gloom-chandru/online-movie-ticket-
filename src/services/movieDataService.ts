import { REAL_MOVIES_CATALOG } from '@/data/realMoviesCatalog';
import { readStorage, writeStorage } from '@/services/storage';
import {
  Movie,
  MovieReminder,
  MovieStatus,
  StreamingAvailabilityType,
  StreamingListing,
} from '@/types';

const REMINDERS_KEY = 'cinebook_movie_reminders_uz_v5';
const TMDB_CACHE_KEY = 'cinebook_tmdb_cache_uz_v5';
const CACHE_TTL_MS = 30 * 60 * 1000;

export const TMDB_LANGUAGE_MAP: Record<string, string> = {
  uz: 'Uzbek',
  ru: 'Russian',
  en: 'English',
  ta: 'Tamil',
  te: 'Telugu',
  hi: 'Hindi',
  ml: 'Malayalam',
  kn: 'Kannada',
  ko: 'Korean',
  ja: 'Japanese',
  zh: 'Chinese',
  es: 'Spanish',
  fr: 'French',
};

export const TMDB_GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  53: 'Thriller',
  10752: 'War',
};

export interface TmdbSyncState {
  tmdbConnected: boolean;
  postgresConnected: boolean;
  loading: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  region: string;
}

interface TmdbListItem {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  original_language: string;
  genre_ids?: number[];
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
}

interface CachedTmdbPayload {
  expiresAt: number;
  movies: Movie[];
  syncedAt: string;
}

function mapTmdbItem(item: TmdbListItem, status: MovieStatus): Movie {
  const langName = TMDB_LANGUAGE_MAP[item.original_language] ?? item.original_language.toUpperCase();
  const genres = (item.genre_ids ?? []).map((gid) => TMDB_GENRE_MAP[gid]).filter(Boolean);
  const relDate = item.release_date && item.release_date.trim() ? item.release_date : null;
  const releaseYear = relDate ? Number(relDate.slice(0, 4)) : null;

  const industry: Movie['industry'] =
    item.original_language === 'uz'
      ? 'Uzbek'
      : ['ta', 'te', 'hi', 'ml', 'kn'].includes(item.original_language)
      ? 'Indian'
      : 'International';

  return {
    id: `tmdb-${item.id}`,
    tmdbId: item.id,
    title: item.title,
    originalTitle: item.original_title || item.title,
    tagline: '',
    synopsis: item.overview || 'Official synopsis pending from distributor.',
    industry,
    genres: genres.length > 0 ? genres : ['Drama'],
    language: langName,
    availableLanguages: [langName],
    dubbedLanguages: [],
    rating:
      typeof item.vote_average === 'number' && item.vote_average > 0
        ? Number(item.vote_average.toFixed(1))
        : null,
    ratingSource: 'TMDB',
    votesCount: item.vote_count ? item.vote_count.toLocaleString() : null,
    durationMinutes: null,
    releaseDate: relDate,
    releaseDateConfirmed: Boolean(relDate),
    releaseYear,
    certificate: null,
    status,
    trending: (item.popularity ?? 0) > 50,
    recommended: (item.vote_average ?? 0) >= 7.0,
    formats: ['4K • Dolby 7.1', '2K • Dolby 5.1'],
    director: null,
    productionCompanies: [],
    cast: [],
    trailerYoutubeKey: null,
    trailerOfficialUrl: `https://www.themoviedb.org/movie/${item.id}`,
    posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
    backdropUrl: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : null,
    accentHex: '#D6B46A',
    popularityScore: Math.min(99, Math.round(item.popularity ?? 75)),
    theatricalCities: status === 'now_showing' ? ['bukhara'] : [],
    streamingUZ: [],
    similarMovieIds: [],
    reviews: [],
    lastUpdatedAt: new Date().toISOString().slice(0, 10),
    dataSource: 'TMDB_LIVE',
  };
}

export function mapTmdbWatchProvidersUZ(
  uzData: Record<string, Array<{ provider_name: string }>> | null | undefined,
  tmdbId: number
): StreamingListing[] {
  if (!uzData) return [];
  const types: { key: string; mapped: StreamingAvailabilityType }[] = [
    { key: 'flatrate', mapped: 'subscription' },
    { key: 'rent', mapped: 'rental' },
    { key: 'buy', mapped: 'purchase' },
    { key: 'ads', mapped: 'free_with_ads' },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const listings: StreamingListing[] = [];
  const seen = new Set<string>();

  for (const t of types) {
    const entries = uzData[t.key] ?? [];
    for (const entry of entries) {
      const provider = entry.provider_name;
      const dedupeKey = `${provider}:${t.mapped}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      listings.push({
        provider,
        region: 'UZ',
        availabilityType: t.mapped,
        officialUrl: `https://www.themoviedb.org/movie/${tmdbId}/watch?locale=UZ`,
        verifiedRegion: true,
        lastVerifiedAt: today,
      });
    }
  }
  return listings;
}

export interface ParsedSearchIntent {
  textTokens: string[];
  language?: string;
  genre?: string;
  status?: MovieStatus;
  provider?: string;
  year?: number;
  industry?: 'Uzbek' | 'Indian' | 'International';
}

const KNOWN_LANGUAGES = [
  'Uzbek',
  'English',
  'Russian',
  'Tamil',
  'Telugu',
  'Hindi',
  'Malayalam',
  'Korean',
  'Japanese',
  'Spanish',
  'French',
];

const KNOWN_GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Horror',
  'Thriller',
  'Romance',
  'Sci-Fi',
  'Fantasy',
  'Crime',
  'Animation',
  'Documentary',
];

const KNOWN_PROVIDERS = ['Netflix', 'Apple TV+', 'Klassiki', 'Amazon Prime Video'];

export function parseSmartSearchQuery(raw: string): ParsedSearchIntent {
  const q = raw.trim().toLowerCase();
  if (!q) return { textTokens: [] };

  const intent: ParsedSearchIntent = { textTokens: [] };

  if (q.includes('hollywood')) {
    intent.language = 'English';
    intent.industry = 'International';
  }

  for (const lang of KNOWN_LANGUAGES) {
    if (q.includes(lang.toLowerCase())) {
      intent.language = lang;
      break;
    }
  }

  for (const genre of KNOWN_GENRES) {
    if (q.includes(genre.toLowerCase())) {
      intent.genre = genre;
      break;
    }
  }

  for (const prov of KNOWN_PROVIDERS) {
    if (q.includes(prov.toLowerCase())) {
      intent.provider = prov;
      intent.status = 'streaming';
      break;
    }
  }

  if (q.includes('upcoming') || q.includes('releasing soon')) {
    intent.status = 'upcoming';
  } else if (q.includes('streaming') || q.includes('ott')) {
    intent.status = 'streaming';
  } else if (q.includes('now showing') || q.includes('currently showing') || q.includes('bukhara')) {
    intent.status = 'now_showing';
  }

  const yearMatch = q.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch) intent.year = Number(yearMatch[1]);

  const stopWords = new Set([
    'movies',
    'movie',
    'films',
    'film',
    'latest',
    'new',
    'in',
    'on',
    'uzbekistan',
    'bukhara',
    'currently',
    'showing',
    'releasing',
    'streaming',
    'upcoming',
    'ott',
    'hollywood',
    'theatres',
    'theaters',
    ...(intent.language ? [intent.language.toLowerCase()] : []),
    ...(intent.genre ? [intent.genre.toLowerCase()] : []),
    ...(intent.year ? [String(intent.year)] : []),
  ]);

  const tokens = q
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  intent.textTokens = intent.provider
    ? tokens.filter((t) => !intent.provider!.toLowerCase().includes(t))
    : tokens;

  return intent;
}

export const movieDataService = {
  getReferenceMovies(): Movie[] {
    return REAL_MOVIES_CATALOG;
  },

  async fetchLiveTmdbCatalog(forceRefresh = false): Promise<{
    movies: Movie[];
    state: TmdbSyncState;
  }> {
    if (!forceRefresh) {
      const cached = readStorage<CachedTmdbPayload | null>(TMDB_CACHE_KEY, null);
      if (cached && cached.expiresAt > Date.now() && Array.isArray(cached.movies) && cached.movies.length > 0) {
        const sanitized = cached.movies.map((m) => ({
          ...m,
          genres: Array.isArray(m.genres) && m.genres.length > 0 ? m.genres : ['Drama'],
          theatricalCities: Array.isArray(m.theatricalCities) ? m.theatricalCities : [],
          streamingUZ: Array.isArray(m.streamingUZ) ? m.streamingUZ : [],
          formats: Array.isArray(m.formats) ? m.formats : ['2K'],
        }));
        return {
          movies: sanitized,
          state: {
            tmdbConnected: true,
            postgresConnected: false,
            loading: false,
            lastSyncedAt: cached.syncedAt,
            error: null,
            region: 'UZ',
          },
        };
      }
    }

    try {
      const healthRes = await fetch('/api/movies/health');
      if (!healthRes.ok) {
        throw new Error('Backend server not running');
      }
      const health = (await healthRes.json()) as {
        tmdbConfigured?: boolean;
        postgresConnected?: boolean;
        region?: string;
      };
      if (!health.tmdbConfigured) {
        return {
          movies: [],
          state: {
            tmdbConnected: false,
            postgresConnected: Boolean(health.postgresConnected),
            loading: false,
            lastSyncedAt: null,
            error: null,
            region: health.region ?? 'UZ',
          },
        };
      }

      const [nowRes, upRes, uzRes, ottRes] = await Promise.all([
        fetch('/api/movies/now-playing?page=1'),
        fetch('/api/movies/upcoming?page=1'),
        fetch('/api/movies/discover?with_original_language=uz&sort_by=popularity.desc'),
        fetch('/api/movies/popular?page=1'),
      ]);

      if (!nowRes.ok || !upRes.ok) {
        throw new Error('TMDB API request failed or rate-limited');
      }

      const [nowJson, upJson, uzJson, ottJson] = await Promise.all([
        nowRes.json() as Promise<{ results?: TmdbListItem[] }>,
        upRes.json() as Promise<{ results?: TmdbListItem[] }>,
        uzRes.ok ? (uzRes.json() as Promise<{ results?: TmdbListItem[] }>) : Promise.resolve({ results: [] }),
        ottRes.ok ? (ottRes.json() as Promise<{ results?: TmdbListItem[] }>) : Promise.resolve({ results: [] }),
      ]);

      // Deduplicate by TMDB movie ID
      const mergedMap = new Map<number, Movie>();
      (nowJson.results ?? []).slice(0, 14).forEach((it) => {
        mergedMap.set(it.id, mapTmdbItem(it, 'now_showing'));
      });
      (upJson.results ?? []).slice(0, 14).forEach((it) => {
        if (!mergedMap.has(it.id)) mergedMap.set(it.id, mapTmdbItem(it, 'upcoming'));
      });
      (uzJson.results ?? []).slice(0, 8).forEach((it) => {
        if (!mergedMap.has(it.id)) mergedMap.set(it.id, mapTmdbItem(it, 'streaming'));
      });
      (ottJson.results ?? []).slice(0, 10).forEach((it) => {
        if (!mergedMap.has(it.id)) mergedMap.set(it.id, mapTmdbItem(it, 'streaming'));
      });

      const liveMovies = Array.from(mergedMap.values());
      const syncedAt = new Date().toISOString();
      writeStorage(TMDB_CACHE_KEY, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        movies: liveMovies,
        syncedAt,
      });

      return {
        movies: liveMovies,
        state: {
          tmdbConnected: true,
          postgresConnected: Boolean(health.postgresConnected),
          loading: false,
          lastSyncedAt: syncedAt,
          error: null,
          region: 'UZ',
        },
      };
    } catch (err) {
      return {
        movies: [],
        state: {
          tmdbConnected: false,
          postgresConnected: false,
          loading: false,
          lastSyncedAt: null,
          error: err instanceof Error ? err.message : 'Unable to reach NOVA Streams API server',
          region: 'UZ',
        },
      };
    }
  },

  async fetchLiveMovieEnrichment(tmdbId: number): Promise<Partial<Movie> | null> {
    try {
      const res = await fetch(`/api/movies/${tmdbId}`);
      if (!res.ok) return null;
      const data = await res.json();

      const director =
        data.credits?.crew?.find((c: { job: string }) => c.job === 'Director')?.name ?? null;
      const cast = (data.credits?.cast ?? []).slice(0, 8).map(
        (c: { name: string; character: string; profile_path: string | null }) => ({
          name: c.name,
          role: c.character || 'Cast',
          profileUrl: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null,
        })
      );
      const trailer = (data.videos?.results ?? []).find(
        (v: { site: string; type: string }) => v.site === 'YouTube' && v.type === 'Trailer'
      );
      const streamingUZ = mapTmdbWatchProvidersUZ(data.watchProvidersUZ, tmdbId);
      const productionCompanies = (data.production_companies ?? []).map(
        (p: { name: string }) => p.name
      );

      const uzCert =
        data.release_dates?.results
          ?.find((r: { iso_3166_1: string }) => r.iso_3166_1 === 'UZ')
          ?.release_dates?.find((d: { certification: string }) => d.certification)?.certification ??
        null;

      return {
        durationMinutes: data.runtime || null,
        director,
        cast,
        productionCompanies,
        certificate: uzCert,
        trailerYoutubeKey: trailer?.key ?? null,
        trailerOfficialUrl: trailer?.key
          ? `https://www.youtube.com/watch?v=${trailer.key}`
          : `https://www.themoviedb.org/movie/${tmdbId}`,
        streamingUZ,
      };
    } catch {
      return null;
    }
  },

  async searchTmdbOnline(query: string): Promise<Movie[]> {
    try {
      const res = await fetch(`/api/movies/search?query=${encodeURIComponent(query)}`);
      if (!res.ok) return [];
      const data = (await res.json()) as { results?: TmdbListItem[] };
      const seen = new Set<number>();
      return (data.results ?? [])
        .filter((it) => {
          if (seen.has(it.id)) return false;
          seen.add(it.id);
          return true;
        })
        .slice(0, 12)
        .map((item) => {
          const today = new Date().toISOString().slice(0, 10);
          const status: MovieStatus =
            item.release_date && item.release_date > today ? 'upcoming' : 'streaming';
          return mapTmdbItem(item, status);
        });
    } catch {
      return [];
    }
  },

  getReminders(): MovieReminder[] {
    return readStorage<MovieReminder[]>(REMINDERS_KEY, []);
  },

  toggleReminder(movie: Movie): { reminders: MovieReminder[]; added: boolean } {
    const current = this.getReminders();
    const exists = current.some((r) => r.movieId === movie.id);
    const updated = exists
      ? current.filter((r) => r.movieId !== movie.id)
      : [
          {
            movieId: movie.id,
            movieTitle: movie.title,
            releaseDate: movie.releaseDate,
            language: movie.language,
            createdAt: new Date().toISOString(),
          },
          ...current,
        ];
    writeStorage(REMINDERS_KEY, updated);
    return { reminders: updated, added: !exists };
  },
};
