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
import { MetricBarChart, TrendSparkColumns } from '@/components/dashboard/DashboardCharts';
import { useApp } from '@/context/AppContext';
import { createStandardScreen, getUpcomingDates } from '@/data/mockTheatres';
import { authService } from '@/services/authService';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { Movie, SeatCategory, Showtime, Theatre } from '@/types';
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
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'coupons', label: 'Coupons', icon: BadgePercent },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AdminDashboardPage: React.FC = () => {
  const { dataVersion, refreshData } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const deriveSection = (): AdminSection => {
    const p = location.pathname;
    if (p.includes('/admin/movies')) return 'movies';
    if (p.includes('/admin/theatres')) return 'theatres';
    if (p.includes('/admin/shows')) return 'shows';
    if (p.includes('/admin/bookings')) return 'bookings';
    if (p.includes('/admin/users')) return 'users';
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
  const users = useMemo(() => authService.getAllUsers(), [dataVersion]);
  const coupons = useMemo(() => bookingService.getCoupons(), [dataVersion]);
  const cities = useMemo(() => cinemaService.getCities(), []);

  // Table search & pagination state
  const [tableSearch, setTableSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const pageSize = 6;

  // Movie modal CRUD state
  const [movieModalOpen, setMovieModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [mvTitle, setMvTitle] = useState('');
  const [mvLang, setMvLang] = useState('Tamil');
  const [mvGenre, setMvGenre] = useState('Action');
  const [mvRating, setMvRating] = useState(8.5);
  const [mvDuration, setMvDuration] = useState(145);
  const [mvDirector, setMvDirector] = useState('');

  // Theatre modal state
  const [theatreModalOpen, setTheatreModalOpen] = useState(false);
  const [thName, setThName] = useState('');
  const [thCity, setThCity] = useState('chennai');
  const [thArea, setThArea] = useState('');
  const [thAddress, setThAddress] = useState('');

  // Showtime modal state
  const [showModalOpen, setShowModalOpen] = useState(false);
  const [newShowMovieId, setNewShowMovieId] = useState(movies[0]?.id ?? '');
  const [newShowTheatreId, setNewShowTheatreId] = useState(theatres[0]?.id ?? '');
  const [newShowTime, setNewShowTime] = useState('19:00');
  const [newShowDate, setNewShowDate] = useState(getUpcomingDates(3)[0]);

  // Screen & Seat config state
  const [configTheatreId, setConfigTheatreId] = useState(theatres[0]?.id ?? '');
  const selectedConfigTheatre = theatres.find((t) => t.id === configTheatreId) ?? theatres[0];
  const [configScreenId, setConfigScreenId] = useState(
    selectedConfigTheatre?.screens[0]?.id ?? ''
  );
  const selectedConfigScreen =
    selectedConfigTheatre?.screens.find((s) => s.id === configScreenId) ??
    selectedConfigTheatre?.screens[0];

  // Coupon modal state
  const [couponCode, setCouponCode] = useState('');
  const [couponValue, setCouponValue] = useState(100);

  // Metrics
  const totalRevenue = useMemo(
    () =>
      bookings
        .filter((b) => b.paymentStatus === 'PAID')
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
    setMvRating(m.rating);
    setMvDuration(m.durationMinutes);
    setMvDirector(m.director);
    setMovieModalOpen(true);
  };

  const handleSaveMovie = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mvTitle.trim()) return;
    const movie: Movie = editingMovie
      ? {
          ...editingMovie,
          title: mvTitle.trim(),
          language: mvLang,
          genres: [mvGenre, ...editingMovie.genres.slice(1)],
          rating: mvRating,
          durationMinutes: mvDuration,
          director: mvDirector || editingMovie.director,
        }
      : {
          id: mvTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: mvTitle.trim(),
          tagline: 'New CineBook theatrical addition',
          synopsis: `${mvTitle.trim()} brings high-craft cinema to partner multiplexes.`,
          genres: [mvGenre],
          language: mvLang,
          availableLanguages: [mvLang, 'English'],
          rating: mvRating,
          votesCount: '12.4K',
          durationMinutes: mvDuration,
          releaseDate: getUpcomingDates(1)[0],
          certificate: 'UA',
          status: 'now_showing',
          trending: true,
          recommended: true,
          formats: ['Dolby Atmos', '2D'],
          director: mvDirector || 'CineBook Studio',
          cast: [{ name: 'Lead Ensemble', role: 'Starring', accentColor: '#E11D48' }],
          trailerDuration: '2:10',
          trailerHighlights: ['00:00 — Official Teaser Cut'],
          posterUrl: '/images/posters/solaris-horizon.svg',
          backdropUrl: '/images/backdrops/solaris-horizon.svg',
          accentHex: '#E11D48',
          popularityScore: 89,
          reviews: [],
        };
    cinemaService.saveMovie(movie);
    refreshData();
    setMovieModalOpen(false);
  };

  const handleDeleteMovie = (id: string) => {
    cinemaService.deleteMovie(id);
    refreshData();
  };

  const handleSaveTheatre = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thName.trim()) return;
    const id = thName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newTheatre: Theatre = {
      id,
      name: thName.trim(),
      cityId: thCity,
      area: thArea.trim() || 'City Centre',
      address: thAddress.trim() || 'Main Commercial Boulevard',
      distanceKm: 3.5,
      formats: ['IMAX 2D', 'Dolby Atmos', '2D'],
      facilities: ['4K Laser', 'Dolby Atmos', 'Parking'],
      partnerId: 'partner-chennai-1',
      screens: [createStandardScreen(`scr-${id}-1`, id, 'Audi 01 • Atmos', 'Dolby Atmos')],
    };
    cinemaService.saveTheatre(newTheatre);
    refreshData();
    setTheatreModalOpen(false);
    setThName('');
    setThArea('');
    setThAddress('');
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
      prices: { silver: 190, gold: 280, premium: 380, recliner: 560 },
      occupiedSeatIds: ['F6', 'F7', 'G7'],
      lockedSeatIds: [],
      unavailableSeatIds: [],
      status: 'available',
    };
    cinemaService.createShowtime(show);
    refreshData();
    setShowModalOpen(false);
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
      .sort((a, b) => (sortOrder === 'desc' ? b.rating - a.rating : a.rating - b.rating));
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
        {/* Sidebar */}
        <aside className="rounded-2xl border border-white/10 bg-[#111114] p-4 lg:col-span-3 xl:col-span-2 lg:self-start">
          <div className="mb-4 border-b border-white/10 pb-3">
            <Badge variant="gold">Platform Admin</Badge>
            <h1 className="mt-2 font-display text-lg font-bold text-white">CineBook Control</h1>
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
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                  section === item.id
                    ? 'bg-[#E11D48]/15 font-semibold text-white'
                    : 'text-[#A1A1AA] hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0 text-[#E11D48]" />
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="space-y-6 lg:col-span-9 xl:col-span-10">
          {section === 'overview' && (
            <>
              {/* KPI Grid */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  { label: 'Total Users', value: users.length.toLocaleString(), accent: 'text-white' },
                  { label: 'Total Movies', value: movies.length.toString(), accent: 'text-white' },
                  { label: 'Total Theatres', value: theatres.length.toString(), accent: 'text-white' },
                  { label: 'Total Bookings', value: bookings.length.toString(), accent: 'text-[#22C55E]' },
                  { label: 'Total Revenue', value: formatCurrency(totalRevenue), accent: 'text-[#F59E0B]' },
                  { label: 'Avg Seat Occupancy', value: `${occupancyRate}%`, accent: 'text-[#FB7185]' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-white/10 bg-[#18181F] p-5"
                  >
                    <span className="text-xs text-[#A1A1AA]">{kpi.label}</span>
                    <p className={`mt-2 font-display text-3xl font-bold ${kpi.accent}`}>
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Analytics Charts */}
              <div className="grid gap-6 lg:grid-cols-2">
                <TrendSparkColumns
                  title="Daily Booking Trends"
                  subtitle="Tickets booked over the last 7 days"
                  points={[
                    { label: 'Mon', value: 184 },
                    { label: 'Tue', value: 210 },
                    { label: 'Wed', value: 245 },
                    { label: 'Thu', value: 298 },
                    { label: 'Fri', value: 412 },
                    { label: 'Sat', value: 520 },
                    { label: 'Sun', value: 488 },
                  ]}
                  accentHex="#E11D48"
                />

                <TrendSparkColumns
                  title="Monthly Revenue (₹ Thousands)"
                  subtitle="Gross platform ticket volume"
                  points={[
                    { label: 'Jul', value: 420 },
                    { label: 'Aug', value: 510 },
                    { label: 'Sep', value: 485 },
                    { label: 'Oct', value: 640 },
                    { label: 'Nov', value: 790 },
                    { label: 'Dec', value: 865 },
                  ]}
                  accentHex="#F59E0B"
                />

                <MetricBarChart
                  title="Popular Movies"
                  subtitle="By audience popularity score"
                  items={movies.slice(0, 5).map((m) => ({
                    label: m.title,
                    value: m.popularityScore,
                    displayValue: `${m.popularityScore}/100`,
                    color: m.accentHex,
                  }))}
                />

                <MetricBarChart
                  title="Theatre Performance & Seat Occupancy"
                  subtitle="Estimated active show occupancy across partner venues"
                  items={theatres.slice(0, 5).map((t, idx) => {
                    const occ = 58 + ((idx * 11) % 34);
                    return {
                      label: t.name,
                      value: occ,
                      displayValue: `${occ}% occupied`,
                      color: '#22C55E',
                    };
                  })}
                />
              </div>
            </>
          )}

          {section === 'movies' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Manage Movies</h2>
                  <p className="text-xs text-[#A1A1AA]">Add, edit, sort, or remove films.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                    <input
                      type="search"
                      value={tableSearch}
                      onChange={(e) => {
                        setTableSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Filter movies..."
                      className="h-9 rounded-xl border border-white/10 bg-[#18181F] pl-8 pr-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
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
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A1A1AA]">
                    <tr>
                      <th className="py-3 pr-4">Movie</th>
                      <th className="py-3 pr-4">Language</th>
                      <th className="py-3 pr-4">Genres</th>
                      <th className="py-3 pr-4">Rating</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {pagedMovies.map((m) => (
                      <tr key={m.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-semibold text-white">{m.title}</td>
                        <td className="py-3 pr-4 text-[#D4D4D8]">{m.language}</td>
                        <td className="py-3 pr-4 text-[#A1A1AA]">{m.genres.join(', ')}</td>
                        <td className="py-3 pr-4 font-semibold text-[#F59E0B]">{m.rating.toFixed(1)}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={m.status === 'now_showing' ? 'success' : 'gold'}>
                            {m.status === 'now_showing' ? 'Now Showing' : 'Coming Soon'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <Button size="sm" variant="ghost" onClick={() => openEditMovie(m)}>
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[#EF4444]"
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

              {/* Pagination */}
              <div className="mt-4 flex items-center justify-between text-xs text-[#A1A1AA]">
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
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-white">Manage Theatres</h2>
                <Button size="sm" onClick={() => setTheatreModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Theatre
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {theatres.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-white/10 bg-[#18181F] p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-display text-base font-bold text-white">{t.name}</h3>
                        <p className="text-xs text-[#A1A1AA]">
                          {t.area} • {cities.find((c) => c.id === t.cityId)?.name}
                        </p>
                      </div>
                      <Badge variant="outline">{t.screens.length} Screens</Badge>
                    </div>
                    <p className="mt-2 text-xs text-[#71717A]">{t.address}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(section === 'screens' || section === 'seats') && selectedConfigTheatre && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <h2 className="font-display text-xl font-bold text-white">
                Screen & Seating Tier Configuration
              </h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Assign row categories (Silver, Gold, Premium, Recliner) per auditorium.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <select
                  value={selectedConfigTheatre.id}
                  onChange={(e) => {
                    setConfigTheatreId(e.target.value);
                    const nextTh = theatres.find((t) => t.id === e.target.value);
                    if (nextTh?.screens[0]) setConfigScreenId(nextTh.screens[0].id);
                  }}
                  className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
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
                  className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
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
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#18181F] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-white">
                        Row {rowLabel} ({selectedConfigScreen.seatsPerRow} seats)
                      </span>
                      <select
                        value={selectedConfigScreen.rowCategories[rowLabel]}
                        onChange={(e) =>
                          handleRowCategoryChange(rowLabel, e.target.value as SeatCategory)
                        }
                        className="rounded-lg border border-white/10 bg-[#111114] px-2 py-1 text-xs text-[#F59E0B]"
                      >
                        <option value="silver">Silver</option>
                        <option value="gold">Gold</option>
                        <option value="premium">Premium</option>
                        <option value="recliner">Recliner</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'shows' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-white">Showtimes & Pricing</h2>
                <Button size="sm" onClick={() => setShowModalOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Create Showtime
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A1A1AA]">
                    <tr>
                      <th className="py-3 pr-4">Movie</th>
                      <th className="py-3 pr-4">Theatre</th>
                      <th className="py-3 pr-4">Date & Time</th>
                      <th className="py-3 pr-4">Format</th>
                      <th className="py-3 pr-4">Silver / Gold / Prem</th>
                      <th className="py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {showtimes.slice(0, 12).map((s) => {
                      const mv = movies.find((m) => m.id === s.movieId);
                      const th = theatres.find((t) => t.id === s.theatreId);
                      return (
                        <tr key={s.id}>
                          <td className="py-3 pr-4 font-semibold text-white">{mv?.title ?? s.movieId}</td>
                          <td className="py-3 pr-4 text-[#D4D4D8]">{th?.name ?? s.theatreId}</td>
                          <td className="py-3 pr-4 text-[#A1A1AA]">
                            {s.date} • {s.time}
                          </td>
                          <td className="py-3 pr-4 text-[#D4D4D8]">{s.format}</td>
                          <td className="py-3 pr-4 text-[#22C55E]">
                            ₹{s.prices.silver} / ₹{s.prices.gold} / ₹{s.prices.premium}
                          </td>
                          <td className="py-3 text-right">
                            <Badge variant={s.status === 'available' ? 'success' : 'gold'}>
                              {s.status}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(section === 'bookings' || section === 'payments') && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-white">
                  {section === 'payments' ? 'Payments & Settlements' : 'Manage Bookings'}
                </h2>
                <input
                  type="search"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search ref, movie, theatre..."
                  className="h-9 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A1A1AA]">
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
                  <tbody className="divide-y divide-white/5">
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 pr-4 font-mono text-white">{b.bookingRef}</td>
                        <td className="py-3 pr-4 font-semibold text-white">{b.movieTitle}</td>
                        <td className="py-3 pr-4 text-[#A1A1AA]">{b.theatreName}</td>
                        <td className="py-3 pr-4 text-[#F59E0B]">
                          {b.seats.map((s) => s.id).join(', ')}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[#22C55E]">
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              b.bookingStatus === 'UPCOMING'
                                ? 'success'
                                : b.bookingStatus === 'CANCELLED'
                                ? 'danger'
                                : 'default'
                            }
                          >
                            {b.bookingStatus}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {b.bookingStatus === 'UPCOMING' && (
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
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <h2 className="mb-4 font-display text-xl font-bold text-white">Registered Users</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A1A1AA]">
                    <tr>
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 pr-4">City</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4 font-semibold text-white">{u.name}</td>
                        <td className="py-3 pr-4 text-[#A1A1AA]">{u.email}</td>
                        <td className="py-3 pr-4">
                          <Badge variant="primary">{u.role}</Badge>
                        </td>
                        <td className="py-3 pr-4 capitalize text-[#D4D4D8]">{u.cityId}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'coupons' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <h2 className="font-display text-xl font-bold text-white">Promo Coupons</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!couponCode.trim()) return;
                  bookingService.saveCoupon({
                    code: couponCode.trim().toUpperCase(),
                    description: `Flat ₹${couponValue} promotional discount`,
                    discountType: 'flat',
                    value: couponValue,
                    minOrder: 300,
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
                  className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs uppercase text-white"
                />
                <input
                  type="number"
                  value={couponValue}
                  onChange={(e) => setCouponValue(Number(e.target.value))}
                  min={50}
                  max={500}
                  className="h-10 w-28 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                />
                <Button type="submit" size="sm">
                  Add Flat Coupon
                </Button>
              </form>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {coupons.map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#18181F] p-4"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-white">{c.code}</p>
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">{c.description}</p>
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
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-6">
              <h2 className="font-display text-xl font-bold text-white">
                {section === 'reports' ? 'Executive Reports' : 'Platform Configuration'}
              </h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                {section === 'reports'
                  ? `Platform summary: ${bookings.length} total transactions generating ${formatCurrency(
                      totalRevenue
                    )} across ${theatres.length} partner multiplexes.`
                  : 'Default convenience fee: ₹32/seat • GST: 18% on fee • Max seats per order: 6 • Backend adapter: Mock LocalStorage v1.'}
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
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={mvLang}
              onChange={(e) => setMvLang(e.target.value)}
              className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
            >
              {['Tamil', 'Telugu', 'Malayalam', 'Hindi', 'English', 'Kannada'].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={mvGenre}
              onChange={(e) => setMvGenre(e.target.value)}
              className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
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
              className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
            />
            <input
              type="number"
              min="60"
              max="240"
              value={mvDuration}
              onChange={(e) => setMvDuration(Number(e.target.value))}
              className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
            />
          </div>
          <input
            type="text"
            value={mvDirector}
            onChange={(e) => setMvDirector(e.target.value)}
            placeholder="Director Name"
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white"
          />
          <Button type="submit" className="w-full">
            {editingMovie ? 'Update Movie' : 'Save Movie'}
          </Button>
        </form>
      </Modal>

      {/* Add Theatre Modal */}
      <Modal
        open={theatreModalOpen}
        onClose={() => setTheatreModalOpen(false)}
        title="Add Partner Theatre"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveTheatre} className="space-y-4">
          <input
            type="text"
            value={thName}
            onChange={(e) => setThName(e.target.value)}
            placeholder="Theatre Name"
            required
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white"
          />
          <select
            value={thCity}
            onChange={(e) => setThCity(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={thArea}
            onChange={(e) => setThArea(e.target.value)}
            placeholder="Neighbourhood / Area"
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white"
          />
          <input
            type="text"
            value={thAddress}
            onChange={(e) => setThAddress(e.target.value)}
            placeholder="Street Address"
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white"
          />
          <Button type="submit" className="w-full">
            Create Theatre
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
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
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
            className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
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
              className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
            />
            <input
              type="time"
              value={newShowTime}
              onChange={(e) => setNewShowTime(e.target.value)}
              className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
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
