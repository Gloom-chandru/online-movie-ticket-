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
  }, [movie, selectedDate, bukharaTheatres, onlyAvailable, formatFilter, maxPrice, timeSlot, dataVersion]);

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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div className="flex items-center gap-4">
          <Link
            to={`/movies/${movie.id}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-body)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            aria-label="Back to movie details"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-movie text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
                {movie.title}
              </h1>
              {movie.certificate && <Badge variant="outline">{movie.certificate}</Badge>}
              <Badge variant="default">Bukhara, Uzbekistan</Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
              <span>{movie.genres.join(' • ')}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />{' '}
                {movie.durationMinutes ? formatDuration(movie.durationMinutes) : 'Runtime TBA'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Date Selector */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)]">
          <Calendar className="h-4 w-4 text-[var(--primary)]" /> Date:
        </span>
        {dates.map((d) => {
          const active = d === selectedDate;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={`rounded-xl px-4 py-2 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                active
                  ? 'bg-[var(--primary)] text-[var(--surface)] shadow-goldGlow'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-heading)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]'
              }`}
            >
              {formatDateLabel(d)}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="mb-8 grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[13px] font-medium text-[var(--text-muted)]">Show Time</label>
          <select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value as typeof timeSlot)}
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
          >
            <option value="all">All Day</option>
            <option value="morning">Morning (Before 12 PM)</option>
            <option value="afternoon">Afternoon (12 – 4 PM)</option>
            <option value="evening">Evening (4 – 8 PM)</option>
            <option value="night">Night (After 8 PM)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[13px] font-medium text-[var(--text-muted)]">Projection & Audio</label>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
          >
            <option value="ALL">All Formats (2K & 4K)</option>
            <option value="2K">2K • Dolby 5.1 (Ark Cinema)</option>
            <option value="4K">4K • Dolby 7.1 (Kino Theatre)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[13px] font-medium text-[var(--text-muted)]">
            Max Standard Price: <strong className="text-[var(--text-heading)]">{formatCurrency(maxPrice)}</strong>
          </label>
          <input
            type="range"
            min={45000}
            max={120000}
            step={5000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="mt-2.5 w-full accent-[var(--primary)]"
          />
        </div>

        <div className="flex items-end">
          <label className="flex h-10 w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-heading)]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--primary)]" /> Hide Sold Out
            </span>
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="accent-[var(--primary)]"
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
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic transition hover:border-[var(--primary)]/50"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-4 md:flex-row md:items-center">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    {theatre.isPremiumTier && (
                      <Badge variant="default">
                        <Crown className="h-3.5 w-3.5 text-[var(--primary)]" /> Premium Cinema
                      </Badge>
                    )}
                    <Badge variant="outline">{theatre.category}</Badge>
                  </div>
                  <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-[var(--text-heading)]">
                    {theatre.name}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4 text-[var(--text-muted)]" />
                      Bukhara, Uzbekistan • {theatre.address}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-heading)]">
                    <Tv className="h-3.5 w-3.5 text-[var(--text-muted)]" /> {theatre.projectionQuality}{' '}
                    Projection
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-heading)]">
                    <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />{' '}
                    {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {shows.map(({ show, availableCount }) => {
                  const isSoldOut = show.status === 'sold_out' || availableCount === 0;
                  const isFilling = show.status === 'filling_fast';

                  const chipStyle = isSoldOut
                    ? 'cursor-not-allowed border-[var(--border)] bg-[#F1F5F9] text-[var(--disabled)] line-through pointer-events-none'
                    : 'border-[1.5px] border-[var(--primary)] bg-[var(--surface)] text-[var(--primary)] font-semibold hover:bg-[var(--primary-soft)] active:bg-[var(--primary)] active:text-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2';

                  const statusText = isSoldOut
                    ? 'Sold Out'
                    : isFilling
                    ? `Filling Fast • ${availableCount} left`
                    : `${availableCount} seats`;

                  const content = (
                    <div className={`min-w-[175px] rounded-xl border px-4 py-2.5 transition ${chipStyle}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-movie text-sm font-bold">{show.time}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[13px] font-medium ${
                            isSoldOut
                              ? 'text-[var(--disabled)]'
                              : 'bg-[var(--primary-soft)] text-[var(--primary)]'
                          }`}
                        >
                          {show.format}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[13px]">
                        <span
                          className={
                            isSoldOut
                              ? 'text-[var(--disabled)]'
                              : 'font-bold text-[var(--text-heading)]'
                          }
                        >
                          {formatCurrency(show.prices.standard)}+
                        </span>
                        <span className={isSoldOut ? 'text-[var(--disabled)]' : 'text-[var(--text-muted)]'}>
                          {statusText}
                        </span>
                      </div>
                    </div>
                  );

                  return isSoldOut ? (
                    <div key={show.id} aria-disabled="true">
                      {content}
                    </div>
                  ) : (
                    <Link
                      key={show.id}
                      to={`/shows/${show.id}/seats`}
                      className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                    >
                      {content}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
                <span>Select a showtime to open {theatre.name}’s custom seat layout & 3D preview</span>
                {shows[0] && (
                  <Link
                    to={`/shows/${shows[0].show.id}/seats`}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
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
