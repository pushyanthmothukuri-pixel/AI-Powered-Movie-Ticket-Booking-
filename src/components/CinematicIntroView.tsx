import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Film,
  Play,
  Popcorn,
  QrCode,
  SkipForward,
  Sparkles,
  Star,
  Ticket,
  Video,
  Volume2,
} from 'lucide-react';

interface CinematicIntroViewProps {
  onComplete: () => void;
}

type IntroStage = 'ignite' | 'project' | 'converge' | 'exit';

interface BeamTileSpec {
  id: string;
  Icon: React.FC<{ className?: string }>;
  /** Target position inside the full-screen leftward light cone */
  endX: string;
  endY: string;
  sizeClass: string;
  iconClass: string;
  accentDot: string;
  delay: number;
  depthOpacity: number;
  blurClass?: string;
}

const CINEMA_BEAM_TILES: BeamTileSpec[] = [
  {
    id: 'tile-ticket-lg',
    Icon: Ticket,
    endX: '-60vw',
    endY: '-28vh',
    sizeClass: 'h-20 w-20 sm:h-24 sm:w-24',
    iconClass: 'h-9 w-9 sm:h-11 sm:w-11 text-white/90',
    accentDot: 'bg-[#e50914]',
    delay: 0.1,
    depthOpacity: 0.92,
  },
  {
    id: 'tile-popcorn-lg',
    Icon: Popcorn,
    endX: '-58vw',
    endY: '26vh',
    sizeClass: 'h-20 w-20 sm:h-24 sm:w-24',
    iconClass: 'h-9 w-9 sm:h-11 sm:w-11 text-[#f3d18a]',
    accentDot: 'bg-[#d4a853]',
    delay: 0.16,
    depthOpacity: 0.92,
  },
  {
    id: 'tile-film-mid',
    Icon: Film,
    endX: '-42vw',
    endY: '-12vh',
    sizeClass: 'h-14 w-14 sm:h-16 sm:w-16',
    iconClass: 'h-7 w-7 text-white/85',
    accentDot: 'bg-[#e50914]',
    delay: 0.22,
    depthOpacity: 0.85,
  },
  {
    id: 'tile-qr-mid',
    Icon: QrCode,
    endX: '-40vw',
    endY: '18vh',
    sizeClass: 'h-14 w-14 sm:h-16 sm:w-16',
    iconClass: 'h-7 w-7 text-emerald-300',
    accentDot: 'bg-emerald-400',
    delay: 0.26,
    depthOpacity: 0.82,
  },
  {
    id: 'tile-atmos-mid',
    Icon: Volume2,
    endX: '-27vw',
    endY: '-6vh',
    sizeClass: 'h-12 w-12 sm:h-14 sm:w-14',
    iconClass: 'h-6 w-6 text-[#d4a853]',
    accentDot: 'bg-[#e50914]',
    delay: 0.3,
    depthOpacity: 0.78,
  },
  {
    id: 'tile-video-sm',
    Icon: Video,
    endX: '-32vw',
    endY: '-26vh',
    sizeClass: 'h-11 w-11',
    iconClass: 'h-5 w-5 text-white/75',
    accentDot: 'bg-[#d4a853]',
    delay: 0.34,
    depthOpacity: 0.65,
  },
  {
    id: 'tile-play-sm',
    Icon: Play,
    endX: '-24vw',
    endY: '13vh',
    sizeClass: 'h-10 w-10',
    iconClass: 'h-4 w-4 text-[#ff4d57] fill-[#ff4d57]',
    accentDot: 'bg-[#e50914]',
    delay: 0.38,
    depthOpacity: 0.7,
  },
  {
    id: 'tile-star-far',
    Icon: Star,
    endX: '-52vw',
    endY: '4vh',
    sizeClass: 'h-9 w-9',
    iconClass: 'h-4 w-4 text-[#d4a853] fill-[#d4a853]',
    accentDot: 'bg-[#d4a853]',
    delay: 0.42,
    depthOpacity: 0.45,
  },
  {
    id: 'tile-sparkles-far',
    Icon: Sparkles,
    endX: '-16vw',
    endY: '-13vh',
    sizeClass: 'h-8 w-8',
    iconClass: 'h-4 w-4 text-white/60',
    accentDot: 'bg-[#e50914]',
    delay: 0.45,
    depthOpacity: 0.42,
  },
];

