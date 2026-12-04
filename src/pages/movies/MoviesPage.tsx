import React, { useEffect, useMemo, useState } from 'react';
import { Film, Globe, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState, MovieCardSkeleton } from '@/components/common/Feedback';
import { MovieCard } from '@/components/movie/MovieCard';
import { useApp } from '@/context/AppContext';
import { movieDataService, parseSmartSearchQuery } from '@/services/movieDataService';
import { Movie, MovieStatus } from '@/types';

const LANGUAGES = [
  'Tamil',
  'Telugu',
  'Hindi',
  'Malayalam',
  'Kannada',
  'English',
  'Bengali',
  'Marathi',
  'Punjabi',
  'Gujarati',
  'Korean',
  'Japanese',
  'Spanish',
  'French',
];

const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Horror',
  'Thriller',
  'Romance',
  'Sci-Fi',
  'Fantasy',
  'Crime',
  'Animation',
  'Documentary',
];

const STREAMING_PROVIDERS = [
  'Netflix',
  'Amazon Prime Video',
  'JioHotstar',
  'ZEE5',
  'Sony LIV',
  'Aha',
  'Sun NXT',
  'manoramaMAX',
  'Apple TV+',
  'Lionsgate Play',
  'Hoichoi',
];

const EXAMPLE_SEARCHES = [
  'Latest Tamil movies',
  'English movies',
  'Malayalam thriller movies',
  'Movies streaming on Netflix India',
  'Hollywood movies currently showing in Chennai',
  'Upcoming Telugu movies in 2026',
];

