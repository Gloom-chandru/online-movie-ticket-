import React from 'react';
import { Clock, Play, Star, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useApp } from '@/context/AppContext';
import { Movie } from '@/types';
import { formatDuration } from '@/utils/format';

interface MovieCardProps {
  movie: Movie;
  compact?: boolean;
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie, compact = false }) => {
  const { openTrailer } = useApp();

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#18181F] transition-all duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-cinematic ${
        compact ? 'w-[220px] shrink-0 sm:w-[240px]' : 'w-full'
      }`}
    >
      <Link to={`/movies/${movie.id}`} className="relative block aspect-[2/3] overflow-hidden bg-[#111114]">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-black/30 opacity-90" />

        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <Badge variant={movie.status === 'now_showing' ? 'success' : 'gold'}>
            {movie.status === 'now_showing' ? 'Now Showing' : 'Coming Soon'}
          </Badge>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            {movie.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            openTrailer(movie);
          }}
          className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white opacity-0 backdrop-blur transition-all duration-200 hover:bg-[#E11D48] group-hover:opacity-100"
          aria-label={`Watch trailer for ${movie.title}`}
        >
          <Play className="ml-0.5 h-4 w-4" />
        </button>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link to={`/movies/${movie.id}`}>
            <h3 className="line-clamp-1 font-display text-base font-semibold text-white transition group-hover:text-[#FB7185]">
              {movie.title}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-1 text-xs text-[#A1A1AA]">
            {movie.genres.slice(0, 2).join(' • ')} • {movie.language}
          </p>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-[#71717A]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> {formatDuration(movie.durationMinutes)}
            </span>
            <span>•</span>
            <span>{movie.certificate}</span>
          </div>
        </div>

        <div className="mt-4">
          {movie.status === 'now_showing' ? (
            <Link to={`/movies/${movie.id}/theatres`} className="block">
              <Button className="w-full" size="sm">
                <Ticket className="h-3.5 w-3.5" /> Book Now
              </Button>
            </Link>
          ) : (
            <Link to={`/movies/${movie.id}`} className="block">
              <Button variant="secondary" className="w-full" size="sm">
                Explore Details
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
