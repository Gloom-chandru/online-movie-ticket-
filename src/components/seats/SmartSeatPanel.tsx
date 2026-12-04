import React from 'react';
import { CheckCircle2, Eye, Sparkles, Users } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { SeatPreference, SeatRecommendation } from '@/types';
import { formatCurrency } from '@/utils/format';

interface SmartSeatPanelProps {
  groupSize: number;
  onGroupSizeChange: (size: number) => void;
  preference: SeatPreference;
  onPreferenceChange: (pref: SeatPreference) => void;
  recommendations: SeatRecommendation[];
  selectedSeatIds: string[];
  onApplyRecommendation: (rec: SeatRecommendation) => void;
  onPreviewSeatIn3D: (seatId: string) => void;
}

const PREFERENCE_OPTIONS: { id: SeatPreference; label: string }[] = [
  { id: 'best_overall', label: 'Best Overall View' },
  { id: 'centre_seats', label: 'Centre Seats' },
  { id: 'budget_friendly', label: 'Budget-Friendly' },
  { id: 'premium_seats', label: 'Premium Seats' },
  { id: 'seats_together', label: 'Seats Together' },
  { id: 'avoid_front', label: 'Avoid Front Rows' },
];

export const SmartSeatPanel: React.FC<SmartSeatPanelProps> = ({
  groupSize,
  onGroupSizeChange,
  preference,
  onPreferenceChange,
  recommendations,
  selectedSeatIds,
  onApplyRecommendation,
  onPreviewSeatIn3D,
}) => {
  return (
    <div className="rounded-2xl border border-[#343238] bg-[#151519] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D6B46A]" />
            <h2 className="font-heading text-lg font-bold text-[#F5F1E8] sm:text-xl">
              Smart Seat Finder
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#A7A5A1]">
            Scored on Centre Axis (30%), Distance (25%), Viewing Angle (20%), Group (15%) & Price (10%)
          </p>
        </div>

        {/* Group Size */}
        <div className="flex items-center gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3 py-1.5">
          <Users className="h-3.5 w-3.5 text-[#D6B46A]" />
          <span className="text-xs text-[#A7A5A1]">Guests:</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onGroupSizeChange(n)}
                className={`h-6 w-6 rounded-lg text-xs font-semibold transition ${
                  groupSize === n
                    ? 'bg-[#D6B46A] text-[#0B0B0D]'
                    : 'text-[#A7A5A1] hover:bg-[#29292F] hover:text-[#F5F1E8]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div className="mt-4 flex flex-wrap gap-2">
        {PREFERENCE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onPreferenceChange(opt.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              preference === opt.id
                ? 'border border-[#D6B46A]/70 bg-[#D6B46A]/15 text-[#E8D5A3]'
                : 'border border-[#343238] bg-[#202026] text-[#A7A5A1] hover:text-[#F5F1E8]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Recommendation Cards */}
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {recommendations.length === 0 ? (
          <div className="col-span-3 rounded-xl border border-[#343238] bg-[#202026] p-4 text-center text-xs text-[#A7A5A1]">
            Not enough contiguous seats available for {groupSize} guests. Try lowering guest count.
          </div>
        ) : (
          recommendations.map((rec) => {
            const seatList = rec.seats.map((s) => s.id);
            const isApplied =
              seatList.length === selectedSeatIds.length &&
              seatList.every((id) => selectedSeatIds.includes(id));

            const badgeVariant =
              rec.category === 'BEST OVERALL'
                ? 'gold'
                : rec.category === 'BEST VALUE'
                ? 'success'
                : 'burgundy';

            return (
              <div
                key={rec.category}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isApplied
                    ? 'border-[#D6B46A] bg-[#D6B46A]/10 shadow-goldGlow'
                    : 'border-[#343238] bg-[#202026] hover:border-[#D6B46A]/45'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={badgeVariant}>{rec.category}</Badge>
                    <span className="font-movie text-sm font-bold text-[#D6B46A]">
                      {rec.averageScore}
                      <span className="text-[11px] font-normal text-[#A7A5A1]">/100</span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-movie text-lg font-bold text-[#F5F1E8]">
                      {seatList.join(', ')}
                    </span>
                    <span className="text-sm font-semibold text-[#79A88A]">
                      {formatCurrency(rec.totalPrice)}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#A7A5A1]">{rec.reason}</p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={isApplied ? 'secondary' : 'primary'}
                    className="flex-1"
                    onClick={() => onApplyRecommendation(rec)}
                  >
                    {isApplied ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#79A88A]" /> Selected
                      </>
                    ) : (
                      'Select Seats'
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onPreviewSeatIn3D(rec.seats[0].id)}
                    title="Preview this position in 3D"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#D6B46A]" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
