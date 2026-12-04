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
import { MovieBackdropBanner, MoviePosterImage } from '@/components/movie/MovieArtwork';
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
          <h2 className="font-heading text-2xl font-bold text-[#F5F1E8] sm:text-[26px]">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-xs text-[#A7A5A1] sm:text-sm">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#343238] bg-[#151519] text-[#A7A5A1] transition hover:border-[#D6B46A]/60 hover:text-[#D6B46A]"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#343238] bg-[#151519] text-[#A7A5A1] transition hover:border-[#D6B46A]/60 hover:text-[#D6B46A]"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            to={viewAllTo}
            className="text-xs font-semibold uppercase tracking-wider text-[#D6B46A] transition hover:text-[#E8D5A3]"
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
      <div className="border-b border-[#343238] bg-[#151519]/90 px-4 py-2 text-[11px] text-[#A7A5A1]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
          <div className="flex flex-wrap items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[#D6B46A]" />
            <span>
              <strong className="text-[#E8D5A3]">Bukhara, Uzbekistan</strong> (UZS) •{' '}
              {tmdbStatus.tmdbConnected ? (
                <span className="text-[#79A88A]">Live TMDB API (Region: {tmdbStatus.region})</span>
              ) : (
                <span>Verified Reference Catalog (Region: UZ)</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshMoviesCatalog(true)}
            disabled={tmdbStatus.loading}
            className="inline-flex items-center gap-1 font-medium text-[#D6B46A] hover:text-[#E8D5A3] disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${tmdbStatus.loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {/* Hero Section */}
      {featured && (
        <section className="relative overflow-hidden border-b border-[#343238]">
          <div className="absolute inset-0">
            <MovieBackdropBanner movie={featured} className="opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D] via-[#0B0B0D]/88 to-[#0B0B0D]/45" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-transparent to-[#0B0B0D]/45" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D6B46A]/40 bg-[#151519]/90 px-4 py-1.5 text-xs font-medium tracking-wide text-[#E8D5A3]">
                  <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
                  Bukhara, Uzbekistan • Ark Cinema & Kino Theatre
                </div>

                <h1 className="font-heading text-4xl font-bold tracking-tight text-[#F5F1E8] sm:text-5xl lg:text-6xl">
                  Your Movie Night.
                  <span className="mt-1 block bg-gradient-to-r from-[#D6B46A] via-[#E8D5A3] to-[#D6B46A] bg-clip-text text-transparent">
                    Your Perfect Seat.
                  </span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A7A5A1] sm:text-base">
                  Book cinema tickets across <strong className="text-[#F5F1E8]">Ark Cinema</strong>{' '}
                  and <strong className="text-[#E8D5A3]">Kino Theatre</strong> in Bukhara — with
                  real-time seat availability in UZS and interactive 3D auditorium previews.
                </p>

                <div className="mt-8 rounded-2xl border border-[#343238] bg-[#151519]/90 p-6 shadow-cinematic backdrop-blur-md">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge
                      variant={
                        featured.status === 'now_showing'
                          ? 'gold'
                          : featured.status === 'upcoming'
                          ? 'burgundy'
                          : 'success'
                      }
                    >
                      {featured.status === 'now_showing'
                        ? 'NOW SHOWING IN BUKHARA'
                        : featured.status === 'upcoming'
                        ? 'UPCOMING'
                        : 'STREAMING'}
                    </Badge>
                    {featured.rating !== null && (
                      <Badge variant="gold">
                        <Star className="h-3 w-3 fill-[#D6B46A]" /> {featured.rating.toFixed(1)}{' '}
                        {featured.ratingSource ?? 'TMDB'}
                      </Badge>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-[#A7A5A1]">
                      <Calendar className="h-3.5 w-3.5 text-[#D6B46A]" />{' '}
                      {featured.releaseDateConfirmed && featured.releaseDate
                        ? featured.releaseDate
                        : 'Release Date TBA'}
                    </span>
                    <span className="text-xs text-[#343238]">•</span>
                    <span className="text-xs text-[#E8D5A3]">
                      {featured.language} • {featured.genres.join(' / ')}
                    </span>
                  </div>

                  <h2 className="font-movie mt-3.5 text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#A7A5A1] sm:text-sm">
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
                      <Play className="h-4 w-4 text-[#D6B46A]" /> Watch Trailer
                    </Button>
                    {featuredShowtimeId && (
                      <Link to={`/shows/${featuredShowtimeId}/seats`}>
                        <Button
                          variant="ghost"
                          size="lg"
                          className="text-[#E8D5A3] hover:text-[#D6B46A]"
                        >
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
                      className={`h-1.5 rounded-full transition-all ${
                        idx === heroIdx % featuredCandidates.length
                          ? 'w-9 bg-[#D6B46A]'
                          : 'w-2.5 bg-[#343238] hover:bg-[#A7A5A1]'
                      }`}
                      aria-label={`Feature ${item.title}`}
                    />
                  ))}
                </div>
              </div>

              <div className="hidden justify-end lg:col-span-5 lg:flex">
                <Link
                  to={`/movies/${featured.id}`}
                  className="group relative aspect-[2/3] w-76 overflow-hidden rounded-2xl border border-[#D6B46A]/35 bg-[#202026] shadow-cinematic transition duration-500 hover:scale-[1.02] hover:border-[#D6B46A]/70"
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
            <h2 className="font-heading text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
              Bukhara Cinema Network
            </h2>
            <p className="mt-1 text-xs text-[#A7A5A1] sm:text-sm">
              Two premier venues in Bukhara, Uzbekistan with tailored auditorium seating layouts
            </p>
          </div>
          <Link to="/cinemas" className="text-xs font-semibold uppercase tracking-wider text-[#D6B46A] hover:underline">
            Explore Halls & Showtimes →
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {theatres.map((theatre) => {
            const firstShow = showtimes.find((s) => s.theatreId === theatre.id);
            return (
              <div
                key={theatre.id}
                className={`relative flex flex-col justify-between rounded-2xl border p-6 transition ${
                  theatre.isPremiumTier
                    ? 'border-[#D6B46A]/65 bg-gradient-to-br from-[#202026] via-[#1B191E] to-[#261E16] shadow-goldGlow'
                    : 'border-[#343238] bg-[#202026] hover:border-[#D6B46A]/45'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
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

                  <h3 className="font-heading mt-3 text-2xl font-bold uppercase tracking-wide text-[#F5F1E8]">
                    {theatre.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A7A5A1]">
                    <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
                    Bukhara, Uzbekistan • {theatre.address}
                  </p>

                  {/* Projection & Audio Specification Badges */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-lg border border-[#D6B46A]/45 bg-[#151519] px-3 py-1 text-xs font-semibold text-[#E8D5A3]">
                      {theatre.projectionQuality} Projection
                    </span>
                    <span className="rounded-lg border border-[#79A88A]/45 bg-[#151519] px-3 py-1 text-xs font-semibold text-[#79A88A]">
                      {theatre.audioSystem.replace('Dolby ', '')} Surround Sound
                    </span>
                    <span className="rounded-lg border border-[#343238] bg-[#151519] px-3 py-1 text-xs text-[#A7A5A1]">
                      {theatre.screens.length} Screens
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#343238] pt-4">
                  <span className="text-xs text-[#A7A5A1]">
                    {theatre.screens.map((s) => `${s.rows.length}×${s.seatsPerRow}`).join(' • ')} seats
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
        <div className="rounded-3xl border border-[#343238] bg-gradient-to-br from-[#151519] via-[#151519] to-[#1D2421] p-7 sm:p-11">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="gold">
                <Sparkles className="h-3.5 w-3.5" /> Smart Seat Finder
              </Badge>
              <h2 className="font-heading mt-4 text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
                Stop Guessing Your Seat. Preview Every Row in 3D.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A7A5A1]">
                Compare Ark Cinema’s classic 2K hall against Kino Theatre’s grand 4K Dolby 7.1
                auditorium with color-coded availability, aisle spacing, and interactive 3D sightlines.
              </p>
              <div className="mt-7">
                <Link to={featuredShowtimeId ? `/shows/${featuredShowtimeId}/seats` : '/cinemas'}>
                  <Button size="lg">
                    <Film className="h-4 w-4" /> Launch Smart Seat Finder
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#343238] bg-[#0B0B0D] p-5">
                <div className="mx-auto mb-5 w-4/5 text-center">
                  <div className="h-2 rounded-full bg-gradient-to-r from-transparent via-[#E8D5A3]/90 to-transparent" />
                  <span className="mt-1.5 block text-[10px] uppercase tracking-[0.3em] text-[#A7A5A1]">
                    4K Screen • Kino Theatre
                  </span>
                </div>
                <div className="space-y-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                    <div key={r} className="flex items-center justify-center gap-1.5">
                      <span className="w-5 text-[10px] text-[#A7A5A1]">R{r}</span>
                      {Array.from({ length: 12 }, (_, idx) => {
                        const c = idx + 1;
                        const isSelected = r === 5 && (c === 6 || c === 7);
                        const isPremium = r >= 6;
                        const isOccupied = r === 4 && c >= 5 && c <= 8;
                        return (
                          <div
                            key={c}
                            className={`h-3.5 w-4 rounded-t-md ${
                              c === 3 || c === 9 ? 'mr-2.5' : ''
                            } ${
                              isSelected
                                ? 'bg-[#10B981]'
                                : isOccupied
                                ? 'bg-[#3A3A42]'
                                : isPremium
                                ? 'bg-[#D6B46A]'
                                : 'bg-[#1B4D3E]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-3 text-[10px] text-[#A7A5A1]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#1B4D3E]" /> Available
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" /> Selected
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#D6B46A]" /> Premium
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#3A3A42]" /> Occupied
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
