import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Film,
  MapPin,
  Play,
  Sparkles,
  Star,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { formatCurrency, formatDuration, getInitials } from '@/utils/format';

export const MovieDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { selectedCity, openTrailer, dataVersion } = useApp();

  const movie = useMemo(() => (id ? cinemaService.getMovieById(id) : undefined), [id, dataVersion]);
  const [userReviews, setUserReviews] = useState(movie?.reviews ?? []);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(9);

  const cityTheatres = useMemo(() => {
    if (!movie) return [];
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
        const allShowsFallback =
          theatreShows.length > 0
            ? theatreShows
            : cinemaService.getShowtimes({ movieId: movie.id, theatreId: theatre.id });
        const minPrice =
          allShowsFallback.length > 0
            ? Math.min(...allShowsFallback.map((s) => s.prices.silver))
            : 180;
        return {
          theatre,
          shows: allShowsFallback.slice(0, 4),
          minPrice,
        };
      })
      .filter((entry) => entry.shows.length > 0);
  }, [movie, selectedCity.id, dataVersion]);

  if (!movie) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Movie not found"
          description="The movie you are looking for may have finished its theatrical run."
          action={
            <Link to="/movies">
              <Button>Browse All Movies</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewComment.trim()) return;
    setUserReviews((prev) => [
      {
        id: `rev-${Date.now()}`,
        author: reviewAuthor.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
        date: new Date().toISOString().slice(0, 10),
        verified: false,
      },
      ...prev,
    ]);
    setReviewAuthor('');
    setReviewComment('');
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img
            src={movie.backdropUrl}
            alt={movie.title}
            className="h-full w-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/75 to-black/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4 lg:col-span-3">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#18181F] shadow-cinematic">
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="aspect-[2/3] w-full object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={movie.status === 'now_showing' ? 'success' : 'gold'}>
                  {movie.status === 'now_showing' ? 'Now Showing' : 'Coming Soon'}
                </Badge>
                <Badge variant="gold">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B]" /> {movie.rating.toFixed(1)}/10 (
                  {movie.votesCount} votes)
                </Badge>
                <Badge variant="outline">{movie.certificate}</Badge>
                {movie.formats.map((fmt) => (
                  <Badge key={fmt} variant="default">
                    {fmt}
                  </Badge>
                ))}
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-5xl">
                {movie.title}
              </h1>
              <p className="mt-2 text-sm font-medium text-[#F59E0B]">{movie.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#D4D4D8] sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#E11D48]" />
                  {formatDuration(movie.durationMinutes)}
                </span>
                <span>•</span>
                <span>{movie.genres.join(', ')}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#E11D48]" />
                  {movie.releaseDate}
                </span>
                <span>•</span>
                <span>{movie.availableLanguages.join(', ')}</span>
              </div>

              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#D4D4D8]">
                {movie.synopsis}
              </p>

              <p className="mt-3 text-xs text-[#A1A1AA]">
                Directed by <span className="font-semibold text-white">{movie.director}</span>
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                {movie.status === 'now_showing' && (
                  <Link to={`/movies/${movie.id}/theatres`}>
                    <Button size="lg">
                      <Ticket className="h-4 w-4" /> Book Tickets
                    </Button>
                  </Link>
                )}
                <Button variant="outline" size="lg" onClick={() => openTrailer(movie)}>
                  <Play className="h-4 w-4" /> Watch Trailer
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cast & Crew + Reviews */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Cast & Crew</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {movie.cast.map((member) => (
                  <div
                    key={member.name}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#18181F] p-3.5"
                  >
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                      style={{ backgroundColor: `${member.accentColor}30`, border: `1px solid ${member.accentColor}60` }}
                    >
                      {getInitials(member.name)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{member.name}</p>
                      <p className="text-xs text-[#A1A1AA]">{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* User Reviews */}
            <div>
              <h2 className="font-display text-xl font-bold text-white">Audience Reviews</h2>

              <form
                onSubmit={handleAddReview}
                className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#111114] p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Your name"
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    required
                    className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
                  />
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="h-10 rounded-xl border border-white/10 bg-[#18181F] px-3 text-xs text-white focus:border-[#E11D48] focus:outline-none"
                  >
                    {[10, 9, 8, 7, 6, 5].map((r) => (
                      <option key={r} value={r}>
                        Rating: {r}/10
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Share your thoughts on cinematography, sound, or best rows..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#18181F] p-3 text-xs text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Post Review
                </Button>
              </form>

              <div className="mt-4 space-y-3">
                {userReviews.length === 0 ? (
                  <p className="rounded-2xl border border-white/10 bg-[#111114] p-5 text-sm text-[#A1A1AA]">
                    Be the first to review {movie.title}.
                  </p>
                ) : (
                  userReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-white/10 bg-[#18181F] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{rev.author}</span>
                          {rev.verified && (
                            <Badge variant="success">
                              <UserCheck className="h-3 w-3" /> Verified
                            </Badge>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F59E0B]">
                          <Star className="h-3.5 w-3.5 fill-[#F59E0B]" /> {rev.rating}/10
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#D4D4D8]">{rev.comment}</p>
                      <p className="mt-2 text-[11px] text-[#71717A]">{rev.date}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Choose Your Cinema */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/10 bg-[#111114] p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Choose Your Cinema</h2>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Showing in {selectedCity.name} • Tap a showtime to open Smart Seat Finder
                  </p>
                </div>
                <Link
                  to={`/movies/${movie.id}/theatres`}
                  className="text-xs font-semibold text-[#E11D48] hover:underline"
                >
                  All Dates →
                </Link>
              </div>

              {movie.status === 'coming_soon' ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-[#18181F] p-5 text-center">
                  <p className="text-sm font-semibold text-white">Advance Bookings Opening Soon</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Releasing on {movie.releaseDate}. Watch the preview reel in the meantime.
                  </p>
                </div>
              ) : cityTheatres.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-[#18181F] p-5 text-center">
                  <p className="text-sm text-[#A1A1AA]">
                    No shows listed in {selectedCity.name} for this title today. View all theatres
                    for upcoming dates.
                  </p>
                  <Link to={`/movies/${movie.id}/theatres`} className="mt-4 inline-block">
                    <Button size="sm">View All Dates & Theatres</Button>
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {cityTheatres.map(({ theatre, shows, minPrice }) => (
                    <div
                      key={theatre.id}
                      className="rounded-2xl border border-white/10 bg-[#18181F] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-semibold text-white">
                            {theatre.name}
                          </h3>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#A1A1AA]">
                            <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
                            {theatre.area} • {theatre.distanceKm} km away
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#22C55E]">
                          From {formatCurrency(minPrice)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {theatre.formats.map((f) => (
                          <span
                            key={f}
                            className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-[#D4D4D8]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {shows.map((show) => (
                          <Link
                            key={show.id}
                            to={`/shows/${show.id}/seats`}
                            className="rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 px-3 py-1.5 text-xs font-semibold text-[#4ADE80] transition hover:bg-[#22C55E]/20"
                          >
                            {show.time}
                            <span className="ml-1.5 text-[10px] opacity-80">{show.format}</span>
                          </Link>
                        ))}
                      </div>

                      <div className="mt-3 border-t border-white/5 pt-3">
                        <Link
                          to={`/shows/${shows[0].id}/seats`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B] hover:text-[#FBBF24]"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Find Best Seats
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
