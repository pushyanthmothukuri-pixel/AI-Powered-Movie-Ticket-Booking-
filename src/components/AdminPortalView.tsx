import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  BarChart3,
  Camera,
  CameraOff,
  CheckCircle2,
  Film,
  Loader2,
  Plus,
  QrCode,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import {
  adminAnalyticsApi,
  AdminAnalyticsResponse,
  adminCreateMovieApi,
  GateVerifyResponse,
  verifyGateTicketApi,
} from '../services/api';
import { CATEGORIES } from '../data/movies';
import { CategoryId, Movie } from '../types/cinema';

interface AdminPortalViewProps {
  isOpen: boolean;
  onClose: () => void;
  onMovieAdded: (movie: Movie) => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  isOpen,
  onClose,
  onMovieAdded,
}) => {
  const [tab, setTab] = useState<'analytics' | 'verifier' | 'add-movie'>(
    'analytics'
  );

  // Analytics
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(
    null
  );
  const [loadingStats, setLoadingStats] = useState(false);

  // Gate Verifier & Live Webcam QR Scanner
  const [scanInput, setScanInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<GateVerifyResponse | null>(
    null
  );
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    if (!isOpen || tab !== 'verifier') {
      stopCamera();
    }
  }, [isOpen, tab]);

  const startCameraScanner = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access requires HTTPS or localhost.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);

      const scanFrame = async () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth || 480;
          canvas.height = video.videoHeight || 360;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, canvas.width, canvas.height);
            if (decoded?.data) {
              setScanInput(decoded.data);
              stopCamera();
              setVerifying(true);
              try {
                const res = await verifyGateTicketApi(decoded.data, true);
                setVerifyResult(res);
              } catch {
                setVerifyResult({
                  valid: false,
                  status: 'invalid',
                  message: 'Could not reach FastAPI verification endpoint.',
                  booking: null,
                });
              } finally {
                setVerifying(false);
              }
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(() => void scanFrame());
      };

      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play();
          rafRef.current = requestAnimationFrame(() => void scanFrame());
        }
      }, 60);
    } catch {
      setCameraError(
        'Camera permission denied or no webcam detected on this device.'
      );
      stopCamera();
    }
  };

  // Add Movie
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('scifi');
  const [language, setLanguage] = useState('English');
  const [duration, setDuration] = useState('2h 15m');
  const [rating, setRating] = useState('8.8');
  const [director, setDirector] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [status, setStatus] = useState<'now-showing' | 'coming-soon'>(
    'now-showing'
  );
  const [savingMovie, setSavingMovie] = useState(false);
  const [movieFeedback, setMovieFeedback] = useState<string | null>(null);

  const loadAnalytics = async () => {
    setLoadingStats(true);
    try {
      const data = await adminAnalyticsApi();
      setAnalytics(data);
    } catch {
      setAnalytics(null);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    if (isOpen && tab === 'analytics') {
      void loadAnalytics();
    }
  }, [isOpen, tab]);

  const handleVerifyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    setVerifying(true);
    try {
      const res = await verifyGateTicketApi(scanInput, true);
      setVerifyResult(res);
    } catch {
      setVerifyResult({
        valid: false,
        status: 'invalid',
        message: 'Could not reach FastAPI verification endpoint.',
        booking: null,
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || synopsis.trim().length < 10) {
      setMovieFeedback('Provide a title and synopsis (at least 10 characters).');
      return;
    }

    setSavingMovie(true);
    setMovieFeedback(null);
    const cat = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];
    try {
      const created = await adminCreateMovieApi({
        title: title.trim(),
        categoryId,
        genres: [cat.label.split('&')[0].trim(), 'Feature'],
        status,
        poster: cat.poster,
        rating: Math.min(10, Math.max(1, Number(rating) || 8.5)),
        duration: duration.trim() || '2h 15m',
        language: language.trim() || 'English',
        director: director.trim() || 'CINE GO Studios',
        synopsis: synopsis.trim(),
        formats: ['IMAX 2D', 'Dolby Atmos', 'Laser 2D'],
      });
      onMovieAdded(created);
      setTitle('');
      setDirector('');
      setSynopsis('');
      setMovieFeedback(`Added "${created.title}" to CINE GO database.`);
    } catch {
      setMovieFeedback('Backend unavailable — start FastAPI server on :8000.');
    } finally {
      setSavingMovie(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label="CINE GO Admin Studio"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-4xl max-h-[88vh] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e0e14] shadow-[0_32px_90px_rgba(0,0,0,0.94)]"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4a853]">
                  Theatre Operations &amp; Database Console
                </p>
                <h2 className="font-display text-3xl tracking-[0.08em] text-white">
                  CINE GO ADMIN STUDIO
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('analytics')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    tab === 'analytics'
                      ? 'bg-[#e50914] text-white'
                      : 'border border-white/12 text-white/70 hover:text-white'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Analytics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('verifier')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    tab === 'verifier'
                      ? 'bg-[#e50914] text-white'
                      : 'border border-white/12 text-white/70 hover:text-white'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Gate QR Verifier</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('add-movie')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    tab === 'add-movie'
                      ? 'bg-[#e50914] text-white'
                      : 'border border-white/12 text-white/70 hover:text-white'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Movie</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="ml-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/12 text-white/60 hover:text-white cursor-pointer"
                  aria-label="Close Admin Studio"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 cine-scrollbar">
              {tab === 'analytics' && (
                <div className="space-y-6">
                  {loadingStats ? (
                    <div className="flex items-center justify-center py-12 text-sm text-white/65">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#d4a853]" />
                      Loading live SQL analytics...
                    </div>
                  ) : !analytics ? (
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/60">
                      Start the FastAPI backend (`npm run dev:backend` or `npm run dev:all`) to view live SQL analytics.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-white/45">
                            Total Revenue
                          </span>
                          <p className="mt-1 text-2xl font-semibold text-[#d4a853]">
                            ₹{analytics.totalRevenue.toLocaleString('en-IN')}
                          </p>
                          <p className="mt-1 text-[10.5px] text-white/50">
                            Tickets ₹
                            {(analytics.ticketRevenue ?? analytics.totalRevenue).toLocaleString('en-IN')}{' '}
                            · F&amp;B ₹{(analytics.snackRevenue ?? 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-white/45">
                            Tickets Sold
                          </span>
                          <p className="mt-1 text-2xl font-semibold text-white">
                            {analytics.totalSeatsSold}
                          </p>
                          <p className="mt-1 text-[10.5px] text-white/50">
                            {analytics.totalReviews ?? 0} verified buyer reviews
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-white/45">
                            Gate Admitted
                          </span>
                          <p className="mt-1 text-2xl font-semibold text-emerald-400">
                            {analytics.admittedPasses} / {analytics.totalBookings}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-white/45">
                            Registered Users
                          </span>
                          <p className="mt-1 text-2xl font-semibold text-white">
                            {analytics.totalUsers}
                          </p>
                        </div>
                      </div>

                      {analytics.movieBreakdown.length > 0 && (
                        <div>
                          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
                            Box Office Breakdown by Film
                          </h3>
                          <div className="space-y-2">
                            {analytics.movieBreakdown.map((item) => (
                              <div
                                key={item.movieTitle}
                                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-4 py-2.5 text-sm"
                              >
                                <span className="font-medium text-white">
                                  {item.movieTitle}
                                </span>
                                <div className="flex items-center gap-4 text-xs text-white/65">
                                  <span>{item.seats} seats</span>
                                  <span className="font-semibold text-[#d4a853]">
                                    ₹{item.revenue.toLocaleString('en-IN')}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Hall Row Occupancy Heatmap & AI Dynamic Pricing Advisor */}
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {analytics.rowHeatmap && (
                          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                              Hall Row Occupancy Heatmap (I → A)
                            </h3>
                            <div className="space-y-1.5">
                              {analytics.rowHeatmap.map((r) => {
                                const maxCount = Math.max(
                                  1,
                                  ...analytics.rowHeatmap!.map((x) => x.count)
                                );
                                const pct = Math.round((r.count / maxCount) * 100);
                                return (
                                  <div
                                    key={r.row}
                                    className="flex items-center gap-2.5 text-xs"
                                  >
                                    <span className="w-4 font-mono text-white/60">
                                      {r.row}
                                    </span>
                                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                                      <div
                                        style={{ width: `${pct}%` }}
                                        className="h-full rounded-full bg-gradient-to-r from-[#d4a853] to-[#e50914]"
                                      />
                                    </div>
                                    <span className="w-10 text-right text-white/55">
                                      {r.count}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {analytics.pricingTips && (
                          <div className="rounded-xl border border-[#d4a853]/25 bg-[#d4a853]/[0.06] p-4">
                            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#e9c478]">
                              AI Dynamic Pricing Advisor
                            </h3>
                            <ul className="space-y-2.5 text-xs leading-relaxed text-white/80">
                              {analytics.pricingTips.map((tip, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="text-[#d4a853]">•</span>
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {tab === 'verifier' && (
                <div className="mx-auto max-w-xl space-y-5 py-2">
                  <div className="text-center">
                    <ShieldCheck className="mx-auto h-8 w-8 text-[#d4a853]" />
                    <h3 className="mt-2 text-lg font-medium text-white">
                      Gate E-Ticket &amp; Live Camera QR Verifier
                    </h3>
                    <p className="mt-1 text-xs text-white/55">
                      Scan a phone E-Ticket QR live via webcam or enter a Pass ID
                      (e.g. <code>CG-8492A</code>) to admit guests and block
                      duplicate scans.
                    </p>
                    <div className="mt-3 flex justify-center">
                      {cameraOpen ? (
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white hover:bg-white/15 cursor-pointer"
                        >
                          <CameraOff className="h-3.5 w-3.5 text-[#ff6b72]" />
                          Stop Camera Scanner
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void startCameraScanner()}
                          className="inline-flex items-center gap-2 rounded-full border border-[#d4a853]/45 bg-[#d4a853]/15 px-4 py-1.5 text-xs font-semibold text-[#e9c478] hover:bg-[#d4a853]/25 cursor-pointer"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Scan QR via Live Webcam
                        </button>
                      )}
                    </div>
                  </div>

                  {cameraError && (
                    <p className="rounded-lg border border-[#e50914]/40 bg-[#e50914]/10 px-3 py-2 text-center text-xs text-[#ff8890]">
                      {cameraError}
                    </p>
                  )}

                  {cameraOpen && (
                    <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-[#d4a853]/40 bg-black">
                      <video
                        ref={videoRef}
                        muted
                        playsInline
                        className="aspect-video w-full object-cover"
                      />
                      <canvas ref={canvasRef} className="hidden" />
                      <div className="pointer-events-none absolute inset-4 rounded-lg border-2 border-dashed border-[#e50914]/70" />
                      <span className="absolute bottom-2 inset-x-0 text-center text-[10px] uppercase tracking-widest text-white/80">
                        Hold phone E-Ticket QR inside frame
                      </span>
                    </div>
                  )}

                  <form onSubmit={handleVerifyTicket} className="space-y-3">
                    <textarea
                      rows={3}
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      placeholder="Paste scanned QR text or enter Pass ID (e.g. CG-8492A)..."
                      className="w-full rounded-xl border border-white/15 bg-[#14141d] p-3.5 font-mono text-xs text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={verifying || !scanInput.trim()}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#e50914] py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#f6121d] disabled:opacity-45 cursor-pointer"
                    >
                      {verifying ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Ticket className="h-4 w-4" />
                          <span>Verify &amp; Mark Admitted</span>
                        </>
                      )}
                    </button>
                  </form>

                  {verifyResult && (
                    <div
                      className={`rounded-xl border p-4 ${
                        verifyResult.valid
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : verifyResult.status === 'already-used'
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-[#e50914]/45 bg-[#e50914]/10'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {verifyResult.valid ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                        ) : (
                          <AlertTriangle
                            className={`h-5 w-5 shrink-0 ${
                              verifyResult.status === 'already-used'
                                ? 'text-amber-400'
                                : 'text-[#ff5c65]'
                            }`}
                          />
                        )}
                        <div>
                          <p className="text-sm font-semibold uppercase tracking-wider text-white">
                            {verifyResult.status.replace('-', ' ')}
                          </p>
                          <p className="mt-1 text-xs text-white/80">
                            {verifyResult.message}
                          </p>
                          {verifyResult.booking && (
                            <p className="mt-2 text-xs text-white/65">
                              {verifyResult.booking.movieTitle} ·{' '}
                              {verifyResult.booking.theatreName} ·{' '}
                              {verifyResult.booking.time} · Seats:{' '}
                              {verifyResult.booking.seats.join(', ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'add-movie' && (
                <form
                  onSubmit={handleCreateMovie}
                  className="mx-auto max-w-xl space-y-4"
                >
                  <div className="flex items-center gap-2 text-white">
                    <Film className="h-4 w-4 text-[#e50914]" />
                    <h3 className="text-base font-medium">
                      Publish New Screening to SQLite Catalog
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Movie Title (e.g. Horizon Echo)"
                      className="rounded-lg border border-white/15 bg-[#14141d] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                    <select
                      value={categoryId}
                      onChange={(e) =>
                        setCategoryId(e.target.value as CategoryId)
                      }
                      className="rounded-lg border border-white/15 bg-[#14141d] px-3.5 py-2.5 text-sm text-white focus:border-[#e50914] focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#14141d]">
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      placeholder="Language (e.g. Hindi, English)"
                      className="rounded-lg border border-white/15 bg-[#14141d] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="Duration (e.g. 2h 18m)"
                      className="rounded-lg border border-white/15 bg-[#14141d] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={director}
                      onChange={(e) => setDirector(e.target.value)}
                      placeholder="Director Name"
                      className="rounded-lg border border-white/15 bg-[#14141d] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="10"
                        value={rating}
                        onChange={(e) => setRating(e.target.value)}
                        className="w-24 rounded-lg border border-white/15 bg-[#14141d] px-3 py-2.5 text-sm text-white focus:border-[#e50914] focus:outline-none"
                      />
                      <select
                        value={status}
                        onChange={(e) =>
                          setStatus(
                            e.target.value as 'now-showing' | 'coming-soon'
                          )
                        }
                        className="flex-1 rounded-lg border border-white/15 bg-[#14141d] px-3 py-2.5 text-sm text-white focus:border-[#e50914] focus:outline-none"
                      >
                        <option value="now-showing">Now Showing</option>
                        <option value="coming-soon">Coming Soon</option>
                      </select>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={synopsis}
                    onChange={(e) => setSynopsis(e.target.value)}
                    placeholder="Movie synopsis..."
                    className="w-full rounded-lg border border-white/15 bg-[#14141d] p-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                  />

                  {movieFeedback && (
                    <p className="text-xs text-[#d4a853]">{movieFeedback}</p>
                  )}

                  <button
                    type="submit"
                    disabled={savingMovie}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#e50914] py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#f6121d] disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {savingMovie ? 'Publishing...' : 'Add Movie to CINE GO'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
