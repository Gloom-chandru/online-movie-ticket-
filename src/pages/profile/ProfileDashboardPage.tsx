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
import { Booking } from '@/types';
import { formatCurrency, formatDateLabel, getInitials } from '@/utils/format';

type ProfileTab = 'overview' | 'bookings' | 'upcoming_movies' | 'history' | 'settings';

export const ProfileDashboardPage: React.FC = () => {
  const {
    user,
    cities,
    movies,
    reminders,
    toggleMovieReminder,
    updateUserProfile,
    logout,
    dataVersion,
    refreshData,
  } = useApp();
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
    return bookingService.getBookingsByUser(user.id);
  }, [user, dataVersion]);

  const upcomingBookings = bookings.filter((b) => b.bookingStatus === 'UPCOMING');
  const completedBookings = bookings.filter((b) => b.bookingStatus === 'COMPLETED');
  const cancelledBookings = bookings.filter((b) => b.bookingStatus === 'CANCELLED');
  const upcomingMovies = useMemo(
    () => movies.filter((m) => m.status === 'upcoming'),
    [movies]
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
        ? 'gold'
        : 'danger';

    return (
      <div
        key={b.id}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-[#343238] bg-[#202026] p-4 sm:flex-row sm:items-center"
      >
        <div className="flex gap-4">
          {b.moviePoster ? (
            <img
              src={b.moviePoster}
              alt={b.movieTitle}
              className="h-24 w-16 shrink-0 rounded-xl border border-[#343238] object-cover"
            />
          ) : (
            <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-[#D6B46A]/40 bg-[#151519] p-1.5 text-center font-movie text-[9px] font-bold text-[#E8D5A3]">
              {b.movieTitle}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusBadge}>{b.bookingStatus}</Badge>
              <span className="font-mono text-[11px] text-[#A7A5A1]">{b.bookingRef}</span>
            </div>
            <h3 className="font-movie mt-1.5 text-base font-bold text-[#F5F1E8]">
              {b.movieTitle}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#E8D5A3]">
              <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
              {b.theatreName} • {b.screenName}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A7A5A1]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#D6B46A]" />
                {formatDateLabel(b.date)} • {b.time}
              </span>
              <span>•</span>
              <span className="font-semibold text-[#D6B46A]">
                Seats: {b.seats.map((s) => s.id).join(', ')}
              </span>
              <span>•</span>
              <span className="font-semibold text-[#79A88A]">{formatCurrency(b.totalAmount)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button size="sm" variant="secondary" onClick={() => setTicketModalBooking(b)}>
            <QrCode className="h-3.5 w-3.5 text-[#D6B46A]" /> View Ticket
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="rounded-2xl border border-[#343238] bg-[#151519] p-4 lg:col-span-3 lg:self-start">
          <div className="flex items-center gap-3 border-b border-[#343238] pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D6B46A] font-movie text-base font-bold text-[#0B0B0D]">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-heading text-sm font-bold text-[#F5F1E8]">{user.name}</p>
              <p className="truncate text-xs text-[#A7A5A1]">{user.email}</p>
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
                    ? 'border border-[#D6B46A]/35 bg-[#D6B46A]/15 font-semibold text-[#E8D5A3]'
                    : 'text-[#A7A5A1] hover:bg-[#202026] hover:text-[#F5F1E8]'
                }`}
              >
                <item.icon className="h-4 w-4 text-[#D6B46A]" />
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#E5A3B3] hover:bg-[#701C35]/25"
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
                <div className="rounded-2xl border border-[#343238] bg-[#202026] p-5">
                  <span className="text-xs text-[#A7A5A1]">Total Bookings</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[#F5F1E8]">
                    {bookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#343238] bg-[#202026] p-5">
                  <span className="text-xs text-[#A7A5A1]">Upcoming Shows</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[#79A88A]">
                    {upcomingBookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#343238] bg-[#202026] p-5">
                  <span className="text-xs text-[#A7A5A1]">Completed Visits</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[#D6B46A]">
                    {completedBookings.length}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#343238] bg-[#151519] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                    Recent Bookings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-semibold text-[#D6B46A] hover:underline"
                  >
                    Manage All →
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <EmptyState
                    icon={<Ticket className="h-6 w-6" />}
                    title="No bookings yet"
                    description="Reserve your first show with Smart Seat Finder to view your digital QR passes here."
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
            <div className="rounded-2xl border border-[#343238] bg-[#151519] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                  {activeTab === 'history' ? 'Full Booking History' : 'My Bookings'}
                </h2>
                <div className="flex gap-1.5 rounded-xl border border-[#343238] bg-[#202026] p-1">
                  {(['UPCOMING', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setBookingFilter(tab)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        bookingFilter === tab
                          ? 'bg-[#D6B46A] text-[#0B0B0D]'
                          : 'text-[#A7A5A1] hover:text-[#F5F1E8]'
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
                    description="Reservations in this category will appear here."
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
            <div className="space-y-6">
              {reminders.length > 0 && (
                <div className="rounded-2xl border border-[#D6B46A]/35 bg-[#151519] p-5">
                  <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                    Your Saved Release Reminders ({reminders.length})
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {reminders.map((rem) => {
                      const matched = movies.find((m) => m.id === rem.movieId);
                      return (
                        <div
                          key={rem.movieId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#343238] bg-[#202026] p-3.5 text-xs"
                        >
                          <div>
                            <Link
                              to={`/movies/${rem.movieId}`}
                              className="font-movie text-sm font-bold text-[#F5F1E8] hover:text-[#D6B46A]"
                            >
                              {rem.movieTitle}
                            </Link>
                            <p className="mt-0.5 text-[#A7A5A1]">
                              {rem.language} •{' '}
                              {rem.releaseDate ? rem.releaseDate : 'Release Date TBA'}
                            </p>
                          </div>
                          {matched && (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => toggleMovieReminder(matched)}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#343238] bg-[#151519] p-5">
                <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                  Upcoming Releases
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {upcomingMovies.map((m) => (
                    <Link
                      key={m.id}
                      to={`/movies/${m.id}`}
                      className="flex gap-4 rounded-2xl border border-[#343238] bg-[#202026] p-3.5 transition hover:border-[#D6B46A]/60"
                    >
                      <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-[#D6B46A]/35 bg-[#151519] p-1.5 text-center font-movie text-[9px] font-bold text-[#E8D5A3]">
                        {m.title}
                      </div>
                      <div>
                        <Badge variant="burgundy">
                          {m.releaseDateConfirmed && m.releaseDate
                            ? `Releasing ${m.releaseDate}`
                            : 'Release Date TBA'}
                        </Badge>
                        <h3 className="font-movie mt-1.5 text-base font-bold text-[#F5F1E8]">
                          {m.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#A7A5A1]">
                          {m.genres.join(' • ')} • {m.language}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="rounded-2xl border border-[#343238] bg-[#151519] p-6">
              <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">Profile Settings</h2>
              <p className="mt-1 text-xs text-[#A7A5A1]">
                Manage your personal details and default cinema city.
              </p>

              {savedNotice && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#79A88A]/40 bg-[#79A88A]/10 px-3.5 py-2.5 text-xs text-[#79A88A]">
                  <CheckCircle2 className="h-4 w-4" /> Profile settings saved.
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="mt-5 max-w-lg space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#E8D5A3]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-[#343238] bg-[#202026] px-3 text-sm text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#E8D5A3]">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#343238] bg-[#202026] px-3 text-sm text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#E8D5A3]">
                    Default City
                  </label>
                  <select
                    value={cityId}
                    onChange={(e) => setCityId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#343238] bg-[#202026] px-3 text-sm text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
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

      {/* Digital QR Pass Modal */}
      <Modal
        open={Boolean(ticketModalBooking)}
        onClose={() => setTicketModalBooking(null)}
        title={ticketModalBooking?.movieTitle}
        subtitle={`${ticketModalBooking?.theatreName} • ${ticketModalBooking?.screenName}`}
        maxWidthClass="max-w-md"
      >
        {ticketModalBooking && (
          <div className="space-y-4 text-center">
            <div className="mx-auto inline-block rounded-2xl border-2 border-[#D6B46A]/60 bg-[#F5F1E8] p-3">
              <QRCodeSVG
                value={ticketModalBooking.qrPayload}
                size={170}
                level="M"
                bgColor="#F5F1E8"
                fgColor="#0B0B0D"
              />
            </div>
            <p className="font-mono text-sm font-bold tracking-wider text-[#E8D5A3]">
              {ticketModalBooking.bookingRef}
            </p>
            <div className="rounded-xl border border-[#343238] bg-[#202026] p-3.5 text-xs text-[#F5F1E8]">
              <p>
                {formatDateLabel(ticketModalBooking.date)} at {ticketModalBooking.time} •{' '}
                {ticketModalBooking.format}
              </p>
              <p className="mt-1 font-semibold text-[#D6B46A]">
                Seats: {ticketModalBooking.seats.map((s) => s.id).join(', ')}
              </p>
            </div>
            <Button
              className="w-full"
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
