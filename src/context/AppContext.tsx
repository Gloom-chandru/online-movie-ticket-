import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { TRANSLATIONS, TranslationDictionary } from '@/i18n/translations';
import { BUKHARA_LOCATION } from '@/data/mockCities';
import { authService } from '@/services/authService';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { movieDataService, TmdbSyncState } from '@/services/movieDataService';
import { queryClient } from '@/services/queryClient';
import { realtimeClient } from '@/services/realtimeClient';
import { readStorage, removeStorage, writeStorage } from '@/services/storage';
import {
  BookedSeatSummary,
  City,
  CustomerNotification,
  Movie,
  MovieReminder,
  OfferItem,
  SupportedLocale,
  User,
} from '@/types';

export interface BookingDraft {
  showtimeId: string;
  seats: BookedSeatSummary[];
  couponCode?: string;
  lockId?: string;
  lockExpiresAt?: string;
}

interface AppContextValue {
  locale: SupportedLocale;
  setLocale: (loc: SupportedLocale) => void;
  t: TranslationDictionary;
  user: User | null;
  selectedCity: City;
  cities: City[];
  setSelectedCityId: (cityId: string) => void;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: true; user: User } | { ok: false; error: string }>;
  loginAsDemo: (email: string) => Promise<User | null>;
  loginWithGoogleMock: () => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    cityId: string;
  }) => Promise<{ ok: true; user: User } | { ok: false; error: string }>;
  updateUserProfile: (updates: Partial<Pick<User, 'name' | 'phone' | 'cityId'>>) => Promise<void>;
  logout: () => Promise<void>;
  bookingDraft: BookingDraft | null;
  setBookingDraft: (draft: BookingDraft | null) => void;
  dataVersion: number;
  refreshData: () => void;
  refetchCatalog: () => Promise<void>;
  catalogLoading: boolean;
  catalogError: string | null;
  syncConnected: boolean;
  offers: OfferItem[];
  notifications: CustomerNotification[];
  markNotificationRead: (id: string) => Promise<void>;
  movies: Movie[];
  tmdbStatus: TmdbSyncState;
  refreshMoviesCatalog: (force?: boolean) => Promise<void>;
  reminders: MovieReminder[];
  isMovieReminded: (movieId: string) => boolean;
  toggleMovieReminder: (movie: Movie) => boolean;
  trailerMovie: Movie | null;
  openTrailer: (movie: Movie) => void;
  closeTrailer: () => void;
}

