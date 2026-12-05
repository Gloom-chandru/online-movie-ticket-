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
import { MoviePosterImage } from '@/components/movie/MovieArtwork';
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
      posterUrl: baseMovie.posterUrl || enriched.posterUrl || null,
      backdropUrl: baseMovie.backdropUrl || enriched.backdropUrl || null,
      cast: enriched.cast && enriched.cast.length > 0 ? enriched.cast : baseMovie.cast,
      streamingUZ:
        baseMovie.streamingUZ && baseMovie.streamingUZ.length > 0
          ? baseMovie.streamingUZ
          : enriched.streamingUZ || [],
      productionCompanies:
        enriched.productionCompanies && enriched.productionCompanies.length > 0
          ? enriched.productionCompanies
          : baseMovie.productionCompanies,
    };
  }, [baseMovie, enriched]);

  const bukharaTheatres = useMemo(() => {
    if (!movie || movie.status !== 'now_showing') return [];
    if (!movie.theatricalCities.includes('bukhara')) return [];

    const theatres = cinemaService.getTheatres();
    const today = new Date().toISOString().slice(0, 10);
    const shows = cinemaService.getShowtimes({
      movieId: movie.id,
      date: today,
    });

    return theatres
      .map((theatre) => {
        const theatreShows = shows.filter((s) => s.theatreId === theatre.id);
        const minPrice =
          theatreShows.length > 0
            ? Math.min(...theatreShows.map((s) => s.prices.standard))
            : null;
        return { theatre, shows: theatreShows.slice(0, 4), minPrice };
      })
      .filter((entry) => entry.shows.length > 0);
  }, [movie, dataVersion]);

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
          description="The film you requested could not be found."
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

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero-tint relative overflow-hidden border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4 lg:col-span-3">
              <div className="aspect-[2/3] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-cinematic">
                <MoviePosterImage movie={movie} />
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    movie.status === 'now_showing'
                      ? 'primary'
                      : movie.status === 'upcoming'
                      ? 'burgundy'
                      : 'default'
                  }
                  className="px-3.5 py-1 uppercase font-bold"
                >
                  {movie.status === 'now_showing'
                    ? 'NOW SHOWING IN BUKHARA'
                    : movie.status === 'upcoming'
                    ? 'UPCOMING'
                    : 'STREAMING'}
                </Badge>
                {movie.rating !== null ? (
                  <Badge variant="default">
                    <Star className="h-3.5 w-3.5 fill-[var(--primary)] text-[var(--primary)]" />{' '}
                    {movie.rating.toFixed(1)}/10 ({movie.ratingSource ?? 'TMDB'}
                    {movie.votesCount ? ` • ${movie.votesCount}` : ''})
                  </Badge>
                ) : (
                  <Badge variant="outline">Rating via Live TMDB API</Badge>
                )}
                {movie.certificate && <Badge variant="outline">{movie.certificate}</Badge>}
              </div>

              <h1 className="font-movie mt-4 text-3xl font-bold text-[var(--text-heading)] sm:text-5xl">
                {movie.title}
              </h1>
              {movie.originalTitle !== movie.title && (
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Original Title: {movie.originalTitle}
                </p>
              )}
              {movie.tagline && (
                <p className="font-heading mt-2 text-base font-medium italic text-[var(--text-body)]">
                  {movie.tagline}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[var(--text-body)]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[var(--text-muted)]" />
                  {movie.durationMinutes ? formatDuration(movie.durationMinutes) : 'Runtime TBA'}
                </span>
                <span className="text-[var(--border)]">•</span>
                <span>{movie.genres.join(', ')}</span>
                <span className="text-[var(--border)]">•</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[var(--text-muted)]" />
                  {movie.releaseDateConfirmed && movie.releaseDate
                    ? movie.releaseDate
                    : 'Release Date TBA'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-sm text-[var(--text-muted)]">
                <span>
                  Original Language:{' '}
                  <strong className="font-semibold text-[var(--text-heading)]">
                    {movie.language}
                  </strong>
                </span>
                {movie.dubbedLanguages.length > 0 && (
                  <span>
                    Dubbed Languages:{' '}
                    <strong className="font-semibold text-[var(--text-heading)]">
                      {movie.dubbedLanguages.join(', ')}
                    </strong>
                  </span>
                )}
              </div>

              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[var(--text-body)]">
                {movie.synopsis}
              </p>

              <div className="mt-4 flex flex-wrap gap-6 text-[13px] text-[var(--text-muted)] sm:text-sm">
                <span>
                  Director:{' '}
                  <strong className="font-semibold text-[var(--text-heading)]">
                    {movie.director ?? 'Information unavailable'}
                  </strong>
                </span>
                {movie.productionCompanies.length > 0 && (
                  <span>
                    Production:{' '}
                    <strong className="font-semibold text-[var(--text-heading)]">
                      {movie.productionCompanies.join(', ')}
                    </strong>
                  </span>
                )}
                <span>Last Updated: {movie.lastUpdatedAt}</span>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                {movie.status === 'now_showing' && bukharaTheatres.length > 0 && (
                  <Link to={`/movies/${movie.id}/theatres`}>
                    <Button size="lg">
                      <Ticket className="h-4 w-4" /> Book Tickets in Bukhara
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
                  <Play className="h-4 w-4 text-[var(--primary)]" /> Watch Trailer
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cast + Bukhara Theatrical & Streaming Availability */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[var(--text-heading)]">Cast & Crew</h2>
              {movie.cast.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--text-muted)]">
                  Official cast roster unavailable or pending studio announcement.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {movie.cast.map((member) => (
                    <div
                      key={`${member.name}-${member.role}`}
                      className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
                    >
                      {member.profileUrl ? (
                        <img
                          src={member.profileUrl}
                          alt={member.name}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[#F8FAFC] font-movie text-sm font-bold text-[var(--text-heading)]">
                          {getInitials(member.name)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-heading)]">{member.name}</p>
                        <p className="text-[13px] text-[var(--text-muted)]">{member.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {/* Streaming */}
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center gap-2">
                <Tv className="h-5 w-5 text-[var(--text-heading)]" />
                <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                  Streaming Availability
                </h2>
              </div>
              {movie.streamingUZ.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {movie.streamingUZ.map((st, idx) => (
                    <div
                      key={`${st.provider}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                    >
                      <div>
                        <p className="font-movie text-sm font-bold text-[var(--text-heading)]">
                          {st.provider}
                        </p>
                        <p className="mt-0.5 text-[13px] capitalize text-[var(--text-muted)]">
                          {st.availabilityType.replace(/_/g, ' ')} • Region: {st.region}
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
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Digital streaming availability for Uzbekistan has not been verified yet.
                </p>
              )}
            </div>

            {/* Bukhara Theatrical Availability */}
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[var(--text-heading)]" />
                  <h2 className="font-heading text-xl font-bold text-[var(--text-heading)]">
                    Bukhara Theatres
                  </h2>
                </div>
                {bukharaTheatres.length > 0 && (
                  <Link
                    to={`/movies/${movie.id}/theatres`}
                    className="text-sm font-semibold text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
                  >
                    All Dates →
                  </Link>
                )}
              </div>

              {movie.status === 'upcoming' ? (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Upcoming release (
                  {movie.releaseDateConfirmed && movie.releaseDate
                    ? movie.releaseDate
                    : 'Release Date TBA'}
                  ). Ticket sales at Ark Cinema & Kino Theatre open near premiere.
                </p>
              ) : bukharaTheatres.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {bukharaTheatres.map(({ theatre, shows, minPrice }) => (
                    <div
                      key={theatre.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-movie text-sm font-bold text-[var(--text-heading)]">
                            {theatre.name}
                          </h3>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-[var(--text-muted)]">
                            <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" />{' '}
                            {theatre.projectionQuality} • {theatre.audioSystem}
                          </p>
                        </div>
                        {minPrice !== null && (
                          <span className="text-sm font-bold text-[var(--text-heading)]">
                            From {formatCurrency(minPrice)}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {shows.map((show) => {
                          const isSoldOut = show.status === 'sold_out';
                          return isSoldOut ? (
                            <span
                              key={show.id}
                              aria-disabled="true"
                              className="cursor-not-allowed rounded-xl border border-[var(--border)] bg-[#F1F5F9] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--disabled)] line-through"
                            >
                              {show.time}
                            </span>
                          ) : (
                            <Link
                              key={show.id}
                              to={`/shows/${show.id}/seats`}
                              className="rounded-xl border-[1.5px] border-[var(--primary)] bg-[var(--surface)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--primary)] transition hover:bg-[var(--primary-soft)] active:bg-[var(--primary)] active:text-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                            >
                              {show.time}
                            </Link>
                          );
                        })}
                      </div>
                      <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                        <Link
                          to={`/shows/${shows[0].id}/seats`}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Select Seats{' '}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  No active theatrical showtimes scheduled in Bukhara right now.
                </p>
              )}
            </div>
          </div>
        </div>

        {similarMovies.length > 0 && (
          <div className="mt-14 border-t border-[var(--border)] pt-10">
            <h2 className="font-heading mb-6 text-2xl font-bold text-[var(--text-heading)]">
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
