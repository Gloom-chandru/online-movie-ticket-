import React, { useEffect, useMemo, useState } from 'react';
import { Film, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { EmptyState, MovieCardSkeleton } from '@/components/common/Feedback';
import { MovieCard } from '@/components/movie/MovieCard';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';

const LANGUAGES = ['Tamil', 'Telugu', 'Malayalam', 'Hindi', 'English', 'Kannada'];
const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Horror',
  'Thriller',
  'Romance',
  'Sci-Fi',
];
const FORMATS = ['IMAX 2D', 'Dolby Atmos', '4DX', '3D', '2D'];

export const MoviesPage: React.FC = () => {
  const { dataVersion } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedLang, setSelectedLang] = useState<string>('ALL');
  const [selectedGenre, setSelectedGenre] = useState<string>('ALL');
  const [selectedFormat, setSelectedFormat] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'now_showing' | 'coming_soon'>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'latest'>('popularity');
  const [visibleCount, setVisibleCount] = useState(8);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) setQuery(qParam);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const t = window.setTimeout(() => setLoading(false), 260);
    return () => window.clearTimeout(t);
  }, [query, selectedLang, selectedGenre, selectedFormat, statusFilter, minRating, sortBy]);

  const allMovies = useMemo(() => cinemaService.getMovies(), [dataVersion]);

  const filteredMovies = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allMovies.filter((m) => {
      if (q) {
        const matchesTitle = m.title.toLowerCase().includes(q);
        const matchesCast = m.cast.some((c) => c.name.toLowerCase().includes(q));
        const matchesLang =
          m.language.toLowerCase().includes(q) ||
          m.availableLanguages.some((l) => l.toLowerCase().includes(q));
        const matchesGenre = m.genres.some((g) => g.toLowerCase().includes(q));
        const matchesDirector = m.director.toLowerCase().includes(q);
        if (!matchesTitle && !matchesCast && !matchesLang && !matchesGenre && !matchesDirector) {
          return false;
        }
      }
      if (
        selectedLang !== 'ALL' &&
        m.language !== selectedLang &&
        !m.availableLanguages.includes(selectedLang)
      ) {
        return false;
      }
      if (selectedGenre !== 'ALL' && !m.genres.includes(selectedGenre)) {
        return false;
      }
      if (selectedFormat !== 'ALL' && !m.formats.includes(selectedFormat)) {
        return false;
      }
      if (statusFilter !== 'all' && m.status !== statusFilter) {
        return false;
      }
      if (m.rating < minRating) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'latest') return b.releaseDate.localeCompare(a.releaseDate);
      return b.popularityScore - a.popularityScore;
    });
  }, [
    allMovies,
    query,
    selectedLang,
    selectedGenre,
    selectedFormat,
    statusFilter,
    minRating,
    sortBy,
  ]);

  const clearFilters = () => {
    setQuery('');
    setSelectedLang('ALL');
    setSelectedGenre('ALL');
    setSelectedFormat('ALL');
    setStatusFilter('all');
    setMinRating(0);
    setSortBy('popularity');
    setSearchParams({});
  };

  const visibleMovies = filteredMovies.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Discover Movies</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Explore films by title, actor, language, genre, format, and audience rating.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movie, actor, language..."
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] pl-9 pr-3 text-sm text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-10 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs font-medium text-white focus:border-[#E11D48] focus:outline-none"
            aria-label="Sort movies"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Highest Rating</option>
            <option value="latest">Sort: Latest Release</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-8 space-y-4 rounded-2xl border border-white/10 bg-[#111114] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#E11D48]" /> Filters
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear Filters
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Language */}
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Language</label>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
            >
              <option value="ALL">All Languages</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Genre */}
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Genre</label>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
            >
              <option value="ALL">All Genres</option>
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Format */}
          <div>
            <label className="mb-1.5 block text-xs text-[#A1A1AA]">Format</label>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
            >
              <option value="ALL">All Formats</option>
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Rating & Status */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1.5 block text-xs text-[#A1A1AA]">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-2.5 text-xs text-white focus:border-[#E11D48] focus:outline-none"
              >
                <option value="all">All</option>
                <option value="now_showing">Now Showing</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#A1A1AA]">Min Rating</label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] px-2.5 text-xs text-white focus:border-[#E11D48] focus:outline-none"
              >
                <option value={0}>Any</option>
                <option value={8}>8.0+</option>
                <option value={8.5}>8.5+</option>
                <option value={8.8}>8.8+</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Movie Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, idx) => (
            <MovieCardSkeleton key={idx} />
          ))}
        </div>
      ) : filteredMovies.length === 0 ? (
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="No movies match your filters"
          description="Try clearing a language, genre, or rating filter to see more movies currently showing."
          action={<Button onClick={clearFilters}>Clear All Filters</Button>}
        />
      ) : (
        <>
          <div className="mb-4 text-xs text-[#A1A1AA]">
            Showing <span className="font-semibold text-white">{visibleMovies.length}</span> of{' '}
            <span className="font-semibold text-white">{filteredMovies.length}</span> movies
          </div>

          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visibleMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>

          {visibleCount < filteredMovies.length && (
            <div className="mt-10 flex justify-center">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setVisibleCount((c) => c + 4)}
              >
                Load More Movies
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
