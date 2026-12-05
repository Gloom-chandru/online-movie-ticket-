import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Crown,
  Database,
  Eye,
  Film,
  MapPin,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { MoviePosterImage } from '@/components/movie/MovieArtwork';
import { MovieCard } from '@/components/movie/MovieCard';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { Movie } from '@/types';

interface MovieRowProps {
  title: string;
  subtitle?: string;
  movies: Movie[];
  viewAllTo?: string;
}

const MovieHorizontalRow: React.FC<MovieRowProps> = ({
  title,
  subtitle,
  movies,
  viewAllTo = '/movies',
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const offset = dir === 'left' ? -520 : 520;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  if (movies.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-[var(--text-heading)] sm:text-[26px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            to={viewAllTo}
            className="text-sm font-semibold text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
          >
            View All →
          </Link>
        </div>
      </div>

      <div ref={scrollRef} className="no-scrollbar flex gap-5 overflow-x-auto pb-2">
        {movies.map((m) => (
          <MovieCard key={m.id} movie={m} compact />
        ))}
      </div>
    </section>
  );
};

export const HomePage: React.FC = () => {
  const {
    movies,
    openTrailer,
    dataVersion,
    tmdbStatus,
    refreshMoviesCatalog,
  } = useApp();

  const theatres = useMemo(() => cinemaService.getTheatres(), [dataVersion]);
  const showtimes = useMemo(() => cinemaService.getShowtimes(), [dataVersion]);

  const featuredCandidates = useMemo(() => {
    const bukharaPlaying = movies.filter(
      (m) => m.status === 'now_showing' && (m.theatricalCities ?? []).includes('bukhara')
    );
    const others = movies.filter((m) => m.trending && !bukharaPlaying.some((c) => c.id === m.id));
    return [...bukharaPlaying, ...others].slice(0, 4);
  }, [movies]);

  const [heroIdx, setHeroIdx] = useState(0);
  const featured =
    featuredCandidates[heroIdx % Math.max(1, featuredCandidates.length)] ?? movies[0];
  const featuredShowtimeId = showtimes[0]?.id ?? '';

  const trendingMovies = useMemo(() => movies.filter((m) => m.trending), [movies]);
  const nowShowingBukhara = useMemo(
    () => movies.filter((m) => m.status === 'now_showing' && (m.theatricalCities ?? []).includes('bukhara')),
    [movies]
  );
  const uzbekCinema = useMemo(
    () => movies.filter((m) => m.language === 'Uzbek' || m.industry === 'Uzbek'),
    [movies]
  );
  const englishMovies = useMemo(() => movies.filter((m) => m.language === 'English'), [movies]);
  const indianCinema = useMemo(() => movies.filter((m) => m.industry === 'Indian'), [movies]);
  const upcomingReleases = useMemo(() => movies.filter((m) => m.status === 'upcoming'), [movies]);
  const internationalCinema = useMemo(
    () =>
      movies.filter(
        (m) =>
          m.industry === 'International' &&
          ['Korean', 'Japanese', 'Spanish', 'French', 'Chinese'].includes(m.language)
      ),
    [movies]
  );

  const canBookFeatured =
    featured &&
    featured.status === 'now_showing' &&
    (featured.theatricalCities ?? []).includes('bukhara');

  return (
    <div>
      {/* Data & Location Status Strip */}
      <div className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[13px] text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
          <div className="flex flex-wrap items-center gap-2">
            <Database className="h-4 w-4 text-[var(--text-muted)]" />
            <span>
              <strong className="text-[var(--text-heading)]">Bukhara, Uzbekistan</strong> (UZS) •{' '}
              {tmdbStatus.tmdbConnected ? (
                <span className="font-medium text-[var(--text-body)]">
                  Live TMDB API (Region: {tmdbStatus.region})
                </span>
              ) : (
                <span>Verified Reference Catalog (Region: UZ)</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshMoviesCatalog(true)}
            disabled={tmdbStatus.loading}
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary)] hover:underline disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${tmdbStatus.loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {/* Hero Section */}
      {featured && (
        <section className="hero-tint relative overflow-hidden border-b border-[var(--border)]">
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-[13px] font-semibold tracking-wide text-[var(--text-heading)] shadow-sm">
                  <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
                  Bukhara, Uzbekistan • Ark Cinema & Kino Theatre
                </div>

                <h1 className="font-heading text-4xl font-bold tracking-tight text-[var(--text-heading)] sm:text-5xl lg:text-6xl">
                  Your Movie Night.
                  <span className="mt-1 block text-[var(--primary)]">Your Perfect Seat.</span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
                  Book cinema tickets across{' '}
                  <strong className="font-semibold text-[var(--text-heading)]">Ark Cinema</strong>{' '}
                  and{' '}
                  <strong className="font-semibold text-[var(--text-heading)]">Kino Theatre</strong>{' '}
                  in Bukhara — with real-time seat availability in UZS and interactive 3D auditorium
                  previews.
                </p>

                <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge
                      variant={
                        featured.status === 'now_showing'
                          ? 'primary'
                          : featured.status === 'upcoming'
                          ? 'burgundy'
                          : 'default'
                      }
                      className="px-3.5 py-1 uppercase font-bold"
                    >
                      {featured.status === 'now_showing'
                        ? 'NOW SHOWING IN BUKHARA'
                        : featured.status === 'upcoming'
                        ? 'UPCOMING'
                        : 'STREAMING'}
                    </Badge>
                    {featured.rating !== null && (
                      <Badge variant="default">
                        <Star className="h-3.5 w-3.5 fill-[var(--primary)] text-[var(--primary)]" />{' '}
                        {featured.rating.toFixed(1)} {featured.ratingSource ?? 'TMDB'}
                      </Badge>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-muted)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />{' '}
                      {featured.releaseDateConfirmed && featured.releaseDate
                        ? featured.releaseDate
                        : 'Release Date TBA'}
                    </span>
                    <span className="text-[13px] text-[var(--border)]">•</span>
                    <span className="text-[13px] font-semibold text-[var(--text-heading)]">
                      {featured.language} • {featured.genres.join(' / ')}
                    </span>
                  </div>

                  <h2 className="font-movie mt-3.5 text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--text-body)]">
                    {featured.synopsis}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {canBookFeatured ? (
                      <Link to={`/movies/${featured.id}/theatres`}>
                        <Button size="lg">
                          <Ticket className="h-4 w-4" /> Book Tickets in Bukhara
                        </Button>
                      </Link>
                    ) : (
                      <Link to={`/movies/${featured.id}`}>
                        <Button size="lg">View Film Details</Button>
                      </Link>
                    )}
                    <Button variant="outline" size="lg" onClick={() => openTrailer(featured)}>
                      <Play className="h-4 w-4 text-[var(--primary)]" /> Watch Trailer
                    </Button>
                    {featuredShowtimeId && (
                      <Link to={`/shows/${featuredShowtimeId}/seats`}>
                        <Button variant="ghost" size="lg" className="text-[var(--primary)] hover:underline">
                          <Eye className="h-4 w-4" /> 3D Seat Preview
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2">
                  {featuredCandidates.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
                        idx === heroIdx % featuredCandidates.length
                          ? 'w-9 bg-[var(--primary)]'
                          : 'w-2.5 bg-[var(--disabled)]/50 hover:bg-[var(--text-muted)]'
                      }`}
                      aria-label={`Feature ${item.title}`}
                    />
                  ))}
                </div>
              </div>

              <div className="hidden justify-end lg:col-span-5 lg:flex">
                <Link
                  to={`/movies/${featured.id}`}
                  className="group relative aspect-[2/3] w-76 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-cinematic transition duration-500 hover:scale-[1.02] hover:border-[var(--primary)]"
                >
                  <MoviePosterImage movie={featured} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Bukhara Two-Theatre Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--text-heading)] sm:text-3xl">
              Bukhara Cinema Network
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Two premier venues in Bukhara, Uzbekistan with tailored auditorium seating layouts
            </p>
          </div>
          <Link
            to="/cinemas"
            className="text-sm font-semibold text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
          >
            Explore Halls & Showtimes →
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {theatres.map((theatre) => {
            const firstShow = showtimes.find((s) => s.theatreId === theatre.id);
            return (
              <div
                key={theatre.id}
                className="relative flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-cinematic transition hover:border-[var(--primary)]/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">
                      {theatre.isPremiumTier ? (
                        <>
                          <Crown className="h-3.5 w-3.5 text-[var(--primary)]" /> {theatre.category}
                        </>
                      ) : (
                        <>
                          <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />{' '}
                          {theatre.category}
                        </>
                      )}
                    </Badge>
                    <Badge variant="outline">{theatre.status}</Badge>
                  </div>

                  <h3 className="font-heading mt-3 text-2xl font-bold uppercase tracking-wide text-[var(--text-heading)]">
                    {theatre.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--text-muted)]">
                    <MapPin className="h-4 w-4 text-[var(--text-muted)]" />
                    Bukhara, Uzbekistan • {theatre.address}
                  </p>

                  {/* Projection & Audio Specification Badges */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-heading)]">
                      {theatre.projectionQuality} Projection
                    </span>
                    <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-heading)]">
                      {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
                    </span>
                    <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] text-[var(--text-muted)]">
                      {theatre.screens.length} Screens
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                  <span className="text-[13px] text-[var(--text-muted)]">
                    {theatre.screens.map((s) => `${s.rows.length}×${s.seatsPerRow}`).join(' • ')}{' '}
                    seats
                  </span>
                  {firstShow && (
                    <Link to={`/shows/${firstShow.id}/seats`}>
                      <Button size="sm" variant={theatre.isPremiumTier ? 'primary' : 'secondary'}>
                        <Sparkles className="h-3.5 w-3.5" /> Inspect Seat Map
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Movie Carousels */}
      <MovieHorizontalRow
        title="Now Showing in Bukhara"
        subtitle="Currently screening across Ark Cinema and Kino Theatre"
        movies={nowShowingBukhara}
        viewAllTo="/movies?status=now_showing"
      />

      <MovieHorizontalRow
        title="Trending in Uzbekistan"
        subtitle="Most anticipated English, Uzbek, and Indian theatrical & digital titles"
        movies={trendingMovies}
        viewAllTo="/movies"
      />

      <MovieHorizontalRow
        title="Uzbek Cinema"
        subtitle="Acclaimed Uzbek-language cinema and cultural classics"
        movies={uzbekCinema}
        viewAllTo="/movies?lang=Uzbek"
      />

      <MovieHorizontalRow
        title="English & Hollywood"
        subtitle="Major international theatrical releases and upcoming global spectacles"
        movies={englishMovies}
        viewAllTo="/movies?lang=English"
      />

      <MovieHorizontalRow
        title="Indian Cinema (Hindi • Tamil • Telugu • Malayalam)"
        subtitle="Cross-industry Indian blockbusters screening in Bukhara & upcoming"
        movies={indianCinema}
        viewAllTo="/movies?lang=Hindi"
      />

      <MovieHorizontalRow
        title="Upcoming Releases"
        subtitle="Announced theatrical calendar — tap Notify Me to save reminders"
        movies={upcomingReleases}
        viewAllTo="/movies?status=upcoming"
      />

      <MovieHorizontalRow
        title="International & World Cinema"
        subtitle="Korean, Japanese, and global critically acclaimed films"
        movies={internationalCinema}
        viewAllTo="/movies?lang=Korean"
      />

      {/* Smart Seat Finder Spotlight */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="hero-tint rounded-3xl border border-[var(--border)] p-7 shadow-cinematic sm:p-11">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="primary" className="uppercase font-bold">
                <Sparkles className="h-3.5 w-3.5" /> Smart Seat Finder
              </Badge>
              <h2 className="font-heading mt-4 text-3xl font-bold text-[var(--text-heading)] sm:text-4xl">
                Stop Guessing Your Seat. Preview Every Row in 3D.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-body)]">
                Compare Ark Cinema’s classic 2K hall against Kino Theatre’s grand 4K Dolby 7.1
                auditorium with accessible availability, aisle spacing, and interactive 3D sightlines.
              </p>
              <div className="mt-7">
                <Link to={featuredShowtimeId ? `/shows/${featuredShowtimeId}/seats` : '/cinemas'}>
                  <Button size="lg">
                    <Film className="h-4 w-4" /> Launch Smart Seat Finder
                  </Button>
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
                <div className="mx-auto mb-5 w-4/5 text-center">
                  <div className="h-2 rounded-full bg-gradient-to-r from-transparent via-[var(--primary)] to-transparent" />
                  <span className="mt-2 block text-[13px] font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
                    4K Screen • Kino Theatre
                  </span>
                </div>
                <div className="space-y-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                    <div key={r} className="flex items-center justify-center gap-1 sm:gap-1.5">
                      <span className="w-6 shrink-0 text-[13px] font-medium text-[var(--text-muted)]">R{r}</span>
                      {Array.from({ length: 12 }, (_, idx) => {
                        const c = idx + 1;
                        const isSelected = r === 5 && (c === 6 || c === 7);
                        const isPremium = r >= 6;
                        const isOccupied = r === 4 && c >= 5 && c <= 8;
                        return (
                          <div
                            key={c}
                            className={`h-3 w-3 shrink-0 rounded-t-md border sm:h-4 sm:w-4 ${
                              c === 3 || c === 9 ? 'mr-1.5 sm:mr-2.5' : ''
                            } ${
                              isSelected
                                ? 'border-[var(--primary)] bg-[var(--primary)]'
                                : isOccupied
                                ? 'border-[var(--disabled)] bg-[var(--disabled)]'
                                : isPremium
                                ? 'border-2 border-[var(--text-heading)] bg-[var(--surface)]'
                                : 'border-[var(--disabled)] bg-[var(--surface)]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-4 text-[13px] text-[var(--text-body)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border border-[var(--disabled)] bg-[var(--surface)]" /> Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-[var(--primary)]" /> Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border-2 border-[var(--text-heading)] bg-[var(--surface)]" /> Premium
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-[var(--disabled)]" /> Booked
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
