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
        className={`rounded-2xl border p-4 transition ${
          isWinner
            ? 'border-[#D6B46A] bg-[#D6B46A]/10'
            : 'border-[#343238] bg-[#202026]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7A5A1]">
            {label}
          </span>
          {isWinner && (
            <Badge variant="gold">
              <Award className="h-3 w-3" /> Recommended View
            </Badge>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-9 flex-1 rounded-xl border border-[#343238] bg-[#151519] px-3 text-xs font-semibold text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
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
            <Eye className="h-3.5 w-3.5 text-[#D6B46A]" /> 3D
          </Button>
        </div>

        <dl className="mt-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <dt className="text-[#A7A5A1]">Smart View Score</dt>
            <dd className="font-movie font-bold text-[#D6B46A]">{score.totalScore}/100</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#A7A5A1]">Viewing Angle</dt>
            <dd className="text-[#F5F1E8]">{score.viewingAngleDeg}° off-center</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#A7A5A1]">Screen Distance</dt>
            <dd className="text-[#F5F1E8]">{score.distanceMeters} m</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#A7A5A1]">Centre Alignment</dt>
            <dd className="text-[#F5F1E8]">{score.centreAlignmentScore}/100</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#A7A5A1]">Ticket Price</dt>
            <dd className="font-semibold text-[#79A88A]">{formatCurrency(seat.price)}</dd>
          </div>
        </dl>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[#343238] bg-[#151519] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-[#D6B46A]" />
          <h3 className="font-heading text-lg font-bold text-[#F5F1E8]">Seat Comparison</h3>
        </div>
        <p className="text-xs text-[#A7A5A1]">{summary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {renderColumn(seatA, scoreA, seatA.id, onChangeSeatA, 'Option A')}
        {renderColumn(seatB, scoreB, seatB.id, onChangeSeatB, 'Option B')}
      </div>
    </div>
  );
};
