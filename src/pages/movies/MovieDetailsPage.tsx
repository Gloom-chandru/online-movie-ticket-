import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Film,
  MapPin,
  Play,
  Sparkles,
  Star,
  Ticket,
  Tv,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { MovieBackdropBanner, MoviePosterImage } from '@/components/movie/MovieArtwork';
import { MovieCard } from '@/components/movie/MovieCard';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { movieDataService } from '@/services/movieDataService';
import { Movie } from '@/types';
import { formatCurrency, formatDuration, getInitials } from '@/utils/format';

export const MovieDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    movies,
    cities,
    selectedCity,
    setSelectedCityId,
    openTrailer,
    dataVersion,
    isMovieReminded,
    toggleMovieReminder,
  } = useApp();

  const baseMovie = useMemo(() => movies.find((m) => m.id === id), [movies, id]);
  const [enriched, setEnriched] = useState<Partial<Movie> | null>(null);

  useEffect(() => {
    let active = true;
    setEnriched(null);
    if (baseMovie?.tmdbId) {
      movieDataService.fetchLiveMovieEnrichment(baseMovie.tmdbId).then((res) => {
        if (active && res) setEnriched(res);
      });
    }
    return () => {
      active = false;
    };
  }, [baseMovie?.tmdbId]);

  const movie: Movie | undefined = useMemo(() => {
    if (!baseMovie) return undefined;
    if (!enriched) return baseMovie;
    return {
      ...baseMovie,
      ...enriched,
      cast: enriched.cast && enriched.cast.length > 0 ? enriched.cast : baseMovie.cast,
      streamingIN:
        enriched.streamingIN && enriched.streamingIN.length > 0
          ? enriched.streamingIN
          : baseMovie.streamingIN,
      productionCompanies:
        enriched.productionCompanies && enriched.productionCompanies.length > 0
          ? enriched.productionCompanies
          : baseMovie.productionCompanies,
    };
  }, [baseMovie, enriched]);

  const cityTheatres = useMemo(() => {
    if (!movie || movie.status !== 'now_showing') return [];
    if (!movie.theatricalCities.includes(selectedCity.id)) return [];

    const theatres = cinemaService.getTheatres(selectedCity.id);
    const today = new Date().toISOString().slice(0, 10);
    const shows = cinemaService.getShowtimes({
      movieId: movie.id,
      cityId: selectedCity.id,
      date: today,
    });

    return theatres
      .map((theatre) => {
        const theatreShows = shows.filter((s) => s.theatreId === theatre.id);
        const minPrice =
          theatreShows.length > 0
            ? Math.min(...theatreShows.map((s) => s.prices.silver))
            : null;
        return { theatre, shows: theatreShows.slice(0, 4), minPrice };
      })
      .filter((entry) => entry.shows.length > 0);
  }, [movie, selectedCity.id, dataVersion]);

  const similarMovies = useMemo(() => {
    if (!movie) return [];
    const byId = movies.filter((m) => movie.similarMovieIds.includes(m.id));
    if (byId.length >= 4) return byId.slice(0, 4);
    const byGenre = movies.filter(
      (m) =>
        m.id !== movie.id &&
        !byId.some((x) => x.id === m.id) &&
        m.genres.some((g) => movie.genres.includes(g))
    );
    return [...byId, ...byGenre].slice(0, 4);
  }, [movie, movies]);

  if (!movie) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Movie not found"
          description="The film you requested could not be found in our catalog."
          action={
            <Link to="/movies">
              <Button>Browse Movies</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const reminded = isMovieReminded(movie.id);
  const availableCityObjects = cities.filter((c) => movie.theatricalCities.includes(c.id));

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#343238]">
        <div className="absolute inset-0">
          <MovieBackdropBanner movie={movie} className="opacity-75" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/80 to-[#0B0B0D]/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4 lg:col-span-3">
              <div className="aspect-[2/3] overflow-hidden rounded-2xl border border-[#D6B46A]/35 bg-[#202026] shadow-cinematic">
                <MoviePosterImage movie={movie} />
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    movie.status === 'now_showing'
                      ? 'gold'
                      : movie.status === 'upcoming'
                      ? 'burgundy'
                      : 'success'
                  }
                >
                  {movie.status === 'now_showing'
                    ? 'NOW SHOWING'
                    : movie.status === 'upcoming'
                    ? 'UPCOMING'
                    : 'STREAMING IN INDIA'}
                </Badge>
                {movie.rating !== null ? (
                  <Badge variant="gold">
                    <Star className="h-3 w-3 fill-[#D6B46A]" /> {movie.rating.toFixed(1)}/10 (
                    {movie.ratingSource ?? 'TMDB'}
                    {movie.votesCount ? ` • ${movie.votesCount}` : ''})
                  </Badge>
                ) : (
                  <Badge variant="outline">Rating Unavailable (Live TMDB Pending)</Badge>
                )}
                {movie.certificate && <Badge variant="outline">{movie.certificate}</Badge>}
                {movie.formats.map((fmt) => (
                  <Badge key={fmt} variant="default">
                    {fmt}
                  </Badge>
                ))}
              </div>

              <h1 className="font-movie mt-4 text-3xl font-bold text-[#F5F1E8] sm:text-5xl">
                {movie.title}
              </h1>
              {movie.originalTitle !== movie.title && (
                <p className="mt-1 text-sm text-[#A7A5A1]">Original Title: {movie.originalTitle}</p>
              )}
              {movie.tagline && (
                <p className="font-heading mt-2 text-base italic text-[#D6B46A]">{movie.tagline}</p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#F5F1E8]/90 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#D6B46A]" />
                  {movie.durationMinutes ? formatDuration(movie.durationMinutes) : 'Runtime TBA'}
                </span>
                <span className="text-[#343238]">•</span>
                <span>{movie.genres.join(', ')}</span>
                <span className="text-[#343238]">•</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#D6B46A]" />
                  {movie.releaseDateConfirmed && movie.releaseDate
                    ? movie.releaseDate
                    : 'Release Date TBA'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#A7A5A1]">
                <span>
                  Original Language: <strong className="text-[#F5F1E8]">{movie.language}</strong>
                </span>
                {movie.dubbedLanguages.length > 0 && (
                  <span>
                    Dubbed Languages:{' '}
                    <strong className="text-[#E8D5A3]">{movie.dubbedLanguages.join(', ')}</strong>
                  </span>
                )}
              </div>

              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#A7A5A1]">
                {movie.synopsis}
              </p>

              <div className="mt-4 flex flex-wrap gap-6 text-xs text-[#A7A5A1]">
                <span>
                  Director:{' '}
                  <strong className="text-[#E8D5A3]">
                    {movie.director ?? 'Information unavailable'}
                  </strong>
                </span>
                {movie.productionCompanies.length > 0 && (
                  <span>
                    Production:{' '}
                    <strong className="text-[#F5F1E8]">
                      {movie.productionCompanies.join(', ')}
                    </strong>
                  </span>
                )}
                <span>Last Updated: {movie.lastUpdatedAt}</span>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                {movie.status === 'now_showing' &&
                  movie.theatricalCities.includes(selectedCity.id) && (
                    <Link to={`/movies/${movie.id}/theatres`}>
                      <Button size="lg">
                        <Ticket className="h-4 w-4" /> Book Tickets in {selectedCity.name}
                      </Button>
                    </Link>
                  )}
                {movie.status === 'upcoming' && (
                  <Button
                    size="lg"
                    variant={reminded ? 'burgundy' : 'primary'}
                    onClick={() => toggleMovieReminder(movie)}
                  >
                    {reminded ? (
                      <>
                        <BellRing className="h-4 w-4" /> Reminder Saved
                      </>
                    ) : (
                      <>
                        <Bell className="h-4 w-4" /> Notify Me on Release
                      </>
                    )}
                  </Button>
                )}
                <Button variant="outline" size="lg" onClick={() => openTrailer(movie)}>
                  <Play className="h-4 w-4 text-[#D6B46A]" /> Watch Trailer
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cast + Availability Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Cast & Crew */}
          <div className="space-y-8 lg:col-span-7">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#F5F1E8]">Cast & Crew</h2>
              {movie.cast.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-[#343238] bg-[#151519] p-5 text-sm text-[#A7A5A1]">
                  Official cast roster unavailable or pending studio announcement.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {movie.cast.map((member) => (
                    <div
                      key={`${member.name}-${member.role}`}
                      className="flex items-center gap-3.5 rounded-2xl border border-[#343238] bg-[#202026] p-3.5"
                    >
                      {member.profileUrl ? (
                        <img
                          src={member.profileUrl}
                          alt={member.name}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D6B46A]/40 bg-[#151519] font-movie text-sm font-bold text-[#E8D5A3]">
                          {getInitials(member.name)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-[#F5F1E8]">{member.name}</p>
                        <p className="text-xs text-[#A7A5A1]">{member.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Theatrical vs OTT Streaming Availability */}
          <div className="space-y-6 lg:col-span-5">
            {/* OTT Streaming Availability (India) */}
            <div className="rounded-3xl border border-[#343238] bg-[#151519] p-6">
              <div className="flex items-center gap-2">
                <Tv className="h-5 w-5 text-[#79A88A]" />
                <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                  Streaming Availability (India)
                </h2>
              </div>
              {movie.streamingIN.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {movie.streamingIN.map((st, idx) => (
                    <div
                      key={`${st.provider}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#343238] bg-[#202026] p-4"
                    >
                      <div>
                        <p className="font-movie text-sm font-bold text-[#F5F1E8]">
                          {st.provider}
                        </p>
                        <p className="mt-0.5 text-xs capitalize text-[#79A88A]">
                          {st.availabilityType.replace(/_/g, ' ')} • Region: {st.region} (Verified{' '}
                          {st.lastVerifiedAt})
                        </p>
                      </div>
                      <a href={st.officialUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm">
                          <ExternalLink className="h-3.5 w-3.5" /> Watch Now
                        </Button>
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#A7A5A1]">
                  {movie.status === 'now_showing' || movie.status === 'upcoming'
                    ? 'Theatrical release — India OTT streaming availability has not been announced yet.'
                    : 'Streaming availability information unavailable for India.'}
                </p>
              )}
            </div>

            {/* Theatrical Availability & Showtimes */}
            <div className="rounded-3xl border border-[#343238] bg-[#151519] p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#D6B46A]" />
                  <h2 className="font-heading text-xl font-bold text-[#F5F1E8]">
                    Theatrical Availability
                  </h2>
                </div>
                {movie.status === 'now_showing' && cityTheatres.length > 0 && (
                  <Link
                    to={`/movies/${movie.id}/theatres`}
                    className="text-xs font-semibold text-[#D6B46A] hover:underline"
                  >
                    All Dates →
                  </Link>
                )}
              </div>

              {movie.status === 'upcoming' ? (
                <p className="mt-3 text-xs text-[#A7A5A1]">
                  Upcoming theatrical release (
                  {movie.releaseDateConfirmed && movie.releaseDate
                    ? movie.releaseDate
                    : 'Release Date TBA'}
                  ). Ticket inventory opens closer to premiere.
                </p>
              ) : movie.status === 'streaming' ? (
                <p className="mt-3 text-xs text-[#A7A5A1]">
                  Currently in digital/OTT release in India. No active theatrical showtimes.
                </p>
              ) : cityTheatres.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {cityTheatres.map(({ theatre, shows, minPrice }) => (
                    <div
                      key={theatre.id}
                      className="rounded-2xl border border-[#343238] bg-[#202026] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-movie text-sm font-semibold text-[#F5F1E8]">
                            {theatre.name}
                          </h3>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#A7A5A1]">
                            <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" /> {theatre.area}
                          </p>
                        </div>
                        {minPrice !== null && (
                          <span className="text-xs font-semibold text-[#79A88A]">
                            From {formatCurrency(minPrice)}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {shows.map((show) => (
                          <Link
                            key={show.id}
                            to={`/shows/${show.id}/seats`}
                            className="rounded-xl border border-[#79A88A]/40 bg-[#79A88A]/10 px-3 py-1.5 text-xs font-semibold text-[#79A88A] transition hover:border-[#D6B46A] hover:text-[#E8D5A3]"
                          >
                            {show.time} • {show.format}
                          </Link>
                        ))}
                      </div>
                      <div className="mt-3 border-t border-[#343238] pt-2.5">
                        <Link
                          to={`/shows/${shows[0].id}/seats`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#D6B46A] hover:underline"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Find Best Seats{' '}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-[#A7A5A1]">
                    No active theatre showtimes in <strong className="text-[#F5F1E8]">{selectedCity.name}</strong>.
                  </p>
                  {availableCityObjects.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#D6B46A]">
                        Available in these cities:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {availableCityObjects.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedCityId(c.id)}
                            className="rounded-lg border border-[#343238] bg-[#202026] px-2.5 py-1 text-xs text-[#E8D5A3] hover:border-[#D6B46A]"
                          >
                            Switch to {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Similar Movies */}
        {similarMovies.length > 0 && (
          <div className="mt-14 border-t border-[#343238] pt-10">
            <h2 className="font-heading mb-6 text-2xl font-bold text-[#F5F1E8]">
              Similar Cinema You May Enjoy
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-4">
              {similarMovies.map((sm) => (
                <MovieCard key={sm.id} movie={sm} />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