const DRAFT_STORAGE_KEY = 'cinebook_booking_draft_uz_v4';
const LOCALE_STORAGE_KEY = 'novastreams_locale_v1';

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<SupportedLocale>(() => {
    const saved = readStorage<SupportedLocale | null>(LOCALE_STORAGE_KEY, null);
    return saved && (saved === 'en' || saved === 'uz' || saved === 'ru') ? saved : 'en';
  });
  const setLocale = useCallback((loc: SupportedLocale) => {
    setLocaleState(loc);
    writeStorage(LOCALE_STORAGE_KEY, loc);
  }, []);
  const t = useMemo(() => TRANSLATIONS[locale] ?? TRANSLATIONS.en, [locale]);

  const cities = useMemo(() => cinemaService.getCities(), []);
  const selectedCity = BUKHARA_LOCATION;
  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());
  const [bookingDraft, setBookingDraftState] = useState<BookingDraft | null>(() =>
    readStorage<BookingDraft | null>(DRAFT_STORAGE_KEY, null)
  );
  const [dataVersion, setDataVersion] = useState(0);
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const [liveMovies, setLiveMovies] = useState<Movie[]>([]);
  const [tmdbStatus, setTmdbStatus] = useState<TmdbSyncState>({
    tmdbConnected: false,
    postgresConnected: false,
    loading: false,
    lastSyncedAt: null,
    error: null,
    region: 'UZ',
  });
  const [reminders, setReminders] = useState<MovieReminder[]>(() =>
    movieDataService.getReminders()
  );
  const [syncConnected, setSyncConnected] = useState(false);

  const catalogQuery = useQuery({
    queryKey: ['catalog', user?.role ?? 'PUBLIC'],
    queryFn: async () => {
      const snap = await cinemaService.fetchCatalogSnapshot(user?.role === 'ADMIN');
      if (Array.isArray(snap.offers)) {
        bookingService.applyOffersSnapshot(snap.offers as OfferItem[]);
      }
      setDataVersion((v) => v + 1);
      return snap;
    },
  });

  const offersQuery = useQuery({
    queryKey: ['offers', user?.role ?? 'PUBLIC'],
    queryFn: async () => {
      const list = await bookingService.fetchOffersApi(user?.role === 'ADMIN');
      setDataVersion((v) => v + 1);
      return list;
    },
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications', user?.id ?? 'anon'],
    queryFn: () => bookingService.fetchNotificationsApi(),
    enabled: Boolean(user),
  });

  const offers = useMemo(
    () => offersQuery.data ?? bookingService.getOffers(),
    [offersQuery.data, dataVersion]
  );

  const notifications = useMemo(
    () => notificationsQuery.data ?? [],
    [notificationsQuery.data]
  );

  const movies = useMemo(() => {
    const rawCatalog = catalogQuery.data?.movies ?? cinemaService.getMovies();
    const base =
      user?.role === 'ADMIN'
        ? rawCatalog
        : rawCatalog.filter((m) => (m.publishStatus || 'PUBLISHED') === 'PUBLISHED');
    if (liveMovies.length === 0) return base;
    const seenTmdbIds = new Set(base.map((m) => m.tmdbId).filter(Boolean));
    const seenTitles = new Set(base.map((m) => m.title.toLowerCase()));
    const extras = liveMovies.filter(
      (lm) =>
        (!lm.tmdbId || !seenTmdbIds.has(lm.tmdbId)) &&
        !seenTitles.has(lm.title.toLowerCase())
    );
    return [...base, ...extras];
  }, [catalogQuery.data, liveMovies, dataVersion, user?.role]);

  const refreshMoviesCatalog = useCallback(async (force = false) => {
    setTmdbStatus((prev) => ({ ...prev, loading: true, error: null }));
    const { movies: fetched, state } = await movieDataService.fetchLiveTmdbCatalog(force);
    setLiveMovies(fetched);
    setTmdbStatus(state);
  }, []);

  useEffect(() => {
    void refreshMoviesCatalog(false);
  }, [refreshMoviesCatalog]);

  useEffect(() => {
    realtimeClient.connect();
    setSyncConnected(realtimeClient.isConnected());
    const unsub = realtimeClient.subscribe((event) => {
      if (event === 'socket:connected' || event === 'socket:reconnected') {
        setSyncConnected(true);
      } else if (event === 'socket:disconnected') {
        setSyncConnected(false);
      }
      setDataVersion((v) => v + 1);
    });
    const handleOnline = () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
      void queryClient.invalidateQueries({ queryKey: ['offers'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    };
    window.addEventListener('online', handleOnline);
    return () => {
      unsub();
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    authService.verifySessionWithServer().then((verified) => {
      if (active) setUser(verified);
    });
    return () => {
      active = false;
    };
  }, []);

  // Location is strictly locked to Bukhara, Uzbekistan
  const setSelectedCityId = useCallback((_id: string) => {
    // Bukhara is the sole supported location
  }, []);

  const refreshData = useCallback(() => {
    setDataVersion((v) => v + 1);
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    void queryClient.invalidateQueries({ queryKey: ['offers'] });
  }, []);

  const refetchCatalog = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    await queryClient.invalidateQueries({ queryKey: ['offers'] });
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    await bookingService.markNotificationReadApi(id);
  }, []);

  const setBookingDraft = useCallback((draft: BookingDraft | null) => {
    setBookingDraftState(draft);
    if (draft) writeStorage(DRAFT_STORAGE_KEY, draft);
    else removeStorage(DRAFT_STORAGE_KEY);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login(email, password);
    if (res.ok) {
      setUser(res.user);
      realtimeClient.reconnectWithAuth();
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
      void queryClient.invalidateQueries({ queryKey: ['offers'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
    return res;
  }, []);

  const loginAsDemo = useCallback(async (email: string) => {
    const logged = await authService.loginAsDemo(email);
    if (logged) {
      setUser(logged);
      realtimeClient.reconnectWithAuth();
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
      void queryClient.invalidateQueries({ queryKey: ['offers'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
    return logged;
  }, []);

  const loginWithGoogleMock = useCallback(async () => {
    const logged = await authService.loginWithGoogleMock();
    setUser(logged);
    realtimeClient.reconnectWithAuth();
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    return logged;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      cityId: string;
    }) => {
      const res = await authService.register({ ...payload, cityId: 'bukhara' });
      if (res.ok) {
        setUser(res.user);
        realtimeClient.reconnectWithAuth();
        void queryClient.invalidateQueries({ queryKey: ['catalog'] });
      }
      return res;
    },
    []
  );

  const updateUserProfile = useCallback(
    async (updates: Partial<Pick<User, 'name' | 'phone' | 'cityId'>>) => {
      if (!user) return;
      const updated = await authService.updateProfile(user.id, {
        ...updates,
        cityId: 'bukhara',
      });
      if (updated) {
        setUser(updated);
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    realtimeClient.reconnectWithAuth();
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    void queryClient.invalidateQueries({ queryKey: ['offers'] });
  }, []);

  const isMovieReminded = useCallback(
    (movieId: string) => reminders.some((r) => r.movieId === movieId),
    [reminders]
  );

  const toggleMovieReminder = useCallback((movie: Movie) => {
    const { reminders: next, added } = movieDataService.toggleReminder(movie);
    setReminders(next);
    return added;
  }, []);

  const openTrailer = useCallback((movie: Movie) => setTrailerMovie(movie), []);
  const closeTrailer = useCallback(() => setTrailerMovie(null), []);

  useMemo(() => {
    bookingService.getAllBookings();
  }, []);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        t,
        user,
        selectedCity,
        cities,
        setSelectedCityId,
        login,
        loginAsDemo,
        loginWithGoogleMock,
        register,
        updateUserProfile,
        logout,
        bookingDraft,
        setBookingDraft,
        dataVersion,
        refreshData,
        refetchCatalog,
        catalogLoading: catalogQuery.isLoading,
        catalogError: catalogQuery.error ? String(catalogQuery.error) : null,
        syncConnected,
        offers,
        notifications,
        markNotificationRead,
        movies,
        tmdbStatus,
        refreshMoviesCatalog,
        reminders,
        isMovieReminded,
        toggleMovieReminder,
        trailerMovie,
        openTrailer,
        closeTrailer,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
