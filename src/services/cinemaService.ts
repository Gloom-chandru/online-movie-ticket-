import { BUKHARA_LOCATION, MOCK_CITIES } from '@/data/mockCities';
import { generateCityScopedShowtimes, MOCK_THEATRES } from '@/data/mockTheatres';
import { REAL_MOVIES_CATALOG } from '@/data/realMoviesCatalog';
import { authService } from '@/services/authService';
import { queryClient } from '@/services/queryClient';
import {
  City,
  Movie,
  PublishStatus,
  Screen,
  Showtime,
  StreamingListing,
  Theatre,
} from '@/types';

/**
 * Centralized Cinema Service Layer — Bukhara, Uzbekistan
 * ------------------------------------------------------
 * Synchronized in-memory state backed by centralized backend APIs + PostgreSQL + Socket.IO.
 * Initialized with seed data only until /api/catalog/snapshot resolves cleanly.
 */

let syncedMovies: Movie[] | null = null;
let syncedTheatres: Theatre[] | null = null;
let syncedShowtimes: Showtime[] | null = null;
let hasServerSync = false;

function sanitizeMovie(m: Movie): Movie {
  return {
    ...m,
    genres: Array.isArray(m.genres) && m.genres.length > 0 ? m.genres : ['Drama'],
    availableLanguages: Array.isArray(m.availableLanguages)
      ? m.availableLanguages
      : [m.language || 'English'],
    dubbedLanguages: Array.isArray(m.dubbedLanguages) ? m.dubbedLanguages : [],
    formats: Array.isArray(m.formats) ? m.formats : ['2K'],
    theatricalCities: Array.isArray(m.theatricalCities) ? m.theatricalCities : [],
    streamingUZ: Array.isArray(m.streamingUZ) ? m.streamingUZ : [],
    publishStatus: m.publishStatus || 'PUBLISHED',
  };
}

function getMoviesStore(): Movie[] {
  if (syncedMovies) return syncedMovies;
  return REAL_MOVIES_CATALOG.map(sanitizeMovie);
}

function getTheatresStore(): Theatre[] {
  if (syncedTheatres) return syncedTheatres;
  return MOCK_THEATRES;
}

function getShowtimesStore(): Showtime[] {
  if (syncedShowtimes) return syncedShowtimes;
  syncedShowtimes = generateCityScopedShowtimes(getMoviesStore());
  return syncedShowtimes;
}

export interface CatalogSnapshotResponse {
  source: string;
  movies: Movie[];
  theatres: Theatre[];
  showtimes: Showtime[];
  offers?: unknown[];
  updatedAt: string;
  serverTime: string;
}

