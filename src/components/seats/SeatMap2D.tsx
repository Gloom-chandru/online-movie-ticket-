import React, { useMemo, useState } from 'react';
import { Ban, Check, Crown, Eye, Info, Sparkles, X } from 'lucide-react';
import { Screen, Seat, SeatCategory, SeatPreference, Showtime } from '@/types';
import { formatCurrency, formatSeatCategory } from '@/utils/format';
import { scoreSeat } from '@/utils/seatRecommendation';

interface SeatMap2DProps {
  screen: Screen;
  showtime: Showtime;
  seats: Seat[];
  selectedSeatIds: string[];
  recommendedSeatIds: Set<string>;
  focusedSeatId: string | null;
  preference: SeatPreference;
  maxSeats: number;
  onToggleSeat: (seat: Seat) => void;
  onFocusSeat: (seat: Seat) => void;
}

export const SeatMap2D: React.FC<SeatMap2DProps> = ({
  screen,
  showtime,
  seats,
  selectedSeatIds,
  recommendedSeatIds,
  focusedSeatId,
  preference,
  maxSeats,
  onToggleSeat,
  onFocusSeat,
}) => {
  const [hoveredSeat, setHoveredSeat] = useState<Seat | null>(null);
  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  const hoveredBreakdown = useMemo(() => {
    if (!hoveredSeat) return null;
    return scoreSeat(
      hoveredSeat,
      seats,
      screen,
      showtime,
      preference,
      Math.max(1, selectedSeatIds.length)
    );
  }, [hoveredSeat, seats, screen, showtime, preference, selectedSeatIds.length]);

  const orderedRows = useMemo(() => [...screen.rows], [screen.rows]);

  const tierSummary = useMemo(() => {
    const used = new Set<SeatCategory>(Object.values(screen.rowCategories));
    return (['standard', 'gold', 'premium', 'vip'] as SeatCategory[]).filter((c) => used.has(c));
  }, [screen]);

  const getSeatButtonClasses = (seat: Seat) => {
    const isSelected = selectedSet.has(seat.id);
    const isFocused = focusedSeatId === seat.id;
    const isRecommended = recommendedSeatIds.has(seat.id);
    const isPremiumTier = seat.category === 'premium' || seat.category === 'vip';

    // Selected: var(--primary) fill, white icon
    if (isSelected) {
      return 'bg-[var(--primary)] border-[1.5px] border-[var(--primary-hover)] text-[var(--surface)] font-bold shadow-goldGlow scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2';
    }
    // Booked (Occupied): var(--disabled) fill, not clickable
    if (seat.state === 'occupied') {
      return 'bg-[var(--disabled)] border-[1.5px] border-[var(--disabled)] text-[var(--surface)] cursor-not-allowed';
    }
    // Unavailable / Locked: muted grey border & tint, not clickable
    if (seat.state === 'unavailable' || seat.state === 'locked') {
      return 'bg-[#E2E8F0] border-[1.5px] border-[#CBD5E1] text-[var(--text-muted)] cursor-not-allowed';
    }
    // Available (Premium / VIP): white fill, bold dark slate border
    if (isPremiumTier) {
      return `bg-[var(--surface)] border-2 border-[var(--text-heading)] text-[var(--text-heading)] font-bold hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
        isRecommended ? 'ring-2 ring-[var(--primary)]/50' : ''
      } ${isFocused ? 'ring-2 ring-[var(--text-heading)]' : ''}`;
    }
    // Available (Standard / Gold): white fill, grey outline
    return `bg-[var(--surface)] border-[1.5px] border-[var(--disabled)] text-[var(--text-heading)] font-semibold hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
      isRecommended ? 'ring-2 ring-[var(--primary)]/50' : ''
    } ${isFocused ? 'ring-2 ring-[var(--text-heading)]' : ''}`;
  };

  return (
    <div className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-cinematic sm:p-5">
      {/* Category Pricing Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {tierSummary.map((cat) => (
            <span
              key={cat}
              className="rounded-lg border border-[var(--border)] bg-[#F8FAFC] px-2.5 py-1 text-[13px] text-[var(--text-body)]"
            >
              {formatSeatCategory(cat)}:{' '}
              <strong className="font-bold text-[var(--text-heading)]">
                {formatCurrency(showtime.prices[cat])}
              </strong>
            </span>
          ))}
        </div>
        <span className="text-[13px] text-[var(--text-muted)]">
          Max {maxSeats} seats •{' '}
          <span className="font-bold text-[var(--primary)]">
            {selectedSeatIds.length}/{maxSeats}
          </span>{' '}
          selected
        </span>
      </div>

      {/* Hover Seat Telemetry */}
      <div className="mb-4 flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[#F8FAFC] px-3.5 py-2 text-[13px]">
        {hoveredSeat && hoveredBreakdown ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-movie font-bold text-[var(--text-heading)]">
                Row {hoveredSeat.row} • Seat {hoveredSeat.col}
              </span>
              <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[13px] font-semibold uppercase text-[var(--text-heading)]">
                {formatSeatCategory(hoveredSeat.category)} • {hoveredSeat.block.toUpperCase()} BLOCK
              </span>
              <span className="font-bold text-[var(--text-heading)]">
                {formatCurrency(hoveredSeat.price)}
              </span>
              <span className="hidden text-[var(--text-muted)] sm:inline">
                • {hoveredSeat.distanceMeters}m • {hoveredSeat.viewingAngleDeg}° angle
              </span>
            </div>
            <span className="shrink-0 font-bold text-[var(--primary)]">
              View Score: {hoveredBreakdown.totalScore}/100
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Info className="h-4 w-4 text-[var(--text-muted)]" />
            <span>Hover any numbered seat for block, price & sightline score; click to select.</span>
          </div>
        )}
      </div>

      {/* Cinema Screen Indicator (Top) */}
      <div className="mb-6 text-center">
        <div className="mx-auto h-2.5 w-4/5 max-w-[540px] rounded-t-full bg-gradient-to-r from-transparent via-[var(--primary)] to-transparent shadow-goldGlow" />
        <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
          <Eye className="h-4 w-4 text-[var(--text-muted)]" /> SCREEN • {screen.name} (
          {screen.screenWidthMeters}m)
        </p>
      </div>

      {/* Theatre-Specific Block Seat Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[580px] max-w-[760px] space-y-2">
          {orderedRows.map((rowLabel) => {
            const rowNum = Number(rowLabel);
            const rowSeats = seats
              .filter((s) => s.row === rowLabel)
              .sort((a, b) => a.col - b.col);
            const hasHorizontalAisleAfter = screen.aisleAfterRows.includes(rowNum);
            const rowCategory = screen.rowCategories[rowLabel] ?? 'standard';

            return (
              <React.Fragment key={rowLabel}>
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="w-8 text-right text-[13px] font-semibold text-[var(--text-muted)]"
                    title={`Row ${rowLabel} (${formatSeatCategory(rowCategory)})`}
                  >
                    R{rowLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {rowSeats.map((seat) => {
                      const hasVerticalAisle = screen.aisleAfterCols.includes(seat.col);
                      const isDisabled = seat.state !== 'available';
                      const isSelected = selectedSet.has(seat.id);
                      const isOccupied = seat.state === 'occupied';
                      const isUnavailable = seat.state === 'unavailable' || seat.state === 'locked';
                      const isVip = seat.category === 'vip';

                      return (
                        <React.Fragment key={seat.id}>
                          <button
                            type="button"
                            disabled={isDisabled}
                            aria-pressed={isSelected}
                            aria-label={`Row ${seat.row} Seat ${seat.col}, ${formatSeatCategory(
                              seat.category
                            )}, ${isSelected ? 'Selected' : seat.state}`}
                            onClick={() => {
                              onToggleSeat(seat);
                              onFocusSeat(seat);
                            }}
                            onMouseEnter={() => setHoveredSeat(seat)}
                            onMouseLeave={() => setHoveredSeat(null)}
                            title={`Row ${seat.row} Seat ${seat.col} • ${formatSeatCategory(
                              seat.category
                            )} • ${formatCurrency(seat.price)}`}
                            className={`relative flex h-8 ${
                              isVip ? 'w-9' : 'w-8'
                            } items-center justify-center rounded-t-lg rounded-b-sm text-[13px] transition-all duration-150 ${getSeatButtonClasses(
                              seat
                            )}`}
                          >
                            {isSelected ? (
                              <Check className="h-4 w-4 text-white" strokeWidth={3} />
                            ) : isOccupied ? (
                              <X className="h-3.5 w-3.5 text-white/90" aria-hidden="true" />
                            ) : isUnavailable ? (
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              seat.col
                            )}
                            {recommendedSeatIds.has(seat.id) &&
                              !isSelected &&
                              seat.state === 'available' && (
                                <Sparkles className="absolute -right-1 -top-1 h-3 w-3 text-[var(--primary)]" />
                              )}
                          </button>
                          {hasVerticalAisle && (
                            <div
                              className="flex w-5 items-center justify-center text-[13px] text-[var(--border)] sm:w-7"
                              aria-hidden="true"
                            >
                              │
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <span className="w-8 text-left text-[13px] font-semibold text-[var(--text-muted)]">
                    R{rowLabel}
                  </span>
                </div>

                {hasHorizontalAisleAfter && (
                  <div className="my-2 flex items-center justify-center gap-3 py-1.5">
                    <div className="h-px w-44 bg-[var(--border)]" />
                    <span className="text-[13px] font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Main Walkway Aisle
                    </span>
                    <div className="h-px w-44 bg-[var(--border)]" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Colour-Blind Accessible Legend with Icons & Labels */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-5 border-t border-[var(--border)] pt-4 text-[13px] font-medium text-[var(--text-body)]">
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border-[1.5px] border-[var(--disabled)] bg-[var(--surface)] text-[11px] font-bold text-[var(--text-heading)]">
            1
          </span>
          Available
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border border-[var(--primary-hover)] bg-[var(--primary)]">
            <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
          </span>
          Selected
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border-2 border-[var(--text-heading)] bg-[var(--surface)]">
            <Crown className="h-3 w-3 text-[var(--text-heading)]" />
          </span>
          Premium / VIP
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border border-[var(--disabled)] bg-[var(--disabled)]">
            <X className="h-3.5 w-3.5 text-white" />
          </span>
          Booked
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded border border-[#CBD5E1] bg-[#E2E8F0] text-[var(--text-muted)]">
            <Ban className="h-3 w-3" />
          </span>
          Unavailable
        </span>
      </div>
    </div>
  );
};
