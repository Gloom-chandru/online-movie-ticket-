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
<title>CineBook Ticket - ${booking.bookingRef}</title>
<style>
  body { font-family: Arial, sans-serif; background: #09090B; color: #FAFAFA; padding: 32px; }
  .pass { max-width: 560px; margin: 0 auto; background: #18181F; border: 1px solid #272730; border-radius: 16px; padding: 28px; }
  .brand { color: #E11D48; font-weight: 800; letter-spacing: 1px; font-size: 14px; }
  h1 { margin: 8px 0 4px; font-size: 24px; }
  .meta { color: #A1A1AA; font-size: 13px; margin: 4px 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 20px; border-top: 1px dashed #3F3F46; padding-top: 16px; font-size: 13px; }
  .label { color: #A1A1AA; font-size: 11px; text-transform: uppercase; }
  .val { font-weight: 700; margin-top: 2px; }
</style>
</head>
<body>
  <div class="pass">
    <div class="brand">CINEBOOK DIGITAL PASS</div>
    <h1>${booking.movieTitle}</h1>
    <p class="meta">${booking.theatreName} • ${booking.screenName}</p>
    <div class="grid">
      <div><div class="label">Booking Ref</div><div class="val">${booking.bookingRef}</div></div>
      <div><div class="label">Showtime</div><div class="val">${booking.date} at ${booking.time}</div></div>
      <div><div class="label">Seats</div><div class="val">${booking.seats.map((s) => s.id).join(', ')}</div></div>
      <div><div class="label">Total Paid</div><div class="val">₹${booking.totalAmount} (${booking.paymentStatus})</div></div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CineBook-${booking.bookingRef}.html`;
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111114] shadow-cinematic">
        {/* Animated Confirmation Header */}
        <div className="border-b border-white/10 bg-gradient-to-b from-[#22C55E]/15 to-transparent px-6 py-8 text-center">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E]/20 text-[#22C55E]"
          >
            <CheckCircle2 className="h-9 w-9" />
          </motion.div>

          <h1 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
            Your Movie Experience Is Confirmed!
          </h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Booking ID: <span className="font-mono font-semibold text-white">{booking.bookingRef}</span>
          </p>
        </div>

        {/* Digital Ticket Pass */}
        <div className="grid gap-6 p-6 sm:grid-cols-12 sm:p-8">
          <div className="space-y-4 sm:col-span-8">
            <div className="flex gap-4">
              <img
                src={booking.moviePoster}
                alt={booking.movieTitle}
                className="h-28 w-20 rounded-xl object-cover"
              />
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary">{booking.format}</Badge>
                  <Badge variant="success">{booking.paymentStatus}</Badge>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-white">
                  {booking.movieTitle}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-[#D4D4D8]">
                  <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
                  {booking.theatreName}
                </p>
                <p className="text-xs text-[#A1A1AA]">{booking.screenName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-[#18181F] p-4 text-xs">
              <div>
                <span className="block text-[#71717A]">Date & Showtime</span>
                <span className="mt-1 inline-flex items-center gap-1 font-semibold text-white">
                  <Calendar className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {formatDateLabel(booking.date)} • {booking.time}
                </span>
              </div>
              <div>
                <span className="block text-[#71717A]">Selected Seats</span>
                <span className="mt-1 block font-semibold text-[#F59E0B]">
                  {booking.seats.map((s) => s.id).join(', ')}
                </span>
              </div>
              <div>
                <span className="block text-[#71717A]">Total Paid</span>
                <span className="mt-1 block font-semibold text-[#22C55E]">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
              <div>
                <span className="block text-[#71717A]">Payment Method</span>
                <span className="mt-1 block font-semibold uppercase text-white">
                  {booking.paymentMethod.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* QR Code Pass */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-[#18181F] p-5 text-center sm:col-span-4">
            <div className="rounded-xl bg-white p-2.5">
              <QRCodeSVG value={booking.qrPayload} size={128} level="M" />
            </div>
            <p className="mt-3 font-mono text-xs font-bold text-white">{booking.bookingRef}</p>
            <p className="mt-1 text-[11px] text-[#A1A1AA]">Scan at cinema entry gate</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#18181F]/60 px-6 py-4">
          <Button variant="gold" onClick={() => downloadDigitalTicket(booking)}>
            <Download className="h-4 w-4" /> Download Ticket
          </Button>
          <div className="flex flex-wrap gap-2">
            <Link to="/profile/bookings">
              <Button variant="secondary">
                <Ticket className="h-4 w-4" /> View My Bookings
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
