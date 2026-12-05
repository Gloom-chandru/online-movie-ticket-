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
import { paymentService } from '@/services/paymentService';
import { Booking } from '@/types';
import { formatCurrency, formatDateLabel, getInitials } from '@/utils/format';

type ProfileTab = 'overview' | 'bookings' | 'upcoming_movies' | 'history' | 'settings';

export const ProfileDashboardPage: React.FC = () => {
  const {
    user,
    movies,
    reminders,
    toggleMovieReminder,
    updateUserProfile,
    logout,
    dataVersion,
    refreshData,
    notifications,
    markNotificationRead,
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
  const cityId = 'bukhara';
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setActiveTab(deriveTab());
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
    }
  }, [user]);

  const bookings = useMemo(() => {
    if (!user) return [];
    return bookingService.getBookingsByUser(user.id);
  }, [user, dataVersion]);

  const upcomingBookings = bookings.filter((b) =>
    ['UPCOMING', 'CONFIRMED', 'PENDING_PAYMENT'].includes(b.bookingStatus)
  );
  const completedBookings = bookings.filter((b) => b.bookingStatus === 'COMPLETED');
  const cancelledBookings = bookings.filter((b) =>
    ['CANCELLED', 'EXPIRED', 'REFUND_PENDING', 'REFUNDED'].includes(b.bookingStatus)
  );
  const [refundMsg, setRefundMsg] = useState<string | null>(null);
  const upcomingMovies = useMemo(
    () => movies.filter((m) => m.status === 'upcoming'),
    [movies]
  );

  if (!user) return null;

  const handleCancelBooking = async (b: Booking) => {
    const res = await paymentService.requestRefund(b.id, 'Customer requested cancellation');
    if (res.ok) {
      bookingService.applyRefundStatus(
        b.id,
        res.refund.refundStatus === 'COMPLETED' ? 'REFUNDED' : 'REFUND_PENDING',
        res.refund.cancellationFee > 0 ? 'PARTIALLY_REFUNDED' : 'REFUNDED'
      );
      setRefundMsg(
        `Cancellation processed (${res.refund.refundReference}): Refund ${formatCurrency(
          res.refund.refundAmount
        )} (Fee: ${formatCurrency(res.refund.cancellationFee)}) — Status: ${res.refund.refundStatus}.`
      );
      refreshData();
    }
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
      b.bookingStatus === 'UPCOMING' || b.bookingStatus === 'CONFIRMED'
        ? 'success'
        : b.bookingStatus === 'COMPLETED' || b.bookingStatus === 'PENDING_PAYMENT'
        ? 'gold'
        : 'danger';

    return (
      <div
        key={b.id}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
      >
        <div className="flex gap-4">
          {b.moviePoster ? (
            <img
              src={b.moviePoster}
              alt={b.movieTitle}
              className="h-24 w-16 shrink-0 rounded-xl border border-[var(--border)] object-cover"
            />
          ) : (
            <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-[var(--primary)]/40 bg-[var(--surface)] p-1.5 text-center font-movie text-[9px] font-bold text-[var(--primary)]">
              {b.movieTitle}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusBadge}>{b.bookingStatus}</Badge>
              <span className="font-mono text-[13px] text-[var(--text-muted)]">{b.bookingRef}</span>
            </div>
            <h3 className="font-movie mt-1.5 text-base font-bold text-[var(--text-heading)]">
              {b.movieTitle}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-[13px] text-[var(--primary)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
              {b.theatreName} • {b.screenName}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
                {formatDateLabel(b.date)} • {b.time}
              </span>
              <span>•</span>
              <span className="font-semibold text-[var(--primary)]">
                Seats: {b.seats.map((s) => s.id).join(', ')}
              </span>
              <span>•</span>
              <span className="font-semibold text-[var(--text-heading)] font-bold">{formatCurrency(b.totalAmount)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button size="sm" variant="secondary" onClick={() => setTicketModalBooking(b)}>
            <QrCode className="h-3.5 w-3.5 text-[var(--primary)]" /> View Ticket
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadDigitalTicket(b)}>
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
          {(b.bookingStatus === 'UPCOMING' || b.bookingStatus === 'CONFIRMED') && (
            <Button size="sm" variant="danger" onClick={() => void handleCancelBooking(b)}>
              <XCircle className="h-3.5 w-3.5" /> Cancel & Refund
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
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-3 lg:self-start">
          <div className="flex items-center gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary)] font-movie text-base font-bold text-white">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate font-heading text-sm font-bold text-[var(--text-heading)]">{user.name}</p>
              <p className="truncate text-[13px] text-[var(--text-muted)]">{user.email}</p>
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
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                  activeTab === item.id
                    ? 'border border-[var(--primary)]/35 bg-[var(--primary)]/15 font-semibold text-[var(--primary)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-heading)]'
                }`}
              >
                <item.icon className="h-4 w-4 text-[var(--primary)]" />
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[var(--primary-hover)] hover:bg-[var(--primary-hover)]/25"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="space-y-6 lg:col-span-9">
          {notifications.some((n) => !n.read) && (
            <div className="space-y-2">
              {notifications
                .filter((n) => !n.read)
                .map((n) => (
                  <div
                    key={n.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--primary)]/40 bg-[var(--primary-soft)] px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[var(--primary-hover)]">{n.title}</p>
                      <p className="text-[13px] text-[var(--text-body)]">{n.message}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => void markNotificationRead(n.id)}>
                      Dismiss
                    </Button>
                  </div>
                ))}
            </div>
          )}
          {activeTab === 'overview' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <span className="text-[13px] text-[var(--text-muted)]">Total Bookings</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[var(--text-heading)]">
                    {bookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <span className="text-[13px] text-[var(--text-muted)]">Upcoming Shows</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[var(--success)]">
                    {upcomingBookings.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <span className="text-[13px] text-[var(--text-muted)]">Completed Visits</span>
                  <p className="font-movie mt-2 text-3xl font-bold text-[var(--primary)]">
                    {completedBookings.length}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                    Recent Bookings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-[13px] font-semibold text-[var(--primary)] hover:underline"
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
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              {refundMsg && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[#ECFDF5] px-3.5 py-2.5 text-[13px] font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{refundMsg}</span>
                </div>
              )}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                  {activeTab === 'history' ? 'Full Booking History' : 'My Bookings'}
                </h2>
                <div className="flex gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
                  {(['UPCOMING', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setBookingFilter(tab)}
                      className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
                        bookingFilter === tab
                          ? 'bg-[var(--primary)] text-white'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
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
                <div className="rounded-2xl border border-[var(--primary)]/35 bg-[var(--surface)] p-5">
                  <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                    Your Saved Release Reminders ({reminders.length})
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {reminders.map((rem) => {
                      const matched = movies.find((m) => m.id === rem.movieId);
                      return (
                        <div
                          key={rem.movieId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[13px]"
                        >
                          <div>
                            <Link
                              to={`/movies/${rem.movieId}`}
                              className="font-movie text-sm font-bold text-[var(--text-heading)] hover:text-[var(--primary)]"
                            >
                              {rem.movieTitle}
                            </Link>
                            <p className="mt-0.5 text-[var(--text-muted)]">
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

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                  Upcoming Releases
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {upcomingMovies.map((m) => (
                    <Link
                      key={m.id}
                      to={`/movies/${m.id}`}
                      className="flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--primary)]/60"
                    >
                      <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-[var(--primary)]/35 bg-[var(--surface)] p-1.5 text-center font-movie text-[9px] font-bold text-[var(--primary)]">
                        {m.title}
                      </div>
                      <div>
                        <Badge variant="burgundy">
                          {m.releaseDateConfirmed && m.releaseDate
                            ? `Releasing ${m.releaseDate}`
                            : 'Release Date TBA'}
                        </Badge>
                        <h3 className="font-movie mt-1.5 text-base font-bold text-[var(--text-heading)]">
                          {m.title}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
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
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">Profile Settings</h2>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Manage your personal details for Bukhara, Uzbekistan bookings.
              </p>

              {savedNotice && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success)]/10 px-3.5 py-2.5 text-[13px] text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4" /> Profile settings saved.
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="mt-5 max-w-lg space-y-4">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
                    Region & City
                  </label>
                  <div className="flex h-11 w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-3 text-sm text-[var(--text-heading)]">
                    <span>Bukhara, Uzbekistan</span>
                    <span className="text-[13px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                      UZS
                    </span>
                  </div>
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
            <div className="mx-auto inline-block rounded-2xl border-2 border-[var(--primary)]/60 bg-white p-3">
              <QRCodeSVG
                value={ticketModalBooking.qrPayload}
                size={170}
                level="M"
                bgColor="#FFFFFF"
                fgColor="var(--text-heading)"
              />
            </div>
            <p className="font-mono text-sm font-bold tracking-wider text-[var(--primary)]">
              {ticketModalBooking.bookingRef}
            </p>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[13px] text-[var(--text-heading)]">
              <p>
                {formatDateLabel(ticketModalBooking.date)} at {ticketModalBooking.time} •{' '}
                {ticketModalBooking.format}
              </p>
              <p className="mt-1 font-semibold text-[var(--primary)]">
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
