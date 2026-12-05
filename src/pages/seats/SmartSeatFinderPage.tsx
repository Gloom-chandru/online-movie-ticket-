import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Columns2,
  Eye,
  Film,
  Grid2X2,
  MapPin,
  Sparkles,
  Ticket,
  Tv,
  Volume2,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CinemaAuditorium3D } from '@/components/3d/CinemaAuditorium3D';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { SeatComparisonPanel } from '@/components/seats/SeatComparisonPanel';
import { SeatMap2D } from '@/components/seats/SeatMap2D';
import { SmartSeatPanel } from '@/components/seats/SmartSeatPanel';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { paymentService } from '@/services/paymentService';
import { realtimeClient } from '@/services/realtimeClient';
import { Seat, SeatPreference, SeatRecommendation } from '@/types';
import { formatCurrency, formatDateLabel } from '@/utils/format';
import { buildAuditoriumSeats, getSeatRecommendations } from '@/utils/seatRecommendation';

const MAX_SELECTABLE_SEATS = 6;

export const SmartSeatFinderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, setBookingDraft, dataVersion } = useApp();

  const bundle = useMemo(() => (id ? cinemaService.getShowtimeById(id) : null), [id, dataVersion]);

  useEffect(() => {
    if (!id) return;
    realtimeClient.joinShowRoom(id);
    return () => {
      realtimeClient.leaveShowRoom(id);
    };
  }, [id]);

  const [viewMode, setViewMode] = useState<'split' | '2d' | '3d'>('split');
  const [groupSize, setGroupSize] = useState<number>(2);
  const [preference, setPreference] = useState<SeatPreference>('best_overall');
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [focusedSeatId, setFocusedSeatId] = useState<string | null>(null);
  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  const seats = useMemo(() => {
    if (!bundle) return [];
    return buildAuditoriumSeats(bundle.screen, bundle.showtime);
  }, [bundle]);

  const recommendations = useMemo(() => {
    if (!bundle) return [];
    return getSeatRecommendations(seats, bundle.screen, bundle.showtime, groupSize, preference);
  }, [seats, bundle, groupSize, preference]);

  const recommendedSeatIds = useMemo(() => {
    const ids = new Set<string>();
    recommendations.forEach((r) => r.seats.forEach((s) => ids.add(s.id)));
    return ids;
  }, [recommendations]);

  useEffect(() => {
    if (seats.length === 0) return;
    const available = seats.filter((s) => s.state === 'available');
    const bestOverall = recommendations[0]?.seats[0] ?? available[0];
    const altRec =
      recommendations[2]?.seats[0] ??
      recommendations[1]?.seats[0] ??
      available[Math.min(10, available.length - 1)];

    if (bestOverall && !focusedSeatId) setFocusedSeatId(bestOverall.id);
    if (bestOverall && !compareA) setCompareA(bestOverall.id);
    if (altRec && !compareB) setCompareB(altRec.id);
  }, [seats, recommendations, focusedSeatId, compareA, compareB]);

  if (!bundle) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Showtime unavailable"
          description="This screening could not be found. Please choose another showtime in Bukhara."
          action={
            <Link to="/cinemas">
              <Button>View Bukhara Cinemas</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { showtime, movie, theatre, screen } = bundle;

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedSeatIds.includes(s.id)),
    [seats, selectedSeatIds]
  );

  const focusedSeat = useMemo(
    () => seats.find((s) => s.id === focusedSeatId) ?? null,
    [seats, focusedSeatId]
  );

  const subtotal = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + s.price, 0),
    [selectedSeats]
  );

  const handleToggleSeat = (seat: Seat) => {
    if (seat.state !== 'available') return;
    setLimitNotice(null);
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) return prev.filter((sid) => sid !== seat.id);
      if (prev.length >= MAX_SELECTABLE_SEATS) {
        setLimitNotice(`Maximum ${MAX_SELECTABLE_SEATS} seats allowed per reservation.`);
        return prev;
      }
      return [...prev, seat.id];
    });
    setFocusedSeatId(seat.id);
  };

  const handleApplyRecommendation = (rec: SeatRecommendation) => {
    setLimitNotice(null);
    setSelectedSeatIds(rec.seats.map((s) => s.id));
    if (rec.seats[0]) setFocusedSeatId(rec.seats[0].id);
  };

  const [lockingSeats, setLockingSeats] = useState(false);

  const handleProceedToCheckout = async () => {
    if (selectedSeats.length === 0 || lockingSeats) return;
    setLimitNotice(null);
    setLockingSeats(true);
    const lockRes = await paymentService.lockSeats(
      showtime.id,
      selectedSeats.map((s) => s.id),
      user?.id ?? 'user-demo-1',
      10
    );
    setLockingSeats(false);
    if (!lockRes.ok) {
      setLimitNotice(lockRes.error);
      return;
    }
    setBookingDraft({
      showtimeId: showtime.id,
      seats: selectedSeats.map((s) => ({
        id: s.id,
        category: s.category,
        price: s.price,
      })),
      lockId: lockRes.lock.id,
      lockExpiresAt: lockRes.lock.expiresAt,
    });
    navigate('/checkout');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 pb-28 sm:px-6 lg:px-8">
      {/* Top Show & Theatre Specifications Bar */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Link
            to={`/movies/${movie.id}/theatres`}
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-body)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            aria-label="Back to showtimes"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-movie text-lg font-bold text-[var(--text-heading)] sm:text-xl">
                {movie.title}
              </h1>
              <Badge variant="default">
                <Tv className="h-3.5 w-3.5 text-[var(--text-muted)]" /> {theatre.projectionQuality}{' '}
                Projection
              </Badge>
              <Badge variant="outline">
                <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />{' '}
                {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
              </Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-heading)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
                {theatre.name} (Bukhara, Uzbekistan)
              </span>
              <span>•</span>
              <span>{screen.name}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                {formatDateLabel(showtime.date)} at{' '}
                <strong className="text-[var(--text-heading)]">{showtime.time}</strong>
              </span>
            </p>
          </div>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
              viewMode === '2d'
                ? 'bg-[var(--primary)] text-[var(--surface)]'
                : 'text-[var(--text-body)] hover:text-[var(--primary)]'
            }`}
          >
            <Grid2X2 className="h-3.5 w-3.5" /> 2D MAP
          </button>
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
              viewMode === '3d'
                ? 'bg-[var(--primary)] text-[var(--surface)]'
                : 'text-[var(--text-body)] hover:text-[var(--primary)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> 3D VIEW
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
              viewMode === 'split'
                ? 'bg-[var(--primary)] text-[var(--surface)]'
                : 'text-[var(--text-body)] hover:text-[var(--primary)]'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" /> SPLIT VIEW
          </button>
        </div>
      </div>

      {/* Recommendations */}
      <div className="mb-6 min-w-0">
        <SmartSeatPanel
          groupSize={groupSize}
          onGroupSizeChange={setGroupSize}
          preference={preference}
          onPreferenceChange={setPreference}
          recommendations={recommendations}
          selectedSeatIds={selectedSeatIds}
          onApplyRecommendation={handleApplyRecommendation}
          onPreviewSeatIn3D={(seatId) => {
            setFocusedSeatId(seatId);
            if (viewMode === '2d') setViewMode('split');
          }}
        />
      </div>

      {limitNotice && (
        <div className="mb-4 rounded-xl border border-[var(--primary)]/40 bg-[var(--primary-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--primary-hover)]">
          {limitNotice}
        </div>
      )}

      {/* Split 2D / 3D Canvas */}
      <div className={`grid gap-6 ${viewMode === 'split' ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        {(viewMode === 'split' || viewMode === '2d') && (
          <div className={viewMode === 'split' ? 'min-w-0 lg:col-span-6' : 'min-w-0'}>
            <SeatMap2D
              screen={screen}
              showtime={showtime}
              seats={seats}
              selectedSeatIds={selectedSeatIds}
              recommendedSeatIds={recommendedSeatIds}
              focusedSeatId={focusedSeatId}
              preference={preference}
              maxSeats={MAX_SELECTABLE_SEATS}
              onToggleSeat={handleToggleSeat}
              onFocusSeat={(seat) => setFocusedSeatId(seat.id)}
            />
          </div>
        )}

        {(viewMode === 'split' || viewMode === '3d') && (
          <div className={viewMode === 'split' ? 'min-w-0 lg:col-span-6 min-h-[500px]' : 'min-w-0 min-h-[560px]'}>
            <CinemaAuditorium3D
              movie={movie}
              screen={screen}
              seats={seats}
              selectedSeatIds={selectedSeatIds}
              recommendedSeatIds={recommendedSeatIds}
              focusedSeat={focusedSeat}
              compareSeatIds={[compareA, compareB]}
              onSelectSeatIn3D={handleToggleSeat}
              onFocusSeatById={(sid) => setFocusedSeatId(sid)}
            />
          </div>
        )}
      </div>

      {/* Seat Comparison */}
      <div className="mt-6 min-w-0">
        <SeatComparisonPanel
          seats={seats}
          screen={screen}
          showtime={showtime}
          preference={preference}
          seatAId={compareA}
          seatBId={compareB}
          onChangeSeatA={setCompareA}
          onChangeSeatB={setCompareB}
          onPreviewSeatIn3D={(sid) => {
            setFocusedSeatId(sid);
            if (viewMode === '2d') setViewMode('split');
          }}
        />
      </div>

      {/* Sticky Bottom Booking Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3.5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 sm:px-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--primary-soft)] text-[var(--primary)]">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              {selectedSeats.length === 0 ? (
                <>
                  <p className="text-sm font-semibold text-[var(--text-heading)]">No seats selected yet</p>
                  <p className="text-[13px] text-[var(--text-muted)]">
                    Select seats in {theatre.name} or apply a Smart Recommendation above
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-[var(--text-heading)]">
                    {selectedSeats.length} {selectedSeats.length === 1 ? 'Seat' : 'Seats'}:{' '}
                    <span className="text-[var(--primary)]">
                      {selectedSeats.map((s) => s.id).join(', ')}
                    </span>
                  </p>
                  <p className="text-[13px] text-[var(--text-muted)]">
                    Ticket Total:{' '}
                    <span className="font-bold text-[var(--text-heading)]">
                      {formatCurrency(subtotal)}
                    </span>
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedSeats.length === 0 && recommendations[0] && (
              <Button
                variant="secondary"
                size="md"
                onClick={() => handleApplyRecommendation(recommendations[0])}
              >
                <Sparkles className="h-4 w-4 text-[var(--primary)]" /> Auto-Pick Best Seats (
                {recommendations[0].seats.map((s) => s.id).join(', ')})
              </Button>
            )}
            <Button
              size="lg"
              disabled={selectedSeats.length === 0 || lockingSeats}
              onClick={() => void handleProceedToCheckout()}
            >
              {lockingSeats ? 'Locking Seats...' : 'Continue to Checkout'}{' '}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
