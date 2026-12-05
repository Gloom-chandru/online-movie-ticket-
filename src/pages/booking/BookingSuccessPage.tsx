import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Download,
  Home,
  Mail,
  MapPin,
  Printer,
  Ticket,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { useApp } from '@/context/AppContext';
import { bookingService } from '@/services/bookingService';
import { Booking } from '@/types';
import { formatCurrency, formatDateLabel } from '@/utils/format';

export function openPrintablePdfTicket(booking: Booking): void {
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>NOVA Streams Ticket - ${booking.bookingRef}</title>
<style>
  @page { size: A5 portrait; margin: 14mm; }
  body { font-family: Roboto, Arial, sans-serif; background: #FFFFFF; color: #0F172A; padding: 24px; }
  .pass { max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 2px solid #E11D48; border-radius: 16px; padding: 28px; }
  .brand { color: #E11D48; font-weight: 800; letter-spacing: 2px; font-size: 12px; text-transform: uppercase; }
  h1 { margin: 10px 0 4px; font-size: 24px; color: #0F172A; }
  .meta { color: #475569; font-size: 14px; margin: 4px 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 20px; border-top: 1px dashed #E2E8F0; padding-top: 16px; font-size: 13px; }
  .label { color: #475569; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; }
  .val { font-weight: 700; margin-top: 3px; color: #0F172A; }
  .qr { margin-top: 18px; padding-top: 14px; border-top: 1px solid #E2E8F0; font-size: 12px; color: #475569; }
</style>
</head>
<body>
  <div class="pass">
    <div class="brand">NOVA STREAMS • BUKHARA E-TICKET</div>
    <h1>${booking.movieTitle}</h1>
    <p class="meta">${booking.theatreName} • ${booking.screenName}</p>
    <div class="grid">
      <div><div class="label">Booking ID</div><div class="val">${booking.bookingRef}</div></div>
      <div><div class="label">Showtime (Asia/Tashkent)</div><div class="val">${booking.date} at ${booking.time}</div></div>
      <div><div class="label">Seats</div><div class="val">${booking.seats.map((s) => s.id).join(', ')}</div></div>
      <div><div class="label">Total Paid</div><div class="val">${booking.totalAmount.toLocaleString()} UZS (${booking.paymentStatus})</div></div>
    </div>
    <div class="qr">QR Reference Verification Token: <strong>${booking.bookingRef}</strong></div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=680,height=820');
  if (win) {
    win.document.write(html);
    win.document.close();
    return;
  }
  downloadDigitalTicket(booking);
}

export function downloadDigitalTicket(booking: Booking): void {
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>NOVA Streams Pass - ${booking.bookingRef}</title>
<style>
  body { font-family: Roboto, Arial, sans-serif; background: #FFFFFF; color: #0F172A; padding: 36px; }
  .pass { max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1.5px solid #E11D48; border-radius: 18px; padding: 32px; }
  .brand { color: #E11D48; font-weight: 700; letter-spacing: 3px; font-size: 12px; text-transform: uppercase; }
  h1 { margin: 10px 0 4px; font-size: 26px; color: #0F172A; }
  .meta { color: #475569; font-size: 14px; margin: 4px 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 22px; border-top: 1px dashed #E2E8F0; padding-top: 18px; font-size: 13px; }
  .label { color: #475569; font-size: 11px; letter-spacing: 1.2px; text-transform: uppercase; }
  .val { font-weight: 700; margin-top: 3px; color: #0F172A; }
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
      <div><div class="label">Seats</div><div class="val">${booking.seats.map((s) => s.id).join(', ')}</div></div>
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
  const { t } = useApp();
  const booking = useMemo(() => (id ? bookingService.getBookingById(id) : undefined), [id]);
  const [emailSent, setEmailSent] = useState(false);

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
      <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-cinematic">
        {/* Confirmation Header */}
        <div className="hero-tint border-b border-[var(--border)] px-6 py-9 text-center">
          <div className="mb-4 inline-flex items-center gap-2.5">
            <img
              src="/nova-streams-logo.jpg"
              alt="NOVA Streams"
              className="h-9 w-9 rounded-xl border border-[var(--border)] object-cover"
            />
            <span className="font-heading text-lg font-bold text-[var(--text-heading)]">
              NOVA <span className="text-[var(--primary)]">Streams</span>
            </span>
          </div>

          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[var(--success)]/30 bg-[#ECFDF5] text-[var(--success)]"
          >
            <CheckCircle2 className="h-9 w-9" />
          </motion.div>

          <h1 className="font-heading mt-5 text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
            {t.ticket.confirmedTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">{t.ticket.confirmedSubtitle}</p>
          <p className="mt-2 text-sm text-[var(--text-body)]">
            Booking ID:{' '}
            <span className="font-mono font-bold text-[var(--text-heading)]">
              {booking.bookingRef}
            </span>
          </p>
        </div>

        {/* Digital QR Ticket Pass */}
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
                <div className="poster-placeholder flex h-28 w-20 shrink-0 items-center justify-center rounded-xl p-2 text-center font-movie text-[13px] font-bold text-white">
                  {booking.movieTitle}
                </div>
              )}
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="default">{booking.format}</Badge>
                  <Badge variant="success">Payment: {booking.paymentStatus}</Badge>
                  <Badge variant="primary">{booking.bookingStatus}</Badge>
                </div>
                <h2 className="font-movie mt-2 text-xl font-bold text-[var(--text-heading)]">
                  {booking.movieTitle}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[var(--text-heading)]">
                  <MapPin className="h-4 w-4 text-[var(--primary)]" />
                  {booking.theatreName} • Bukhara, Uzbekistan
                </p>
                <p className="text-[13px] text-[var(--text-muted)]">{booking.screenName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 rounded-2xl border border-[var(--border)] bg-[#F8FAFC] p-4 text-[13px]">
              <div>
                <span className="block text-[var(--text-muted)]">Date & Showtime</span>
                <span className="mt-1 inline-flex items-center gap-1 font-semibold text-[var(--text-heading)]">
                  <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
                  {formatDateLabel(booking.date)} • {booking.time}
                </span>
              </div>
              <div>
                <span className="block text-[var(--text-muted)]">Seat Numbers</span>
                <span className="mt-1 block font-bold text-[var(--text-heading)]">
                  {booking.seats.map((s) => s.id).join(', ')}
                </span>
              </div>
              <div>
                <span className="block text-[var(--text-muted)]">Total Paid</span>
                <span className="mt-1 block font-bold text-[var(--text-heading)]">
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

            {emailSent && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/30 bg-[#ECFDF5] px-3.5 py-2.5 text-[13px] font-medium text-[var(--success)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {t.ticket.emailSentNotice}{' '}
                  {booking.customerEmail ? `(${booking.customerEmail})` : ''}
                </span>
              </div>
            )}
          </div>

          {/* QR Code Container (contains secure booking reference only) */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[#F8FAFC] p-5 text-center sm:col-span-4">
            <div className="rounded-xl border border-[var(--border)] bg-white p-2.5 shadow-sm">
              <QRCodeSVG
                value={booking.qrPayload}
                size={132}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0F172A"
              />
            </div>
            <p className="mt-3 font-mono text-[13px] font-bold tracking-wider text-[var(--text-heading)]">
              {booking.bookingRef}
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">{t.ticket.presentAtGate}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[#F8FAFC] px-6 py-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => openPrintablePdfTicket(booking)}>
              <Printer className="h-4 w-4" /> {t.ticket.downloadPdf}
            </Button>
            <Button variant="secondary" onClick={() => downloadDigitalTicket(booking)}>
              <Download className="h-4 w-4" /> Save HTML Pass
            </Button>
            <Button variant="outline" onClick={() => setEmailSent(true)}>
              <Mail className="h-4 w-4 text-[var(--primary)]" /> {t.ticket.emailTicket}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/profile/bookings">
              <Button variant="secondary">
                <Ticket className="h-4 w-4 text-[var(--primary)]" /> {t.ticket.viewMyBookings}
              </Button>
            </Link>
            <Link to="/">
              <Button variant="ghost">
                <Home className="h-4 w-4" /> Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
