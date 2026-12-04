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
    return scoreSeat(
      hoveredSeat,
      seats,
      screen,
      showtime,
      preference,
      Math.max(1, selectedSeatIds.length)
    );
  }, [hoveredSeat, seats, screen, showtime, preference, selectedSeatIds.length]);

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

    // Champagne Gold Selected Seats
    if (isSelected) {
      return 'bg-[#D6B46A] border-[#E8D5A3] text-[#0B0B0D] font-bold shadow-[0_0_14px_rgba(214,180,106,0.55)] scale-105';
    }
    // Gray Occupied Seats
    if (seat.state === 'occupied') {
      return 'bg-[#29292F] border-[#343238] text-[#A7A5A1]/35 cursor-not-allowed';
    }
    // Locked / Unavailable
    if (seat.state === 'locked' || seat.state === 'unavailable') {
      return 'bg-[#202026] border-[#701C35]/50 text-[#A7A5A1]/40 line-through cursor-not-allowed';
    }
    // Burgundy Premium Seats (with Gold ring if Recommended)
    if (isPremiumTier) {
      return `bg-[#701C35]/75 border-${isRecommended ? '[#D6B46A]' : '[#8D2645]'} text-[#F5F1E8] hover:bg-[#8A2342] hover:border-[#D6B46A] ${
        isRecommended ? 'ring-1 ring-[#D6B46A]/85' : ''
      } ${isFocused ? 'ring-2 ring-[#E8D5A3]' : ''}`;
    }
    // Muted Green Available Seats (with Gold ring if Recommended)
    return `bg-[#79A88A]/22 border-${isRecommended ? '[#D6B46A]' : '[#79A88A]/60'} text-[#F5F1E8] hover:bg-[#79A88A]/40 hover:border-[#E8D5A3] ${
      isRecommended ? 'ring-1 ring-[#D6B46A]/85' : ''
    } ${isFocused ? 'ring-2 ring-[#E8D5A3]' : ''}`;
  };

  return (
    <div className="flex flex-col rounded-2xl border border-[#343238] bg-[#151519] p-4 sm:p-5">
      {/* Luxury Legend */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#343238] pb-3.5">
        <div className="flex flex-wrap items-center gap-3.5 text-[11px] text-[#F5F1E8]/90">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#79A88A]/70 bg-[#79A88A]/30" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#E8D5A3] bg-[#D6B46A]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#8D2645] bg-[#701C35]" />
            Premium (Burgundy)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#343238] bg-[#29292F]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#D6B46A] bg-transparent ring-1 ring-[#D6B46A]" />
            Recommended
          </span>
        </div>

        <span className="text-[11px] text-[#A7A5A1]">
          Max {maxSeats} seats • <span className="text-[#D6B46A]">{selectedSeatIds.length}/{maxSeats}</span> selected
        </span>
      </div>

      {/* Hover Telemetry */}
      <div className="mb-4 flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3.5 py-2 text-xs">
        {hoveredSeat && hoveredBreakdown ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-movie font-bold text-[#F5F1E8]">Seat {hoveredSeat.id}</span>
              <span className="rounded border border-[#D6B46A]/35 bg-[#151519] px-1.5 py-0.5 text-[10px] uppercase text-[#E8D5A3]">
                {formatSeatCategory(hoveredSeat.category)}
              </span>
              <span className="font-semibold text-[#79A88A]">
                {formatCurrency(hoveredSeat.price)}
              </span>
              <span className="hidden text-[#A7A5A1] sm:inline">
                • {hoveredSeat.distanceMeters}m from screen • {hoveredSeat.viewingAngleDeg}° angle
              </span>
            </div>
            <span className="shrink-0 font-semibold text-[#D6B46A]">
              View Score: {hoveredBreakdown.totalScore}/100
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2 text-[#A7A5A1]">
            <Info className="h-3.5 w-3.5 text-[#D6B46A]" />
            <span>Hover any seat for sightline score & price, or click to select & preview in 3D.</span>
          </div>
        )}
      </div>

      {/* Scrollable Auditorium Map */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[540px] max-w-[680px] space-y-5">
          {sections.map((section) => (
            <div key={section.category} className="space-y-2">
              <div className="flex items-center justify-between border-b border-[#343238] pb-1 text-[11px]">
                <span className="font-semibold uppercase tracking-[0.18em] text-[#A7A5A1]">
                  {formatSeatCategory(section.category)} Suite
                </span>
                <span className="font-semibold text-[#E8D5A3]">{formatCurrency(section.price)}</span>
              </div>

              <div className="space-y-1.5">
                {section.rows.map((rowLabel) => {
                  const rowSeats = seats
                    .filter((s) => s.row === rowLabel)
                    .sort((a, b) => a.col - b.col);

                  return (
                    <div key={rowLabel} className="flex items-center justify-center gap-1.5">
                      <span className="w-5 text-center text-[11px] font-semibold text-[#A7A5A1]">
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
                                  <Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 text-[#D6B46A]" />
                                )}
                              </button>
                              {hasAisle && <div className="w-4 sm:w-5" aria-hidden="true" />}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      <span className="w-5 text-center text-[11px] font-semibold text-[#A7A5A1]">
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
            <div className="mx-auto h-2 w-4/5 rounded-b-full bg-gradient-to-r from-transparent via-[#E8D5A3]/85 to-transparent cinema-screen-glow" />
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A7A5A1]">
              <Eye className="h-3.5 w-3.5 text-[#D6B46A]" /> All Eyes This Way • {screen.format} Screen ({screen.screenWidthMeters}m)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
