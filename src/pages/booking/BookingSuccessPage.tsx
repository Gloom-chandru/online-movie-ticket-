import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Download,
  Home,
  MapPin,
  Ticket,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { bookingService } from '@/services/bookingService';
import { Booking } from '@/types';
import { formatCurrency, formatDateLabel } from '@/utils/format';

export function downloadDigitalTicket(booking: Booking): void {
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>NOVA Streams Pass - ${booking.bookingRef}</title>
<style>
  body { font-family: Inter, Arial, sans-serif; background: #FFFFFF; color: var(--text-heading); padding: 36px; }
  .pass { max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid var(--primary); border-radius: 18px; padding: 32px; }
  .brand { color: var(--primary); font-weight: 700; letter-spacing: 3px; font-size: 11px; text-transform: uppercase; }
  h1 { margin: 10px 0 4px; font-size: 26px; color: var(--text-heading); }
  .meta { color: var(--text-muted); font-size: 13px; margin: 4px 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 22px; border-top: 1px dashed var(--border); padding-top: 18px; font-size: 13px; }
  .label { color: var(--text-muted); font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; }
  .val { font-weight: 700; margin-top: 3px; color: var(--primary); }
</style>
</head>
<body>
  <div class="pass">
    <div class="brand">NOVA STREAMS PRIVATE PASS</div>
    <h1>${booking.movieTitle}</h1>
    <p class="meta">${booking.theatreName} • ${booking.screenName}</p>
    <div class="grid">
      <div><div class="label">Booking Ref</div><div class="val">${booking.bookingRef}</div></div>
      <div><div class="label">Showtime</div><div class="val">${booking.date} at ${booking.time}</div></div>
      <div><div class="label">Curated Seats</div><div class="val">${booking.seats.map((s) => s.id).join(', ')}</div></div>
      <div><div class="label">Total Paid</div><div class="val">${booking.totalAmount.toLocaleString()} UZS (${booking.paymentStatus})</div></div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `NOVA-Streams-${booking.bookingRef}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const BookingSuccessPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const booking = useMemo(() => (id ? bookingService.getBookingById(id) : undefined), [id]);

  if (!booking) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="Booking not found"
          description="We could not locate that booking reference. Check your booking history in your profile."
          action={
            <Link to="/profile/bookings">
              <Button>View My Bookings</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-[var(--primary)]/45 bg-[var(--surface)] shadow-cinematic">
        {/* Champagne Gold Confirmation Header */}
        <div className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--primary)]/15 to-transparent px-6 py-9 text-center">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[var(--primary)]/50 bg-[var(--primary)]/20 text-[var(--primary)] shadow-goldGlow"
          >
            <CheckCircle2 className="h-9 w-9" />
          </motion.div>

          <h1 className="font-heading mt-5 text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
            Your Movie Experience Is Confirmed!
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Reservation ID:{' '}
            <span className="font-mono font-semibold text-[var(--primary)]">{booking.bookingRef}</span>
          </p>
        </div>

        {/* Luxury QR Ticket Pass */}
        <div className="grid gap-6 p-6 sm:grid-cols-12 sm:p-8">
          <div className="space-y-4 sm:col-span-8">
            <div className="flex gap-4">
              {booking.moviePoster ? (
                <img
                  src={booking.moviePoster}
                  alt={booking.movieTitle}
                  className="h-28 w-20 rounded-xl border border-[var(--border)] object-cover"
                />
              ) : (
                <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-xl border border-[var(--primary)]/40 bg-[var(--surface)] p-2 text-center font-movie text-[13px] font-bold text-[var(--primary)]">
                  {booking.movieTitle}
                </div>
              )}
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="burgundy">{booking.format}</Badge>
                  <Badge variant="gold">{booking.paymentStatus}</Badge>
                </div>
                <h2 className="font-movie mt-2 text-xl font-bold text-[var(--text-heading)]">
                  {booking.movieTitle}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-[13px] text-[var(--primary)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
                  {booking.theatreName} • Bukhara, Uzbekistan
                </p>
                <p className="text-[13px] text-[var(--text-muted)]">{booking.screenName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[13px]">
              <div>
                <span className="block text-[var(--text-muted)]">Date & Showtime</span>
                <span className="mt-1 inline-flex items-center gap-1 font-semibold text-[var(--text-heading)]">
                  <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
                  {formatDateLabel(booking.date)} • {booking.time}
                </span>
              </div>
              <div>
                <span className="block text-[var(--text-muted)]">Selected Seats</span>
                <span className="mt-1 block font-semibold text-[var(--primary)]">
                  {booking.seats.map((s) => s.id).join(', ')}
                </span>
              </div>
              <div>
                <span className="block text-[var(--text-muted)]">Total Paid</span>
                <span className="mt-1 block font-semibold text-[var(--success)]">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
              <div>
                <span className="block text-[var(--text-muted)]">Payment Method</span>
                <span className="mt-1 block font-semibold uppercase text-[var(--text-heading)]">
                  {booking.paymentMethod.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* QR Code Container */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--primary)]/50 bg-[var(--surface)] p-5 text-center sm:col-span-4">
            <div className="rounded-xl border-2 border-[var(--primary)]/40 bg-[var(--surface)] p-2.5 shadow-sm">
              <QRCodeSVG
                value={booking.qrPayload}
                size={128}
                level="M"
                bgColor="#FFFFFF"
                fgColor="var(--text-heading)"
              />
            </div>
            <p className="mt-3 font-mono text-[13px] font-bold tracking-wider text-[var(--primary)]">
              {booking.bookingRef}
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">Present pass at entry</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)]/60 px-6 py-4">
          <Button onClick={() => downloadDigitalTicket(booking)}>
            <Download className="h-4 w-4" /> Download Ticket
          </Button>
          <div className="flex flex-wrap gap-2">
            <Link to="/profile/bookings">
              <Button variant="secondary">
                <Ticket className="h-4 w-4 text-[var(--primary)]" /> View My Bookings
              </Button>
            </Link>
            <Link to="/">
              <Button variant="outline">
                <Home className="h-4 w-4" /> Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
