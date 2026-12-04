import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Ticket,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { MoviePosterImage } from '@/components/movie/MovieArtwork';
import { useApp } from '@/context/AppContext';
import { bookingService } from '@/services/bookingService';
import { cinemaService } from '@/services/cinemaService';
import { processMockPayment } from '@/services/paymentService';
import { PaymentMethod } from '@/types';
import { formatCurrency, formatDateLabel, formatSeatCategory } from '@/utils/format';

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'uzcard', label: 'Uzcard', subtitle: 'National bank card (UZS)', icon: CreditCard },
  { id: 'humo', label: 'Humo', subtitle: 'Contactless Humo card (UZS)', icon: CreditCard },
  { id: 'payme', label: 'Payme', subtitle: 'Instant mobile wallet', icon: Smartphone },
  { id: 'click', label: 'Click', subtitle: 'Click Uzbekistan express', icon: Smartphone },
  {
    id: 'credit_card',
    label: 'Visa / Mastercard (Tokenized)',
    subtitle: 'Hosted international gateway',
    icon: CreditCard,
  },
];

export const CheckoutPage: React.FC = () => {
  const { user, bookingDraft, setBookingDraft, refreshData } = useApp();
  const navigate = useNavigate();

  const bundle = useMemo(
    () => (bookingDraft ? cinemaService.getShowtimeById(bookingDraft.showtimeId) : null),
    [bookingDraft]
  );

  const [couponInput, setCouponInput] = useState(bookingDraft?.couponCode ?? '');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(
    null
  );
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('payme');
  const [walletPhone, setWalletPhone] = useState('+998 90 123 45 67');
  const [processing, setProcessing] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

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
  const subtotal = bookingDraft.seats.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = bookingDraft.seats.length * 5000;
  const taxes = bookingDraft.seats.length * 1000;
  const discount = appliedCoupon?.discount ?? 0;
  const finalAmount = Math.max(0, subtotal + convenienceFee + taxes - discount);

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

  const handleCompleteMockPayment = async () => {
    setBookingError(null);
    setProcessing(true);
    await processMockPayment(finalAmount, paymentMethod);

    const res = await bookingService.createBooking({
      userId: user?.id ?? 'user-demo-1',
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
      seats: bookingDraft.seats,
      subtotal,
      convenienceFee,
      taxes,
      discount,
      couponCode: appliedCoupon?.code,
      totalAmount: finalAmount,
      paymentMethod,
    });

    if (!res.ok) {
      setProcessing(false);
      setBookingError(res.error);
      return;
    }

    setBookingDraft(null);
    refreshData();
    setProcessing(false);
    navigate(`/booking/${res.booking.id}/success`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/shows/${showtime.id}/seats`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--primary)]/60 hover:text-[var(--text-heading)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
              Checkout & Reservation
            </h1>
            <p className="text-[13px] text-[var(--text-muted)]">
              Bukhara, Uzbekistan • Prices calculated in Uzbekistani Som (UZS).
            </p>
          </div>
        </div>
        <Badge variant="gold">
          <ShieldCheck className="h-3.5 w-3.5" /> Test Payment Mode
        </Badge>
      </div>

      {bookingError && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-[var(--primary-hover)] bg-[var(--primary-hover)]/30 px-4 py-3 text-[13px] text-[var(--text-heading)]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[var(--primary)]" />
          <span>{bookingError}</span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-cinematic">
            <div className="h-36 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--primary)]/30">
              <MoviePosterImage movie={movie} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="gold">{showtime.format}</Badge>
                <Badge variant="outline">Bukhara, Uzbekistan</Badge>
              </div>
              <h2 className="font-movie mt-2 text-xl font-bold text-[var(--text-heading)]">{movie.title}</h2>
              <p className="mt-1 text-[13px] font-semibold text-[var(--text-heading)]">{theatre.name}</p>
              <p className="text-[13px] text-[var(--text-muted)]">
                {screen.name} • {formatDateLabel(showtime.date)} • {showtime.time}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {bookingDraft.seats.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-lg border border-[var(--primary)]/35 bg-[var(--primary-soft)] px-2.5 py-1 text-[13px] font-semibold text-[var(--primary)]"
                  >
                    {s.id} ({formatSeatCategory(s.category)})
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h3 className="font-heading text-xl font-bold text-[var(--text-heading)]">
              Select Payment Method
            </h3>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Simulated Uzbekistan payment adapter. Raw card numbers are never stored.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map((opt) => {
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/45'
                    }`}
                  >
                    <opt.icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                      }`}
                    />
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--text-heading)]">{opt.label}</p>
                      <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {(paymentMethod === 'payme' || paymentMethod === 'click') && (
              <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
                  Mobile Phone for {paymentMethod.toUpperCase()} (Demo)
                </label>
                <input
                  type="text"
                  value={walletPhone}
                  onChange={(e) => setWalletPhone(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic">
            <h3 className="font-heading text-xl font-bold text-[var(--text-heading)]">Booking Summary</h3>

            <form onSubmit={handleApplyCoupon} className="mt-5">
              <label className="mb-1.5 flex items-center gap-1.5 text-[13px] text-[var(--text-muted)]">
                <BadgePercent className="h-3.5 w-3.5 text-[var(--primary)]" /> Privilege Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try BESTVIEW20 or BUKHARA15"
                  className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] uppercase text-[var(--text-heading)] placeholder:normal-case placeholder:text-[var(--text-muted)]/60 focus:border-[var(--primary)] focus:outline-none"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Apply
                </Button>
              </div>
              {couponMsg && (
                <p
                  className={`mt-2 flex items-center gap-1.5 text-[13px] ${
                    couponMsg.type === 'ok' ? 'text-[var(--success)]' : 'text-[var(--primary-hover)]'
                  }`}
                >
                  {couponMsg.type === 'ok' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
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
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[13px] text-[var(--primary)] hover:border-[var(--primary)]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </form>

            <dl className="mt-6 space-y-3 border-t border-[var(--border)] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">
                  Tickets ({bookingDraft.seats.length}{' '}
                  {bookingDraft.seats.length === 1 ? 'seat' : 'seats'})
                </dt>
                <dd className="text-[var(--text-heading)]">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Service Fee</dt>
                <dd className="text-[var(--text-heading)]">{formatCurrency(convenienceFee)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Tax</dt>
                <dd className="text-[var(--text-heading)]">{formatCurrency(taxes)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[var(--success)]">
                  <dt>Privilege Discount ({appliedCoupon?.code})</dt>
                  <dd>-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-bold">
                <dt className="text-[var(--text-heading)]">Total Payable</dt>
                <dd className="font-movie text-xl text-[var(--primary)]">
                  {formatCurrency(finalAmount)}
                </dd>
              </div>
            </dl>

            <Button
              size="lg"
              className="mt-6 w-full"
              disabled={processing}
              onClick={handleCompleteMockPayment}
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Confirming Reservation...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" /> Pay {formatCurrency(finalAmount)} (Demo)
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
