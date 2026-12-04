import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  Film,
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
    selectedCity,
    openTrailer,
    dataVersion,
    tmdbStatus,
    refreshMoviesCatalog,
  } = useApp();

  const showtimes = useMemo(
    () => cinemaService.getShowtimes({ cityId: selectedCity.id }),
    [selectedCity.id, dataVersion]
  );

  // Hero highlights: prioritize real theatrical titles in selected city + flagship upcoming
  const featuredCandidates = useMemo(() => {
    const cityPlaying = movies.filter(
      (m) => m.status === 'now_showing' && m.theatricalCities.includes(selectedCity.id)
    );
    const others = movies.filter((m) => m.trending && !cityPlaying.some((c) => c.id === m.id));
    return [...cityPlaying, ...others].slice(0, 4);
  }, [movies, selectedCity.id]);

  const [heroIdx, setHeroIdx] = useState(0);
  const featured = featuredCandidates[heroIdx % Math.max(1, featuredCandidates.length)] ?? movies[0];
  const featuredShowtimeId = showtimes[0]?.id ?? cinemaService.getShowtimes()[0]?.id ?? '';

  // 14 Curated Homepage Carousels
  const trendingIndia = useMemo(() => movies.filter((m) => m.trending), [movies]);

  const nowShowingInCity = useMemo(
    () =>
      movies.filter(
        (m) => m.status === 'now_showing' && m.theatricalCities.includes(selectedCity.id)
      ),
    [movies, selectedCity.id]
  );

  const upcomingIndian = useMemo(
    () => movies.filter((m) => m.status === 'upcoming' && m.industry === 'Indian'),
    [movies]
  );

  const hollywoodMovies = useMemo(
    () => movies.filter((m) => m.language === 'English'),
    [movies]
  );

  const nowStreamingOtt = useMemo(
    () => movies.filter((m) => m.status === 'streaming' && m.streamingIN.length > 0),
    [movies]
  );

  const tamilCinema = useMemo(
    () => movies.filter((m) => m.language === 'Tamil' || m.dubbedLanguages.includes('Tamil')),
    [movies]
  );
  const teluguCinema = useMemo(
    () => movies.filter((m) => m.language === 'Telugu' || m.dubbedLanguages.includes('Telugu')),
    [movies]
  );
  const hindiCinema = useMemo(
    () => movies.filter((m) => m.language === 'Hindi' || m.dubbedLanguages.includes('Hindi')),
    [movies]
  );
  const malayalamCinema = useMemo(
    () =>
      movies.filter((m) => m.language === 'Malayalam' || m.dubbedLanguages.includes('Malayalam')),
    [movies]
  );
  const kannadaCinema = useMemo(
    () => movies.filter((m) => m.language === 'Kannada' || m.dubbedLanguages.includes('Kannada')),
    [movies]
  );

  const topRated = useMemo(() => {
    const rated = movies.filter((m) => m.rating !== null);
    if (rated.length >= 4) {
      return [...rated].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    return [...movies].sort((a, b) => b.popularityScore - a.popularityScore);
  }, [movies]);

  const internationalCinema = useMemo(
    () =>
      movies.filter(
        (m) =>
          m.industry === 'International' &&
          ['Korean', 'Japanese', 'Spanish', 'French', 'Chinese'].includes(m.language)
      ),
    [movies]
  );

  const comingSoonAll = useMemo(
    () => movies.filter((m) => m.status === 'upcoming'),
    [movies]
  );

  const canBookFeaturedInCity =
    featured &&
    featured.status === 'now_showing' &&
    featured.theatricalCities.includes(selectedCity.id);

  return (
    <div>
      {/* Data Source & Freshness Status Strip */}
      <div className="border-b border-[#343238] bg-[#151519]/90 px-4 py-2 text-[11px] text-[#A7A5A1]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
          <div className="flex flex-wrap items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[#D6B46A]" />
            {tmdbStatus.tmdbConnected ? (
              <span>
                Connected to <strong className="text-[#79A88A]">Live TMDB API</strong> (Region:{' '}
                {tmdbStatus.region}) • Last synced{' '}
                {tmdbStatus.lastSyncedAt
                  ? new Date(tmdbStatus.lastSyncedAt).toLocaleTimeString()
                  : 'just now'}
              </span>
            ) : (
              <span>
                Showing <strong className="text-[#E8D5A3]">Verified Real Film Catalog</strong>{' '}
                (Region: IN) • Set <code className="text-[#F5F1E8]">TMDB_API_KEY</code> in{' '}
                <code className="text-[#F5F1E8]">.env</code> for live TMDB posters & ratings
              </span>
            )}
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

      {/* 1. Premium Hero Banner */}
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
                  <Sparkles className="h-3.5 w-3.5 text-[#D6B46A]" />
                  Don’t Just Book a Seat. Experience the Best View.
                </div>

                <h1 className="font-heading text-4xl font-bold tracking-tight text-[#F5F1E8] sm:text-5xl lg:text-6xl">
                  Your Movie Night.
                  <span className="mt-1 block bg-gradient-to-r from-[#D6B46A] via-[#E8D5A3] to-[#D6B46A] bg-clip-text text-transparent">
                    Your Perfect Seat.
                  </span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A7A5A1] sm:text-base">
                  Explore real Indian & Hollywood theatrical releases in{' '}
                  <span className="font-medium text-[#F5F1E8]">{selectedCity.name}</span>,
                  upcoming premieres, and verified India OTT titles — paired with our 3D Smart Seat
                  Finder.
                </p>

                {/* Featured Real Film Card */}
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
                        ? 'NOW SHOWING'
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
                    {canBookFeaturedInCity ? (
                      <Link to={`/movies/${featured.id}/theatres`}>
                        <Button size="lg">
                          <Ticket className="h-4 w-4" /> Book Tickets in {selectedCity.name}
                        </Button>
                      </Link>
                    ) : (
                      <Link to={`/movies/${featured.id}`}>
                        <Button size="lg">Explore Film & Availability</Button>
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
                          <Eye className="h-4 w-4" /> Try 3D Seat Preview
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>

                {/* Switcher */}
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

              {/* Poster Card */}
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

      {/* 2. Trending Movies in India */}
      <MovieHorizontalRow
        title="Trending Movies in India"
        subtitle="Most searched theatrical, upcoming, and streaming titles across India"
        movies={trendingIndia}
        viewAllTo="/movies"
      />

      {/* 3. Now Showing in Theatres (City-Aware) */}
      <MovieHorizontalRow
        title={`Now Showing in ${selectedCity.name} Theatres`}
        subtitle={`Verified theatrical showtime inventory currently active in ${selectedCity.name}`}
        movies={nowShowingInCity}
        viewAllTo="/movies?status=now_showing"
      />

      {/* 4. Upcoming Indian Releases */}
      <MovieHorizontalRow
        title="Upcoming Indian Releases"
        subtitle="Announced Tamil, Telugu, Hindi, Malayalam & Kannada cinema"
        movies={upcomingIndian}
        viewAllTo="/movies?status=upcoming"
      />

      {/* 5. Hollywood Movies */}
      <MovieHorizontalRow
        title="Hollywood Movies"
        subtitle="English theatrical blockbusters, upcoming global events & OTT premieres"
        movies={hollywoodMovies}
        viewAllTo="/movies?lang=English"
      />

      {/* Smart Seat Finder Spotlight */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#343238] bg-gradient-to-br from-[#151519] via-[#151519] to-[#231419] p-7 sm:p-11">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="burgundy">
                <Sparkles className="h-3.5 w-3.5 text-[#D6B46A]" /> Signature Precision
              </Badge>
              <h2 className="font-heading mt-4 text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
                Stop Guessing Your Seat. Find the Best View.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A7A5A1] sm:text-base">
                CineBook’s optical sightline engine evaluates every available seat on center
                alignment, viewing angle, screen distance, and suite comfort — then places your
                camera directly inside a 3D auditorium before reservation.
              </p>

              <div className="mt-7 grid grid-cols-3 gap-3 text-center sm:max-w-md">
                <div className="rounded-xl border border-[#343238] bg-[#0B0B0D]/70 p-3.5">
                  <p className="font-movie text-lg font-bold text-[#D6B46A]">30%</p>
                  <p className="text-[11px] text-[#A7A5A1]">Centre Axis</p>
                </div>
                <div className="rounded-xl border border-[#343238] bg-[#0B0B0D]/70 p-3.5">
                  <p className="font-movie text-lg font-bold text-[#79A88A]">25%</p>
                  <p className="text-[11px] text-[#A7A5A1]">Screen Distance</p>
                </div>
                <div className="rounded-xl border border-[#343238] bg-[#0B0B0D]/70 p-3.5">
                  <p className="font-movie text-lg font-bold text-[#E8D5A3]">3D</p>
                  <p className="text-[11px] text-[#A7A5A1]">Live Sightline</p>
                </div>
              </div>

              <div className="mt-8">
                <Link to={featuredShowtimeId ? `/shows/${featuredShowtimeId}/seats` : '/movies'}>
                  <Button size="lg">
                    <Sparkles className="h-4 w-4" /> Explore Smart Seat Finder
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#343238] bg-[#0B0B0D]/95 p-6 shadow-cinematic">
                <div className="mb-4 flex items-center justify-between text-xs text-[#A7A5A1]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#F5F1E8]">
                    <Film className="h-3.5 w-3.5 text-[#D6B46A]" /> Representative Auditorium Model
                  </span>
                  <span className="font-semibold text-[#D6B46A]">Sweet Spot: Row H</span>
                </div>
                <div className="mx-auto mb-6 w-4/5">
                  <div className="h-2 rounded-full bg-gradient-to-r from-transparent via-[#E8D5A3]/90 to-transparent shadow-[0_6px_24px_rgba(214,180,106,0.35)]" />
                  <p className="mt-2 text-center text-[10px] uppercase tracking-[0.32em] text-[#A7A5A1]">
                    IMAX Laser Screen
                  </p>
                </div>
                <div className="space-y-1.5">
                  {['C', 'D', 'E', 'F', 'G', 'H', 'I'].map((row) => {
                    const isBurgundyRow = row === 'H' || row === 'I';
                    return (
                      <div key={row} className="flex items-center justify-center gap-1.5">
                        <span className="w-4 text-[10px] font-semibold text-[#A7A5A1]">{row}</span>
                        {Array.from({ length: 12 }, (_, idx) => {
                          const col = idx + 1;
                          const isBest = (row === 'H' || row === 'G') && col >= 5 && col <= 8;
                          const isTaken =
                            (row === 'F' && col >= 4 && col <= 7) ||
                            (row === 'E' && (col === 3 || col === 9));
                          return (
                            <div
                              key={col}
                              className={`h-3.5 w-4 rounded-t-md ${
                                col === 4 || col === 9 ? 'mr-2' : ''
                              } ${
                                isBest
                                  ? 'bg-[#D6B46A]'
                                  : isTaken
                                  ? 'bg-[#29292F]'
                                  : isBurgundyRow
                                  ? 'bg-[#701C35]/75'
                                  : 'bg-[#79A88A]/45'
                              }`}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Now Streaming on OTT */}
      <MovieHorizontalRow
        title="Now Streaming on OTT (India)"
        subtitle="Verified availability across Netflix, Prime Video, JioHotstar, ZEE5, Sony LIV, Aha, Sun NXT & Apple TV+"
        movies={nowStreamingOtt}
        viewAllTo="/movies?status=streaming"
      />

      {/* 7-11 Regional Indian Industries */}
      <MovieHorizontalRow
        title="Tamil Cinema"
        subtitle="Kollywood theatrical releases, upcoming projects & Sun NXT / Prime hits"
        movies={tamilCinema}
        viewAllTo="/movies?lang=Tamil"
      />

      <MovieHorizontalRow
        title="Telugu Cinema"
        subtitle="Tollywood releases, Aha originals & pan-India spectacles"
        movies={teluguCinema}
        viewAllTo="/movies?lang=Telugu"
      />

      <MovieHorizontalRow
        title="Hindi Cinema"
        subtitle="Bollywood theatrical features, classics & streaming exclusives"
        movies={hindiCinema}
        viewAllTo="/movies?lang=Hindi"
      />

      <MovieHorizontalRow
        title="Malayalam Cinema"
        subtitle="Mollywood storytelling across theatres, JioHotstar & manoramaMAX"
        movies={malayalamCinema}
        viewAllTo="/movies?lang=Malayalam"
      />

      <MovieHorizontalRow
        title="Kannada Cinema"
        subtitle="Sandalwood epics and upcoming pan-Indian ventures"
        movies={kannadaCinema}
        viewAllTo="/movies?lang=Kannada"
      />

      {/* 12. Top Rated Movies */}
      <MovieHorizontalRow
        title="Top Rated & Acclaimed Movies"
        subtitle="Ranked by verified TMDB/audience acclaim across Indian & global cinema"
        movies={topRated}
        viewAllTo="/movies"
      />

      {/* 13. International Cinema */}
      <MovieHorizontalRow
        title="International Cinema"
        subtitle="Critically acclaimed Korean, Japanese, Spanish & French cinema streaming in India"
        movies={internationalCinema}
        viewAllTo="/movies?lang=Korean"
      />

      {/* 14. Coming Soon */}
      <MovieHorizontalRow
        title="Coming Soon"
        subtitle="Official 2026–2027 theatrical calendar & TBA announcements — tap Notify Me for reminders"
        movies={comingSoonAll}
        viewAllTo="/movies?status=upcoming"
      />
    </div>
  );
};
