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
  const { selectedCity, openTrailer, isMovieReminded, toggleMovieReminder } = useApp();

  const isAvailableInSelectedCity =
    movie.status === 'now_showing' && movie.theatricalCities.includes(selectedCity.id);
  const reminded = isMovieReminded(movie.id);
  const countdown =
    movie.status === 'upcoming'
      ? getCountdownLabel(movie.releaseDate, movie.releaseDateConfirmed)
      : null;
  const primaryStream = movie.streamingIN.find((s) => s.verifiedIN);

  const badgeVariant =
    movie.status === 'now_showing'
      ? 'gold'
      : movie.status === 'upcoming'
      ? 'burgundy'
      : 'success';

  const statusLabel =
    movie.status === 'now_showing'
      ? 'NOW SHOWING'
      : movie.status === 'upcoming'
      ? 'UPCOMING'
      : 'STREAMING';

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[#343238] bg-[#202026] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#D6B46A]/65 hover:shadow-cinematic ${
        compact ? 'w-[228px] shrink-0 sm:w-[248px]' : 'w-full'
      }`}
    >
      <Link
        to={`/movies/${movie.id}`}
        className="relative block aspect-[2/3] overflow-hidden bg-[#151519]"
      >
        <MoviePosterImage
          movie={movie}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-transparent to-[#0B0B0D]/45 opacity-90" />

        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <Badge variant={badgeVariant}>{statusLabel}</Badge>
          {movie.rating !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D6B46A]/40 bg-[#0B0B0D]/85 px-2.5 py-0.5 text-xs font-semibold text-[#E8D5A3] backdrop-blur">
              <Star className="h-3 w-3 fill-[#D6B46A] text-[#D6B46A]" />
              {movie.rating.toFixed(1)}
            </span>
          ) : (
            <span className="rounded-full border border-[#343238] bg-[#0B0B0D]/85 px-2 py-0.5 text-[10px] font-medium text-[#A7A5A1] backdrop-blur">
              {movie.language}
            </span>
          )}
        </div>

        {/* Countdown or Streaming chip */}
        {countdown && (
          <div className="absolute bottom-3 left-3 rounded-lg border border-[#D6B46A]/40 bg-[#0B0B0D]/85 px-2.5 py-1 text-[10px] font-semibold text-[#E8D5A3] backdrop-blur">
            {countdown}
          </div>
        )}

        {movie.status === 'streaming' && primaryStream && (
          <div className="absolute bottom-3 left-3 rounded-lg border border-[#79A88A]/45 bg-[#0B0B0D]/85 px-2.5 py-1 text-[10px] font-semibold text-[#79A88A] backdrop-blur">
            {primaryStream.provider} • {formatAvailabilityType(primaryStream.availabilityType)}
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            openTrailer(movie);
          }}
          className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#D6B46A]/55 bg-[#0B0B0D]/85 text-[#E8D5A3] opacity-0 backdrop-blur transition-all duration-200 hover:bg-[#D6B46A] hover:text-[#0B0B0D] group-hover:opacity-100"
          aria-label={`Watch trailer for ${movie.title}`}
        >
          <Play className="ml-0.5 h-4 w-4" />
        </button>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link to={`/movies/${movie.id}`}>
            <h3 className="font-movie line-clamp-1 text-base font-semibold tracking-tight text-[#F5F1E8] transition group-hover:text-[#D6B46A]">
              {movie.title}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-1 text-xs text-[#A7A5A1]">
            {movie.genres.slice(0, 2).join(' • ')} • {movie.language}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#A7A5A1]/85">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-[#D6B46A]" />
              {movie.releaseDateConfirmed && movie.releaseDate
                ? movie.releaseDate
                : 'Release Date TBA'}
            </span>
            {movie.certificate && (
              <>
                <span>•</span>
                <span>{movie.certificate}</span>
              </>
            )}
          </div>
        </div>

        {/* Category-Accurate Actions */}
        <div className="mt-4 space-y-2">
          {movie.status === 'now_showing' &&
            (isAvailableInSelectedCity ? (
              <Link to={`/movies/${movie.id}/theatres`} className="block">
                <Button className="w-full" size="sm">
                  <Ticket className="h-3.5 w-3.5" /> Book Tickets
                </Button>
              </Link>
            ) : (
              <Link to={`/movies/${movie.id}`} className="block">
                <Button variant="secondary" className="w-full text-[11px]" size="sm">
                  <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" /> Not in {selectedCity.name} • View Cities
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
                    <BellRing className="h-3.5 w-3.5 text-[#D6B46A]" /> Reminded
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5 text-[#D6B46A]" /> Notify Me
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
                <Button variant="secondary" className="w-full border-[#79A88A]/45" size="sm">
                  <ExternalLink className="h-3.5 w-3.5 text-[#79A88A]" /> Watch on {primaryStream.provider}
                </Button>
              </a>
            ) : (
              <Link to={`/movies/${movie.id}`} className="block">
                <Button variant="secondary" className="w-full" size="sm">
                  Check Availability
                </Button>
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
};
