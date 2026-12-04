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

const CATEGORY_ORDER: SeatCategory[] = ['recliner', 'premium', 'gold', 'silver'];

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
    return scoreSeat(hoveredSeat, seats, screen, showtime, preference, Math.max(1, selectedSeatIds.length));
  }, [hoveredSeat, seats, screen, showtime, preference, selectedSeatIds.length]);

  // Group rows by category from back (Recliner) down toward Screen (Silver)
  const sections = useMemo(() => {
    const grouped: { category: SeatCategory; price: number; rows: string[] }[] = [];
    const reversedRows = [...screen.rows].reverse();

    CATEGORY_ORDER.forEach((cat) => {
      const catRows = reversedRows.filter((r) => screen.rowCategories[r] === cat);
      if (catRows.length > 0) {
        grouped.push({
          category: cat,
          price: showtime.prices[cat],
          rows: catRows,
        });
      }
    });
    return grouped;
  }, [screen, showtime]);

  const getSeatButtonClasses = (seat: Seat) => {
    const isSelected = selectedSet.has(seat.id);
    const isFocused = focusedSeatId === seat.id;
    const isRecommended = recommendedSeatIds.has(seat.id);
    const isPremiumTier = seat.category === 'premium' || seat.category === 'recliner';

    if (isSelected) {
      return 'bg-[#3B82F6] border-[#60A5FA] text-white shadow-[0_0_12px_rgba(59,130,246,0.65)] scale-105';
    }
    if (seat.state === 'occupied') {
      return 'bg-[#272730] border-[#3F3F46] text-[#52525B] cursor-not-allowed';
    }
    if (seat.state === 'locked' || seat.state === 'unavailable') {
      return 'bg-[#EF4444]/20 border-[#EF4444]/50 text-[#F87171] cursor-not-allowed';
    }
    if (isRecommended) {
      return 'bg-[#22C55E]/25 border-[#F59E0B] text-[#FBBF24] ring-1 ring-[#F59E0B]/70 hover:bg-[#22C55E]/40';
    }
    if (isPremiumTier) {
      return `bg-[#F59E0B]/15 border-[#F59E0B]/55 text-[#FDE68A] hover:bg-[#22C55E]/30 hover:border-[#22C55E] ${
        isFocused ? 'ring-2 ring-white' : ''
      }`;
    }
    return `bg-[#22C55E]/18 border-[#22C55E]/55 text-[#86EFAC] hover:bg-[#22C55E]/35 hover:text-white ${
      isFocused ? 'ring-2 ring-white' : ''
    }`;
  };

  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-[#111114] p-4 sm:p-5">
      {/* Legend */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#D4D4D8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#22C55E]/70 bg-[#22C55E]/25" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#60A5FA] bg-[#3B82F6]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#3F3F46] bg-[#272730]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#F59E0B]/70 bg-[#F59E0B]/20" />
            Premium / Recommended
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#EF4444]/60 bg-[#EF4444]/25" />
            Locked / Unavailable
          </span>
        </div>

        <span className="text-[11px] text-[#A1A1AA]">
          Max {maxSeats} seats • {selectedSeatIds.length}/{maxSeats} selected
        </span>
      </div>

      {/* Hover Seat Telemetry */}
      <div className="mb-4 flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18181F] px-3.5 py-2 text-xs">
        {hoveredSeat && hoveredBreakdown ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-white">Seat {hoveredSeat.id}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-[#F59E0B]">
                {formatSeatCategory(hoveredSeat.category)}
              </span>
              <span className="text-[#22C55E] font-semibold">
                {formatCurrency(hoveredSeat.price)}
              </span>
              <span className="hidden text-[#A1A1AA] sm:inline">
                • {hoveredSeat.distanceMeters}m from screen • {hoveredSeat.viewingAngleDeg}° angle
              </span>
            </div>
            <span className="shrink-0 font-semibold text-[#F59E0B]">
              View Score: {hoveredBreakdown.totalScore}/100
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2 text-[#A1A1AA]">
            <Info className="h-3.5 w-3.5 text-[#E11D48]" />
            <span>Hover any seat for sightline score & price, or click to select & preview in 3D.</span>
          </div>
        )}
      </div>

      {/* Scrollable Seat Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[540px] max-w-[680px] space-y-5">
          {sections.map((section) => (
            <div key={section.category} className="space-y-2">
              <div className="flex items-center justify-between border-b border-white/5 pb-1 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  {formatSeatCategory(section.category)} Class
                </span>
                <span className="font-semibold text-white">{formatCurrency(section.price)}</span>
              </div>

              <div className="space-y-1.5">
                {section.rows.map((rowLabel) => {
                  const rowSeats = seats
                    .filter((s) => s.row === rowLabel)
                    .sort((a, b) => a.col - b.col);

                  return (
                    <div key={rowLabel} className="flex items-center justify-center gap-1.5">
                      <span className="w-5 text-center text-[11px] font-semibold text-[#71717A]">
                        {rowLabel}
                      </span>

                      <div className="flex items-center gap-1">
                        {rowSeats.map((seat) => {
                          const hasAisle = screen.aisleAfterCols.includes(seat.col);
                          const isDisabled = seat.state !== 'available';
                          const isWide = seat.category === 'recliner';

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
                                title={`Seat ${seat.id} • ${formatSeatCategory(seat.category)} • ${formatCurrency(seat.price)}`}
                                className={`relative flex h-7 ${
                                  isWide ? 'w-8' : 'w-7'
                                } items-center justify-center rounded-t-lg rounded-b-sm border text-[10px] font-semibold transition-all duration-150 ${getSeatButtonClasses(
                                  seat
                                )}`}
                              >
                                {seat.col}
                                {recommendedSeatIds.has(seat.id) && !selectedSet.has(seat.id) && (
                                  <Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 text-[#F59E0B]" />
                                )}
                              </button>
                              {hasAisle && <div className="w-4 sm:w-5" aria-hidden="true" />}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      <span className="w-5 text-center text-[11px] font-semibold text-[#71717A]">
                        {rowLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Screen Orientation Footer */}
          <div className="pt-6 text-center">
            <div className="mx-auto h-2.5 w-4/5 rounded-b-full bg-gradient-to-r from-transparent via-white/85 to-transparent cinema-screen-glow" />
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A1A1AA]">
              <Eye className="h-3.5 w-3.5 text-[#E11D48]" /> All Eyes This Way • {screen.format} Screen ({screen.screenWidthMeters}m)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
