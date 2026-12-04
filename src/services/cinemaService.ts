import { BUKHARA_LOCATION, MOCK_CITIES } from '@/data/mockCities';
import { generateCityScopedShowtimes, MOCK_THEATRES } from '@/data/mockTheatres';
import { REAL_MOVIES_CATALOG } from '@/data/realMoviesCatalog';
import { readStorage, writeStorage } from '@/services/storage';
import { City, Movie, Screen, SeatCategory, Showtime, Theatre } from '@/types';

/**
 * Cinema Service Layer — Bukhara, Uzbekistan
 * ------------------------------------------
 * Strictly enforces Uzbekistan -> Bukhara -> Bukhara and the two authorized theatres:
 * 1. Ark Cinema (2K Projection | Dolby 5.1)
 * 2. Kino Theatre (4K Projection | Dolby 7.1)
 */

const STORAGE_MOVIES_KEY = 'cinebook_movies_uz_v5';
const STORAGE_THEATRES_KEY = 'cinebook_theatres_uz_v5';
const STORAGE_SHOWTIMES_KEY = 'cinebook_showtimes_uz_v5';

const ALLOWED_THEATRE_IDS = new Set(['ark-cinema-bukhara', 'kino-theatre-bukhara']);

function sanitizeMovie(m: Movie): Movie {
  return {
    ...m,
    genres: Array.isArray(m.genres) && m.genres.length > 0 ? m.genres : ['Drama'],
    availableLanguages: Array.isArray(m.availableLanguages) ? m.availableLanguages : [m.language || 'English'],
    dubbedLanguages: Array.isArray(m.dubbedLanguages) ? m.dubbedLanguages : [],
    formats: Array.isArray(m.formats) ? m.formats : ['2K'],
    theatricalCities: Array.isArray(m.theatricalCities) ? m.theatricalCities : [],
    streamingUZ: Array.isArray(m.streamingUZ) ? m.streamingUZ : [],
  };
}

function getInitializedMovies(): Movie[] {
  const cached = readStorage<Movie[] | null>(STORAGE_MOVIES_KEY, null);
  if (Array.isArray(cached) && cached.length > 0) return cached.map(sanitizeMovie);
  writeStorage(STORAGE_MOVIES_KEY, REAL_MOVIES_CATALOG);
  return REAL_MOVIES_CATALOG;
}

function getInitializedTheatres(): Theatre[] {
  const cached = readStorage<Theatre[] | null>(STORAGE_THEATRES_KEY, null);
  if (
    cached &&
    cached.length === 2 &&
    cached.every((t) => ALLOWED_THEATRE_IDS.has(t.id))
  ) {
    return cached;
  }
  writeStorage(STORAGE_THEATRES_KEY, MOCK_THEATRES);
  return MOCK_THEATRES;
}

function getInitializedShowtimes(): Showtime[] {
  const cached = readStorage<Showtime[] | null>(STORAGE_SHOWTIMES_KEY, null);
  const todayStr = new Date().toISOString().slice(0, 10);
  if (cached && cached.length > 0 && cached.some((s) => s.date === todayStr)) {
    return cached;
  }
  const fresh = generateCityScopedShowtimes(getInitializedMovies());
  writeStorage(STORAGE_SHOWTIMES_KEY, fresh);
  return fresh;
}