export const cinemaService = {
  isServerSynced(): boolean {
    return hasServerSync;
  },

  applyCatalogSnapshot(snapshot: {
    movies: Movie[];
    theatres: Theatre[];
    showtimes: Showtime[];
  }): void {
    syncedMovies = snapshot.movies.map(sanitizeMovie);
    syncedTheatres = snapshot.theatres;
    syncedShowtimes = snapshot.showtimes;
    hasServerSync = true;
  },

  async fetchCatalogSnapshot(includeDrafts = false): Promise<CatalogSnapshotResponse> {
    const qs = includeDrafts ? '?includeDrafts=true' : '';
    const res = await fetch(`/api/catalog/snapshot${qs}`, {
      credentials: 'include',
      headers: includeDrafts ? { ...authService.getAuthHeaders() } : {},
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch catalog snapshot (${res.status})`);
    }
    const json = (await res.json()) as CatalogSnapshotResponse;
    this.applyCatalogSnapshot(json);
    return json;
  },

  getCities(): City[] {
    return MOCK_CITIES;
  },

  getDefaultLocation(): City {
    return BUKHARA_LOCATION;
  },

  getMovies(): Movie[] {
    return getMoviesStore();
  },

  getMovieById(id: string): Movie | undefined {
    return getMoviesStore().find((m) => m.id === id);
  },

  async createMovieApi(
    payload: Partial<Movie>
  ): Promise<{ ok: true; movie: Movie } | { ok: false; error: string }> {
    const res = await fetch('/api/admin/movies', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { movie?: Movie; error?: string };
    if (!res.ok || !json.movie) {
      return { ok: false, error: json.error || 'Unable to create movie.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, movie: sanitizeMovie(json.movie) };
  },

  async updateMovieApi(
    id: string,
    payload: Partial<Movie>
  ): Promise<{ ok: true; movie: Movie } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/movies/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { movie?: Movie; error?: string };
    if (!res.ok || !json.movie) {
      return { ok: false, error: json.error || 'Unable to update movie.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, movie: sanitizeMovie(json.movie) };
  },

  async publishMovieApi(
    id: string,
    publishStatus: PublishStatus
  ): Promise<{ ok: true; movie: Movie } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/movies/${encodeURIComponent(id)}/publish`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify({ publishStatus }),
    });
    const json = (await res.json()) as { movie?: Movie; error?: string };
    if (!res.ok || !json.movie) {
      return { ok: false, error: json.error || 'Unable to update publish status.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, movie: sanitizeMovie(json.movie) };
  },

  async updateMovieStreamingApi(
    id: string,
    streamingUZ: StreamingListing[],
    status?: Movie['status']
  ): Promise<{ ok: true; movie: Movie } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/movies/${encodeURIComponent(id)}/streaming`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify({ streamingUZ, status }),
    });
    const json = (await res.json()) as { movie?: Movie; error?: string };
    if (!res.ok || !json.movie) {
      return { ok: false, error: json.error || 'Unable to update streaming providers.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, movie: sanitizeMovie(json.movie) };
  },

  async deleteMovieApi(id: string): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch(`/api/admin/movies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { ...authService.getAuthHeaders() },
    });
    if (!res.ok) {
      const json = (await res.json()) as { error?: string };
      return { ok: false, error: json.error || 'Failed to delete movie.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true };
  },

  getTheatres(): Theatre[] {
    return getTheatresStore();
  },

  getTheatreById(id: string): Theatre | undefined {
    return getTheatresStore().find((t) => t.id === id);
  },

  async createTheatreApi(
    payload: Partial<Theatre> & { defaultScreenName?: string }
  ): Promise<{ ok: true; theatre: Theatre } | { ok: false; error: string }> {
    const res = await fetch('/api/admin/theatres', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { theatre?: Theatre; error?: string };
    if (!res.ok || !json.theatre) {
      return { ok: false, error: json.error || 'Unable to create theatre.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, theatre: json.theatre };
  },

  async updateTheatreApi(
    id: string,
    payload: Partial<Theatre>
  ): Promise<{ ok: true; theatre: Theatre } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/theatres/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { theatre?: Theatre; error?: string };
    if (!res.ok || !json.theatre) {
      return { ok: false, error: json.error || 'Unable to update theatre.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, theatre: json.theatre };
  },

  async addScreenToTheatreApi(
    theatreId: string,
    payload: Partial<Screen> & { rowsCount?: number }
  ): Promise<{ ok: true; screen: Screen } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/theatres/${encodeURIComponent(theatreId)}/screens`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { screen?: Screen; error?: string };
    if (!res.ok || !json.screen) {
      return { ok: false, error: json.error || 'Unable to add screen.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, screen: json.screen };
  },

  async updateScreenLayoutApi(
    screenId: string,
    payload: Partial<Screen>
  ): Promise<{ ok: true; screen: Screen } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/screens/${encodeURIComponent(screenId)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { screen?: Screen; error?: string };
    if (!res.ok || !json.screen) {
      return { ok: false, error: json.error || 'Unable to update screen layout.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, screen: json.screen };
  },

  getShowtimes(filters?: {
    movieId?: string;
    date?: string;
    theatreId?: string;
  }): Showtime[] {
    const all = getShowtimesStore();
    return all.filter((s) => {
      if (filters?.movieId && s.movieId !== filters.movieId) return false;
      if (filters?.date && s.date !== filters.date) return false;
      if (filters?.theatreId && s.theatreId !== filters.theatreId) return false;
      return true;
    });
  },

  getShowtimeById(id: string): {
    showtime: Showtime;
    movie: Movie;
    theatre: Theatre;
    screen: Screen;
  } | null {
    const showtime = getShowtimesStore().find((s) => s.id === id);
    if (!showtime) return null;
    const movie = getMoviesStore().find((m) => m.id === showtime.movieId);
    const theatre = getTheatresStore().find((t) => t.id === showtime.theatreId);
    const screen = theatre?.screens.find((sc) => sc.id === showtime.screenId);
    if (!movie || !theatre || !screen) return null;
    return { showtime, movie, theatre, screen };
  },

  async createShowtimeApi(
    payload: Partial<Showtime>
  ): Promise<{ ok: true; showtime: Showtime } | { ok: false; error: string }> {
    const res = await fetch('/api/admin/shows', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { showtime?: Showtime; error?: string };
    if (!res.ok || !json.showtime) {
      return { ok: false, error: json.error || 'Unable to schedule showtime.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, showtime: json.showtime };
  },

  async updateShowtimeApi(
    showtimeId: string,
    payload: Partial<Showtime>
  ): Promise<{ ok: true; showtime: Showtime } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/shows/${encodeURIComponent(showtimeId)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { showtime?: Showtime; error?: string };
    if (!res.ok || !json.showtime) {
      return { ok: false, error: json.error || 'Unable to update showtime.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, showtime: json.showtime };
  },

  async cancelShowtimeApi(
    showtimeId: string,
    reason?: string
  ): Promise<{ ok: true; notifiedCustomers: number } | { ok: false; error: string }> {
    const res = await fetch(`/api/admin/shows/${encodeURIComponent(showtimeId)}/cancel`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authService.getAuthHeaders() },
      body: JSON.stringify({ reason }),
    });
    const json = (await res.json()) as { notifiedCustomers?: number; error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error || 'Unable to cancel showtime.' };
    }
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return { ok: true, notifiedCustomers: json.notifiedCustomers ?? 0 };
  },

  markSeatsOccupied(showtimeId: string, seatIds: string[]): void {
    const list = getShowtimesStore();
    syncedShowtimes = list.map((s) => {
      if (s.id !== showtimeId) return s;
      const occupied = Array.from(new Set([...s.occupiedSeatIds, ...seatIds]));
      return { ...s, occupiedSeatIds: occupied };
    });
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
  },

  releaseSeats(showtimeId: string, seatIds: string[]): void {
    const list = getShowtimesStore();
    const releaseSet = new Set(seatIds);
    syncedShowtimes = list.map((s) => {
      if (s.id !== showtimeId) return s;
      return {
        ...s,
        occupiedSeatIds: s.occupiedSeatIds.filter((id) => !releaseSet.has(id)),
      };
    });
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
  },
};
