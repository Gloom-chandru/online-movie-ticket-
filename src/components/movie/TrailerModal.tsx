import React, { useEffect, useState } from 'react';
import { Film, Pause, Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { useApp } from '@/context/AppContext';
import { useNavigate } from 'react-router-dom';

export const TrailerModal: React.FC = () => {
  const { trailerMovie, closeTrailer } = useApp();
  const navigate = useNavigate();
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    if (!trailerMovie) return;
    setPlaying(true);
    setProgress(12);
  }, [trailerMovie]);

  useEffect(() => {
    if (!trailerMovie || !playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.5));
    }, 300);
    return () => window.clearInterval(timer);
  }, [trailerMovie, playing]);

  if (!trailerMovie) return null;

  return (
    <Modal
      open={Boolean(trailerMovie)}
      onClose={closeTrailer}
      title={`${trailerMovie.title} — Official Theatrical Preview`}
      subtitle={`${trailerMovie.language} • ${trailerMovie.genres.join(' / ')} • ${trailerMovie.trailerDuration}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
          <img
            src={trailerMovie.backdropUrl}
            alt={trailerMovie.title}
            className={`h-full w-full object-cover transition-transform duration-1000 ${
              playing ? 'scale-105' : 'scale-100'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

          {/* Simulated cinematic trailer overlay */}
          <div className="absolute left-5 top-5 flex items-center gap-2">
            <Badge variant="primary">
              <Film className="h-3 w-3" /> IMAX Theatrical Preview
            </Badge>
            <Badge variant="outline">{trailerMovie.certificate}</Badge>
          </div>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-[#E11D48]/90 text-white shadow-glow transition hover:scale-105"
              aria-label={playing ? 'Pause trailer' : 'Play trailer'}
            >
              {playing ? <Pause className="h-7 w-7" /> : <Play className="ml-1 h-7 w-7" />}
            </button>
            <p className="mt-4 max-w-lg text-sm font-medium text-white/90 drop-shadow">
              “{trailerMovie.tagline}”
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Interactive Preview Reel • Directed by {trailerMovie.director}
            </p>
          </div>

          {/* Player scrub bar */}
          <div className="absolute bottom-0 left-0 right-0 space-y-2 bg-gradient-to-t from-black/90 to-transparent p-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#E11D48] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#D4D4D8]">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setPlaying((p) => !p)}
                  className="hover:text-white"
                >
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  onClick={() => setMuted((m) => !m)}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {muted ? 'Muted' : 'Dolby Atmos Mix'}
                </button>
              </div>
              <span>{trailerMovie.trailerDuration}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {trailerMovie.trailerHighlights.map((hl, i) => (
            <div
              key={i}
              className="rounded-xl border border-white/10 bg-[#18181F] p-3 text-xs text-[#D4D4D8]"
            >
              <span className="mb-1 block font-semibold text-[#F59E0B]">Chapter 0{i + 1}</span>
              {hl}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <p className="text-xs text-[#A1A1AA]">
            Available in: <span className="text-white">{trailerMovie.formats.join(' • ')}</span>
          </p>
          <div className="flex gap-2">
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
            {trailerMovie.status === 'now_showing' && (
              <Button
                onClick={() => {
                  const id = trailerMovie.id;
                  closeTrailer();
                  navigate(`/movies/${id}/theatres`);
                }}
              >
                <Sparkles className="h-4 w-4" /> Book Tickets
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
