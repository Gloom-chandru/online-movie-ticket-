import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Film,
  MapPin,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { useApp } from '@/context/AppContext';
import { getUpcomingDates } from '@/data/mockTheatres';
import { cinemaService } from '@/services/cinemaService';
import { formatCurrency, formatDateLabel, formatDuration } from '@/utils/format';

export const MovieTheatresPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { selectedCity, dataVersion } = useApp();
  const dates = useMemo(() => getUpcomingDates(4), []);

  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [timeSlot, setTimeSlot] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>('all');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [maxPrice, setMaxPrice] = useState<number>(600);
  const [maxDistance, setMaxDistance] = useState<number>(15);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);

  const movie = useMemo(() => (id ? cinemaService.getMovieById(id) : undefined), [id, dataVersion]);
  const cityTheatres = useMemo(
    () => cinemaService.getTheatres(selectedCity.id),
    [selectedCity.id, dataVersion]
  );

  const groupedShows = useMemo(() => {
    if (!movie) return [];
    const allShows = cinemaService.getShowtimes({
      movieId: movie.id,
      cityId: selectedCity.id,
      date: selectedDate,
    });

    return cityTheatres
      .filter((th) => th.distanceKm <= maxDistance)
      .map((theatre) => {
        const screenMap = new Map(theatre.screens.map((sc) => [sc.id, sc]));
        const shows = allShows
          .filter((s) => s.theatreId === theatre.id)
          .filter((s) => {
            if (onlyAvailable && s.status === 'sold_out') return false;
            if (formatFilter !== 'ALL' && s.format !== formatFilter) return false;
            if (s.prices.silver > maxPrice) return false;

            const hour = Number(s.time.split(':')[0]);
            if (timeSlot === 'morning' && hour >= 12) return false;
            if (timeSlot === 'afternoon' && (hour < 12 || hour >= 16)) return false;
            if (timeSlot === 'evening' && (hour < 16 || hour >= 20)) return false;
            if (timeSlot === 'night' && hour < 20) return false;
            return true;
          })
          .map((show) => {
            const screen = screenMap.get(show.screenId);
            const totalSeats = screen ? screen.rows.length * screen.seatsPerRow : 154;
            const taken =
              show.occupiedSeatIds.length +
              show.lockedSeatIds.length +
              show.unavailableSeatIds.length;
            return { show, availableCount: Math.max(0, totalSeats - taken) };
          });

        return { theatre, shows };
      })
      .filter((entry) => entry.shows.length > 0);
  }, [
    movie,
    selectedCity.id,
    selectedDate,
    cityTheatres,
    maxDistance,
    onlyAvailable,
    formatFilter,
    maxPrice,
    timeSlot,
  ]);

  if (!movie) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Movie not found"
          description="Select a movie from our catalog to view theatre showtimes."
          action={
            <Link to="/movies">
              <Button>Browse Movies</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Movie & City Summary */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          <Link
            to={`/movies/${movie.id}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#18181F] text-[#A1A1AA] hover:text-white"
            aria-label="Back to movie details"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {movie.title}
              </h1>
              <Badge variant="outline">{movie.certificate}</Badge>
              <Badge variant="primary">{selectedCity.name}</Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
              <span>{movie.genres.join(' • ')}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {formatDuration(movie.durationMinutes)}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Date Selector */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]">
          <Calendar className="h-4 w-4 text-[#E11D48]" /> Date:
        </span>
        {dates.map((d) => {
          const active = d === selectedDate;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#E11D48] text-white shadow-glow'
                  : 'border border-white/10 bg-[#18181F] text-[#D4D4D8] hover:border-white/25'
              }`}
            >
              {formatDateLabel(d)}
            </button>
          );
        })}
      </div>

      {/* Theatre & Showtime Filters */}
      <div className="mb-8 grid gap-4 rounded-2xl border border-white/10 bg-[#111114] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="mb-1 block text-[11px] text-[#A1A1AA]">Show Time</label>
          <select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value as typeof timeSlot)}
            className="h-9 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
          >
            <option value="all">All Day</option>
            <option value="morning">Morning (Before 12 PM)</option>
            <option value="afternoon">Afternoon (12 – 4 PM)</option>
            <option value="evening">Evening (4 – 8 PM)</option>
            <option value="night">Night (After 8 PM)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[#A1A1AA]">Cinema Format</label>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="h-9 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
          >
            <option value="ALL">All Formats</option>
            {movie.formats.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[#A1A1AA]">
            Max Base Price: {formatCurrency(maxPrice)}
          </label>
          <input
            type="range"
            min={150}
            max={600}
            step={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="mt-2 w-full accent-[#E11D48]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[#A1A1AA]">
            Distance: Within {maxDistance} km
          </label>
          <input
            type="range"
            min={3}
            max={20}
            step={1}
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="mt-2 w-full accent-[#E11D48]"
          />
        </div>

        <div className="flex items-end">
          <label className="flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E11D48]" /> Hide Sold Out
            </span>
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="accent-[#E11D48]"
            />
          </label>
        </div>
      </div>

      {/* Theatre List */}
      {groupedShows.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No showtimes match your filters"
          description={`Try adjusting your time window, format, or distance in ${selectedCity.name}, or switch to another date.`}
          action={
            <Button
              onClick={() => {
                setTimeSlot('all');
                setFormatFilter('ALL');
                setMaxPrice(600);
                setMaxDistance(15);
                setOnlyAvailable(false);
              }}
            >
              Reset Theatre Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {groupedShows.map(({ theatre, shows }) => (
            <div
              key={theatre.id}
              className="rounded-2xl border border-white/10 bg-[#18181F] p-5 transition hover:border-white/20"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">{theatre.name}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
                      {theatre.address}
                    </span>
                    <span>•</span>
                    <span className="text-white">{theatre.distanceKm} km away</span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {theatre.facilities.map((fac) => (
                    <span
                      key={fac}
                      className="rounded-lg border border-white/10 bg-[#111114] px-2.5 py-1 text-[11px] text-[#D4D4D8]"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                {shows.map(({ show, availableCount }) => {
                  const isSoldOut = show.status === 'sold_out';
                  const isFilling = show.status === 'filling_fast';

                  const chipStyle = isSoldOut
                    ? 'cursor-not-allowed border-white/10 bg-white/5 text-[#71717A] opacity-60'
                    : isFilling
                    ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#FBBF24] hover:bg-[#F59E0B]/20'
                    : 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#4ADE80] hover:bg-[#22C55E]/20';

                  const statusText = isSoldOut
                    ? 'Sold Out'
                    : isFilling
                    ? `Filling Fast • ${availableCount} left`
                    : `Available • ${availableCount} seats`;

                  const content = (
                    <div className={`min-w-[140px] rounded-xl border px-3.5 py-2.5 transition ${chipStyle}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold">{show.time}</span>
                        <span className="rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-medium">
                          {show.format}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px]">
                        <span>{formatCurrency(show.prices.silver)}+</span>
                        <span>{statusText}</span>
                      </div>
                    </div>
                  );

                  return isSoldOut ? (
                    <div key={show.id}>{content}</div>
                  ) : (
                    <Link key={show.id} to={`/shows/${show.id}/seats`}>
                      {content}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-[#A1A1AA]">
                <span>Select a showtime to launch Smart Seat Finder & 3D Preview</span>
                {shows[0] && (
                  <Link
                    to={`/shows/${shows[0].show.id}/seats`}
                    className="inline-flex items-center gap-1 font-semibold text-[#F59E0B] hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Best Available Seats
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
