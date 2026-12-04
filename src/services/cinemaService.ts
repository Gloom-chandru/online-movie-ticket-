import { MOCK_CITIES } from '@/data/mockCities';
import { MOCK_MOVIES } from '@/data/mockMovies';
import { generateInitialShowtimes, MOCK_THEATRES } from '@/data/mockTheatres';
import { readStorage, writeStorage } from '@/services/storage';
import { City, Movie, Screen, SeatCategory, Showtime, Theatre } from '@/types';

/**
 * Cinema Service Layer (Mock implementation)
 * -----------------------------------------
 * Replace these functions with REST/GraphQL calls to Node.js + Express + Prisma API
 * and Socket.IO subscriptions for live seat occupancy updates.
 */

const STORAGE_MOVIES_KEY = 'cinebook_movies_v2';
const STORAGE_THEATRES_KEY = 'cinebook_theatres_v1';
const STORAGE_SHOWTIMES_KEY = 'cinebook_showtimes_v1';

function getInitializedMovies(): Movie[] {
  const cached = readStorage<Movie[] | null>(STORAGE_MOVIES_KEY, null);
  if (cached && cached.length > 0) return cached;
  writeStorage(STORAGE_MOVIES_KEY, MOCK_MOVIES);
  return MOCK_MOVIES;
}

function getInitializedTheatres(): Theatre[] {
  const cached = readStorage<Theatre[] | null>(STORAGE_THEATRES_KEY, null);
  if (cached && cached.length > 0) return cached;
  writeStorage(STORAGE_THEATRES_KEY, MOCK_THEATRES);
  return MOCK_THEATRES;
}

function getInitializedShowtimes(): Showtime[] {
  const cached = readStorage<Showtime[] | null>(STORAGE_SHOWTIMES_KEY, null);
  const todayStr = new Date().toISOString().slice(0, 10);
  // Regenerate showtimes if none cached or if cached dates are stale
  if (cached && cached.length > 0 && cached.some((s) => s.date === todayStr)) {
    return cached;
  }
  const movies = getInitializedMovies().filter((m) => m.status === 'now_showing');
  const fresh = generateInitialShowtimes(movies.map((m) => m.id));
  writeStorage(STORAGE_SHOWTIMES_KEY, fresh);
  return fresh;
}

export const cinemaService = {
  getCities(): City[] {
    return MOCK_CITIES;
  },

  getMovies(): Movie[] {
    return getInitializedMovies();
  },

  getMovieById(id: string): Movie | undefined {
    return getInitializedMovies().find((m) => m.id === id);
  },

  saveMovie(movie: Movie): Movie[] {
    const movies = getInitializedMovies();
    const idx = movies.findIndex((m) => m.id === movie.id);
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

  getTheatres(cityId?: string): Theatre[] {
    const all = getInitializedTheatres();
    if (!cityId || cityId === 'all') return all;
    return all.filter((t) => t.cityId === cityId);
  },

  getTheatreById(id: string): Theatre | undefined {
    return getInitializedTheatres().find((t) => t.id === id);
  },

  saveTheatre(theatre: Theatre): Theatre[] {
    const list = getInitializedTheatres();
    const idx = list.findIndex((t) => t.id === theatre.id);
    const updated = idx >= 0 ? list.map((t, i) => (i === idx ? theatre : t)) : [theatre, ...list];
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
    const updated = list.map((t) =>
      t.id === theatreId ? { ...t, screens: [...t.screens, screen] } : t
    );
    writeStorage(STORAGE_THEATRES_KEY, updated);
    return updated;
  },

  getShowtimes(filters?: {
    movieId?: string;
    cityId?: string;
    date?: string;
    theatreId?: string;
  }): Showtime[] {
    const all = getInitializedShowtimes();
    const theatres = getInitializedTheatres();
    return all.filter((s) => {
      if (filters?.movieId && s.movieId !== filters.movieId) return false;
      if (filters?.date && s.date !== filters.date) return false;
      if (filters?.theatreId && s.theatreId !== filters.theatreId) return false;
      if (filters?.cityId) {
        const th = theatres.find((t) => t.id === s.theatreId);
        if (!th || th.cityId !== filters.cityId) return false;
      }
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