export const MoviesPage: React.FC = () => {
  const { movies, selectedCity, tmdbStatus } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedLang, setSelectedLang] = useState<string>(searchParams.get('lang') ?? 'ALL');
  const [selectedGenre, setSelectedGenre] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | MovieStatus>(
    (searchParams.get('status') as MovieStatus | null) ?? 'all'
  );
  const [selectedProvider, setSelectedProvider] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedCert, setSelectedCert] = useState<string>('ALL');
  const [minRating, setMinRating] = useState<number>(0);
  const [cityOnlyTheatrical, setCityOnlyTheatrical] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<
    'popularity' | 'rating' | 'latest' | 'upcoming' | 'recent_updated'
  >('popularity');
  const [visibleCount, setVisibleCount] = useState(12);
  const [loading, setLoading] = useState(true);
  const [onlineResults, setOnlineResults] = useState<Movie[]>([]);

  useEffect(() => {
    const qParam = searchParams.get('q');
    const langParam = searchParams.get('lang');
    const statusParam = searchParams.get('status') as MovieStatus | null;
    if (qParam !== null) setQuery(qParam);
    if (langParam) setSelectedLang(langParam);
    if (statusParam) setStatusFilter(statusParam);
  }, [searchParams]);

  // Trigger optional online TMDB search when server proxy is configured
  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      if (tmdbStatus.tmdbConnected && query.trim().length >= 3) {
        const res = await movieDataService.searchTmdbOnline(query.trim());
        if (active) setOnlineResults(res);
      } else if (active) {
        setOnlineResults([]);
      }
      if (active) setLoading(false);
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    query,
    selectedLang,
    selectedGenre,
    statusFilter,
    selectedProvider,
    selectedYear,
    selectedCert,
    minRating,
    sortBy,
    tmdbStatus.tmdbConnected,
  ]);

  const parsedIntent = useMemo(() => parseSmartSearchQuery(query), [query]);

  const combinedCatalog = useMemo(() => {
    if (onlineResults.length === 0) return movies;
    const seen = new Set(movies.map((m) => m.title.toLowerCase()));
    const extras = onlineResults.filter((o) => !seen.has(o.title.toLowerCase()));
    return [...movies, ...extras];
  }, [movies, onlineResults]);

  const filteredMovies = useMemo(() => {
    const list = combinedCatalog.filter((m) => {
      // Natural language intent matching
      if (parsedIntent.language && selectedLang === 'ALL') {
        const langMatch =
          m.language === parsedIntent.language ||
          m.dubbedLanguages.includes(parsedIntent.language);
        if (!langMatch) return false;
      }
      if (parsedIntent.genre && selectedGenre === 'ALL') {
        if (!m.genres.includes(parsedIntent.genre)) return false;
      }
      if (parsedIntent.status && statusFilter === 'all') {
        if (m.status !== parsedIntent.status) return false;
      }
      if (parsedIntent.provider && selectedProvider === 'ALL') {
        const hasProv = m.streamingIN.some(
          (s) => s.provider.toLowerCase() === parsedIntent.provider!.toLowerCase()
        );
        if (!hasProv) return false;
      }
      if (parsedIntent.cityId) {
        if (!m.theatricalCities.includes(parsedIntent.cityId)) return false;
      }
      if (parsedIntent.year && selectedYear === 'ALL') {
        if (m.releaseYear !== parsedIntent.year) return false;
      }
      if (parsedIntent.textTokens.length > 0) {
        const haystack = [
          m.title,
          m.originalTitle,
          m.director ?? '',
          m.language,
          ...m.genres,
          ...m.cast.map((c) => c.name),
          ...m.streamingIN.map((s) => s.provider),
        ]
          .join(' ')
          .toLowerCase();
        if (!parsedIntent.textTokens.every((t) => haystack.includes(t))) return false;
      }

      // Explicit UI filters
      if (
        selectedLang !== 'ALL' &&
        m.language !== selectedLang &&
        !m.dubbedLanguages.includes(selectedLang)
      ) {
        return false;
      }
      if (selectedGenre !== 'ALL' && !m.genres.includes(selectedGenre)) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (
        selectedProvider !== 'ALL' &&
        !m.streamingIN.some((s) => s.provider === selectedProvider)
      ) {
        return false;
      }
      if (selectedYear !== 'ALL' && String(m.releaseYear ?? 'TBA') !== selectedYear) {
        return false;
      }
      if (selectedCert !== 'ALL' && m.certificate !== selectedCert) return false;
      if (minRating > 0 && (m.rating === null || m.rating < minRating)) return false;
      if (cityOnlyTheatrical && !m.theatricalCities.includes(selectedCity.id)) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === 'latest') {
        return (b.releaseDate ?? '0000').localeCompare(a.releaseDate ?? '0000');
      }
      if (sortBy === 'upcoming') {
        const aUp = a.status === 'upcoming' ? 1 : 0;
        const bUp = b.status === 'upcoming' ? 1 : 0;
        if (aUp !== bUp) return bUp - aUp;
        return (a.releaseDate ?? '9999').localeCompare(b.releaseDate ?? '9999');
      }
      if (sortBy === 'recent_updated') {
        return b.lastUpdatedAt.localeCompare(a.lastUpdatedAt);
      }
      return b.popularityScore - a.popularityScore;
    });
  }, [
    combinedCatalog,
    parsedIntent,
    selectedLang,
    selectedGenre,
    statusFilter,
    selectedProvider,
    selectedYear,
    selectedCert,
    minRating,
    cityOnlyTheatrical,
    selectedCity.id,
    sortBy,
  ]);

  const clearFilters = () => {
    setQuery('');
    setSelectedLang('ALL');
    setSelectedGenre('ALL');
    setStatusFilter('all');
    setSelectedProvider('ALL');
    setSelectedYear('ALL');
    setSelectedCert('ALL');
    setMinRating(0);
    setCityOnlyTheatrical(false);
    setSortBy('popularity');
    setSearchParams({});
  };

  const visibleMovies = filteredMovies.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
            Discover Real Cinema
          </h1>
          <p className="mt-1.5 text-sm text-[#A7A5A1]">
            Search Indian & International films by title, actor, director, language, or OTT
            platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A5A1]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try "Malayalam thriller movies" or "Netflix"'
              className="h-10 w-full rounded-xl border border-[#343238] bg-[#151519] pl-9 pr-3 text-sm text-[#F5F1E8] placeholder:text-[#A7A5A1]/70 focus:border-[#D6B46A] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-10 rounded-xl border border-[#343238] bg-[#151519] px-3 text-xs font-medium text-[#F5F1E8] focus:border-[#D6B46A] focus:outline-none"
            aria-label="Sort movies"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="latest">Sort: Latest Releases</option>
            <option value="upcoming">Sort: Upcoming Releases</option>
            <option value="recent_updated">Sort: Recently Added</option>
          </select>
        </div>
      </div>

      {/* Smart Search Chips */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] text-[#D6B46A]">
          <Sparkles className="h-3 w-3" /> Try:
        </span>
        {EXAMPLE_SEARCHES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setQuery(ex)}
            className="rounded-full border border-[#343238] bg-[#151519] px-3 py-1 text-[11px] text-[#A7A5A1] transition hover:border-[#D6B46A]/60 hover:text-[#F5F1E8]"
          >
            {ex}
          </button>
        ))}
      </div>

      {/* Status Category Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Releases' },
          { id: 'now_showing', label: 'Now Showing (Theatres)' },
          { id: 'upcoming', label: 'Upcoming Movies' },
          { id: 'streaming', label: 'Now Streaming (India OTT)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              statusFilter === tab.id
                ? 'bg-[#D6B46A] text-[#0B0B0D]'
                : 'border border-[#343238] bg-[#151519] text-[#A7A5A1] hover:text-[#F5F1E8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Advanced Filters */}
      <div className="mb-8 space-y-4 rounded-2xl border border-[#343238] bg-[#151519] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#A7A5A1]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#D6B46A]" /> Multi-Facet Discovery
            Filters
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6B46A] hover:text-[#E8D5A3]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear Filters
          </button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] text-[#A7A5A1]">Language</label>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-2.5 text-xs text-[#F5F1E8]"
            >
              <option value="ALL">All Languages</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#A7A5A1]">Genre</label>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-2.5 text-xs text-[#F5F1E8]"
            >
              <option value="ALL">All Genres</option>
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#A7A5A1]">Streaming (India)</label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-2.5 text-xs text-[#F5F1E8]"
            >
              <option value="ALL">All Platforms</option>
              {STREAMING_PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#A7A5A1]">Release Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-2.5 text-xs text-[#F5F1E8]"
            >
              <option value="ALL">All Years</option>
              <option value="2027">2027</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="TBA">Release Date TBA</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#A7A5A1]">Certification</label>
            <select
              value={selectedCert}
              onChange={(e) => setSelectedCert(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#343238] bg-[#202026] px-2.5 text-xs text-[#F5F1E8]"
            >
              <option value="ALL">All Certificates</option>
              <option value="U">U</option>
              <option value="UA">UA</option>
              <option value="A">A</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border border-[#343238] bg-[#202026] px-2.5 text-[11px] text-[#F5F1E8]">
              <span>In {selectedCity.name} Theatres</span>
              <input
                type="checkbox"
                checked={cityOnlyTheatrical}
                onChange={(e) => setCityOnlyTheatrical(e.target.checked)}
                className="accent-[#D6B46A]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, idx) => (
            <MovieCardSkeleton key={idx} />
          ))}
        </div>
      ) : filteredMovies.length === 0 ? (
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="No matching movies found"
          description="No verified theatrical, upcoming, or streaming titles matched all active filters. Try clearing filters or searching another language."
          action={<Button onClick={clearFilters}>Clear All Filters</Button>}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A7A5A1]">
            <span>
              Showing <span className="font-semibold text-[#F5F1E8]">{visibleMovies.length}</span>{' '}
              of <span className="font-semibold text-[#F5F1E8]">{filteredMovies.length}</span>{' '}
              verified titles
            </span>
            {tmdbStatus.tmdbConnected && (
              <Badge variant="success">
                <Globe className="h-3 w-3" /> TMDB Live Search Active (IN)
              </Badge>
            )}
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
                onClick={() => setVisibleCount((c) => c + 8)}
              >
                Load More Films
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
