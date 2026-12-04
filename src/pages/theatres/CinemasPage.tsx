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
        <Badge variant="gold" className="mb-3">
          <MapPin className="h-3 w-3" /> Bukhara, Uzbekistan
        </Badge>
        <h1 className="font-heading text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
          Bukhara Cinemas
        </h1>
        <p className="mt-1.5 text-sm text-[#A7A5A1]">
          Choose between <strong className="text-[#F5F1E8]">Ark Cinema</strong> (2K / Dolby 5.1)
          and <strong className="text-[#E8D5A3]">Kino Theatre</strong> (4K / Dolby 7.1) — each with
          a distinct auditorium seating layout.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {theatres.map((theatre) => {
          const shows = cinemaService.getShowtimes({ theatreId: theatre.id }).slice(0, 6);

          return (
            <div
              key={theatre.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                theatre.isPremiumTier
                  ? 'border-[#D6B46A]/65 bg-gradient-to-br from-[#202026] via-[#1B191E] to-[#261E16] shadow-goldGlow'
                  : 'border-[#343238] bg-[#202026] hover:border-[#D6B46A]/45'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-2.5 flex flex-wrap items-center gap-2">
                      <Badge variant={theatre.isPremiumTier ? 'gold' : 'default'}>
                        {theatre.isPremiumTier ? (
                          <>
                            <Crown className="h-3 w-3" /> {theatre.category}
                          </>
                        ) : (
                          <>
                            <Building2 className="h-3 w-3" /> {theatre.category}
                          </>
                        )}
                      </Badge>
                      <Badge variant="success">{theatre.status}</Badge>
                    </div>
                    <h2 className="font-heading text-2xl font-bold uppercase tracking-wide text-[#F5F1E8]">
                      {theatre.name}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A7A5A1]">
                      <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
                      Bukhara, Uzbekistan • {theatre.address}
                    </p>
                  </div>
                </div>

                {/* Audio & Projection Feature Badges */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6B46A]/45 bg-[#151519] px-3 py-1.5 text-xs font-semibold text-[#E8D5A3]">
                    <Tv className="h-3.5 w-3.5 text-[#D6B46A]" />
                    {theatre.projectionQuality} Projection
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#79A88A]/45 bg-[#151519] px-3 py-1.5 text-xs font-semibold text-[#79A88A]">
                    <Volume2 className="h-3.5 w-3.5" />
                    {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
                  </span>
                </div>

                {/* Screen Configurations */}
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {theatre.screens.map((sc) => (
                    <div
                      key={sc.id}
                      className="rounded-xl border border-[#343238] bg-[#151519] px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-[#F5F1E8]">{sc.name}</p>
                      <p className="text-[11px] text-[#A7A5A1]">
                        {sc.rows.length} rows × {sc.seatsPerRow} seats ({sc.rows.length * sc.seatsPerRow} total)
                      </p>
                    </div>
                  ))}
                </div>

                {shows.length > 0 && (
                  <div className="mt-5 border-t border-[#343238] pt-4">
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7A5A1]">
                      Today’s Screenings
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {shows.map((sh) => {
                        const mv = movies.find((m) => m.id === sh.movieId);
                        return (
                          <Link
                            key={sh.id}
                            to={`/shows/${sh.id}/seats`}
                            className="flex items-center justify-between rounded-xl border border-[#343238] bg-[#151519] px-3 py-2.5 text-xs transition hover:border-[#D6B46A]/60"
                          >
                            <div className="min-w-0">
                              <p className="font-movie truncate font-semibold text-[#F5F1E8]">
                                {mv?.title ?? 'Feature Film'}
                              </p>
                              <p className="text-[11px] text-[#A7A5A1]">
                                {sh.time} • {sh.format}
                              </p>
                            </div>
                            <span className="ml-2 shrink-0 font-semibold text-[#79A88A]">
                              {formatCurrency(sh.prices.standard)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#343238] pt-4">
                <span className="text-xs text-[#A7A5A1]">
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