export const cinemaService = {
  getCities(): City[] {
    return MOCK_CITIES;
  },

  getDefaultLocation(): City {
    return BUKHARA_LOCATION;
  },

  getMovies(): Movie[] {
    return getInitializedMovies();
  },

  getMovieById(id: string): Movie | undefined {
    return getInitializedMovies().find((m) => m.id === id);
  },

  saveMovie(movie: Movie): Movie[] {
    const movies = getInitializedMovies();
    const idx = movies.findIndex(
      (m) => m.id === movie.id || (movie.tmdbId && m.tmdbId === movie.tmdbId)
    );
    const updated =
      idx >= 0 ? movies.map((m, i) => (i === idx ? movie : m)) : [movie, ...movies];
    writeStorage(STORAGE_MOVIES_KEY, updated);
    return updated;
  },

  deleteMovie(id: string): Movie[] {
    const updated = getInitializedMovies().filter((m) => m.id !== id);
    writeStorage(STORAGE_MOVIES_KEY, updated);
    return updated;
  },

  getTheatres(): Theatre[] {
    return getInitializedTheatres();
  },

  getTheatreById(id: string): Theatre | undefined {
    return getInitializedTheatres().find((t) => t.id === id);
  },

  /**
   * Prevents accidental duplicate theatre creation; only Ark Cinema & Kino Theatre are editable.
   */
  saveTheatre(theatre: Theatre): Theatre[] {
    const list = getInitializedTheatres();
    if (!ALLOWED_THEATRE_IDS.has(theatre.id)) {
      return list;
    }
    const updated = list.map((t) => (t.id === theatre.id ? theatre : t));
    writeStorage(STORAGE_THEATRES_KEY, updated);
    return updated;
  },

  updateScreenRowCategories(
    theatreId: string,
    screenId: string,
    rowCategories: Record<string, SeatCategory>
  ): Theatre[] {
    const list = getInitializedTheatres();
    const updated = list.map((t) => {
      if (t.id !== theatreId) return t;
      return {
        ...t,
        screens: t.screens.map((s) =>
          s.id === screenId ? { ...s, rowCategories } : s
        ),
      };
    });
    writeStorage(STORAGE_THEATRES_KEY, updated);
    return updated;
  },

  addScreenToTheatre(theatreId: string, screen: Screen): Theatre[] {
    const list = getInitializedTheatres();
    const updated = list.map((t) => {
      if (t.id !== theatreId) return t;
      if (t.screens.some((s) => s.name.toLowerCase() === screen.name.toLowerCase())) {
        return t;
      }
      return { ...t, screens: [...t.screens, screen] };
    });
    writeStorage(STORAGE_THEATRES_KEY, updated);
    return updated;
  },

  getShowtimes(filters?: {
    movieId?: string;
    date?: string;
    theatreId?: string;
  }): Showtime[] {
    const all = getInitializedShowtimes();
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
    const showtime = getInitializedShowtimes().find((s) => s.id === id);
    if (!showtime) return null;
    const movie = getInitializedMovies().find((m) => m.id === showtime.movieId);
    const theatre = getInitializedTheatres().find((t) => t.id === showtime.theatreId);
    const screen = theatre?.screens.find((sc) => sc.id === showtime.screenId);
    if (!movie || !theatre || !screen) return null;
    return { showtime, movie, theatre, screen };
  },

  createShowtime(showtime: Showtime): Showtime[] {
    const list = getInitializedShowtimes();
    const updated = [showtime, ...list];
    writeStorage(STORAGE_SHOWTIMES_KEY, updated);
    return updated;
  },

  updateShowtimePrices(
    showtimeId: string,
    prices: Record<SeatCategory, number>
  ): Showtime[] {
    const list = getInitializedShowtimes();
    const updated = list.map((s) => (s.id === showtimeId ? { ...s, prices } : s));
    writeStorage(STORAGE_SHOWTIMES_KEY, updated);
    return updated;
  },

  markSeatsOccupied(showtimeId: string, seatIds: string[]): void {
    const list = getInitializedShowtimes();
    const updated = list.map((s) => {
      if (s.id !== showtimeId) return s;
      const occupied = Array.from(new Set([...s.occupiedSeatIds, ...seatIds]));
      return { ...s, occupiedSeatIds: occupied };
    });
    writeStorage(STORAGE_SHOWTIMES_KEY, updated);
  },

  releaseSeats(showtimeId: string, seatIds: string[]): void {
    const list = getInitializedShowtimes();
    const releaseSet = new Set(seatIds);
    const updated = list.map((s) => {
      if (s.id !== showtimeId) return s;
      return {
        ...s,
        occupiedSeatIds: s.occupiedSeatIds.filter((id) => !releaseSet.has(id)),
      };
    });
    writeStorage(STORAGE_SHOWTIMES_KEY, updated);
  },
};
