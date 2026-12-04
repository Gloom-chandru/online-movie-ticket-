import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Crown,
  Film,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Tv,
  Volume2,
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
  const { movies, dataVersion } = useApp();
  const dates = useMemo(() => getUpcomingDates(4), []);

  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [timeSlot, setTimeSlot] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>('all');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [maxPrice, setMaxPrice] = useState<number>(120000);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);

  const movie = useMemo(() => movies.find((m) => m.id === id), [movies, id]);
  const bukharaTheatres = useMemo(() => cinemaService.getTheatres(), [dataVersion]);

  const groupedShows = useMemo(() => {
    if (!movie) return [];
    const allShows = cinemaService.getShowtimes({
      movieId: movie.id,
      date: selectedDate,
    });

    return bukharaTheatres
      .map((theatre) => {
        const screenMap = new Map(theatre.screens.map((sc) => [sc.id, sc]));
        const shows = allShows
          .filter((s) => s.theatreId === theatre.id)
          .filter((s) => {
            if (onlyAvailable && s.status === 'sold_out') return false;
            if (formatFilter !== 'ALL' && !s.format.includes(formatFilter)) return false;
            if (s.prices.standard > maxPrice) return false;

            const hour = Number(s.time.split(':')[0]);
            if (timeSlot === 'morning' && hour >= 12) return false;
            if (timeSlot === 'afternoon' && (hour < 12 || hour >= 16)) return false;
            if (timeSlot === 'evening' && (hour < 16 || hour >= 20)) return false;
            if (timeSlot === 'night' && hour < 20) return false;
            return true;
          })
          .map((show) => {
            const screen = screenMap.get(show.screenId);
            const totalSeats = screen ? screen.rows.length * screen.seatsPerRow : 140;
            const taken =
              show.occupiedSeatIds.length +
              show.lockedSeatIds.length +
              show.unavailableSeatIds.length;
            return { show, availableCount: Math.max(0, totalSeats - taken) };
          });

        return { theatre, shows };
      })
      .filter((entry) => entry.shows.length > 0);
  }, [movie, selectedDate, bukharaTheatres, onlyAvailable, formatFilter, maxPrice, timeSlot]);

  if (!movie) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Movie not found"
          description="Select a movie from our catalog to view Bukhara showtimes."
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Summary */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#343238] pb-6">
        <div className="flex items-center gap-4">
          <Link
            to={`/movies/${movie.id}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#343238] bg-[#202026] text-[#A7A5A1] transition hover:border-[#D6B46A]/60 hover:text-[#F5F1E8]"
            aria-label="Back to movie details"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-movie text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
                {movie.title}
              </h1>
              {movie.certificate && <Badge variant="outline">{movie.certificate}</Badge>}
              <Badge variant="gold">Bukhara, Uzbekistan</Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A7A5A1]">
              <span>{movie.genres.join(' • ')}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#D6B46A]" />{' '}
                {movie.durationMinutes ? formatDuration(movie.durationMinutes) : 'Runtime TBA'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Date Selector */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#A7A5A1]">
          <Calendar className="h-4 w-4 text-[#D6B46A]" /> Date:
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
                  ? 'bg-[#D6B46A] text-[#0B0B0D] shadow-goldGlow'
                  : 'border border-[#343238] bg-[#202026] text-[#F5F1E8] hover:border-[#D6B46A]/50'
              }`}
            >
              {formatDateLabel(d)}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="mb-8 grid gap-4 rounded-2xl border border-[#343238] bg-[#151519] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] text-[#A7A5A1]">Show Time</label>
          <select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value as typeof timeSlot)}
            className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-3 text-xs text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
          >
            <option value="all">All Day</option>
            <option value="morning">Morning (Before 12 PM)</option>
            <option value="afternoon">Afternoon (12 – 4 PM)</option>
            <option value="evening">Evening (4 – 8 PM)</option>
            <option value="night">Night (After 8 PM)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[#A7A5A1]">Projection & Audio</label>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-3 text-xs text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
          >
            <option value="ALL">All Formats (2K & 4K)</option>
            <option value="2K">2K • Dolby 5.1 (Ark Cinema)</option>
            <option value="4K">4K • Dolby 7.1 (Kino Theatre)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[#A7A5A1]">
            Max Standard Price: {formatCurrency(maxPrice)}
          </label>
          <input
            type="range"
            min={45000}
            max={120000}
            step={5000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="mt-2 w-full accent-[#D6B46A]"
          />
        </div>

        <div className="flex items-end">
          <label className="flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border border-[#343238] bg-[#202026] px-3 text-xs text-[#F5F1E8]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#D6B46A]" /> Hide Sold Out
            </span>
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="accent-[#D6B46A]"
            />
          </label>
        </div>
      </div>

      {/* Bukhara Theatres List */}
      {groupedShows.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No showtimes match your filters"
          description="Try resetting your time slot or format filter to see available screenings at Ark Cinema and Kino Theatre."
          action={
            <Button
              onClick={() => {
                setTimeSlot('all');
                setFormatFilter('ALL');
                setMaxPrice(120000);
                setOnlyAvailable(false);
              }}
            >
              Reset Showtime Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {groupedShows.map(({ theatre, shows }) => (
            <div
              key={theatre.id}
              className={`rounded-2xl border p-6 transition ${
                theatre.isPremiumTier
                  ? 'border-[#D6B46A]/65 bg-gradient-to-br from-[#202026] to-[#261E16]'
                  : 'border-[#343238] bg-[#202026] hover:border-[#D6B46A]/45'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[#343238] pb-4 md:flex-row md:items-center">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    {theatre.isPremiumTier && (
                      <Badge variant="gold">
                        <Crown className="h-3 w-3" /> Premium Cinema
                      </Badge>
                    )}
                    <Badge variant="outline">{theatre.category}</Badge>
                  </div>
                  <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-[#F5F1E8]">
                    {theatre.name}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A7A5A1]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
                      Bukhara, Uzbekistan • {theatre.address}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6B46A]/40 bg-[#151519] px-3 py-1.5 text-xs font-semibold text-[#E8D5A3]">
                    <Tv className="h-3.5 w-3.5 text-[#D6B46A]" /> {theatre.projectionQuality}{' '}
                    Projection
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#79A88A]/40 bg-[#151519] px-3 py-1.5 text-xs font-semibold text-[#79A88A]">
                    <Volume2 className="h-3.5 w-3.5" />{' '}
                    {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                {shows.map(({ show, availableCount }) => {
                  const isSoldOut = show.status === 'sold_out';
                  const isFilling = show.status === 'filling_fast';

                  const chipStyle = isSoldOut
                    ? 'cursor-not-allowed border-[#343238] bg-[#151519] text-[#A7A5A1]/50 opacity-60'
                    : isFilling
                    ? 'border-[#D6B46A]/55 bg-[#D6B46A]/10 text-[#E8D5A3] hover:bg-[#D6B46A]/20'
                    : 'border-[#79A88A]/45 bg-[#1B4D3E]/40 text-[#D1FAE5] hover:border-[#10B981] hover:bg-[#1B4D3E]/70';

                  const statusText = isSoldOut
                    ? 'Sold Out'
                    : isFilling
                    ? `Filling Fast • ${availableCount} left`
                    : `${availableCount} seats`;

                  const content = (
                    <div className={`min-w-[165px] rounded-xl border px-3.5 py-2.5 transition ${chipStyle}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-movie text-sm font-bold">{show.time}</span>
                        <span className="rounded bg-[#0B0B0D]/60 px-1.5 py-0.5 text-[10px] font-medium">
                          {show.format}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px]">
                        <span>{formatCurrency(show.prices.standard)}+</span>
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

              <div className="mt-4 flex items-center justify-between text-xs text-[#A7A5A1]">
                <span>Select a showtime to open {theatre.name}’s custom seat layout & 3D preview</span>
                {shows[0] && (
                  <Link
                    to={`/shows/${shows[0].show.id}/seats`}
                    className="inline-flex items-center gap-1 font-semibold text-[#D6B46A] hover:underline"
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
