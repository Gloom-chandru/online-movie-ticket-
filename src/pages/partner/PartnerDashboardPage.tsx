import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  Grid,
  Monitor,
  Plus,
  Ticket,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { MetricBarChart, TrendSparkColumns } from '@/components/dashboard/DashboardCharts';
import { useApp } from '@/context/AppContext';
import { createBoutiqueScreen, getUpcomingDates } from '@/data/mockTheatres';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { SeatCategory, Showtime } from '@/types';
import { formatCurrency } from '@/utils/format';

type PartnerTab = 'profile' | 'screens' | 'shows' | 'bookings' | 'reports';

export const PartnerDashboardPage: React.FC = () => {
  const { user, dataVersion, refreshData } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const deriveTab = (): PartnerTab => {
    if (location.pathname.includes('/partner/shows')) return 'shows';
    if (location.pathname.includes('/partner/reports')) return 'reports';
    return 'profile';
  };

  const [tab, setTab] = useState<PartnerTab>(deriveTab);
  useEffect(() => {
    setTab(deriveTab());
  }, [location.pathname]);

  const partnerTheatreId = user?.partnerTheatreId ?? 'pvr-luxe-chennai';
  const theatre = useMemo(
    () => cinemaService.getTheatreById(partnerTheatreId),
    [partnerTheatreId, dataVersion]
  );
  const movies = useMemo(() => cinemaService.getMovies(), [dataVersion]);
  const showtimes = useMemo(
    () => cinemaService.getShowtimes({ theatreId: partnerTheatreId }),
    [partnerTheatreId, dataVersion]
  );
  const bookings = useMemo(
    () => bookingService.getBookingsByTheatre(partnerTheatreId),
    [partnerTheatreId, dataVersion]
  );

  // Scoped forms
  const [selectedScreenId, setSelectedScreenId] = useState(theatre?.screens[0]?.id ?? '');
  const [newShowMovieId, setNewShowMovieId] = useState(movies[0]?.id ?? '');
  const [newShowTime, setNewShowTime] = useState('18:30');
  const [silverPrice, setSilverPrice] = useState(200);
  const [goldPrice, setGoldPrice] = useState(300);
  const [premiumPrice, setPremiumPrice] = useState(420);
  const [reclinerPrice, setReclinerPrice] = useState(600);

  if (!theatre) return null;

  const activeScreen =
    theatre.screens.find((s) => s.id === selectedScreenId) ?? theatre.screens[0];

  const partnerRevenue = bookings
    .filter((b) => b.paymentStatus === 'PAID')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const avgOccupancy = useMemo(() => {
    if (showtimes.length === 0) return 0;
    const occ = showtimes.reduce((sum, s) => sum + s.occupiedSeatIds.length, 0);
    return Math.round((occ / (showtimes.length * 154)) * 100);
  }, [showtimes]);

  const handleAddScreen = () => {
    const idx = theatre.screens.length + 1;
    const screen = createBoutiqueScreen(
      `scr-${theatre.id}-${Date.now()}`,
      theatre.id,
      `Audi 0${idx} • Lounge`,
      'Dolby Atmos'
    );
    cinemaService.addScreenToTheatre(theatre.id, screen);
    refreshData();
  };

  const handleCreatePartnerShow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScreen) return;
    const newShow: Showtime = {
      id: `show-${theatre.id}-${activeScreen.id}-${Date.now()}`,
      movieId: newShowMovieId,
      theatreId: theatre.id,
      screenId: activeScreen.id,
      date: getUpcomingDates(1)[0],
      time: newShowTime,
      format: activeScreen.format,
      language: 'English',
      prices: {
        silver: silverPrice,
        gold: goldPrice,
        premium: premiumPrice,
        recliner: reclinerPrice,
      },
      occupiedSeatIds: ['F5', 'F6'],
      lockedSeatIds: [],
      unavailableSeatIds: [],
      status: 'available',
    };
    cinemaService.createShowtime(newShow);
    refreshData();
  };

  const navItems: {
    id: PartnerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    path?: string;
  }[] = [
    { id: 'profile', label: 'Theatre Profile', icon: Building2, path: '/partner' },
    { id: 'screens', label: 'Screens & Seating', icon: Grid },
    { id: 'shows', label: 'Showtimes & Pricing', icon: Calendar, path: '/partner/shows' },
    { id: 'bookings', label: 'Venue Bookings', icon: Ticket },
    { id: 'reports', label: 'Revenue & Occupancy', icon: BarChart3, path: '/partner/reports' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="rounded-2xl border border-white/10 bg-[#111114] p-4 lg:col-span-3 lg:self-start">
          <div className="border-b border-white/10 pb-4">
            <Badge variant="primary">THEATRE PARTNER PORTAL</Badge>
            <h1 className="mt-2 font-display text-lg font-bold text-white">{theatre.name}</h1>
            <p className="text-xs text-[#A1A1AA]">{theatre.area}</p>
          </div>

          <nav className="mt-4 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.path) navigate(item.path);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                  tab === item.id
                    ? 'bg-[#E11D48]/15 font-semibold text-white'
                    : 'text-[#A1A1AA] hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 text-[#E11D48]" />
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          {tab === 'profile' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
                  <span className="text-xs text-[#A1A1AA]">Active Screens</span>
                  <p className="mt-2 font-display text-3xl font-bold text-white">
                    {theatre.screens.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
                  <span className="text-xs text-[#A1A1AA]">Venue Revenue</span>
                  <p className="mt-2 font-display text-3xl font-bold text-[#F59E0B]">
                    {formatCurrency(partnerRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
                  <span className="text-xs text-[#A1A1AA]">Average Occupancy</span>
                  <p className="mt-2 font-display text-3xl font-bold text-[#22C55E]">
                    {avgOccupancy}%
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111114] p-6">
                <h2 className="font-display text-xl font-bold text-white">
                  Theatre Profile (Scoped Access)
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Partner accounts only access their assigned cinema inventory and settlements.
                </p>
                <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#18181F] p-4">
                    <span className="text-xs text-[#71717A]">Address</span>
                    <p className="mt-1 text-white">{theatre.address}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#18181F] p-4">
                    <span className="text-xs text-[#71717A]">Supported Formats</span>
                    <p className="mt-1 text-white">{theatre.formats.join(' • ')}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'screens' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">
                  Screens & Seating Layout
                </h2>
                <Button size="sm" onClick={handleAddScreen}>
                  <Plus className="h-3.5 w-3.5" /> Add Screen
                </Button>
              </div>

              <div className="mb-4 flex flex-wrap gap-2">
                {theatre.screens.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedScreenId(sc.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                      activeScreen?.id === sc.id
                        ? 'bg-[#E11D48] text-white'
                        : 'border border-white/10 bg-[#18181F] text-[#D4D4D8]'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" /> {sc.name}
                  </button>
                ))}
              </div>

              {activeScreen && (
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {activeScreen.rows.map((r) => (
                    <div
                      key={r}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#18181F] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-white">
                        Row {r} ({activeScreen.seatsPerRow} seats)
                      </span>
                      <select
                        value={activeScreen.rowCategories[r]}
                        onChange={(e) => {
                          cinemaService.updateScreenRowCategories(theatre.id, activeScreen.id, {
                            ...activeScreen.rowCategories,
                            [r]: e.target.value as SeatCategory,
                          });
                          refreshData();
                        }}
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

          {tab === 'shows' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreatePartnerShow}
                className="rounded-2xl border border-white/10 bg-[#111114] p-5"
              >
                <h2 className="font-display text-lg font-bold text-white">
                  Create Showtime & Ticket Pricing
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <select
                    value={newShowMovieId}
                    onChange={(e) => setNewShowMovieId(e.target.value)}
                    className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                  >
                    {movies.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={activeScreen?.id ?? ''}
                    onChange={(e) => setSelectedScreenId(e.target.value)}
                    className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                  >
                    {theatre.screens.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={newShowTime}
                    onChange={(e) => setNewShowTime(e.target.value)}
                    className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[10px] text-[#A1A1AA]">Silver (₹)</label>
                    <input
                      type="number"
                      value={silverPrice}
                      onChange={(e) => setSilverPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] text-[#A1A1AA]">Gold (₹)</label>
                    <input
                      type="number"
                      value={goldPrice}
                      onChange={(e) => setGoldPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] text-[#A1A1AA]">Premium (₹)</label>
                    <input
                      type="number"
                      value={premiumPrice}
                      onChange={(e) => setPremiumPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] text-[#A1A1AA]">Recliner (₹)</label>
                    <input
                      type="number"
                      value={reclinerPrice}
                      onChange={(e) => setReclinerPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white"
                    />
                  </div>
                </div>

                <Button type="submit" size="sm" className="mt-4">
                  <Plus className="h-3.5 w-3.5" /> Publish Showtime
                </Button>
              </form>

              <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                <h3 className="mb-3 font-display text-base font-bold text-white">
                  Scheduled Shows ({showtimes.length})
                </h3>
                <div className="space-y-2">
                  {showtimes.slice(0, 10).map((s) => {
                    const mv = movies.find((m) => m.id === s.movieId);
                    return (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18181F] px-4 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-white">{mv?.title}</span>
                          <span className="ml-2 text-[#A1A1AA]">
                            {s.date} • {s.time} ({s.format})
                          </span>
                        </div>
                        <span className="text-[#22C55E]">
                          ₹{s.prices.silver} – ₹{s.prices.recliner}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <h2 className="mb-4 font-display text-xl font-bold text-white">
                {theatre.name} Bookings
              </h2>
              {bookings.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">No bookings recorded for this theatre yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18181F] px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-white">{b.bookingRef}</span>
                        <span className="ml-2 text-[#D4D4D8]">{b.movieTitle}</span>
                        <span className="ml-2 text-[#F59E0B]">
                          Seats: {b.seats.map((s) => s.id).join(', ')}
                        </span>
                      </div>
                      <span className="font-semibold text-[#22C55E]">
                        {formatCurrency(b.totalAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="grid gap-6 md:grid-cols-2">
              <TrendSparkColumns
                title="Weekly Venue Admissions"
                subtitle={`Attendance across ${theatre.name}`}
                points={[
                  { label: 'Mon', value: 140 },
                  { label: 'Tue', value: 165 },
                  { label: 'Wed', value: 190 },
                  { label: 'Thu', value: 230 },
                  { label: 'Fri', value: 340 },
                  { label: 'Sat', value: 420 },
                  { label: 'Sun', value: 395 },
                ]}
              />
              <MetricBarChart
                title="Occupancy by Screen"
                subtitle="Seat fill percentage across your auditoriums"
                items={theatre.screens.map((sc, idx) => ({
                  label: sc.name,
                  value: Math.min(95, avgOccupancy + idx * 9),
                  displayValue: `${Math.min(95, avgOccupancy + idx * 9)}%`,
                  color: '#22C55E',
                }))}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