export const CinematicIntroView: React.FC<CinematicIntroViewProps> = ({
  onComplete,
}) => {
  const [stage, setStage] = useState<IntroStage>('ignite');

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage('project'), 420),
      setTimeout(() => setStage('converge'), 2700),
      setTimeout(() => setStage('exit'), 3550),
      setTimeout(() => onComplete(), 4250),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  const isProjecting =
    stage === 'project' || stage === 'converge' || stage === 'exit';
  const isExiting = stage === 'exit';

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: isExiting ? 0 : 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1400 }}
      className="fixed inset-0 z-50 flex h-screen w-screen items-center overflow-hidden bg-[#050204] select-none transform-gpu"
    >
      {/* Deep Crimson Auditorium Glow Centered Behind Orb */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.3 }}
        animate={{
          opacity: isExiting ? 0 : isProjecting ? 0.95 : 0.45,
        }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 76% 50%, rgba(229, 45, 20, 0.32) 0%, rgba(120, 14, 24, 0.24) 28%, rgba(5, 2, 4, 0.98) 68%)',
        }}
      />

      {/* Concentric Optical Halo Rings Radiating Around Right-Side Orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-[16vw] sm:right-[21vw] -translate-y-1/2 translate-x-1/2"
      >
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{
            scale: isProjecting ? 1 : 0.75,
            opacity: isExiting ? 0 : 0.32,
          }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="h-[340px] w-[340px] sm:h-[520px] sm:w-[520px] rounded-full border border-[#d4a853]/25 bg-gradient-to-l from-[#e50914]/8 via-transparent to-transparent transform-gpu"
        />
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{
            scale: isProjecting ? 1.15 : 0.65,
            opacity: isExiting ? 0 : 0.16,
          }}
          transition={{ duration: 1.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 -m-16 rounded-full border border-[#ff5a36]/20 transform-gpu"
        />
      </div>

      {/* Sweeping Crimson-Amber Volumetric Projection Beam Cone (Right Orb -> Left Viewport) */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{
          scaleX: isProjecting ? 1 : 0,
          opacity: isExiting ? 0 : isProjecting ? 1 : 0,
        }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{
          transformOrigin: '100% 50%',
          clipPath: 'polygon(100% 50%, 0% 2%, 0% 98%)',
          background:
            'linear-gradient(270deg, rgba(255, 198, 120, 0.52) 0%, rgba(229, 32, 48, 0.34) 24%, rgba(155, 18, 42, 0.2) 62%, rgba(20, 4, 10, 0.04) 100%)',
        }}
        className="pointer-events-none absolute top-0 bottom-0 left-0 right-[16vw] sm:right-[21vw] transform-gpu"
      />

      {/* Razor-Sharp Top & Bottom Cone Beam Edge Highlight Lines */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{
          scaleX: isProjecting ? 1 : 0,
          opacity: isExiting ? 0 : isProjecting ? 0.65 : 0,
        }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{
          transformOrigin: '100% 50%',
          clipPath: 'polygon(100% 50%, 0% 2%, 0% 2.35%, 100% 50.15%)',
          background:
            'linear-gradient(270deg, rgba(255,215,150,0.9), rgba(229,9,20,0.45), transparent)',
        }}
        className="pointer-events-none absolute top-0 bottom-0 left-0 right-[16vw] sm:right-[21vw] transform-gpu"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{
          scaleX: isProjecting ? 1 : 0,
          opacity: isExiting ? 0 : isProjecting ? 0.65 : 0,
        }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{
          transformOrigin: '100% 50%',
          clipPath: 'polygon(100% 50%, 0% 97.65%, 0% 98%, 100% 50.15%)',
          background:
            'linear-gradient(270deg, rgba(255,215,150,0.9), rgba(229,9,20,0.45), transparent)',
        }}
        className="pointer-events-none absolute top-0 bottom-0 left-0 right-[16vw] sm:right-[21vw] transform-gpu"
      />

      {/* Luminous Molten Amber-Gold Projector Sphere on Right */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{
          scale:
            stage === 'converge'
              ? 1.14
              : isExiting
              ? 1.4
              : isProjecting
              ? 1
              : 0.72,
          opacity: isExiting ? 0 : 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 220,
          damping: 22,
        }}
        className="pointer-events-none absolute top-1/2 right-[16vw] sm:right-[21vw] z-20 -translate-y-1/2 translate-x-1/2 transform-gpu"
      >
        <div
          className="h-20 w-20 sm:h-28 sm:w-28 rounded-full shadow-[0_0_75px_rgba(255,148,54,0.85)]"
          style={{
            background:
              'radial-gradient(circle at 36% 40%, #fffbe6 0%, #ffd275 24%, #ff822e 56%, #b82510 88%, #5e0808 100%)',
          }}
        />
      </motion.div>

      {/* Projected Floating Frosted Cinema Tiles Emitting Out of Orb Across Light Cone */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 right-[16vw] sm:right-[21vw] z-10 -translate-y-1/2"
      >
        {isProjecting &&
          CINEMA_BEAM_TILES.map((tile) => {
            const Icon = tile.Icon;
            return (
              <motion.div
                key={tile.id}
                initial={{
                  x: 0,
                  y: 0,
                  scale: 0.15,
                  opacity: 0,
                }}
                animate={
                  stage === 'converge' || isExiting
                    ? {
                        x: `calc(${tile.endX} * 1.25)`,
                        y: `calc(${tile.endY} * 1.15)`,
                        scale: 1.08,
                        opacity: 0,
                      }
                    : {
                        x: tile.endX,
                        y: tile.endY,
                        scale: 1,
                        opacity: tile.depthOpacity,
                      }
                }
                transition={{
                  duration: stage === 'converge' || isExiting ? 0.85 : 1.55,
                  delay: stage === 'converge' || isExiting ? 0 : tile.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.6)] backdrop-blur-md transform-gpu ${tile.sizeClass}`}
              >
                <Icon className={tile.iconClass} />
                <span
                  className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full ring-2 ring-[#16080c] ${tile.accentDot}`}
                />
              </motion.div>
            );
          })}
      </div>

      {/* Center-Left Projected Hero Brand Anchor ("CINE GO") Inside Light Cone */}
      <motion.div
        initial={{ x: '26vw', scale: 0.45, opacity: 0 }}
        animate={{
          x:
            stage === 'converge' || isExiting
              ? '0vw'
              : isProjecting
              ? '0vw'
              : '20vw',
          scale: isExiting ? 1.08 : stage === 'converge' ? 1.04 : isProjecting ? 1 : 0.45,
          opacity: isExiting ? 0 : isProjecting ? 1 : 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 180,
          damping: 24,
          mass: 0.85,
          opacity: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
        }}
        className="relative z-20 ml-[8vw] sm:ml-[13vw] flex flex-col items-start rounded-2xl border border-white/15 bg-black/55 px-6 py-4 sm:px-9 sm:py-6 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-md transform-gpu"
      >
        <h1 className="font-cinema whitespace-nowrap font-extrabold leading-none tracking-[0.2em] sm:tracking-[0.26em] text-[clamp(2.5rem,7.2vw,6.2rem)]">
          <span className="bg-gradient-to-b from-white via-[#f5f5f7] to-[#b5b6c4] bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(255,255,255,0.28)]">
            CINE{' '}
          </span>
          <span className="bg-gradient-to-b from-[#ff3b45] via-[#e50914] to-[#a1060e] bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(229,9,20,0.75)]">
            GO
          </span>
        </h1>
        <div
          aria-hidden="true"
          className="mt-2.5 h-[2px] w-full rounded-full bg-gradient-to-r from-[#d4a853] via-[#e50914] to-transparent"
        />
      </motion.div>

      {/* Subtle Film Grain */}
      <div className="cine-grain pointer-events-none absolute inset-0 opacity-35" />

      {/* Skip Intro Button */}
      <motion.button
        type="button"
        onClick={onComplete}
        initial={{ opacity: 0 }}
        animate={{ opacity: isExiting ? 0 : 0.7 }}
        whileHover={{ opacity: 1, scale: 1.03 }}
        transition={{ delay: 0.3, duration: 0.3 }}
        className="fixed bottom-10 right-6 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/85 hover:border-white/35 cursor-pointer"
      >
        <span>Skip Intro</span>
        <SkipForward className="h-3.5 w-3.5" />
      </motion.button>
    </motion.div>
  );
};
