import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { authService } from '@/services/authService';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { readStorage, removeStorage, writeStorage } from '@/services/storage';
import { BookedSeatSummary, City, Movie, User } from '@/types';

export interface BookingDraft {
  showtimeId: string;
  seats: BookedSeatSummary[];
  couponCode?: string;
}

interface AppContextValue {
  user: User | null;
  selectedCity: City;
  cities: City[];
  setSelectedCityId: (cityId: string) => void;
  login: (email: string, password: string) => { ok: true; user: User } | { ok: false; error: string };
  loginAsDemo: (email: string) => User | null;
  loginWithGoogleMock: () => User;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    cityId: string;
  }) => { ok: true; user: User } | { ok: false; error: string };
  updateUserProfile: (updates: Partial<Pick<User, 'name' | 'phone' | 'cityId'>>) => void;
  logout: () => void;
  bookingDraft: BookingDraft | null;
  setBookingDraft: (draft: BookingDraft | null) => void;
  dataVersion: number;
  refreshData: () => void;
  trailerMovie: Movie | null;
  openTrailer: (movie: Movie) => void;
  closeTrailer: () => void;
}

const CITY_STORAGE_KEY = 'cinebook_city_v1';
const DRAFT_STORAGE_KEY = 'cinebook_booking_draft_v1';

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const cities = useMemo(() => cinemaService.getCities(), []);
  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());
  const [cityId, setCityId] = useState<string>(() =>
    readStorage<string>(CITY_STORAGE_KEY, 'chennai')
  );
  const [bookingDraft, setBookingDraftState] = useState<BookingDraft | null>(() =>
    readStorage<BookingDraft | null>(DRAFT_STORAGE_KEY, null)
  );
  const [dataVersion, setDataVersion] = useState(0);
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);

  const selectedCity = useMemo(
    () => cities.find((c) => c.id === cityId) ?? cities[0],
    [cities, cityId]
  );

  const setSelectedCityId = useCallback((id: string) => {
    setCityId(id);
    writeStorage(CITY_STORAGE_KEY, id);
  }, []);

  const refreshData = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const setBookingDraft = useCallback((draft: BookingDraft | null) => {
    setBookingDraftState(draft);
    if (draft) writeStorage(DRAFT_STORAGE_KEY, draft);
    else removeStorage(DRAFT_STORAGE_KEY);
  }, []);

  const login = useCallback((email: string, password: string) => {
    const res = authService.login(email, password);
    if (res.ok) setUser(res.user);
    return res;
  }, []);

  const loginAsDemo = useCallback((email: string) => {
    const logged = authService.loginAsDemo(email);
    if (logged) setUser(logged);
    return logged;
  }, []);

  const loginWithGoogleMock = useCallback(() => {
    const logged = authService.loginWithGoogleMock();
    setUser(logged);
    return logged;
  }, []);

  const register = useCallback(
    (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      cityId: string;
    }) => {
      const res = authService.register(payload);
      if (res.ok) setUser(res.user);
      return res;
    },
    []
  );

  const updateUserProfile = useCallback(
    (updates: Partial<Pick<User, 'name' | 'phone' | 'cityId'>>) => {
      if (!user) return;
      const updated = authService.updateProfile(user.id, updates);
      if (updated) {
        setUser(updated);
        if (updates.cityId) setSelectedCityId(updates.cityId);
      }
    },
    [user, setSelectedCityId]
  );

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const openTrailer = useCallback((movie: Movie) => setTrailerMovie(movie), []);
  const closeTrailer = useCallback(() => setTrailerMovie(null), []);

  // Ensure initial bookings are seeded in localStorage
  useMemo(() => {
    bookingService.getAllBookings();
  }, []);

  return (
    <AppContext.Provider
      value={{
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
