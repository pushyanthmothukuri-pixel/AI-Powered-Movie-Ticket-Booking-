import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, Ticket, Volume2, VolumeX, X } from 'lucide-react';
import { Movie } from '../types/cinema';

interface TrailerPlayerModalProps {
  movie: Movie | null;
  isOpen: boolean;
  onClose: () => void;
  onBookAction?: () => void;
  bookLabel?: string;
}

const TOTAL_SECONDS = 18;

export const TrailerPlayerModal: React.FC<TrailerPlayerModalProps> = ({
  movie,
  isOpen,
  onClose,
  onBookAction,
  bookLabel = 'Book Screening Now',
}) => {
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [useYoutube, setUseYoutube] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setElapsed(0);
      setPlaying(true);
      setMuted(true);
      setUseYoutube(false);
      return;
    }
    setElapsed(0);
    setPlaying(true);
    setUseYoutube(false);
  }, [isOpen, movie?.id]);

  // Progress timer
  useEffect(() => {
    if (!isOpen || !playing) return;
    const timer = setInterval(() => {
      setElapsed((prev) => (prev + 0.1 >= TOTAL_SECONDS ? 0 : prev + 0.1));
    }, 100);
    return () => clearInterval(timer);
  }, [isOpen, playing]);

  // Ambient cinema Web Audio chord when unmuted
  useEffect(() => {
    const stopAudio = () => {
      for (const osc of oscNodesRef.current) {
        try {
          osc.stop();
        } catch {
          // ignore
        }
      }
      oscNodesRef.current = [];
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };

    if (!isOpen || !playing || muted) {
      stopAudio();
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.04;
      master.connect(ctx.destination);

      // Deep cinematic D-minor drone chord (73.4Hz, 110Hz, 146.8Hz, 220Hz)
      for (const freq of [73.42, 110.0, 146.83, 220.0]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        osc.connect(filter);
        filter.connect(master);
        osc.start();
        oscNodesRef.current.push(osc);
      }
    } catch {
      // Ignore if AudioContext unavailable
    }

    return stopAudio;
  }, [isOpen, playing, muted]);

  if (!movie) return null;

  const beat =
    elapsed < 5
      ? 'studio'
      : elapsed < 10
      ? 'synopsis'
      : elapsed < 14
      ? 'credits'
      : 'title';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 h-screen w-screen flex flex-col bg-black transform-gpu"
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#060609]">
            {/* Full-Screen Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 sm:px-10 py-3.5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
                  {movie.title} — Theatrical Trailer Reel
                </p>
                <p className="text-[11px] text-white/50">
                  {movie.trailerPreviewTagline}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {movie.trailerYoutubeId && (
                  <button
                    type="button"
                    onClick={() => setUseYoutube((prev) => !prev)}
                    className="rounded-full border border-[#d4a853]/40 bg-[#d4a853]/12 px-3 py-1 text-[11px] font-medium text-[#e9c478] hover:bg-[#d4a853]/20 cursor-pointer"
                  >
                    {useYoutube ? 'CINE GO Reel' : 'YouTube Trailer'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-white/15 bg-white/[0.06] p-2 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close trailer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Full-Screen Cinema Stage */}
            <div className="relative flex-1 w-full overflow-hidden bg-black">
              {useYoutube && movie.trailerYoutubeId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${movie.trailerYoutubeId}?autoplay=1&rel=0`}
                  title={`${movie.title} Official Trailer`}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <>
                  <motion.img
                    src={movie.backdrop}
                    alt={movie.title}
                    animate={
                      playing
                        ? { scale: [1.04, 1.14, 1.06], x: [-8, 8, -4] }
                        : undefined
                    }
                    transition={{
                      duration: 12,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'easeInOut',
                    }}
                    className="h-full w-full object-cover brightness-[0.62]"
                  />
                  {/* Widescreen cinema letterbox bars */}
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-8 bg-black" />
                  <div className="pointer-events-none absolute bottom-0 inset-x-0 h-8 bg-black" />

              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 px-8 text-center">
                <AnimatePresence mode="wait">
                  {beat === 'studio' && (
                    <motion.div
                      key="beat-studio"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.05 }}
                    >
                      <span className="text-xs uppercase tracking-[0.38em] text-[#d4a853]">
                        CINE GO ORIGINALS · {movie.formats[0] ?? 'IMAX 2D'}
                      </span>
                      <p className="mt-2 text-lg font-light tracking-widest text-white/85">
                        A FILM BY {movie.director.toUpperCase()}
                      </p>
                    </motion.div>
                  )}
                  {beat === 'synopsis' && (
                    <motion.p
                      key="beat-synopsis"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="max-w-lg text-sm sm:text-base leading-relaxed text-white/90 drop-shadow"
                    >
                      &ldquo;{movie.synopsis}&rdquo;
                    </motion.p>
                  )}
                  {beat === 'credits' && (
                    <motion.div
                      key="beat-credits"
                      initial={{ opacity: 0, letterSpacing: '0.35em' }}
                      animate={{ opacity: 1, letterSpacing: '0.2em' }}
                      exit={{ opacity: 0 }}
                      className="space-y-1.5"
                    >
                      <p className="text-[11px] uppercase text-[#d4a853]">
                        STARRING
                      </p>
                      <p className="text-base sm:text-xl font-medium uppercase text-white">
                        {movie.cast.map((c) => c.name).join(' · ')}
                      </p>
                    </motion.div>
                  )}
                  {beat === 'title' && (
                    <motion.div
                      key="beat-title"
                      initial={{ opacity: 0, scale: 1.18 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    >
                      <h3 className="font-display text-5xl sm:text-6xl tracking-[0.14em] text-white drop-shadow-xl">
                        {movie.title}
                      </h3>
                      <p className="mt-1.5 text-xs uppercase tracking-[0.26em] text-[#e50914]">
                        {movie.releaseDate}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {onBookAction && (
                  <button
                    type="button"
                    onClick={onBookAction}
                    className="mt-6 flex items-center gap-2 rounded-full bg-[#e50914] px-5 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#f6121d] transition-colors cursor-pointer"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    <span>{bookLabel}</span>
                  </button>
                )}
              </div>
                </>
              )}
            </div>

            {/* Player Controls */}
            <div className="flex items-center gap-3 border-t border-white/10 bg-[#0d0d13] px-5 sm:px-10 py-3 text-xs text-white/75">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="rounded-full p-1.5 hover:bg-white/10 text-white cursor-pointer"
                aria-label={playing ? 'Pause trailer' : 'Play trailer'}
              >
                {playing ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={TOTAL_SECONDS}
                step={0.1}
                value={elapsed}
                onChange={(e) => setElapsed(Number(e.target.value))}
                className="h-1 flex-1 accent-[#e50914] cursor-pointer"
                aria-label="Trailer timeline"
              />

              <span className="font-mono text-[11px] text-white/50">
                0:{String(Math.floor(elapsed)).padStart(2, '0')} / 0:
                {TOTAL_SECONDS}
              </span>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] hover:border-white/25 text-white cursor-pointer"
                title={muted ? 'Enable Cinema Score' : 'Mute Cinema Score'}
              >
                {muted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-white/50" />
                    <span>Audio Off</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#d4a853]" />
                    <span>Atmos Score</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
