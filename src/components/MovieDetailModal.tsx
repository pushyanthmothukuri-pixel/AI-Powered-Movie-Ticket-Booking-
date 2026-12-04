import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Check,
  Clock,
  Globe,
  MessageSquareHeart,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import {
  createMovieReviewApi,
  listMovieReviewsApi,
} from '../services/api';
import { MOVIE_DATA_ATTRIBUTION } from '../data/movies';
import { Movie, MovieMatchInfo, MovieReview } from '../types/cinema';
import { TrailerPlayerModal } from './TrailerPlayerModal';

interface MovieDetailModalProps {
  movie: Movie | null;
  isInMyList: boolean;
  matchInfo?: MovieMatchInfo;
  canReview?: boolean;
  onNotify?: (msg: string) => void;
  onToggleMyList: (movieId: string) => void;
  onClose: () => void;
  onBookTickets: (movie: Movie) => void;
}

export const MovieDetailModal: React.FC<MovieDetailModalProps> = ({
  movie,
  isInMyList,
  matchInfo,
  canReview = false,
  onNotify,
  onToggleMyList,
  onClose,
  onBookTickets,
}) => {
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [reviews, setReviews] = useState<MovieReview[]>([]);
  const [avgReview, setAvgReview] = useState<number | null>(null);
  const [aiPulse, setAiPulse] = useState<string[]>([]);
  const [myRating, setMyRating] = useState<number>(5);
  const [myComment, setMyComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    setTrailerOpen(false);
    setReviewError(null);
    if (!movie) return;
    let active = true;
    listMovieReviewsApi(movie.id)
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews);
        setAvgReview(res.averageRating);
        setAiPulse(res.aiPulse);
      })
      .catch(() => {
        if (!active) return;
        setAiPulse([
          `Best experienced in ${movie.formats[0] ?? 'IMAX 2D'} for spatial audio clarity.`,
          `Praised for ${movie.genres.slice(0, 2).join(' & ')} tension and finale.`,
        ]);
      });
    return () => {
      active = false;
    };
  }, [movie]);

  const handleSubmitReview = async () => {
    if (!movie || myComment.trim().length < 4) return;
    setSubmittingReview(true);
    setReviewError(null);
    try {
      const created = await createMovieReviewApi(
        movie.id,
        myRating,
        myComment.trim()
      );
      setReviews((prev) => [
        created,
        ...prev.filter((r) => r.authorName !== created.authorName),
      ]);
      setMyComment('');
      onNotify?.('Verified Buyer Review published!');
    } catch (err) {
      setReviewError(
        err instanceof Error
          ? err.message
          : 'Book a ticket for this film to unlock Verified Buyer reviews.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (trailerOpen) {
          setTrailerOpen(false);
        } else if (movie) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movie, trailerOpen, onClose]);

  return (
    <AnimatePresence>
      {movie && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.7 }}
          className="fixed inset-0 z-40 h-screen w-screen overflow-y-auto overflow-x-hidden bg-[#09090c] text-[#f3f3f6] cine-scrollbar transform-gpu"
          role="dialog"
          aria-modal="true"
          aria-label={movie.title}
        >
          <div className="relative flex min-h-screen w-full flex-col">
            {/* Full-Bleed Edge-to-Edge Atmospheric Backdrop Header */}
            <div className="relative h-[42vh] sm:h-[52vh] w-full shrink-0 overflow-hidden">
              <img
                src={movie.backdrop}
                alt=""
                className="h-full w-full object-cover object-center scale-105 brightness-75 blur-[1px]"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,9,12,0.38) 0%, rgba(9,9,12,0.72) 58%, #09090c 100%)',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(9,9,12,0.92) 0%, rgba(9,9,12,0.4) 48%, rgba(9,9,12,0.75) 100%)',
                }}
              />

              {/* Full-Screen Top Navigation Bar */}
              <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 sm:px-10 lg:px-14 py-5">
                <button
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white/85 hover:border-white/35 hover:text-white transition-colors cursor-pointer"
                >
                  <span>&larr; Back to Discovery</span>
                </button>
                <button
                  onClick={onClose}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 hover:border-white/35 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Full-Width Main Content Stage */}
            <div className="relative z-10 -mt-36 sm:-mt-44 flex-1 w-full px-5 pb-14 sm:px-10 lg:px-16">
              <div className="flex flex-col md:flex-row gap-7 lg:gap-12 items-start">
                {/* Vertical Portrait Poster */}
                <div className="w-40 sm:w-52 lg:w-60 shrink-0 overflow-hidden rounded-md border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.9)] aspect-[9/16]">
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Metadata & Actions */}
                <div className="flex-1 w-full pt-2 sm:pt-14">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-white/65">
                    <span
                      className={`rounded-sm px-2.5 py-0.5 text-[11px] font-semibold ${
                        movie.status === 'now-showing'
                          ? 'bg-[#e50914] text-white'
                          : 'bg-white/15 text-white/90'
                      }`}
                    >
                      {movie.status === 'now-showing'
                        ? 'Now Showing'
                        : movie.releaseDate}
                    </span>
                    <span>{movie.genres.join(' · ')}</span>
                    <span className="rounded border border-white/15 px-1.5 py-0.5 text-[11px]">
                      {movie.ageRating}
                    </span>
                    {matchInfo && (
                      <span className="rounded-full border border-[#d4a853]/45 bg-[#d4a853]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#e9c478]">
                        {matchInfo.score}% Match
                      </span>
                    )}
                  </div>

                  <h1 className="mt-3 font-display text-4xl sm:text-6xl tracking-[0.06em] text-white leading-none">
                    {movie.title}
                  </h1>

                  {/* Key specs */}
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-white/80">
                    <span className="inline-flex items-center gap-1.5 text-[#d4a853] font-medium">
                      <Star className="h-4 w-4 fill-[#d4a853]" />
                      {movie.rating.toFixed(1)} / 10
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-white/50" />
                      {movie.duration}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="h-4 w-4 text-white/50" />
                      {movie.language}
                    </span>
                    <span className="text-white/50">{movie.releaseYear}</span>
                  </div>

                  {/* AI Recommendation Strip */}
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-white/85">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#d4a853]" />
                    <span>{movie.aiInsight}</span>
                  </div>

                  {/* Synopsis */}
                  <p className="mt-4 text-[15px] leading-relaxed text-white/80">
                    {movie.synopsis}
                  </p>

                  {/* Primary Booking & Trailer Actions */}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => onBookTickets(movie)}
                      className="flex items-center gap-2 rounded-md bg-[#e50914] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-[0_10px_30px_rgba(229,9,20,0.4)] hover:bg-[#f6121d] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Ticket className="h-4 w-4" />
                      <span>
                        {movie.status === 'now-showing'
                          ? 'Book Tickets'
                          : 'Pre-Book Tickets'}
                      </span>
                    </button>

                    <button
                      onClick={() => setTrailerOpen(true)}
                      className="flex items-center gap-2 rounded-md border border-white/20 bg-white/[0.05] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/90 hover:border-white/40 hover:bg-white/[0.1] transition-all cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Watch Trailer</span>
                    </button>

                    <button
                      onClick={() => onToggleMyList(movie.id)}
                      className={`flex items-center gap-2 rounded-md border px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] transition-all cursor-pointer ${
                        isInMyList
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/15 bg-transparent text-white/70 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {isInMyList ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>In My List</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>My List</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Cast & Crew */}
                  <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/[0.07] pt-5">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">
                        Director
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-white/90">
                        <UserCheck className="h-3.5 w-3.5 text-white/45" />
                        {movie.director}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {movie.formats.map((fmt) => (
                          <span
                            key={fmt}
                            className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] tracking-wider text-white/60"
                          >
                            {fmt}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">
                        Cast
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {movie.cast.map((member) => (
                          <li
                            key={member.name}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-white/85">{member.name}</span>
                            <span className="text-white/40">{member.role}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* AI Audience Pulse & Verified Buyer Reviews */}
                  <div className="mt-6 space-y-3 border-t border-white/[0.07] pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MessageSquareHeart className="h-4 w-4 text-[#d4a853]" />
                        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/90">
                          AI Audience Pulse &amp; Verified Reviews
                        </span>
                      </div>
                      {avgReview !== null && (
                        <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          {avgReview} / 5 ({reviews.length} verified)
                        </span>
                      )}
                    </div>

                    {aiPulse.length > 0 && (
                      <ul className="space-y-1 rounded-lg border border-white/[0.07] bg-white/[0.025] p-3 text-xs text-white/75">
                        {aiPulse.map((point) => (
                          <li key={point} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4a853]" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Submit Verified Buyer Review */}
                    <div className="rounded-lg border border-white/[0.08] bg-black/35 p-3">
                      {canReview ? (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Ticket Verified — Rate this film
                            </span>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((starVal) => (
                                <button
                                  key={starVal}
                                  type="button"
                                  onClick={() => setMyRating(starVal)}
                                  className="p-0.5 cursor-pointer"
                                  aria-label={`Rate ${starVal} stars`}
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      starVal <= myRating
                                        ? 'fill-[#d4a853] text-[#d4a853]'
                                        : 'text-white/25'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={myComment}
                              onChange={(e) => setMyComment(e.target.value)}
                              placeholder="Share a spoiler-free takeaway for fellow viewers..."
                              className="w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-[#d4a853] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={submittingReview || myComment.trim().length < 4}
                              onClick={() => void handleSubmitReview()}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#e50914] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#f6121d] disabled:opacity-40 cursor-pointer shrink-0"
                            >
                              <Send className="h-3 w-3" />
                              Post
                            </button>
                          </div>
                          {reviewError && (
                            <p className="text-[11px] text-[#ff8890]">
                              {reviewError}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="flex items-center gap-2 text-[11.5px] text-white/55">
                          <ShieldCheck className="h-3.5 w-3.5 text-white/40 shrink-0" />
                          Verified Buyers Only — Book a ticket for {movie.title} to submit a verified rating.
                        </p>
                      )}
                    </div>

                    {reviews.length > 0 && (
                      <div className="space-y-2">
                        {reviews.slice(0, 4).map((rev) => (
                          <div
                            key={rev.id}
                            className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-white">
                                {rev.authorName}{' '}
                                <span className="ml-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] text-emerald-300">
                                  Verified Ticket
                                </span>
                              </span>
                              <span className="text-[#d4a853]">
                                {'★'.repeat(rev.rating)}
                              </span>
                            </div>
                            <p className="mt-1 text-white/75">{rev.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p className="px-5 pb-4 text-center text-[10px] text-white/40 sm:px-10 lg:px-16">
              {MOVIE_DATA_ATTRIBUTION}
            </p>

            <TrailerPlayerModal
              movie={movie}
              isOpen={trailerOpen}
              onClose={() => setTrailerOpen(false)}
              bookLabel="Book Screening Now"
              onBookAction={() => {
                setTrailerOpen(false);
                onBookTickets(movie);
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
