import React, { useMemo } from 'react';
import { Building2, Crown, MapPin, Sparkles, Tv, Volume2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { formatCurrency } from '@/utils/format';

export const CinemasPage: React.FC = () => {
  const { movies, dataVersion } = useApp();

  // Strictly the two Bukhara theatres: Ark Cinema and Kino Theatre
  const theatres = useMemo(() => cinemaService.getTheatres(), [dataVersion]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="default" className="mb-3">
          <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" /> Bukhara, Uzbekistan
        </Badge>
        <h1 className="font-heading text-3xl font-bold text-[var(--text-heading)] sm:text-4xl">
          Bukhara Cinemas
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-body)]">
          Choose between <strong className="text-[var(--text-heading)]">Ark Cinema</strong> (2K /
          Dolby 5.1) and <strong className="text-[var(--text-heading)]">Kino Theatre</strong> (4K /
          Dolby 7.1) — each with a distinct auditorium seating layout.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {theatres.map((theatre) => {
          const shows = cinemaService.getShowtimes({ theatreId: theatre.id }).slice(0, 6);

          return (
            <div
              key={theatre.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic transition hover:border-[var(--primary)]/50"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-2.5 flex flex-wrap items-center gap-2">
                      <Badge variant="default">
                        {theatre.isPremiumTier ? (
                          <>
                            <Crown className="h-3.5 w-3.5 text-[var(--primary)]" /> {theatre.category}
                          </>
                        ) : (
                          <>
                            <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" /> {theatre.category}
                          </>
                        )}
                      </Badge>
                      <Badge variant="outline">{theatre.status}</Badge>
                    </div>
                    <h2 className="font-heading text-2xl font-bold uppercase tracking-wide text-[var(--text-heading)]">
                      {theatre.name}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--text-muted)]">
                      <MapPin className="h-4 w-4 text-[var(--text-muted)]" />
                      Bukhara, Uzbekistan • {theatre.address}
                    </p>
                  </div>
                </div>

                {/* Audio & Projection Feature Badges */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-heading)]">
                    <Tv className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {theatre.projectionQuality} Projection
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-heading)]">
                    <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
                  </span>
                </div>

                {/* Screen Configurations */}
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {theatre.screens.map((sc) => (
                    <div
                      key={sc.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[13px]"
                    >
                      <p className="font-semibold text-[var(--text-heading)]">{sc.name}</p>
                      <p className="text-[13px] text-[var(--text-muted)]">
                        {sc.rows.length} rows × {sc.seatsPerRow} seats (
                        {sc.rows.length * sc.seatsPerRow} total)
                      </p>
                    </div>
                  ))}
                </div>

                {shows.length > 0 && (
                  <div className="mt-5 border-t border-[var(--border)] pt-4">
                    <p className="mb-2.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Today’s Screenings
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {shows.map((sh) => {
                        const mv = movies.find((m) => m.id === sh.movieId);
                        return (
                          <Link
                            key={sh.id}
                            to={`/shows/${sh.id}/seats`}
                            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[13px] transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                          >
                            <div className="min-w-0">
                              <p className="font-movie truncate font-semibold text-[var(--text-heading)]">
                                {mv?.title ?? 'Feature Film'}
                              </p>
                              <p className="text-[13px] text-[var(--text-muted)]">
                                {sh.time} • {sh.format}
                              </p>
                            </div>
                            <span className="ml-2 shrink-0 font-bold text-[var(--text-heading)]">
                              {formatCurrency(sh.prices.standard)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                <span className="text-[13px] text-[var(--text-muted)]">
                  {theatre.isPremiumTier ? 'Flagship 4K Experience' : 'Classic Bukhara Cinema'}
                </span>
                {shows[0] && (
                  <Link to={`/shows/${shows[0].id}/seats`}>
                    <Button size="sm" variant={theatre.isPremiumTier ? 'primary' : 'secondary'}>
                      <Sparkles className="h-3.5 w-3.5" /> Select Seats in {theatre.name}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
