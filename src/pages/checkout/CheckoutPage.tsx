import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgePercent,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PaymentProviderLogo } from '@/components/checkout/PaymentProviderLogo';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { MoviePosterImage } from '@/components/movie/MovieArtwork';
import { useApp } from '@/context/AppContext';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import {
  paymentService,
  PaymentMethodDisplayOption,
  UZBEKISTAN_PAYMENT_METHODS,
} from '@/services/paymentService';
import { Booking, PaymentProviderConfig, PaymentTransaction } from '@/types';
import { formatCurrency, formatDateLabel, formatSeatCategory } from '@/utils/format';

export const CheckoutPage: React.FC = () => {
  const { user, bookingDraft, setBookingDraft, refreshData, dataVersion, t } = useApp();
  const navigate = useNavigate();

  const bundle = useMemo(
    () => (bookingDraft ? cinemaService.getShowtimeById(bookingDraft.showtimeId) : null),
    [bookingDraft, dataVersion]
  );

  // Customer info (+998 prefix enforced)
  const [customerName, setCustomerName] = useState(user?.name ?? 'Timur Rakhimov');
  const [customerPhoneLocal, setCustomerPhoneLocal] = useState(() =>
    (user?.phone ?? '90 123 45 67').replace(/^\+?998\s*/, '')
  );
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? 'timur@novastreams.uz');

  const [couponInput, setCouponInput] = useState(bookingDraft?.couponCode ?? '');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(
    null
  );
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [selectedOption, setSelectedOption] = useState<PaymentMethodDisplayOption>(
    UZBEKISTAN_PAYMENT_METHODS[3] // Payme default
  );
  const [providersConfig, setProvidersConfig] = useState<PaymentProviderConfig[]>([]);

  const [processing, setProcessing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Seat lock timer countdown
  const lockDeadlineMs = useMemo(() => {
    if (bookingDraft?.lockExpiresAt) {
      const parsed = new Date(bookingDraft.lockExpiresAt).getTime();
      if (!Number.isNaN(parsed)) return parsed;
    }
    return Date.now() + 10 * 60_000;
  }, [bookingDraft?.lockExpiresAt]);

  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(0, Math.floor((lockDeadlineMs - Date.now()) / 1000))
  );
  const [lockExpired, setLockExpired] = useState(false);

  // Payment workflow state (PENDING_PAYMENT -> Hosted Sandbox Verification -> Failure or Confirmed)
  const [pendingBooking, setPendingBooking] = useState<Booking | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentTransaction | null>(null);
  const [failedPayment, setFailedPayment] = useState<{
    txRef: string;
    bookingRef: string;
    status: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    void paymentService.fetchProviders().then(setProvidersConfig);
  }, []);

  useEffect(() => {
    if (!bookingDraft) return;
    const timer = window.setInterval(() => {
      const secs = Math.max(0, Math.floor((lockDeadlineMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0) {
        setLockExpired(true);
        void paymentService.releaseSeatLock(
          bookingDraft.lockId,
          bookingDraft.showtimeId,
          user?.id ?? 'user-demo-1'
        );
        if (pendingBooking) {
          bookingService.expireBooking(pendingBooking.id);
        }
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [bookingDraft, lockDeadlineMs, pendingBooking, user?.id]);

  if (!bookingDraft || !bundle || bookingDraft.seats.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No seats in checkout"
          description="Select a movie, Bukhara cinema, and seats before proceeding to checkout."
          action={
            <Link to="/cinemas">
              <Button>Explore Bukhara Cinemas</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { showtime, movie, theatre, screen } = bundle;
  const liveSeats = bookingDraft.seats.map((s) => {
    const rowLabel = s.id.match(/^R([^-]+)-/)?.[1] ?? '';
    const category = (rowLabel && screen.rowCategories[rowLabel]) || s.category;
    const serverUpdatedPrice = showtime.prices[category] ?? s.price;
    return { id: s.id, category, price: serverUpdatedPrice };
  });
  const subtotal = liveSeats.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = liveSeats.length * 3000;
  // Taxes remain configurable pending official local fiscal/tax confirmation
  const taxes = 0;
  const discount = appliedCoupon?.discount ?? 0;
  const finalAmount = Math.max(0, subtotal + convenienceFee + taxes - discount);

  const countdownLabel = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(
    remainingSeconds % 60
  ).padStart(2, '0')}`;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = bookingService.validateCoupon(couponInput, subtotal);
    if (!res.valid) {
      setAppliedCoupon(null);
      setCouponMsg({ type: 'err', text: res.error });
      return;
    }
    setAppliedCoupon({ code: res.coupon.code, discount: res.discount });
    setCouponMsg({
      type: 'ok',
      text: `${res.coupon.code} applied! You saved ${formatCurrency(res.discount)}.`,
    });
  };

  const handleInitiatePayment = async () => {
    setBookingError(null);
    setFailedPayment(null);

    if (lockExpired) {
      setBookingError(t.checkout.lockExpiredDesc);
      return;
    }
    if (customerName.trim().length < 2) {
      setBookingError('Please enter your full name.');
      return;
    }
    const cleanDigits = customerPhoneLocal.replace(/\D/g, '');
    if (cleanDigits.length < 9) {
      setBookingError('Please enter a valid 9-digit Uzbekistan phone number after +998.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(customerEmail.trim())) {
      setBookingError('Please enter a valid email address for digital ticket delivery.');
      return;
    }

    setProcessing(true);
    const fullPhone = `+998 ${customerPhoneLocal.trim()}`;

    let currentBooking = pendingBooking;
    if (!currentBooking) {
      const pendingRes = await bookingService.createPendingBooking({
        userId: user?.id ?? 'user-demo-1',
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: fullPhone,
        showtimeId: showtime.id,
        movieId: movie.id,
        movieTitle: movie.title,
        moviePoster: movie.posterUrl,
        theatreId: theatre.id,
        theatreName: theatre.name,
        screenName: screen.name,
        cityName: 'Bukhara, Uzbekistan',
        date: showtime.date,
        time: showtime.time,
        format: showtime.format,
        seats: liveSeats,
        subtotal,
        convenienceFee,
        taxes,
        discount,
        couponCode: appliedCoupon?.code,
        totalAmount: finalAmount,
        paymentProvider: selectedOption.providerId,
        paymentMethod: selectedOption.id,
        lockId: bookingDraft.lockId,
      });

      if (!pendingRes.ok) {
        setProcessing(false);
        setBookingError(pendingRes.error);
        return;
      }
      currentBooking = pendingRes.booking;
      setPendingBooking(currentBooking);
    }

    const authoritativeAmount = currentBooking.totalAmount;
    const idempotencyKey = `idem_${currentBooking.id}_${selectedOption.providerId}_${selectedOption.id}_${authoritativeAmount}`;
    const txRes = await paymentService.createPaymentTransaction({
      bookingId: currentBooking.id,
      bookingRef: currentBooking.bookingRef,
      provider: selectedOption.providerId,
      paymentMethod: selectedOption.id,
      amount: authoritativeAmount,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: fullPhone,
      idempotencyKey,
    });

    setProcessing(false);
    if (!txRes.ok) {
      setBookingError(txRes.error);
      return;
    }
    setActivePayment(txRes.payment);
  };

  const handleServerVerifyOutcome = async (outcome: 'success' | 'fail') => {
    if (!activePayment || !pendingBooking) return;
    setVerifying(true);
    const res = await paymentService.verifyPaymentWithServer(activePayment.id, outcome);
    setVerifying(false);

    if (!res.verified) {
      bookingService.markBookingPaymentFailed(pendingBooking.id);
      setActivePayment(null);
      setFailedPayment({
        txRef:
          res.payment?.providerTransactionId ??
          activePayment.providerTransactionId ??
          activePayment.id,
        bookingRef: pendingBooking.bookingRef,
        status: res.payment?.paymentStatus ?? 'FAILED',
        message:
          res.error ??
          'The payment gateway could not authorize the transaction. Your seats remain temporarily locked.',
      });
      return;
    }

    const confirmed = bookingService.confirmBookingAfterVerification(
      pendingBooking.id,
      res.payment?.providerTransactionId ?? activePayment.providerTransactionId
    );
    setBookingDraft(null);
    refreshData();
    navigate(`/booking/${confirmed?.id ?? pendingBooking.id}/success`);
  };

  if (lockExpired) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Clock className="h-6 w-6 text-[var(--primary)]" />}
          title={t.checkout.lockExpiredTitle}
          description={t.checkout.lockExpiredDesc}
          action={
            <Link to={`/shows/${showtime.id}/seats`} onClick={() => setBookingDraft(null)}>
              <Button>Reselect Seats in {theatre.name}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Live Seat Lock Timer */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="flex items-center gap-3">
          <Link
            to={`/shows/${showtime.id}/seats`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            aria-label="Back to seat selection"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
              {t.checkout.title}
            </h1>
            <p className="text-[13px] text-[var(--text-muted)]">{t.checkout.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--primary)]/40 bg-[var(--primary-soft)] px-3.5 py-2 text-[13px] font-semibold text-[var(--primary-hover)]">
            <Clock className="h-4 w-4" />
            <span>
              {t.checkout.lockCountdown}{' '}
              <strong className="font-mono text-sm">{countdownLabel}</strong>
            </span>
          </div>
          <Badge variant="outline">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--primary)]" /> Sandbox Gateway Mode
          </Badge>
        </div>
      </div>

      {/* Payment Failure Recovery Panel */}
      {failedPayment && (
        <div className="mb-8 rounded-2xl border-2 border-[var(--primary)] bg-[var(--primary-soft)] p-6 shadow-cinematic">
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)] text-white">
              <XCircle className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                {t.paymentFailure.heading}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-body)]">{failedPayment.message}</p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px]">
                  <span className="text-[var(--text-muted)]">{t.paymentFailure.txRef}</span>
                  <p className="mt-0.5 font-mono font-bold text-[var(--text-heading)]">
                    {failedPayment.txRef}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px]">
                  <span className="text-[var(--text-muted)]">{t.paymentFailure.bookingRef}</span>
                  <p className="mt-0.5 font-mono font-bold text-[var(--text-heading)]">
                    {failedPayment.bookingRef}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px]">
                  <span className="text-[var(--text-muted)]">{t.paymentFailure.status}</span>
                  <p className="mt-0.5 font-bold text-[var(--primary-hover)]">
                    {failedPayment.status}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => void handleInitiatePayment()}>
                  <RefreshCw className="h-4 w-4" /> {t.paymentFailure.retry}
                </Button>
                <Button variant="secondary" onClick={() => setFailedPayment(null)}>
                  {t.paymentFailure.chooseAnother}
                </Button>
                <Link to={`/shows/${showtime.id}/seats`}>
                  <Button variant="outline">{t.paymentFailure.returnToBooking}</Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hosted Provider Sandbox Authorization Modal/Panel */}
      {activePayment && pendingBooking && (
        <div className="mb-8 rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)] p-6 shadow-cinematic">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <Badge variant="primary" className="uppercase">
                Sandbox Hosted Checkout • {selectedOption.providerLabel}
              </Badge>
              <h2 className="font-heading mt-2 text-xl font-bold text-[var(--text-heading)]">
                Complete Payment Authorization ({selectedOption.name})
              </h2>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Transaction Ref:{' '}
                <strong className="font-mono text-[var(--text-heading)]">
                  {activePayment.providerTransactionId}
                </strong>{' '}
                • Booking Ref:{' '}
                <strong className="font-mono text-[var(--text-heading)]">
                  {pendingBooking.bookingRef}
                </strong>{' '}
                • Status: <strong>{pendingBooking.bookingStatus}</strong>
              </p>
            </div>
            <div className="text-right">
              <span className="text-[13px] text-[var(--text-muted)]">Payable Amount</span>
              <p className="font-movie text-2xl font-bold text-[var(--text-heading)]">
                {formatCurrency(finalAmount)}
              </p>
            </div>
          </div>

          <p className="mt-4 rounded-xl border border-[var(--border)] bg-[#F8FAFC] p-3.5 text-[13px] text-[var(--text-body)]">
            <Info className="mr-1.5 inline h-4 w-4 text-[var(--primary)]" />
            Bookings are only confirmed after signed server-to-server verification (`POST
            /api/payments/:id/verify`), never from frontend redirects alone. No real charges occur
            in Sandbox Mock mode.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              size="lg"
              disabled={verifying}
              onClick={() => void handleServerVerifyOutcome('success')}
            >
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying with Server...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Authorize & Verify Payment (Sandbox)
                </>
              )}
            </Button>
            <Button
              size="lg"
              variant="danger"
              disabled={verifying}
              onClick={() => void handleServerVerifyOutcome('fail')}
            >
              <XCircle className="h-4 w-4" /> Simulate Payment Failure
            </Button>
          </div>
        </div>
      )}

      {bookingError && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-[var(--primary)] bg-[var(--primary-soft)] px-4 py-3 text-[13px] font-medium text-[var(--primary-hover)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{bookingError}</span>
        </div>
      )}

      {/* Desktop 2-Column Layout */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Customer Information & Booking Information */}
        <div className="space-y-6 lg:col-span-7">
          {/* Customer Information */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic">
            <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
              {t.checkout.customerDetails}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Digital QR ticket and payment receipt will be sent to your contact details.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--text-heading)]">
                  {t.checkout.fullName}
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Timur Rakhimov"
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--text-heading)]">
                  {t.checkout.mobileNumber}
                </label>
                <div className="flex h-11 overflow-hidden rounded-xl border border-[var(--border)] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/20">
                  <span className="inline-flex items-center gap-1 border-r border-[var(--border)] bg-[#F8FAFC] px-3 text-[13px] font-bold text-[var(--text-heading)]">
                    <Phone className="h-3.5 w-3.5 text-[var(--text-muted)]" /> +998
                  </span>
                  <input
                    type="tel"
                    value={customerPhoneLocal}
                    onChange={(e) => setCustomerPhoneLocal(e.target.value)}
                    placeholder="90 123 45 67"
                    className="h-full w-full bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--text-heading)]">
                  {t.checkout.emailAddress}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.uz"
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Booking Information */}
          <div className="flex flex-col gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic sm:flex-row">
            <div className="h-40 w-28 shrink-0 overflow-hidden rounded-xl border border-[var(--border)]">
              <MoviePosterImage movie={movie} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" className="uppercase">
                  {showtime.format}
                </Badge>
                <Badge variant="outline">Bukhara, Uzbekistan (Asia/Tashkent)</Badge>
              </div>
              <h2 className="font-movie mt-2 text-xl font-bold text-[var(--text-heading)]">
                {movie.title}
              </h2>
              <p className="mt-1 text-sm font-semibold text-[var(--text-heading)]">{theatre.name}</p>
              <p className="text-[13px] text-[var(--text-muted)]">
                Screen: {screen.name} • {formatDateLabel(showtime.date)} • {showtime.time}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {bookingDraft.seats.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-lg border border-[var(--primary)]/30 bg-[var(--primary-soft)] px-2.5 py-1 text-[13px] font-semibold text-[var(--primary-hover)]"
                  >
                    {s.id} ({formatSeatCategory(s.category)})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Refund & Cancellation Policy Disclosure */}
          <div className="rounded-2xl border border-[var(--border)] bg-[#F8FAFC] p-5">
            <h3 className="text-sm font-bold text-[var(--text-heading)]">
              {t.checkout.refundNoticeTitle}
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-muted)]">
              {t.checkout.refundNoticeBody}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-[13px] font-semibold">
              <Link to="/info/refund-policy" className="text-[var(--primary)] hover:underline">
                {t.legal.refundPolicy} <ExternalLink className="inline h-3 w-3" />
              </Link>
              <Link
                to="/info/cancellation-policy"
                className="text-[var(--primary)] hover:underline"
              >
                {t.legal.cancellationPolicy} <ExternalLink className="inline h-3 w-3" />
              </Link>
              <Link to="/info/public-offer" className="text-[var(--primary)] hover:underline">
                {t.legal.publicOffer} <ExternalLink className="inline h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Payment Methods & Payment Summary */}
        <div className="space-y-6 lg:col-span-5">
          {/* Payment Methods */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic">
            <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
              {t.checkout.paymentMethods}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Card credentials are handled only on hosted provider checkout pages (never stored on
              our servers).
            </p>

            {/* Local Methods */}
            <p className="mt-4 text-[13px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Local Uzbekistan Methods
            </p>
            <div className="mt-2.5 grid gap-2.5">
              {UZBEKISTAN_PAYMENT_METHODS.filter((m) => m.category === 'LOCAL').map((opt) => {
                const active = selectedOption.id === opt.id;
                const providerMeta = providersConfig.find((p) => p.id === opt.providerId);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOption(opt)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
                      active
                        ? 'border-[1.5px] border-[var(--primary)] bg-[var(--primary-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <PaymentProviderLogo method={opt.id} />
                      <div>
                        <p className="text-sm font-bold text-[var(--text-heading)]">{opt.name}</p>
                        <p className="text-[13px] text-[var(--text-muted)]">{opt.description}</p>
                        <p className="text-[13px] font-medium text-[var(--text-body)]">
                          Gateway: {providerMeta?.name ?? opt.providerLabel}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`h-5 w-5 shrink-0 rounded-full border-2 ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary)] ring-2 ring-[var(--primary)]/25'
                          : 'border-[var(--disabled)] bg-[var(--surface)]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* International Methods */}
            <p className="mt-5 text-[13px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              International Cards (Merchant-Approved)
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {UZBEKISTAN_PAYMENT_METHODS.filter((m) => m.category === 'INTERNATIONAL').map(
                (opt) => {
                  const active = selectedOption.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOption(opt)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
                        active
                          ? 'border-[1.5px] border-[var(--primary)] bg-[var(--primary-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <PaymentProviderLogo method={opt.id} />
                        <p className="text-sm font-bold text-[var(--text-heading)]">{opt.name}</p>
                        <p className="text-[13px] text-[var(--text-muted)]">{opt.providerLabel}</p>
                      </div>
                      <span
                        className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)]'
                            : 'border-[var(--disabled)] bg-[var(--surface)]'
                        }`}
                      />
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Payment Summary & Dynamic PAY CTA */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic">
            <h3 className="font-heading text-xl font-bold text-[var(--text-heading)]">
              {t.checkout.bookingSummary}
            </h3>

            <form onSubmit={handleApplyCoupon} className="mt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-muted)]">
                <BadgePercent className="h-4 w-4 text-[var(--primary)]" /> {t.checkout.promoCode}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try BESTVIEW20 or BUKHARA15"
                  className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] uppercase text-[var(--text-heading)] placeholder:normal-case placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
                />
                <Button type="submit" size="sm" variant="secondary">
                  {t.checkout.apply}
                </Button>
              </div>
              {couponMsg && (
                <p
                  className={`mt-2 flex items-center gap-1.5 text-[13px] font-medium ${
                    couponMsg.type === 'ok'
                      ? 'text-[var(--success)]'
                      : 'text-[var(--primary-hover)]'
                  }`}
                >
                  {couponMsg.type === 'ok' ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertCircle className="h-4 w-4" />
                  )}
                  {couponMsg.text}
                </p>
              )}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {['BESTVIEW20', 'BUKHARA15', 'KINO4K', 'ARK2K'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCouponInput(c)}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[13px] font-semibold text-[var(--primary)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </form>

            <dl className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">
                  {t.checkout.subtotal} ({bookingDraft.seats.length})
                </dt>
                <dd className="font-semibold text-[var(--text-heading)]">
                  {formatCurrency(subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">{t.checkout.convenienceFee}</dt>
                <dd className="font-semibold text-[var(--text-heading)]">
                  {formatCurrency(convenienceFee)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">{t.checkout.taxes}</dt>
                <dd className="font-semibold text-[var(--text-heading)]">
                  {formatCurrency(taxes)}
                </dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between font-semibold text-[var(--success)]">
                  <dt>
                    {t.checkout.discount} ({appliedCoupon?.code})
                  </dt>
                  <dd>-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-bold">
                <dt className="text-[var(--text-heading)]">{t.checkout.totalPayable}</dt>
                <dd className="font-movie text-xl text-[var(--text-heading)]">
                  {formatCurrency(finalAmount)}
                </dd>
              </div>
            </dl>

            <Button
              size="lg"
              className="mt-6 w-full"
              disabled={processing || Boolean(activePayment)}
              onClick={() => void handleInitiatePayment()}
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Initializing Gateway...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" /> {t.checkout.payCtaPrefix} {formatCurrency(finalAmount)}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
