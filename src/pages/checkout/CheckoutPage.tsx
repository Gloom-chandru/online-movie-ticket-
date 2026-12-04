import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Landmark,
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
  { id: 'upi', label: 'UPI ID / QR', subtitle: 'Instant zero-fee UPI', icon: Smartphone },
  { id: 'gpay', label: 'Google Pay', subtitle: 'One-tap GPay express', icon: Smartphone },
  { id: 'phonepe', label: 'PhonePe', subtitle: 'PhonePe Wallet & UPI', icon: Smartphone },
  {
    id: 'credit_card',
    label: 'Credit Card (Tokenized)',
    subtitle: 'Razorpay Hosted Sheet (Simulated)',
    icon: CreditCard,
  },
  {
    id: 'debit_card',
    label: 'Debit Card (Tokenized)',
    subtitle: 'Visa / Mastercard / RuPay',
    icon: CreditCard,
  },
  { id: 'netbanking', label: 'Net Banking', subtitle: 'All major Indian banks', icon: Landmark },
];

export const CheckoutPage: React.FC = () => {
  const { user, bookingDraft, setBookingDraft, selectedCity, refreshData } = useApp();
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiHandle, setUpiHandle] = useState('aarav@okaxis');
  const [processing, setProcessing] = useState(false);

  if (!bookingDraft || !bundle || bookingDraft.seats.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No seats in checkout"
          description="Select a movie, showtime, and seats using Smart Seat Finder before proceeding to checkout."
          action={
            <Link to="/movies">
              <Button>Discover Movies</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { showtime, movie, theatre, screen } = bundle;
  const subtotal = bookingDraft.seats.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = Math.round(bookingDraft.seats.length * 32);
  const taxes = Math.round(convenienceFee * 0.18);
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
    setProcessing(true);
    await processMockPayment(finalAmount, paymentMethod);
    const cityName =
      cinemaService.getCities().find((c) => c.id === theatre.cityId)?.name ?? selectedCity.name;

    const created = bookingService.createBooking({
      userId: user?.id ?? 'user-demo-1',
      showtimeId: showtime.id,
      movieId: movie.id,
      movieTitle: movie.title,
      moviePoster: movie.posterUrl,
      theatreId: theatre.id,
      theatreName: theatre.name,
      screenName: screen.name,
      cityName,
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

    setBookingDraft(null);
    refreshData();
    setProcessing(false);
    navigate(`/booking/${created.id}/success`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/shows/${showtime.id}/seats`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#343238] bg-[#202026] text-[#A7A5A1] transition hover:border-[#D6B46A]/60 hover:text-[#F5F1E8]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
              Checkout & Reservation
            </h1>
            <p className="text-xs text-[#A7A5A1]">
              Review your curated seats and complete your simulated test booking.
            </p>
          </div>
        </div>
        <Badge variant="gold">
          <ShieldCheck className="h-3.5 w-3.5" /> Test Payment Mode
        </Badge>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Panel */}
        <div className="space-y-6 lg:col-span-7">
          <div className="flex gap-5 rounded-2xl border border-[#343238] bg-[#202026] p-5 shadow-cinematic">
            <div className="h-36 w-24 shrink-0 overflow-hidden rounded-xl border border-[#D6B46A]/30">
              <MoviePosterImage movie={movie} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="burgundy">{showtime.format}</Badge>
                <Badge variant="outline">{showtime.language}</Badge>
              </div>
              <h2 className="font-movie mt-2 text-xl font-bold text-[#F5F1E8]">{movie.title}</h2>
              <p className="mt-1 text-xs text-[#E8D5A3]">{theatre.name}</p>
              <p className="text-xs text-[#A7A5A1]">
                {screen.name} • {formatDateLabel(showtime.date)} • {showtime.time}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {bookingDraft.seats.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-lg border border-[#D6B46A]/50 bg-[#D6B46A]/15 px-2.5 py-1 text-xs font-semibold text-[#E8D5A3]"
                  >
                    {s.id} ({formatSeatCategory(s.category)})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="rounded-2xl border border-[#343238] bg-[#151519] p-6">
            <h3 className="font-heading text-xl font-bold text-[#F5F1E8]">
              Select Payment Method
            </h3>
            <p className="mt-1 text-xs text-[#A7A5A1]">
              Minimal Razorpay-ready adapter. Raw card credentials are never collected or stored.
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
                        ? 'border-[#D6B46A] bg-[#D6B46A]/10'
                        : 'border-[#343238] bg-[#202026] hover:border-[#D6B46A]/45'
                    }`}
                  >
                    <opt.icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? 'text-[#D6B46A]' : 'text-[#A7A5A1]'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#F5F1E8]">{opt.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#A7A5A1]">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {(paymentMethod === 'upi' ||
              paymentMethod === 'gpay' ||
              paymentMethod === 'phonepe') && (
              <div className="mt-4 rounded-xl border border-[#343238] bg-[#202026] p-3.5">
                <label className="mb-1.5 block text-xs font-medium text-[#E8D5A3]">
                  UPI ID (Demo)
                </label>
                <input
                  type="text"
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#343238] bg-[#151519] px-3 text-xs text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
                />
              </div>
            )}

            {(paymentMethod === 'credit_card' || paymentMethod === 'debit_card') && (
              <div className="mt-4 rounded-xl border border-[#D6B46A]/35 bg-[#D6B46A]/10 p-3.5 text-xs text-[#E8D5A3]">
                Hosted Razorpay tokenized card sheet will open in production. Clicking{' '}
                <strong>Pay Now</strong> runs a safe test transaction without collecting card
                numbers.
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#343238] bg-[#151519] p-6 shadow-cinematic">
            <h3 className="font-heading text-xl font-bold text-[#F5F1E8]">Booking Summary</h3>

            {/* Coupon Box */}
            <form onSubmit={handleApplyCoupon} className="mt-5">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#A7A5A1]">
                <BadgePercent className="h-3.5 w-3.5 text-[#D6B46A]" /> Privilege Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try BESTVIEW20 or CINE100"
                  className="h-10 flex-1 rounded-xl border border-[#343238] bg-[#202026] px-3 text-xs uppercase text-[#F5F1E8] placeholder:normal-case placeholder:text-[#A7A5A1]/60 focus:border-[#D6B46A] focus:outline-none"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Apply
                </Button>
              </div>
              {couponMsg && (
                <p
                  className={`mt-2 flex items-center gap-1.5 text-xs ${
                    couponMsg.type === 'ok' ? 'text-[#79A88A]' : 'text-[#E8A5B5]'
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
                {['BESTVIEW20', 'CINE100', 'IMAX25'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCouponInput(c)}
                    className="rounded-md border border-[#343238] bg-[#202026] px-2 py-0.5 font-mono text-[10px] text-[#E8D5A3] hover:border-[#D6B46A]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </form>

            {/* Totals */}
            <dl className="mt-6 space-y-3 border-t border-[#343238] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#A7A5A1]">
                  Ticket Subtotal ({bookingDraft.seats.length}{' '}
                  {bookingDraft.seats.length === 1 ? 'seat' : 'seats'})
                </dt>
                <dd className="text-[#F5F1E8]">{formatCurrency(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A7A5A1]">Concierge & Convenience Fee</dt>
                <dd className="text-[#F5F1E8]">{formatCurrency(convenienceFee)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A7A5A1]">GST & Taxes</dt>
                <dd className="text-[#F5F1E8]">{formatCurrency(taxes)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#79A88A]">
                  <dt>Privilege Discount ({appliedCoupon?.code})</dt>
                  <dd>-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[#343238] pt-3 text-base font-bold">
                <dt className="text-[#F5F1E8]">Total Payable</dt>
                <dd className="font-movie text-xl text-[#D6B46A]">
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

            <p className="mt-3 text-center text-[11px] text-[#A7A5A1]/75">
              Simulated booking confirmation for frontend evaluation. No real charge occurs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
