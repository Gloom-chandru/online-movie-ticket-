import React from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  ExternalLink,
  MapPin,
  Play,
  Star,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { MoviePosterImage } from '@/components/movie/MovieArtwork';
import { useApp } from '@/context/AppContext';
import { Movie } from '@/types';

interface MovieCardProps {
  movie: Movie;
  compact?: boolean;
}

function getCountdownLabel(releaseDate: string | null, confirmed: boolean): string | null {
  if (!confirmed || !releaseDate) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const rel = new Date(releaseDate + 'T00:00:00');
  const diffDays = Math.ceil((rel.getTime() - now.getTime()) / 86400000);
  if (diffDays === 0) return 'Releases Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays > 1 && diffDays <= 90) return `In ${diffDays} days`;
  return null;
}

function formatAvailabilityType(type: string): string {
  switch (type) {
    case 'subscription':
      return 'Subscription';
    case 'rental':
      return 'Rent';
    case 'purchase':
      return 'Buy';
    case 'free_with_ads':
      return 'Free with Ads';
    default:
      return type;
  }
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie, compact = false }) => {
  const { openTrailer, isMovieReminded, toggleMovieReminder } = useApp();

  const isAvailableInBukhara =
    movie.status === 'now_showing' && (movie.theatricalCities ?? []).includes('bukhara');
  const reminded = isMovieReminded(movie.id);
  const countdown =
    movie.status === 'upcoming'
      ? getCountdownLabel(movie.releaseDate, movie.releaseDateConfirmed)
      : null;
  const primaryStream = (movie.streamingUZ ?? []).find((s) => s.verifiedRegion);

  const badgeVariant =
    movie.status === 'now_showing'
      ? 'primary'
      : movie.status === 'upcoming'
      ? 'burgundy'
      : 'default';

  const statusLabel =
    movie.status === 'now_showing'
      ? 'NOW SHOWING'
      : movie.status === 'upcoming'
      ? 'UPCOMING'
      : 'STREAMING';

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--primary)] hover:shadow-cinematic ${
        compact ? 'w-[228px] shrink-0 sm:w-[248px]' : 'w-full'
      }`}
    >
      <Link
        to={`/movies/${movie.id}`}
        className="relative block aspect-[2/3] overflow-hidden rounded-t-2xl bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
      >
        <MoviePosterImage
          movie={movie}
          className="rounded-none transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />

        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <Badge variant={badgeVariant} className="uppercase font-bold px-3 py-1">
            {statusLabel}
          </Badge>
          {movie.rating !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 text-[13px] font-bold text-[var(--text-heading)] shadow-sm backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-[var(--primary)] text-[var(--primary)]" />
              {movie.rating.toFixed(1)}
            </span>
          ) : (
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 text-[13px] font-medium text-[var(--text-heading)] backdrop-blur">
              {movie.language}
            </span>
          )}
        </div>

        {countdown && (
          <div className="absolute bottom-3 left-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 text-[13px] font-semibold text-[var(--text-heading)] backdrop-blur">
            {countdown}
          </div>
        )}

        {movie.status === 'streaming' && primaryStream && (
          <div className="absolute bottom-3 left-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 text-[13px] font-semibold text-[var(--text-heading)] backdrop-blur">
            {primaryStream.provider} • {formatAvailabilityType(primaryStream.availabilityType)}
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            openTrailer(movie);
          }}
          className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--primary)] opacity-0 shadow-md backdrop-blur transition-all duration-200 hover:bg-[var(--primary)] hover:text-[var(--surface)] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] group-hover:opacity-100"
          aria-label={`Watch trailer for ${movie.title}`}
        >
          <Play className="ml-0.5 h-4 w-4" />
        </button>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link
            to={`/movies/${movie.id}`}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
          >
            <h3 className="font-movie line-clamp-1 text-base font-bold tracking-tight text-[var(--text-heading)] transition group-hover:text-[var(--primary)]">
              {movie.title}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-1 text-[13px] text-[var(--text-muted)]">
            {(movie.genres ?? []).slice(0, 2).join(' • ')} • {movie.language}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {movie.releaseDateConfirmed && movie.releaseDate
                ? movie.releaseDate
                : 'Release Date TBA'}
            </span>
            {movie.certificate && (
              <>
                <span>•</span>
                <span className="font-semibold text-[var(--text-body)]">{movie.certificate}</span>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {movie.status === 'now_showing' &&
            (isAvailableInBukhara ? (
              <Link to={`/movies/${movie.id}/theatres`} className="block">
                <Button className="w-full" size="sm">
                  <Ticket className="h-3.5 w-3.5" /> Book Tickets
                </Button>
              </Link>
            ) : (
              <Link to={`/movies/${movie.id}`} className="block">
                <Button variant="secondary" className="w-full text-[13px]" size="sm">
                  <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" /> Check Bukhara Shows
                </Button>
              </Link>
            ))}

          {movie.status === 'upcoming' && (
            <div className="flex gap-2">
              <Button
                variant={reminded ? 'burgundy' : 'secondary'}
                size="sm"
                className="flex-1"
                onClick={() => toggleMovieReminder(movie)}
              >
                {reminded ? (
                  <>
                    <BellRing className="h-3.5 w-3.5" /> Reminded
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5 text-[var(--primary)]" /> Notify Me
                  </>
                )}
              </Button>
              <Link to={`/movies/${movie.id}`}>
                <Button variant="outline" size="sm">
                  Details
                </Button>
              </Link>
            </div>
          )}

          {movie.status === 'streaming' &&
            (primaryStream ? (
              <a
                href={primaryStream.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button variant="secondary" className="w-full" size="sm">
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--primary)]" /> Watch on{' '}
                  {primaryStream.provider}
                </Button>
              </a>
            ) : (
              <Link to={`/movies/${movie.id}`} className="block">
                <Button variant="secondary" className="w-full" size="sm">
                  View Film Details
                </Button>
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
};
