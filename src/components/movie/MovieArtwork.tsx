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
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B0B0D] via-[#1B171D] to-[#231218] p-5 ${className}`}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl"
        style={{ backgroundColor: `${movie.accentHex}2E` }}
      />
      <div className="relative flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D6B46A]">
        <span>{movie.industry} Cinema</span>
        <Film className="h-3.5 w-3.5" />
      </div>

      <div className="relative my-auto space-y-2 text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#A7A5A1]">
          {movie.language}
        </p>
        <h4 className="font-movie text-xl font-bold leading-tight tracking-tight text-[#F5F1E8]">
          {movie.title}
        </h4>
        {movie.originalTitle !== movie.title && (
          <p className="text-xs text-[#E8D5A3]/80">{movie.originalTitle}</p>
        )}
        <div className="mx-auto h-0.5 w-14 bg-[#D6B46A]/80" />
        {movie.director && (
          <p className="pt-1 text-[11px] uppercase tracking-[0.16em] text-[#A7A5A1]">
            Dir. {movie.director}
          </p>
        )}
      </div>

      <div className="relative flex items-center justify-between border-t border-[#343238] pt-3 text-[10px] text-[#A7A5A1]">
        <span>{movie.genres.slice(0, 2).join(' • ')}</span>
        <span className="font-semibold text-[#E8D5A3]">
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

  return (
    <div
      className={`h-full w-full bg-gradient-to-br from-[#0B0B0D] via-[#1B141A] to-[#0B0B0D] ${className}`}
    >
      <div
        className="h-full w-full opacity-35"
        style={{
          backgroundImage: `radial-gradient(circle at 70% 40%, ${movie.accentHex}55, transparent 55%)`,
        }}
      />
    </div>
  );
};
