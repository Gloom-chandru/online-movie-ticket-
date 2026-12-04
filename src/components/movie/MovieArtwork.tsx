import React, { useState } from 'react';
import { Film } from 'lucide-react';
import { Movie } from '@/types';

interface MoviePosterProps {
  movie: Movie;
  className?: string;
}

export const MoviePosterImage: React.FC<MoviePosterProps> = ({ movie, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (movie.posterUrl && !imgError) {
    return (
      <img
        src={movie.posterUrl}
        alt={movie.title}
        loading="lazy"
        onError={() => setImgError(true)}
        className={`h-full w-full rounded-2xl object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`poster-placeholder relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl p-5 ${className}`}
    >
      {/* Subtle light overlay for depth */}
      <div className="pointer-events-none absolute inset-0 bg-white/10" />

      <div className="poster-text-shadow relative flex items-center justify-between text-[13px] font-semibold uppercase tracking-[0.14em] text-white">
        <span>{movie.industry} Cinema</span>
        <Film className="h-4 w-4 text-white" />
      </div>

      <div className="relative my-auto space-y-2.5 text-center">
        <p className="poster-text-shadow text-[13px] font-semibold uppercase tracking-[0.18em] text-white/90">
          {movie.language}
        </p>
        <h4 className="font-movie poster-text-shadow text-xl font-bold leading-tight tracking-tight text-white">
          {movie.title}
        </h4>
        {movie.originalTitle !== movie.title && (
          <p className="poster-text-shadow text-[13px] font-medium text-white/90">
            {movie.originalTitle}
          </p>
        )}
        <div className="mx-auto h-0.5 w-14 bg-white/75" />
        {movie.director && (
          <p className="poster-text-shadow pt-1 text-[13px] font-medium tracking-wide text-white">
            Dir. {movie.director}
          </p>
        )}
      </div>

      <div className="poster-text-shadow relative flex items-center justify-between border-t border-white/25 pt-3 text-[13px] text-white/95">
        <span>{(movie.genres ?? []).slice(0, 2).join(' • ')}</span>
        <span className="font-bold text-white">
          {movie.releaseDateConfirmed && movie.releaseYear ? movie.releaseYear : 'TBA'}
        </span>
      </div>
    </div>
  );
};

export const MovieBackdropBanner: React.FC<{ movie: Movie; className?: string }> = ({
  movie,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  if (movie.backdropUrl && !imgError) {
    return (
      <img
        src={movie.backdropUrl}
        alt={movie.title}
        onError={() => setImgError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return <div className={`hero-tint h-full w-full ${className}`} />;
};
