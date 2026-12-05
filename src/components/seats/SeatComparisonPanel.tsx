import React, { useMemo } from 'react';
import { ArrowLeftRight, Award, Eye } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Screen, Seat, SeatPreference, Showtime } from '@/types';
import { formatCurrency, formatSeatCategory } from '@/utils/format';
import { compareSeats } from '@/utils/seatRecommendation';

interface SeatComparisonPanelProps {
  seats: Seat[];
  screen: Screen;
  showtime: Showtime;
  preference: SeatPreference;
  seatAId: string;
  seatBId: string;
  onChangeSeatA: (id: string) => void;
  onChangeSeatB: (id: string) => void;
  onPreviewSeatIn3D: (id: string) => void;
}

export const SeatComparisonPanel: React.FC<SeatComparisonPanelProps> = ({
  seats,
  screen,
  showtime,
  preference,
  seatAId,
  seatBId,
  onChangeSeatA,
  onChangeSeatB,
  onPreviewSeatIn3D,
}) => {
  const availableSeats = useMemo(
    () => seats.filter((s) => s.state === 'available'),
    [seats]
  );

  const seatA = useMemo(
    () => availableSeats.find((s) => s.id === seatAId) ?? availableSeats[0],
    [availableSeats, seatAId]
  );
  const seatB = useMemo(
    () =>
      availableSeats.find((s) => s.id === seatBId) ??
      availableSeats[Math.min(1, availableSeats.length - 1)],
    [availableSeats, seatBId]
  );

  const comparison = useMemo(() => {
    if (!seatA || !seatB) return null;
    return compareSeats(seatA, seatB, seats, screen, showtime, preference);
  }, [seatA, seatB, seats, screen, showtime, preference]);

  if (!comparison) return null;

  const { scoreA, scoreB, winnerId, summary } = comparison;

  const renderColumn = (
    seat: Seat,
    score: typeof scoreA,
    value: string,
    onChange: (id: string) => void,
    label: string
  ) => {
    const isWinner = seat.id === winnerId;
    return (
      <div
        className={`min-w-0 rounded-2xl border p-4 transition ${
          isWinner
            ? 'border-[1.5px] border-[var(--primary)] bg-[var(--primary-soft)]'
            : 'border-[var(--border)] bg-[var(--surface)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {label}
          </span>
          {isWinner && (
            <Badge variant="primary">
              <Award className="h-3.5 w-3.5" /> Recommended View
            </Badge>
          )}
        </div>

        <div className="mt-2.5 flex min-w-0 items-center gap-2">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-semibold text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
          >
            {availableSeats.map((s) => (
              <option key={s.id} value={s.id}>
                Seat {s.id} ({formatSeatCategory(s.category)} • {formatCurrency(s.price)})
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onPreviewSeatIn3D(seat.id)}
            title={`Preview ${seat.id} in 3D`}
          >
            <Eye className="h-3.5 w-3.5 text-[var(--primary)]" /> 3D
          </Button>
        </div>

        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Smart View Score</dt>
            <dd className="font-movie font-bold text-[var(--primary)]">{score.totalScore}/100</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Viewing Angle</dt>
            <dd className="text-[var(--text-heading)]">{score.viewingAngleDeg}° off-center</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Screen Distance</dt>
            <dd className="text-[var(--text-heading)]">{score.distanceMeters} m</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Centre Alignment</dt>
            <dd className="text-[var(--text-heading)]">{score.centreAlignmentScore}/100</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-muted)]">Ticket Price</dt>
            <dd className="font-bold text-[var(--text-heading)]">{formatCurrency(seat.price)}</dd>
          </div>
        </dl>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-[var(--primary)]" />
          <h3 className="font-heading text-lg font-bold text-[var(--text-heading)]">Seat Comparison</h3>
        </div>
        <p className="text-[13px] text-[var(--text-muted)]">{summary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {renderColumn(seatA, scoreA, seatA.id, onChangeSeatA, 'Option A')}
        {renderColumn(seatB, scoreB, seatB.id, onChangeSeatB, 'Option B')}
      </div>
    </div>
  );
};
