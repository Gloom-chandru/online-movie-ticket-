import React from 'react';
import { ExternalLink, Film, MapPin, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { MovieBackdropBanner } from '@/components/movie/MovieArtwork';
import { useApp } from '@/context/AppContext';

export const TrailerModal: React.FC = () => {
  const { trailerMovie, closeTrailer, selectedCity } = useApp();
  const navigate = useNavigate();

  if (!trailerMovie) return null;

  const hasYoutube = Boolean(trailerMovie.trailerYoutubeKey);
  const canBookInCity =
    trailerMovie.status === 'now_showing' &&
    trailerMovie.theatricalCities.includes(selectedCity.id);

  return (
    <Modal
      open={Boolean(trailerMovie)}
      onClose={closeTrailer}
      title={`${trailerMovie.title} — Trailer & Preview`}
      subtitle={`${trailerMovie.language} • ${trailerMovie.genres.join(' / ')}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {hasYoutube ? (
          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube.com/embed/${trailerMovie.trailerYoutubeKey}?autoplay=1`}
              title={`${trailerMovie.title} Official Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <MovieBackdropBanner movie={trailerMovie} />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/50 to-transparent" />

            <div className="absolute left-5 top-5 flex items-center gap-2">
              <Badge variant="gold">
                <Film className="h-3 w-3" /> Official Trailer Link
              </Badge>
              {trailerMovie.certificate && <Badge variant="outline">{trailerMovie.certificate}</Badge>}
            </div>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <h3 className="font-movie text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
                {trailerMovie.title}
              </h3>
              {trailerMovie.tagline && (
                <p className="font-heading mt-2 max-w-lg text-sm italic text-[var(--primary)]">
                  “{trailerMovie.tagline}”
                </p>
              )}
              <p className="mt-2 max-w-md text-[13px] text-[var(--text-muted)]">
                {trailerMovie.dataSource === 'TMDB_LIVE'
                  ? 'No embedded YouTube trailer returned by TMDB for this title.'
                  : 'Connect TMDB_API_KEY for embedded trailer playback, or open official trailer search below.'}
              </p>
              {trailerMovie.trailerOfficialUrl && (
                <a
                  href={trailerMovie.trailerOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5"
                >
                  <Button>
                    <ExternalLink className="h-4 w-4" /> Open Official Trailer Search
                  </Button>
                </a>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <p className="text-[13px] text-[var(--text-muted)]">
            {trailerMovie.director ? `Directed by ${trailerMovie.director}` : trailerMovie.language}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                const id = trailerMovie.id;
                closeTrailer();
                navigate(`/movies/${id}`);
              }}
            >
              Movie Details
            </Button>
            {canBookInCity ? (
              <Button
                onClick={() => {
                  const id = trailerMovie.id;
                  closeTrailer();
                  navigate(`/movies/${id}/theatres`);
                }}
              >
                <Sparkles className="h-4 w-4" /> Book in {selectedCity.name}
              </Button>
            ) : trailerMovie.status === 'now_showing' ? (
              <Button
                variant="outline"
                onClick={() => {
                  const id = trailerMovie.id;
                  closeTrailer();
                  navigate(`/movies/${id}`);
                }}
              >
                <MapPin className="h-4 w-4 text-[var(--primary)]" /> Check Available Cities
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  );
};
