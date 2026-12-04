import React, { useMemo, useState } from 'react';
import { Building2, MapPin, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { formatCurrency } from '@/utils/format';

export const CinemasPage: React.FC = () => {
  const { selectedCity, cities, setSelectedCityId, dataVersion } = useApp();
  const [showAllCities, setShowAllCities] = useState(false);

  const theatres = useMemo(
    () => cinemaService.getTheatres(showAllCities ? 'all' : selectedCity.id),
    [selectedCity.id, showAllCities, dataVersion]
  );

  const movies = useMemo(() => cinemaService.getMovies(), [dataVersion]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
            Partner Cinemas
          </h1>
          <p className="mt-1.5 text-sm text-[#A7A5A1]">
            Explore IMAX Laser, Dolby Atmos, and 4DX auditoriums with interactive 3D seat previews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={!showAllCities ? 'primary' : 'secondary'}
            onClick={() => setShowAllCities(false)}
          >
            {selectedCity.name} Only
          </Button>
          <Button
            size="sm"
            variant={showAllCities ? 'primary' : 'secondary'}
            onClick={() => setShowAllCities(true)}
          >
            All Cities ({cities.length})
          </Button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {theatres.map((theatre) => {
          const shows = cinemaService.getShowtimes({ theatreId: theatre.id }).slice(0, 4);
          const cityName = cities.find((c) => c.id === theatre.cityId)?.name ?? theatre.cityId;

          return (
            <div
              key={theatre.id}
              className="flex flex-col justify-between rounded-2xl border border-[#343238] bg-[#202026] p-6 transition hover:border-[#D6B46A]/45"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="gold" className="mb-2.5">
                      <Building2 className="h-3 w-3" /> {cityName} • {theatre.screens.length}{' '}
                      {theatre.screens.length === 1 ? 'Screen' : 'Screens'}
                    </Badge>
                    <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                      {theatre.name}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A7A5A1]">
                      <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
                      {theatre.address} ({theatre.distanceKm} km)
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {theatre.facilities.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg border border-[#343238] bg-[#151519] px-2.5 py-1 text-[11px] text-[#E8D5A3]"
                    >
                      {f}
                    </span>
                  ))}
                </div>

                {shows.length > 0 && (
                  <div className="mt-5 border-t border-[#343238] pt-4">
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7A5A1]">
                      Upcoming Screenings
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
                              {formatCurrency(sh.prices.silver)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#343238] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCityId(theatre.cityId);
                    setShowAllCities(false);
                  }}
                  className="text-xs font-medium text-[#A7A5A1] transition hover:text-[#F5F1E8]"
                >
                  Set {cityName} as active city
                </button>
                {shows[0] && (
                  <Link to={`/shows/${shows[0].id}/seats`}>
                    <Button size="sm">
                      <Sparkles className="h-3.5 w-3.5" /> Inspect 3D Auditorium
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
