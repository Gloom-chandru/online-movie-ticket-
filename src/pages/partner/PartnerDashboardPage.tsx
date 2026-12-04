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
import { createArkScreen, createKinoScreen, getUpcomingDates } from '@/data/mockTheatres';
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

  const partnerTheatreId = user?.partnerTheatreId ?? 'ark-cinema-bukhara';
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

  const [selectedScreenId, setSelectedScreenId] = useState(theatre?.screens[0]?.id ?? '');
  const [newShowMovieId, setNewShowMovieId] = useState(movies[0]?.id ?? '');
  const [newShowTime, setNewShowTime] = useState('18:30');
  const [standardPrice, setStandardPrice] = useState(45000);
  const [goldPrice, setGoldPrice] = useState(55000);
  const [premiumPrice, setPremiumPrice] = useState(75000);
  const [vipPrice, setVipPrice] = useState(95000);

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
    const screen = theatre.isPremiumTier
      ? createKinoScreen(`scr-${theatre.id}-${Date.now()}`, `Hall 0${idx} • 4K VIP`, true)
      : createArkScreen(`scr-${theatre.id}-${Date.now()}`, `Hall 0${idx} • 2K Hall`, true);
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
        standard: standardPrice,
        gold: goldPrice,
        premium: premiumPrice,
        vip: vipPrice,
      },
      occupiedSeatIds: ['R6-7', 'R6-8'],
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-3 lg:self-start">
          <div className="border-b border-[var(--border)] pb-4">
            <Badge variant="burgundy">PARTNER PORTAL</Badge>
            <h1 className="font-heading mt-2 text-lg font-bold text-[var(--text-heading)]">
              {theatre.name}
            </h1>
            <p className="text-[13px] text-[var(--text-muted)]">
              {theatre.area} • Bukhara, Uzbekistan
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant="gold">{theatre.projectionQuality}</Badge>
              <Badge variant="outline">{theatre.audioSystem}</Badge>
            </div>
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
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                  tab === item.id
                    ? 'border border-[var(--primary)]/40 bg-[var(--primary)]/15 font-semibold text-[var(--primary)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-heading)]'
                }`}
              >
                <item.icon className="h-4 w-4 text-[var(--primary)]" />
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          {tab === 'profile' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <span className="text-[13px] text-[var(--text-muted)]">Active Screens</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[var(--text-heading)]">
                    {theatre.screens.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <span className="text-[13px] text-[var(--text-muted)]">Venue Revenue</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[var(--primary)]">
                    {formatCurrency(partnerRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <span className="text-[13px] text-[var(--text-muted)]">Average Occupancy</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[var(--success)]">
                    {avgOccupancy}%
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                  Theatre Profile (Scoped Access)
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                  Partner accounts only access their assigned cinema inventory and settlements.
                </p>
                <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <span className="text-[13px] text-[var(--text-muted)]">Address</span>
                    <p className="mt-1 text-[var(--text-heading)]">{theatre.address}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <span className="text-[13px] text-[var(--text-muted)]">Supported Formats</span>
                    <p className="mt-1 text-[var(--primary)]">{theatre.formats.join(' • ')}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'screens' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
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
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold ${
                      activeScreen?.id === sc.id
                        ? 'bg-[var(--primary)] text-white'
                        : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-heading)]'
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
                      className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px]"
                    >
                      <span className="font-semibold text-[var(--text-heading)]">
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

          {tab === 'shows' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreatePartnerShow}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <h2 className="font-heading text-lg font-bold text-[var(--text-heading)]">
                  Create Showtime & Ticket Pricing
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <select
                    value={newShowMovieId}
                    onChange={(e) => setNewShowMovieId(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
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
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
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
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[13px] text-[var(--text-muted)]">Standard (UZS)</label>
                    <input
                      type="number"
                      step={5000}
                      value={standardPrice}
                      onChange={(e) => setStandardPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] text-[var(--text-muted)]">Gold (UZS)</label>
                    <input
                      type="number"
                      step={5000}
                      value={goldPrice}
                      onChange={(e) => setGoldPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] text-[var(--text-muted)]">Premium (UZS)</label>
                    <input
                      type="number"
                      step={5000}
                      value={premiumPrice}
                      onChange={(e) => setPremiumPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] text-[var(--text-muted)]">VIP (UZS)</label>
                    <input
                      type="number"
                      step={5000}
                      value={vipPrice}
                      onChange={(e) => setVipPrice(Number(e.target.value))}
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]"
                    />
                  </div>
                </div>

                <Button type="submit" size="sm" className="mt-4">
                  <Plus className="h-3.5 w-3.5" /> Publish Showtime
                </Button>
              </form>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <h3 className="font-heading mb-3 text-base font-bold text-[var(--text-heading)]">
                  Scheduled Shows ({showtimes.length})
                </h3>
                <div className="space-y-2">
                  {showtimes.slice(0, 10).map((s) => {
                    const mv = movies.find((m) => m.id === s.movieId);
                    return (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[13px]"
                      >
                        <div>
                          <span className="font-movie font-semibold text-[var(--text-heading)]">
                            {mv?.title}
                          </span>
                          <span className="ml-2 text-[var(--text-muted)]">
                            {s.date} • {s.time} ({s.format})
                          </span>
                        </div>
                        <span className="text-[var(--text-heading)] font-bold">
                          {formatCurrency(s.prices.standard)} – {formatCurrency(s.prices.vip)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-heading mb-4 text-xl font-bold text-[var(--text-heading)]">
                {theatre.name} Bookings
              </h2>
              {bookings.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No bookings recorded for this theatre yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[13px]"
                    >
                      <div>
                        <span className="font-mono font-bold text-[var(--primary)]">{b.bookingRef}</span>
                        <span className="ml-2 text-[var(--text-heading)]">{b.movieTitle}</span>
                        <span className="ml-2 text-[var(--primary)]">
                          Seats: {b.seats.map((s) => s.id).join(', ')}
                        </span>
                      </div>
                      <span className="font-semibold text-[var(--text-heading)] font-bold">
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
                accentHex="var(--primary)"
              />
              <MetricBarChart
                title="Occupancy by Screen"
                subtitle="Seat fill percentage across your auditoriums"
                items={theatre.screens.map((sc, idx) => ({
                  label: sc.name,
                  value: Math.min(95, avgOccupancy + idx * 9),
                  displayValue: `${Math.min(95, avgOccupancy + idx * 9)}%`,
                  color: 'var(--success)',
                }))}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
