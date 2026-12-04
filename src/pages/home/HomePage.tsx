import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Film,
  Play,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { MovieCard } from '@/components/movie/MovieCard';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { Movie } from '@/types';
import { formatDuration } from '@/utils/format';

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
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-[#A1A1AA] sm:text-sm">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#18181F] text-[#A1A1AA] hover:text-white"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#18181F] text-[#A1A1AA] hover:text-white"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            to={viewAllTo}
            className="text-xs font-semibold text-[#E11D48] hover:text-[#FB7185]"
          >
            View All →
          </Link>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2"
      >
        {movies.map((m) => (
          <MovieCard key={m.id} movie={m} compact />
        ))}
      </div>
    </section>
  );
};

export const HomePage: React.FC = () => {
  const { selectedCity, openTrailer, dataVersion } = useApp();
  const movies = useMemo(() => cinemaService.getMovies(), [dataVersion]);
  const showtimes = useMemo(
    () => cinemaService.getShowtimes({ cityId: selectedCity.id }),
    [selectedCity.id, dataVersion]
  );

  const featuredCandidates = useMemo(
    () => movies.filter((m) => m.status === 'now_showing').slice(0, 4),
    [movies]
  );
  const [heroIdx, setHeroIdx] = useState(0);
  const featured = featuredCandidates[heroIdx] ?? movies[0];

  const trending = useMemo(() => movies.filter((m) => m.trending), [movies]);
  const nowShowing = useMemo(() => movies.filter((m) => m.status === 'now_showing'), [movies]);
  const comingSoon = useMemo(() => movies.filter((m) => m.status === 'coming_soon'), [movies]);
  const topRated = useMemo(
    () => [...movies].sort((a, b) => b.rating - a.rating),
    [movies]
  );
  const recommended = useMemo(() => movies.filter((m) => m.recommended), [movies]);
  const popularInCity = useMemo(() => {
    const cityMovieIds = new Set(showtimes.map((s) => s.movieId));
    const list = nowShowing.filter((m) => cityMovieIds.has(m.id));
    return list.length > 0 ? list : nowShowing;
  }, [nowShowing, showtimes]);

  const featuredShowtimeId = showtimes[0]?.id ?? cinemaService.getShowtimes()[0]?.id ?? '';

  return (
    <div>
      {/* Hero Section */}
      {featured && (
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="absolute inset-0">
            <img
              src={featured.backdropUrl}
              alt={featured.title}
              className="h-full w-full object-cover opacity-80 transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-[#09090B]/40" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/40" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E11D48]/30 bg-[#E11D48]/10 px-3.5 py-1 text-xs font-medium text-[#FB7185]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Don’t Just Book a Seat. Experience the Best View.
                </div>

                <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Your Movie Night.
                  <span className="block bg-gradient-to-r from-[#FAFAFA] via-[#FB7185] to-[#F59E0B] bg-clip-text text-transparent">
                    Your Perfect Seat.
                  </span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                  Discover movies, explore cinemas in <span className="text-white">{selectedCity.name}</span>, and find your
                  perfect view in 3D before booking.
                </p>

                {/* Featured Movie Callout */}
                <div className="mt-7 rounded-2xl border border-white/10 bg-[#111114]/80 p-5 backdrop-blur-md">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">Featured Premiere</Badge>
                    <Badge variant="gold">
                      <Star className="h-3 w-3 fill-[#F59E0B]" /> {featured.rating.toFixed(1)} IMDb
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA]">
                      <Clock className="h-3.5 w-3.5" /> {formatDuration(featured.durationMinutes)}
                    </span>
                    <span className="text-xs text-[#71717A]">•</span>
                    <span className="text-xs text-[#D4D4D8]">{featured.genres.join(' • ')}</span>
                  </div>

                  <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A1A1AA] sm:text-sm">
                    {featured.synopsis}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link to={`/movies/${featured.id}/theatres`}>
                      <Button size="lg">
                        <Ticket className="h-4 w-4" /> Book Tickets
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => openTrailer(featured)}
                    >
                      <Play className="h-4 w-4" /> Watch Trailer
                    </Button>
                    {featuredShowtimeId && (
                      <Link to={`/shows/${featuredShowtimeId}/seats`}>
                        <Button variant="ghost" size="lg" className="text-[#F59E0B] hover:text-[#FBBF24]">
                          <Eye className="h-4 w-4" /> Try 3D Seat Preview
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>

                {/* Hero Switcher Dots */}
                <div className="mt-5 flex items-center gap-2">
                  {featuredCandidates.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === heroIdx
                          ? 'w-8 bg-[#E11D48]'
                          : 'w-2 bg-white/25 hover:bg-white/45'
                      }`}
                      aria-label={`Feature ${item.title}`}
                    />
                  ))}
                </div>
              </div>

              {/* Featured Movie Poster Showcase */}
              <div className="hidden justify-end lg:col-span-5 lg:flex">
                <Link
                  to={`/movies/${featured.id}`}
                  className="group relative w-72 overflow-hidden rounded-2xl border border-white/15 bg-[#18181F] shadow-cinematic transition duration-500 hover:scale-[1.02]"
                >
                  <img
                    src={featured.posterUrl}
                    alt={featured.title}
                    className="aspect-[2/3] w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                      {featured.formats.slice(0, 3).join(' • ')}
                    </p>
                    <p className="mt-0.5 font-display text-lg font-bold text-white">
                      {featured.title}
                    </p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Six Movie Discovery Carousels */}
      <MovieHorizontalRow
        title="Trending Now"
        subtitle="Most booked experiences across premier IMAX and Dolby Atmos halls"
        movies={trending}
      />

      <MovieHorizontalRow
        title="Now Showing"
        subtitle="Currently screening across partner multiplexes"
        movies={nowShowing}
      />

      {/* Smart Seat Finder Promotional Spotlight */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#18181F] via-[#111114] to-[#1D0C14] p-6 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="gold">
                <Sparkles className="h-3.5 w-3.5" /> Signature Technology
              </Badge>
              <h2 className="mt-4 font-display text-2xl font-bold text-white sm:text-4xl">
                Stop Guessing Your Seat. Find the Best View.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                CineBook’s mathematical sightline engine scores every available seat on center
                alignment, viewing angle, screen distance, and group comfort — then places your
                camera directly inside a 3D auditorium before you pay.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 text-center sm:max-w-md">
                <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <p className="font-display text-lg font-bold text-[#22C55E]">30%</p>
                  <p className="text-[11px] text-[#A1A1AA]">Centre Axis</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <p className="font-display text-lg font-bold text-[#F59E0B]">25%</p>
                  <p className="text-[11px] text-[#A1A1AA]">Screen Distance</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <p className="font-display text-lg font-bold text-[#E11D48]">3D</p>
                  <p className="text-[11px] text-[#A1A1AA]">Live Sightline</p>
                </div>
              </div>

              <div className="mt-7">
                <Link to={featuredShowtimeId ? `/shows/${featuredShowtimeId}/seats` : '/movies'}>
                  <Button size="lg" variant="gold">
                    <Sparkles className="h-4 w-4" /> Explore Smart Seat Finder
                  </Button>
                </Link>
              </div>
            </div>

            {/* Auditorium Illustration with Highlighted Sweet-Spot Seats */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-white/10 bg-[#09090B]/90 p-5 shadow-cinematic">
                <div className="mb-4 flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-white">
                    <Film className="h-3.5 w-3.5 text-[#E11D48]" /> Representative Auditorium Model
                  </span>
                  <span className="text-[#22C55E]">Sweet Spot: Row H (96/100)</span>
                </div>

                {/* Curved Cinema Screen Graphic */}
                <div className="mx-auto mb-6 w-4/5">
                  <div className="h-2 rounded-full bg-gradient-to-r from-transparent via-white/80 to-transparent shadow-[0_6px_24px_rgba(255,255,255,0.35)]" />
                  <p className="mt-1.5 text-center text-[10px] uppercase tracking-[0.3em] text-[#71717A]">
                    IMAX Laser Screen
                  </p>
                </div>

                {/* Seat Grid Illustration */}
                <div className="space-y-1.5">
                  {['C', 'D', 'E', 'F', 'G', 'H', 'I'].map((row) => (
                    <div key={row} className="flex items-center justify-center gap-1.5">
                      <span className="w-4 text-[10px] font-semibold text-[#71717A]">{row}</span>
                      {Array.from({ length: 12 }, (_, idx) => {
                        const col = idx + 1;
                        const isBest =
                          (row === 'H' || row === 'G') && col >= 5 && col <= 8;
                        const isTaken =
                          (row === 'F' && col >= 4 && col <= 7) ||
                          (row === 'E' && (col === 3 || col === 9));
                        return (
                          <div
                            key={col}
                            className={`h-3.5 w-4 rounded-t-md transition ${
                              col === 4 || col === 9 ? 'mr-2' : ''
                            } ${
                              isBest
                                ? 'bg-[#F59E0B] shadow-[0_0_10px_rgba(245,158,11,0.75)]'
                                : isTaken
                                ? 'bg-[#272730]'
                                : 'bg-[#22C55E]/35'
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" /> Recommended Best View
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]/60" /> Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#272730]" /> Occupied
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <MovieHorizontalRow
        title={`Popular in ${selectedCity.name}`}
        subtitle={`Top ticket bookings in ${selectedCity.name} theatres today`}
        movies={popularInCity}
      />

      <MovieHorizontalRow
        title="Top Rated Movies"
        subtitle="Critically acclaimed cinema with highest audience scores"
        movies={topRated}
      />

      <MovieHorizontalRow
        title="Recommended for You"
        subtitle="Curated picks tailored for immersive Dolby Atmos & IMAX screenings"
        movies={recommended}
      />

      <MovieHorizontalRow
        title="Coming Soon"
        subtitle="Upcoming premieres you can preview and track"
        movies={comingSoon}
      />
    </div>
  );
};
