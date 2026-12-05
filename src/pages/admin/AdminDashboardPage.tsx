import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgePercent,
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  Edit3,
  Film,
  Grid,
  LayoutDashboard,
  Monitor,
  Plus,
  Search,
  Settings,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { AdminPaymentsPanel } from '@/components/dashboard/AdminPaymentsPanel';
import { MetricBarChart, TrendSparkColumns } from '@/components/dashboard/DashboardCharts';
import { useApp } from '@/context/AppContext';
import { getUpcomingDates } from '@/data/mockTheatres';
import { authService } from '@/services/authService';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { Movie, SeatCategory, Showtime, User, UserRole } from '@/types';
import { formatCurrency } from '@/utils/format';

type AdminSection =
  | 'overview'
  | 'movies'
  | 'theatres'
  | 'screens'
  | 'seats'
  | 'shows'
  | 'bookings'
  | 'users'
  | 'payments'
  | 'coupons'
  | 'reports'
  | 'settings';

const SIDEBAR_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path?: string;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/admin' },
  { id: 'movies', label: 'Movies', icon: Film, path: '/admin/movies' },
  { id: 'theatres', label: 'Theatres', icon: Building2, path: '/admin/theatres' },
  { id: 'screens', label: 'Screens', icon: Monitor },
  { id: 'seats', label: 'Seats', icon: Grid },
  { id: 'shows', label: 'Shows', icon: Calendar, path: '/admin/shows' },
  { id: 'bookings', label: 'Bookings', icon: Ticket, path: '/admin/bookings' },
  { id: 'users', label: 'Users', icon: Users, path: '/admin/users' },
  { id: 'payments', label: 'Payments', icon: CreditCard, path: '/admin/payments' },
  { id: 'coupons', label: 'Coupons', icon: BadgePercent },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AdminDashboardPage: React.FC = () => {
  const { dataVersion, refreshData, user: currentAdmin } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const deriveSection = (): AdminSection => {
    const p = location.pathname;
    if (p.includes('/admin/movies')) return 'movies';
    if (p.includes('/admin/theatres')) return 'theatres';
    if (p.includes('/admin/shows')) return 'shows';
    if (p.includes('/admin/bookings')) return 'bookings';
    if (p.includes('/admin/users')) return 'users';
    if (p.includes('/admin/payments')) return 'payments';
    return 'overview';
  };

  const [section, setSection] = useState<AdminSection>(deriveSection);
  useEffect(() => {
    setSection(deriveSection());
  }, [location.pathname]);

  const movies = useMemo(() => cinemaService.getMovies(), [dataVersion]);
  const theatres = useMemo(() => cinemaService.getTheatres(), [dataVersion]);
  const showtimes = useMemo(() => cinemaService.getShowtimes(), [dataVersion]);
  const bookings = useMemo(() => bookingService.getAllBookings(), [dataVersion]);
  const [adminUsers, setAdminUsers] = useState<User[]>(() => authService.getAllUsers());
  const [userActionNotice, setUserActionNotice] = useState<string | null>(null);
  const users = adminUsers;
  const coupons = useMemo(() => bookingService.getCoupons(), [dataVersion]);

  useEffect(() => {
    let active = true;
    authService.fetchAdminUsers().then((res) => {
      if (active && res.ok) {
        setAdminUsers(res.users);
      }
    });
    return () => {
      active = false;
    };
  }, [dataVersion, section]);

  const handleToggleUserRole = async (targetUser: User) => {
    setUserActionNotice(null);
    const nextRole: UserRole = targetUser.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const res = await authService.updateUserRole(targetUser.id, nextRole);
    if (!res.ok) {
      setUserActionNotice(res.error);
      return;
    }
    setAdminUsers((prev) => prev.map((u) => (u.id === targetUser.id ? res.user : u)));
    setUserActionNotice(`Updated ${res.user.email} role to ${res.user.role}.`);
  };

  const [tableSearch, setTableSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const pageSize = 6;

  const [movieModalOpen, setMovieModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [mvTitle, setMvTitle] = useState('');
  const [mvLang, setMvLang] = useState('English');
  const [mvGenre, setMvGenre] = useState('Action');
  const [mvRating, setMvRating] = useState(8.5);
  const [mvDuration, setMvDuration] = useState(145);
  const [mvDirector, setMvDirector] = useState('');

  const [showModalOpen, setShowModalOpen] = useState(false);
  const [editingShowPrices, setEditingShowPrices] = useState<Showtime | null>(null);
  const [priceStandard, setPriceStandard] = useState(45000);
  const [priceGold, setPriceGold] = useState(55000);
  const [pricePremium, setPricePremium] = useState(75000);
  const [priceVip, setPriceVip] = useState(95000);
  const [newShowMovieId, setNewShowMovieId] = useState(movies[0]?.id ?? '');
  const [newShowTheatreId, setNewShowTheatreId] = useState(theatres[0]?.id ?? '');
  const [newShowTime, setNewShowTime] = useState('19:00');
  const [newShowDate, setNewShowDate] = useState(getUpcomingDates(3)[0]);

  const [configTheatreId, setConfigTheatreId] = useState(theatres[0]?.id ?? '');
  const selectedConfigTheatre = theatres.find((t) => t.id === configTheatreId) ?? theatres[0];
  const [configScreenId, setConfigScreenId] = useState(
    selectedConfigTheatre?.screens[0]?.id ?? ''
  );
  const selectedConfigScreen =
    selectedConfigTheatre?.screens.find((s) => s.id === configScreenId) ??
    selectedConfigTheatre?.screens[0];

  const [couponCode, setCouponCode] = useState('');
  const [couponValue, setCouponValue] = useState(10000);

  const totalRevenue = useMemo(
    () =>
      bookings
        .filter((b) => b.paymentStatus === 'PAID' || b.paymentStatus === 'SUCCESS')
        .reduce((sum, b) => sum + b.totalAmount, 0),
    [bookings]
  );

  const occupancyRate = useMemo(() => {
    if (showtimes.length === 0) return 0;
    const totalOcc = showtimes.reduce((sum, s) => sum + s.occupiedSeatIds.length, 0);
    const totalCapacity = showtimes.length * 154;
    return Math.round((totalOcc / totalCapacity) * 100);
  }, [showtimes]);

  const openAddMovie = () => {
    setEditingMovie(null);
    setMvTitle('');
    setMvLang('Tamil');
    setMvGenre('Action');
    setMvRating(8.4);
    setMvDuration(148);
    setMvDirector('');
    setMovieModalOpen(true);
  };

  const openEditMovie = (m: Movie) => {
    setEditingMovie(m);
    setMvTitle(m.title);
    setMvLang(m.language);
    setMvGenre(m.genres[0] ?? 'Action');
    setMvRating(m.rating ?? 0);
    setMvDuration(m.durationMinutes ?? 130);
    setMvDirector(m.director ?? '');
    setMovieModalOpen(true);
  };

  const handleSaveMovie = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mvTitle.trim()) return;
    const today = getUpcomingDates(1)[0];
    const movie: Movie = editingMovie
      ? {
          ...editingMovie,
          title: mvTitle.trim(),
          language: mvLang,
          genres: [mvGenre, ...editingMovie.genres.slice(1)],
          rating: mvRating > 0 ? mvRating : null,
          durationMinutes: mvDuration > 0 ? mvDuration : null,
          director: mvDirector || editingMovie.director,
          lastUpdatedAt: today,
        }
      : {
          id: mvTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: mvTitle.trim(),
          originalTitle: mvTitle.trim(),
          tagline: '',
          synopsis: `${mvTitle.trim()} theatrical listing.`,
          industry:
            mvLang === 'Uzbek'
              ? 'Uzbek'
              : ['Tamil', 'Telugu', 'Hindi', 'Malayalam', 'Kannada', 'Bengali', 'Marathi', 'Punjabi', 'Gujarati'].includes(mvLang)
              ? 'Indian'
              : 'International',
          genres: [mvGenre],
          language: mvLang,
          availableLanguages: [mvLang],
          dubbedLanguages: [],
          rating: mvRating > 0 ? mvRating : null,
          votesCount: null,
          durationMinutes: mvDuration > 0 ? mvDuration : null,
          releaseDate: today,
          releaseDateConfirmed: true,
          releaseYear: Number(today.slice(0, 4)),
          certificate: 'UA',
          status: 'now_showing',
          trending: true,
          recommended: true,
          formats: ['4K', '2K', 'Dolby 7.1', 'Dolby 5.1'],
          director: mvDirector || null,
          productionCompanies: [],
          cast: [],
          trailerYoutubeKey: null,
          trailerOfficialUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
            mvTitle.trim() + ' trailer'
          )}`,
          posterUrl: null,
          backdropUrl: null,
          accentHex: 'var(--primary)',
          popularityScore: 85,
          theatricalCities: ['bukhara'],
          streamingUZ: [],
          similarMovieIds: [],
          reviews: [],
          lastUpdatedAt: today,
          dataSource: 'VERIFIED_REFERENCE',
        };
    cinemaService.saveMovie(movie);
    refreshData();
    setMovieModalOpen(false);
  };

  const handleDeleteMovie = (id: string) => {
    cinemaService.deleteMovie(id);
    refreshData();
  };

  const handleCreateShowtime = (e: React.FormEvent) => {
    e.preventDefault();
    const th = theatres.find((t) => t.id === newShowTheatreId) ?? theatres[0];
    const scr = th?.screens[0];
    if (!th || !scr) return;

    const show: Showtime = {
      id: `show-${th.id}-${scr.id}-${newShowDate}-${newShowTime.replace(':', '')}-${Date.now()}`,
      movieId: newShowMovieId || movies[0].id,
      theatreId: th.id,
      screenId: scr.id,
      date: newShowDate,
      time: newShowTime,
      format: scr.format,
      language: 'English',
      prices: th.isPremiumTier
        ? { standard: 55000, gold: 70000, premium: 90000, vip: 120000 }
        : { standard: 45000, gold: 55000, premium: 75000, vip: 95000 },
      occupiedSeatIds: ['R6-7', 'R6-8'],
      lockedSeatIds: [],
      unavailableSeatIds: [],
      status: 'available',
    };
    cinemaService.createShowtime(show);
    refreshData();
    setShowModalOpen(false);
  };

  const openPriceEditor = (s: Showtime) => {
    setEditingShowPrices(s);
    setPriceStandard(s.prices.standard);
    setPriceGold(s.prices.gold);
    setPricePremium(s.prices.premium);
    setPriceVip(s.prices.vip);
  };

  const handleSaveShowPrices = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShowPrices) return;
    cinemaService.updateShowtimePrices(editingShowPrices.id, {
      standard: priceStandard,
      gold: priceGold,
      premium: pricePremium,
      vip: priceVip,
    });
    refreshData();
    setEditingShowPrices(null);
  };

  const handleRowCategoryChange = (rowLabel: string, cat: SeatCategory) => {
    if (!selectedConfigTheatre || !selectedConfigScreen) return;
    const updatedMap = { ...selectedConfigScreen.rowCategories, [rowLabel]: cat };
    cinemaService.updateScreenRowCategories(
      selectedConfigTheatre.id,
      selectedConfigScreen.id,
      updatedMap
    );
    refreshData();
  };

  const filteredMovies = useMemo(() => {
    const q = tableSearch.toLowerCase();
    return movies
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.language.toLowerCase().includes(q) ||
          m.genres.join(' ').toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sortOrder === 'desc'
          ? (b.rating ?? -1) - (a.rating ?? -1)
          : (a.rating ?? 99) - (b.rating ?? 99)
      );
  }, [movies, tableSearch, sortOrder]);

  const filteredBookings = useMemo(() => {
    const q = tableSearch.toLowerCase();
    return bookings.filter(
      (b) =>
        b.bookingRef.toLowerCase().includes(q) ||
        b.movieTitle.toLowerCase().includes(q) ||
        b.theatreName.toLowerCase().includes(q)
    );
  }, [bookings, tableSearch]);

  const totalMoviePages = Math.max(1, Math.ceil(filteredMovies.length / pageSize));
  const pagedMovies = filteredMovies.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Minimal Luxury Sidebar */}
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-3 xl:col-span-2 lg:self-start">
          <div className="mb-4 border-b border-[var(--border)] pb-3">
            <Badge variant="gold">Executive Admin</Badge>
            <h1 className="font-heading mt-2 text-lg font-bold text-[var(--text-heading)]">
              NOVA Streams Control
            </h1>
          </div>

          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setPage(1);
                  setTableSearch('');
                  if (item.path) navigate(item.path);
                }}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition ${
                  section === item.id
                    ? 'border border-[var(--primary)]/40 bg-[var(--primary)]/15 font-semibold text-[var(--primary)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-heading)]'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="space-y-6 lg:col-span-9 xl:col-span-10">
          {section === 'overview' && (
            <>
              {/* Analytics KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  { label: 'Total Users', value: users.length.toLocaleString(), accent: 'text-[var(--text-heading)]' },
                  { label: 'Total Movies', value: movies.length.toString(), accent: 'text-[var(--text-heading)]' },
                  { label: 'Total Theatres', value: theatres.length.toString(), accent: 'text-[var(--primary)]' },
                  { label: 'Total Bookings', value: bookings.length.toString(), accent: 'text-[var(--success)]' },
                  { label: 'Total Revenue', value: formatCurrency(totalRevenue), accent: 'text-[var(--primary)]' },
                  { label: 'Avg Seat Occupancy', value: `${occupancyRate}%`, accent: 'text-[var(--primary)]' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                  >
                    <span className="text-[13px] uppercase tracking-wider text-[var(--text-muted)]">
                      {kpi.label}
                    </span>
                    <p className={`font-movie mt-2 text-3xl font-bold ${kpi.accent}`}>
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Luxury Gold Charts */}
              <div className="grid gap-6 lg:grid-cols-2">
                <TrendSparkColumns
                  title="Daily Booking Trends"
                  subtitle="Tickets reserved over the last 7 days"
                  points={[
                    { label: 'Mon', value: 184 },
                    { label: 'Tue', value: 210 },
                    { label: 'Wed', value: 245 },
                    { label: 'Thu', value: 298 },
                    { label: 'Fri', value: 412 },
                    { label: 'Sat', value: 520 },
                    { label: 'Sun', value: 488 },
                  ]}
                  accentHex="var(--primary)"
                />

                <TrendSparkColumns
                  title="Monthly Revenue (UZS Millions)"
                  subtitle="Gross platform ticket volume in Bukhara"
                  points={[
                    { label: 'Jul', value: 42 },
                    { label: 'Aug', value: 51 },
                    { label: 'Sep', value: 49 },
                    { label: 'Oct', value: 64 },
                    { label: 'Nov', value: 79 },
                    { label: 'Dec', value: 87 },
                  ]}
                  accentHex="var(--primary)"
                />

                <MetricBarChart
                  title="Popular Movies"
                  subtitle="By audience acclaim & popularity score"
                  items={movies.slice(0, 5).map((m) => ({
                    label: m.title,
                    value: m.popularityScore,
                    displayValue: `${m.popularityScore}/100`,
                    color: 'var(--primary)',
                  }))}
                />

                <MetricBarChart
                  title="Theatre Performance & Seat Occupancy"
                  subtitle="Active screening occupancy across partner venues"
                  items={theatres.slice(0, 5).map((t, idx) => {
                    const occ = 58 + ((idx * 11) % 34);
                    return {
                      label: t.name,
                      value: occ,
                      displayValue: `${occ}% occupied`,
                      color: 'var(--success)',
                    };
                  })}
                />
              </div>
            </>
          )}

          {section === 'movies' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">Manage Movies</h2>
                  <p className="text-[13px] text-[var(--text-muted)]">Add, edit, sort, or remove films.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="search"
                      value={tableSearch}
                      onChange={(e) => {
                        setTableSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Filter movies..."
                      className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[13px] text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
                  >
                    Rating: {sortOrder === 'desc' ? 'High→Low' : 'Low→High'}
                  </Button>
                  <Button size="sm" onClick={openAddMovie}>
                    <Plus className="h-3.5 w-3.5" /> Add Movie
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-3 pr-4">Movie</th>
                      <th className="py-3 pr-4">Language</th>
                      <th className="py-3 pr-4">Genres</th>
                      <th className="py-3 pr-4">Rating</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/60">
                    {pagedMovies.map((m) => (
                      <tr key={m.id} className="hover:bg-[var(--surface)]">
                        <td className="font-movie py-3 pr-4 font-semibold text-[var(--text-heading)]">
                          {m.title}
                        </td>
                        <td className="py-3 pr-4 text-[var(--primary)]">{m.language}</td>
                        <td className="py-3 pr-4 text-[var(--text-muted)]">{m.genres.join(', ')}</td>
                        <td className="py-3 pr-4 font-semibold text-[var(--primary)]">
                          {m.rating !== null ? m.rating.toFixed(1) : 'N/A'}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              m.status === 'now_showing'
                                ? 'gold'
                                : m.status === 'upcoming'
                                ? 'burgundy'
                                : 'success'
                            }
                          >
                            {m.status === 'now_showing'
                              ? 'Now Showing'
                              : m.status === 'upcoming'
                              ? 'Upcoming'
                              : 'Streaming'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <Button size="sm" variant="ghost" onClick={() => openEditMovie(m)}>
                              <Edit3 className="h-3.5 w-3.5 text-[var(--primary)]" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[var(--primary-hover)]"
                              onClick={() => handleDeleteMovie(m.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex items-center justify-between text-[13px] text-[var(--text-muted)]">
                <span>
                  Page {page} of {totalMoviePages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Prev
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page >= totalMoviePages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}

          {section === 'theatres' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                    Bukhara Partner Theatres
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                    Strictly configured for Ark Cinema & Kino Theatre in Bukhara, Uzbekistan.
                  </p>
                </div>
                <Badge variant="gold">2 Active Cinemas • Bukhara</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {theatres.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-2xl border p-5 ${
                      t.isPremiumTier
                        ? 'border-[var(--primary)]/55 bg-[var(--surface)]'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-heading text-base font-bold text-[var(--text-heading)]">
                          {t.name}
                        </h3>
                        <p className="text-[13px] text-[var(--text-muted)]">
                          {t.area} • Bukhara, Uzbekistan
                        </p>
                      </div>
                      <Badge variant={t.isPremiumTier ? 'gold' : 'success'}>{t.status}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="gold">{t.projectionQuality} Projection</Badge>
                      <Badge variant="burgundy">{t.audioSystem}</Badge>
                      <Badge variant="outline">{t.category}</Badge>
                      <Badge variant="outline">{t.screens.length} Screens</Badge>
                    </div>
                    <p className="mt-2.5 text-[13px] text-[var(--text-muted)]/80">{t.address}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(section === 'screens' || section === 'seats') && selectedConfigTheatre && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                Screen & Seating Tier Configuration
              </h2>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Assign row categories (Standard, Gold, Premium, VIP) per auditorium.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <select
                  value={selectedConfigTheatre.id}
                  onChange={(e) => {
                    setConfigTheatreId(e.target.value);
                    const nextTh = theatres.find((t) => t.id === e.target.value);
                    if (nextTh?.screens[0]) setConfigScreenId(nextTh.screens[0].id);
                  }}
                  className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                >
                  {theatres.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedConfigScreen?.id ?? ''}
                  onChange={(e) => setConfigScreenId(e.target.value)}
                  className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                >
                  {selectedConfigTheatre.screens.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name} ({sc.format})
                    </option>
                  ))}
                </select>
              </div>

              {selectedConfigScreen && (
                <div className="mt-5 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {selectedConfigScreen.rows.map((rowLabel) => (
                    <div
                      key={rowLabel}
                      className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px]"
                    >
                      <span className="font-semibold text-[var(--text-heading)]">
                        Row {rowLabel} ({selectedConfigScreen.seatsPerRow} seats)
                      </span>
                      <select
                        value={selectedConfigScreen.rowCategories[rowLabel]}
                        onChange={(e) =>
                          handleRowCategoryChange(rowLabel, e.target.value as SeatCategory)
                        }
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[13px] text-[var(--primary)]"
                      >
                        <option value="standard">Standard</option>
                        <option value="gold">Gold</option>
                        <option value="premium">Premium</option>
                        <option value="vip">VIP</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'shows' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                  Showtimes & Pricing
                </h2>
                <Button size="sm" onClick={() => setShowModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Create Showtime
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-3 pr-4">Movie</th>
                      <th className="py-3 pr-4">Theatre</th>
                      <th className="py-3 pr-4">Date & Time</th>
                      <th className="py-3 pr-4">Format</th>
                      <th className="py-3 pr-4">Std / Gold / Prem / VIP (UZS)</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Pricing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/60">
                    {showtimes.slice(0, 12).map((s) => {
                      const mv = movies.find((m) => m.id === s.movieId);
                      const th = theatres.find((t) => t.id === s.theatreId);
                      return (
                        <tr key={s.id}>
                          <td className="font-movie py-3 pr-4 font-semibold text-[var(--text-heading)]">
                            {mv?.title ?? s.movieId}
                          </td>
                          <td className="py-3 pr-4 text-[var(--primary)]">{th?.name ?? s.theatreId}</td>
                          <td className="py-3 pr-4 text-[var(--text-muted)]">
                            {s.date} • {s.time}
                          </td>
                          <td className="py-3 pr-4 text-[var(--text-heading)]">{s.format}</td>
                          <td className="py-3 pr-4 text-[var(--text-heading)] font-bold">
                            {formatCurrency(s.prices.standard)} / {formatCurrency(s.prices.gold)} /{' '}
                            {formatCurrency(s.prices.premium)} / {formatCurrency(s.prices.vip)}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={s.status === 'available' ? 'success' : 'gold'}>
                              {s.status}
                            </Badge>
                          </td>
                          <td className="py-3 text-right">
                            <Button size="sm" variant="ghost" onClick={() => openPriceEditor(s)}>
                              <Edit3 className="h-3.5 w-3.5 text-[var(--primary)]" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'payments' && <AdminPaymentsPanel onRefreshParent={refreshData} />}

          {section === 'bookings' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                  Manage Bookings
                </h2>
                <input
                  type="search"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search ref, movie, theatre..."
                  className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-3 pr-4">Ref</th>
                      <th className="py-3 pr-4">Movie</th>
                      <th className="py-3 pr-4">Theatre</th>
                      <th className="py-3 pr-4">Seats</th>
                      <th className="py-3 pr-4">Amount</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/60">
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 pr-4 font-mono text-[var(--primary)]">{b.bookingRef}</td>
                        <td className="font-movie py-3 pr-4 font-semibold text-[var(--text-heading)]">
                          {b.movieTitle}
                        </td>
                        <td className="py-3 pr-4 text-[var(--text-muted)]">{b.theatreName}</td>
                        <td className="py-3 pr-4 text-[var(--primary)]">
                          {b.seats.map((s) => s.id).join(', ')}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[var(--text-heading)] font-bold">
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              b.bookingStatus === 'UPCOMING' || b.bookingStatus === 'CONFIRMED'
                                ? 'success'
                                : b.bookingStatus === 'CANCELLED' ||
                                  b.bookingStatus === 'REFUNDED' ||
                                  b.bookingStatus === 'EXPIRED'
                                ? 'danger'
                                : 'gold'
                            }
                          >
                            {b.bookingStatus}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {(b.bookingStatus === 'UPCOMING' || b.bookingStatus === 'CONFIRMED') && (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => {
                                bookingService.cancelBooking(b.id);
                                refreshData();
                              }}
                            >
                              Refund
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'users' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                    Registered Users & Role Privileges
                  </h2>
                  <p className="text-[13px] text-[var(--text-muted)]">
                    Strictly two platform roles: USER and ADMIN. Public registration assigns USER only.
                  </p>
                </div>
                {userActionNotice && (
                  <span className="rounded-xl border border-[var(--border)] bg-[var(--primary-soft)] px-3 py-1.5 text-[13px] font-medium text-[var(--primary)]">
                    {userActionNotice}
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 pr-4">City</th>
                      <th className="py-3 pr-4">Privileges</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/60">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4 font-semibold text-[var(--text-heading)]">{u.name}</td>
                        <td className="py-3 pr-4 text-[var(--text-muted)]">{u.email}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={u.role === 'ADMIN' ? 'gold' : 'default'}>{u.role}</Badge>
                        </td>
                        <td className="py-3 pr-4 capitalize text-[var(--primary)]">Bukhara, Uzbekistan</td>
                        <td className="py-3 pr-4">
                          {currentAdmin?.id === u.id ? (
                            <span className="text-[13px] text-[var(--text-muted)]">Current Admin</span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleUserRole(u)}
                            >
                              {u.role === 'ADMIN' ? 'Set USER' : 'Promote to ADMIN'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'coupons' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">Privilege Coupons</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!couponCode.trim()) return;
                  bookingService.saveCoupon({
                    code: couponCode.trim().toUpperCase(),
                    description: `Flat ${formatCurrency(couponValue)} privilege discount`,
                    discountType: 'flat',
                    value: couponValue,
                    minOrder: 40000,
                    active: true,
                  });
                  refreshData();
                  setCouponCode('');
                }}
                className="mt-4 flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="NEWCODE"
                  className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] uppercase text-[var(--text-heading)]"
                />
                <input
                  type="number"
                  value={couponValue}
                  onChange={(e) => setCouponValue(Number(e.target.value))}
                  min={5000}
                  max={100000}
                  step={5000}
                  className="h-10 w-32 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                />
                <Button type="submit" size="sm">
                  Add Flat Coupon
                </Button>
              </form>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {coupons.map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-[var(--primary)]">{c.code}</p>
                      <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">{c.description}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={c.active ? 'secondary' : 'outline'}
                      onClick={() => {
                        bookingService.saveCoupon({ ...c, active: !c.active });
                        refreshData();
                      }}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(section === 'reports' || section === 'settings') && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                {section === 'reports' ? 'Executive Reports' : 'Platform Configuration'}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                {section === 'reports'
                  ? `Platform summary: ${bookings.length} total transactions generating ${formatCurrency(
                      totalRevenue
                    )} across ${theatres.length} partner cinemas in Bukhara, Uzbekistan.`
                  : 'Service fee: 3,500 UZS/seat • Tax: 12% on fee • Max seats per order: 6 • Region: Bukhara, Uzbekistan • Currency: UZS.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Movie Modal */}
      <Modal
        open={movieModalOpen}
        onClose={() => setMovieModalOpen(false)}
        title={editingMovie ? 'Edit Movie' : 'Add New Movie'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveMovie} className="space-y-4">
          <input
            type="text"
            value={mvTitle}
            onChange={(e) => setMvTitle(e.target.value)}
            placeholder="Movie Title"
            required
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={mvLang}
              onChange={(e) => setMvLang(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
            >
              {['Uzbek', 'English', 'Russian', 'Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Korean'].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={mvGenre}
              onChange={(e) => setMvGenre(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
            >
              {['Action', 'Sci-Fi', 'Thriller', 'Drama', 'Romance', 'Comedy'].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.1"
              min="1"
              max="10"
              value={mvRating}
              onChange={(e) => setMvRating(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
            />
            <input
              type="number"
              min="60"
              max="240"
              value={mvDuration}
              onChange={(e) => setMvDuration(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
            />
          </div>
          <input
            type="text"
            value={mvDirector}
            onChange={(e) => setMvDirector(e.target.value)}
            placeholder="Director Name"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)]"
          />
          <Button type="submit" className="w-full">
            {editingMovie ? 'Update Movie' : 'Save Movie'}
          </Button>
        </form>
      </Modal>

      {/* Edit Showtime Prices Modal */}
      <Modal
        open={Boolean(editingShowPrices)}
        onClose={() => setEditingShowPrices(null)}
        title="Edit Ticket Pricing (UZS)"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveShowPrices} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] text-[var(--text-muted)]">Standard (UZS)</label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={priceStandard}
                onChange={(e) => setPriceStandard(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] text-[var(--text-muted)]">Gold (UZS)</label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={priceGold}
                onChange={(e) => setPriceGold(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] text-[var(--text-muted)]">Premium (UZS)</label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={pricePremium}
                onChange={(e) => setPricePremium(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] text-[var(--text-muted)]">VIP (UZS)</label>
              <input
                type="number"
                min={10000}
                step={5000}
                value={priceVip}
                onChange={(e) => setPriceVip(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
              />
            </div>
          </div>
          <Button type="submit" className="w-full">
            Save UZS Pricing
          </Button>
        </form>
      </Modal>

      {/* Create Showtime Modal */}
      <Modal
        open={showModalOpen}
        onClose={() => setShowModalOpen(false)}
        title="Schedule New Showtime"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateShowtime} className="space-y-4">
          <select
            value={newShowMovieId}
            onChange={(e) => setNewShowMovieId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
          >
            {movies.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
          <select
            value={newShowTheatreId}
            onChange={(e) => setNewShowTheatreId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
          >
            {theatres.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={newShowDate}
              onChange={(e) => setNewShowDate(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
            />
            <input
              type="time"
              value={newShowTime}
              onChange={(e) => setNewShowTime(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
            />
          </div>
          <Button type="submit" className="w-full">
            Publish Showtime
          </Button>
        </form>
      </Modal>
    </div>
  );
};
