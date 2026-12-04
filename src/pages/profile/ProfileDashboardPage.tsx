import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  Film,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  QrCode,
  Settings,
  Ticket,
  XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { Modal } from '@/components/common/Modal';
import { useApp } from '@/context/AppContext';
import { downloadDigitalTicket } from '@/pages/booking/BookingSuccessPage';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { Booking } from '@/types';
import { formatCurrency, formatDateLabel, getInitials } from '@/utils/format';

type ProfileTab = 'overview' | 'bookings' | 'upcoming_movies' | 'history' | 'settings';

export const ProfileDashboardPage: React.FC = () => {
  const { user, cities, updateUserProfile, logout, dataVersion, refreshData } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const deriveTab = (): ProfileTab => {
    if (location.pathname.endsWith('/bookings')) return 'bookings';
    if (location.pathname.endsWith('/settings')) return 'settings';
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState<ProfileTab>(deriveTab);
  const [bookingFilter, setBookingFilter] = useState<'UPCOMING' | 'COMPLETED' | 'CANCELLED'>(
    'UPCOMING'
  );
  const [ticketModalBooking, setTicketModalBooking] = useState<Booking | null>(null);

  // Settings form state
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [cityId, setCityId] = useState(user?.cityId ?? 'chennai');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setActiveTab(deriveTab());
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
      setCityId(user.cityId);
    }
  }, [user]);

  const bookings = useMemo(() => {
    if (!user) return [];
    const list = bookingService.getBookingsByUser(user.id);
    // Fallback to demo user bookings if newly registered user wants to inspect structure cleanly
    return list;
  }, [user, dataVersion]);

  const upcomingBookings = bookings.filter((b) => b.bookingStatus === 'UPCOMING');
  const completedBookings = bookings.filter((b) => b.bookingStatus === 'COMPLETED');
  const cancelledBookings = bookings.filter((b) => b.bookingStatus === 'CANCELLED');
  const comingSoonMovies = useMemo(
    () => cinemaService.getMovies().filter((m) => m.status === 'coming_soon'),
    [dataVersion]
  );

  if (!user) return null;

  const handleCancelBooking = (bookingId: string) => {
    bookingService.cancelBooking(bookingId);
    refreshData();
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateUserProfile({ name: name.trim(), phone: phone.trim(), cityId });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const sidebarItems: {
    id: ProfileTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    path?: string;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/profile' },
    { id: 'bookings', label: 'My Bookings', icon: Ticket, path: '/profile/bookings' },
    { id: 'upcoming_movies', label: 'Upcoming Movies', icon: Film },
    { id: 'history', label: 'Booking History', icon: History },
    { id: 'settings', label: 'Profile Settings', icon: Settings, path: '/profile/settings' },
  ];

  const renderBookingCard = (b: Booking) => {
    const statusBadge =
      b.bookingStatus === 'UPCOMING'
        ? 'success'
        : b.bookingStatus === 'COMPLETED'
        ? 'default'
        : 'danger';

    return (
      <div
        key={b.id}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#18181F] p-4 sm:flex-row sm:items-center"
      >
        <div className="flex gap-4">
          <img
            src={b.moviePoster}
            alt={b.movieTitle}
            className="h-24 w-16 shrink-0 rounded-xl object-cover"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusBadge}>{b.bookingStatus}</Badge>
              <span className="font-mono text-[11px] text-[#A1A1AA]">{b.bookingRef}</span>
            </div>
            <h3 className="mt-1.5 font-display text-base font-bold text-white">{b.movieTitle}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#D4D4D8]">
              <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
              {b.theatreName} • {b.screenName}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#F59E0B]" />
                {formatDateLabel(b.date)} • {b.time}
              </span>
              <span>•</span>
              <span className="font-semibold text-white">
                Seats: {b.seats.map((s) => s.id).join(', ')}
              </span>
              <span>•</span>
              <span className="font-semibold text-[#22C55E]">{formatCurrency(b.totalAmount)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button size="sm" variant="secondary" onClick={() => setTicketModalBooking(b)}>
            <QrCode className="h-3.5 w-3.5" /> View Ticket
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadDigitalTicket(b)}>
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
          {b.bookingStatus === 'UPCOMING' && (
            <Button size="sm" variant="danger" onClick={() => handleCancelBooking(b.id)}>
              <XCircle className="h-3.5 w-3.5" /> Cancel
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="rounded-2xl border border-white/10 bg-[#111114] p-4 lg:col-span-3 lg:self-start">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E11D48] font-display text-base font-bold text-white">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-white">{user.name}</p>
              <p className="truncate text-xs text-[#A1A1AA]">{user.email}</p>
            </div>
          </div>

          <nav className="mt-4 space-y-1">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.path) navigate(item.path);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                  activeTab === item.id
                    ? 'bg-[#E11D48]/15 font-semibold text-white'
                    : 'text-[#A1A1AA] hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 text-[#E11D48]" />
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#EF4444] hover:bg-[#EF4444]/10"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="space-y-6 lg:col-span-9">
          {activeTab === 'overview' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
                  <span className="text-xs text-[#A1A1AA]">Total Bookings</span>
                  <p className="mt-2 font-display text-3xl font-bold text-white">
                    {bookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
                  <span className="text-xs text-[#A1A1AA]">Upcoming Shows</span>
                  <p className="mt-2 font-display text-3xl font-bold text-[#22C55E]">
                    {upcomingBookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#18181F] p-5">
                  <span className="text-xs text-[#A1A1AA]">Completed Visits</span>
                  <p className="mt-2 font-display text-3xl font-bold text-[#F59E0B]">
                    {completedBookings.length}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">Recent Bookings</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-semibold text-[#E11D48] hover:underline"
                  >
                    Manage All →
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <EmptyState
                    icon={<Ticket className="h-6 w-6" />}
                    title="No bookings yet"
                    description="Book your first show with Smart Seat Finder to see your digital QR tickets here."
                    action={
                      <Link to="/movies">
                        <Button>Explore Movies</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-3">{bookings.slice(0, 3).map(renderBookingCard)}</div>
                )}
              </div>
            </>
          )}

          {(activeTab === 'bookings' || activeTab === 'history') && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-white">
                  {activeTab === 'history' ? 'Full Booking History' : 'My Bookings'}
                </h2>
                <div className="flex gap-1.5 rounded-xl border border-white/10 bg-[#18181F] p-1">
                  {(['UPCOMING', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setBookingFilter(tab)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        bookingFilter === tab
                          ? 'bg-[#E11D48] text-white'
                          : 'text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {tab} (
                      {tab === 'UPCOMING'
                        ? upcomingBookings.length
                        : tab === 'COMPLETED'
                        ? completedBookings.length
                        : cancelledBookings.length}
                      )
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {(bookingFilter === 'UPCOMING'
                  ? upcomingBookings
                  : bookingFilter === 'COMPLETED'
                  ? completedBookings
                  : cancelledBookings
                ).length === 0 ? (
                  <EmptyState
                    icon={<Ticket className="h-6 w-6" />}
                    title={`No ${bookingFilter.toLowerCase()} bookings`}
                    description="Bookings in this category will appear here."
                    action={
                      <Link to="/movies">
                        <Button size="sm">Find a Movie</Button>
                      </Link>
                    }
                  />
                ) : (
                  (bookingFilter === 'UPCOMING'
                    ? upcomingBookings
                    : bookingFilter === 'COMPLETED'
                    ? completedBookings
                    : cancelledBookings
                  ).map(renderBookingCard)
                )}
              </div>
            </div>
          )}

          {activeTab === 'upcoming_movies' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
              <h2 className="font-display text-xl font-bold text-white">Upcoming Releases</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {comingSoonMovies.map((m) => (
                  <Link
                    key={m.id}
                    to={`/movies/${m.id}`}
                    className="flex gap-4 rounded-2xl border border-white/10 bg-[#18181F] p-3.5 transition hover:border-white/25"
                  >
                    <img
                      src={m.posterUrl}
                      alt={m.title}
                      className="h-24 w-16 rounded-xl object-cover"
                    />
                    <div>
                      <Badge variant="gold">Releasing {m.releaseDate}</Badge>
                      <h3 className="mt-1.5 font-display text-base font-bold text-white">
                        {m.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">
                        {m.genres.join(' • ')} • {m.language}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-6">
              <h2 className="font-display text-xl font-bold text-white">Profile Settings</h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Manage your personal details and default cinema city.
              </p>

              {savedNotice && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-3.5 py-2.5 text-xs text-[#4ADE80]">
                  <CheckCircle2 className="h-4 w-4" /> Profile settings saved.
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="mt-5 max-w-lg space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                    Default City
                  </label>
                  <select
                    value={cityId}
                    onChange={(e) => setCityId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit">Save Changes</Button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Digital QR Ticket Modal */}
      <Modal
        open={Boolean(ticketModalBooking)}
        onClose={() => setTicketModalBooking(null)}
        title={ticketModalBooking?.movieTitle}
        subtitle={`${ticketModalBooking?.theatreName} • ${ticketModalBooking?.screenName}`}
        maxWidthClass="max-w-md"
      >
        {ticketModalBooking && (
          <div className="space-y-4 text-center">
            <div className="mx-auto inline-block rounded-2xl bg-white p-3">
              <QRCodeSVG value={ticketModalBooking.qrPayload} size={170} level="M" />
            </div>
            <p className="font-mono text-sm font-bold text-white">
              {ticketModalBooking.bookingRef}
            </p>
            <div className="rounded-xl border border-white/10 bg-[#18181F] p-3 text-xs text-[#D4D4D8]">
              <p>
                {formatDateLabel(ticketModalBooking.date)} at {ticketModalBooking.time} •{' '}
                {ticketModalBooking.format}
              </p>
              <p className="mt-1 font-semibold text-[#F59E0B]">
                Seats: {ticketModalBooking.seats.map((s) => s.id).join(', ')}
              </p>
            </div>
            <Button
              className="w-full"
              variant="gold"
              onClick={() => downloadDigitalTicket(ticketModalBooking)}
            >
              <Download className="h-4 w-4" /> Download Pass
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};
