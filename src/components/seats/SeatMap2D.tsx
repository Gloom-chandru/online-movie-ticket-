import React, { useMemo, useState } from 'react';
import { Eye, Info, Sparkles } from 'lucide-react';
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

  // Display rows top-to-bottom from Row 1 (nearest screen) or Back-to-Front:
  // Traditional dark-theme cinema layout places SCREEN at top and Row 1 -> Row N moving toward back!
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

    // Selected: Bright emerald green
    if (isSelected) {
      return 'bg-[#10B981] border-[#34D399] text-[#052E22] font-bold shadow-[0_0_14px_rgba(16,185,129,0.65)] scale-105';
    }
    // Occupied: Muted grey
    if (seat.state === 'occupied') {
      return 'bg-[#3A3A42] border-[#4B4B55] text-[#71717A] cursor-not-allowed';
    }
    // Unavailable / Locked: Dark red
    if (seat.state === 'unavailable' || seat.state === 'locked') {
      return 'bg-[#6B1D26] border-[#992B38] text-[#FCA5A5]/70 cursor-not-allowed';
    }
    // Premium / VIP: Gold
    if (isPremiumTier) {
      return `bg-[#D6B46A] border-[#E8D5A3] text-[#0B0B0D] font-bold hover:bg-[#E8D5A3] ${
        isRecommended ? 'ring-2 ring-[#10B981]' : ''
      } ${isFocused ? 'ring-2 ring-[#F5F1E8]' : ''}`;
    }
    // Available: Dark green
    return `bg-[#1B4D3E] border-[#2E7D63] text-[#D1FAE5] hover:bg-[#236450] hover:border-[#34D399] ${
      isRecommended ? 'ring-2 ring-[#D6B46A]' : ''
    } ${isFocused ? 'ring-2 ring-[#F5F1E8]' : ''}`;
  };

  return (
    <div className="flex flex-col rounded-2xl border border-[#343238] bg-[#151519] p-4 sm:p-5">
      {/* Category Pricing Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#343238] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {tierSummary.map((cat) => (
            <span
              key={cat}
              className="rounded-lg border border-[#343238] bg-[#202026] px-2.5 py-1 text-[11px] text-[#E8D5A3]"
            >
              {formatSeatCategory(cat)}: <strong>{formatCurrency(showtime.prices[cat])}</strong>
            </span>
          ))}
        </div>
        <span className="text-[11px] text-[#A7A5A1]">
          Max {maxSeats} seats • <span className="text-[#10B981] font-semibold">{selectedSeatIds.length}/{maxSeats}</span> selected
        </span>
      </div>

      {/* Hover Seat Telemetry */}
      <div className="mb-4 flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3.5 py-2 text-xs">
        {hoveredSeat && hoveredBreakdown ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-movie font-bold text-[#F5F1E8]">
                Row {hoveredSeat.row} • Seat {hoveredSeat.col}
              </span>
              <span className="rounded border border-[#D6B46A]/35 bg-[#151519] px-1.5 py-0.5 text-[10px] uppercase text-[#E8D5A3]">
                {formatSeatCategory(hoveredSeat.category)} • {hoveredSeat.block.toUpperCase()} BLOCK
              </span>
              <span className="font-semibold text-[#10B981]">
                {formatCurrency(hoveredSeat.price)}
              </span>
              <span className="hidden text-[#A7A5A1] sm:inline">
                • {hoveredSeat.distanceMeters}m • {hoveredSeat.viewingAngleDeg}° angle
              </span>
            </div>
            <span className="shrink-0 font-semibold text-[#D6B46A]">
              View Score: {hoveredBreakdown.totalScore}/100
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2 text-[#A7A5A1]">
            <Info className="h-3.5 w-3.5 text-[#D6B46A]" />
            <span>Hover any numbered seat for block, price & sightline score; click to select.</span>
          </div>
        )}
      </div>

      {/* Cinema Screen Indicator (Top) */}
      <div className="mb-6 text-center">
        <div className="mx-auto h-2.5 w-4/5 max-w-[540px] rounded-t-full bg-gradient-to-r from-transparent via-[#E8D5A3]/90 to-transparent shadow-[0_8px_28px_rgba(214,180,106,0.35)]" />
        <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A7A5A1]">
          <Eye className="h-3.5 w-3.5 text-[#D6B46A]" /> SCREEN • {screen.name} ({screen.screenWidthMeters}m)
        </p>
      </div>

      {/* Theatre-Specific Block Seat Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[560px] max-w-[740px] space-y-2">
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
                    className="w-7 text-right text-[11px] font-semibold text-[#A7A5A1]"
                    title={`Row ${rowLabel} (${formatSeatCategory(rowCategory)})`}
                  >
                    R{rowLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {rowSeats.map((seat) => {
                      const hasVerticalAisle = screen.aisleAfterCols.includes(seat.col);
                      const isDisabled = seat.state !== 'available';
                      const isVip = seat.category === 'vip';

                      return (
                        <React.Fragment key={seat.id}>
                          <button
                            type="button"
                            disabled={isDisabled}
                            onClick={() => {
                              onToggleSeat(seat);
                              onFocusSeat(seat);
                            }}
                            onMouseEnter={() => setHoveredSeat(seat)}
                            onMouseLeave={() => setHoveredSeat(null)}
                            title={`Row ${seat.row} Seat ${seat.col} • ${formatSeatCategory(
                              seat.category
                            )} • ${formatCurrency(seat.price)}`}
                            className={`relative flex h-7 ${
                              isVip ? 'w-8' : 'w-7'
                            } items-center justify-center rounded-t-lg rounded-b-sm border text-[10px] font-semibold transition-all duration-150 ${getSeatButtonClasses(
                              seat
                            )}`}
                          >
                            {seat.col}
                            {recommendedSeatIds.has(seat.id) && !selectedSet.has(seat.id) && (
                              <Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 text-[#D6B46A]" />
                            )}
                          </button>
                          {hasVerticalAisle && (
                            <div
                              className="flex w-5 items-center justify-center text-[9px] text-[#343238] sm:w-7"
                              aria-hidden="true"
                            >
                              │
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <span className="w-7 text-left text-[11px] font-semibold text-[#A7A5A1]">
                    R{rowLabel}
                  </span>
                </div>

                {hasHorizontalAisleAfter && (
                  <div className="my-2 flex items-center justify-center gap-3 py-1.5">
                    <div className="h-px w-44 bg-[#343238]" />
                    <span className="text-[10px] uppercase tracking-[0.22em] text-[#A7A5A1]/70">
                      Main Walkway Aisle
                    </span>
                    <div className="h-px w-44 bg-[#343238]" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Required Seat Status Legend Below Layout */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-[#343238] pt-4 text-[11px] text-[#F5F1E8]/90">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-[#2E7D63] bg-[#1B4D3E]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-[#34D399] bg-[#10B981]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-[#4B4B55] bg-[#3A3A42]" />
          Occupied
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-[#E8D5A3] bg-[#D6B46A]" />
          Premium / VIP (Gold)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-[#992B38] bg-[#6B1D26]" />
          Unavailable
        </span>
      </div>
    </div>
  );
};
