import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SkipForward } from 'lucide-react';

interface CinematicIntroViewProps {
  onComplete: () => void;
}

type IntroStage = 'open' | 'read' | 'rip' | 'fly';

/**
 * Interlocking jagged tear polyline coordinates from top-center (0.50, 0) to bottom-center (0.50, 1).
 * Used in normalized objectBoundingBox SVG clipPaths so left & right paper halves fit seamlessly,
 * then separate along crisp torn paper fibers.
 */
const JAGGED_SEAM_POINTS: [number, number][] = [
  [0.5, 0.0],
  [0.486, 0.06],
  [0.514, 0.12],
  [0.49, 0.19],
  [0.517, 0.26],
  [0.483, 0.33],
  [0.511, 0.4],
  [0.492, 0.47],
  [0.518, 0.54],
  [0.485, 0.61],
  [0.513, 0.68],
  [0.489, 0.75],
  [0.515, 0.82],
  [0.487, 0.89],
  [0.509, 0.95],
  [0.498, 1.0],
];

const LEFT_PAGE_CLIP_PATH = `M 0,0 L 0.501,0 ${JAGGED_SEAM_POINTS.slice(1)
  .map(([x, y]) => `L ${(x + 0.001).toFixed(3)},${y}`)
  .join(' ')} L 0,1 Z`;

const RIGHT_PAGE_CLIP_PATH = `M 0.499,0 L 1,0 L 1,1 ${[...JAGGED_SEAM_POINTS]
  .reverse()
  .map(([x, y]) => `L ${(x - 0.001).toFixed(3)},${y}`)
  .join(' ')} Z`;

const SEAM_STROKE_D = JAGGED_SEAM_POINTS.map(
  ([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x * 100} ${y * 100}`
).join(' ');

const PAPER_SCRAPS = [
  { id: 's1', top: '18%', x: -180, y: -90, rot: -140, delay: 0.05, size: 'h-3 w-5' },
  { id: 's2', top: '36%', x: 165, y: -60, rot: 160, delay: 0.12, size: 'h-2.5 w-4' },
  { id: 's3', top: '52%', x: -130, y: 80, rot: -210, delay: 0.18, size: 'h-3 w-4' },
  { id: 's4', top: '69%', x: 210, y: 110, rot: 195, delay: 0.24, size: 'h-2.5 w-5' },
  { id: 's5', top: '84%', x: -95, y: 140, rot: -115, delay: 0.3, size: 'h-2 w-4' },
];

export const CinematicIntroView: React.FC<CinematicIntroViewProps> = ({
  onComplete,
}) => {
  const [stage, setStage] = useState<IntroStage>('open');

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage('read'), 750),
      setTimeout(() => setStage('rip'), 2650),
      setTimeout(() => setStage('fly'), 3300),
      setTimeout(() => onComplete(), 4550),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  const isReadingOrLater =
    stage === 'read' || stage === 'rip' || stage === 'fly';
  const isRipping = stage === 'rip';
  const isFlying = stage === 'fly';

  const renderBookPageSurface = (side: 'left' | 'right') => (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 70% at 50% 48%, #201e27 0%, #14131a 56%, #0c0b10 100%)',
      }}
    >
      {/* Subtle Paper Grain & Horizontal Fiber Lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(244,232,208,0.025) 0px, transparent 1px, transparent 4px), radial-gradient(rgba(255,244,224,0.04) 1px, transparent 0)',
          backgroundSize: '100% 5px, 18px 18px',
        }}
      />

      {/* Book Spine Gutter Shadow (left) & Stacked Page Leaves Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.88) 0%, rgba(212,168,83,0.08) 28%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-3 left-1.5 sm:left-3 w-[5px] border-l border-r border-[#e8dcc8]/20 opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-3 right-1.5 sm:right-3 w-[5px] border-l border-r border-[#e8dcc8]/20 opacity-70"
      />

      {/* Subtle Printed Frame Rules Inside the Book Page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 sm:inset-10 border border-[#d4a853]/18"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-8 sm:inset-12 border border-white/[0.06]"
      />

      {/* Soft Warm Cinema Paper Spotlight Highlight */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '-45vw', opacity: 0 }}
        animate={{
          x: isReadingOrLater ? '45vw' : '-45vw',
          opacity: isReadingOrLater ? [0, 0.35, 0] : 0,
        }}
        transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 w-56 -skew-x-12 bg-gradient-to-r from-transparent via-[#f5e7cc]/12 to-transparent transform-gpu"
      />

      {/* CINE GO Printed Onto the Book Page Surface */}
      <motion.div
        initial={{ opacity: 0.7, scale: 0.94 }}
        animate={{
          opacity: 1,
          scale: isReadingOrLater ? 1 : 0.94,
        }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex w-full flex-col items-center justify-center px-6 text-center transform-gpu"
      >
        <h1 className="font-cinema whitespace-nowrap font-extrabold leading-none tracking-[0.22em] sm:tracking-[0.28em] lg:tracking-[0.34em] text-[clamp(3.2rem,11vw,9.5rem)] drop-shadow-[0_4px_2px_rgba(0,0,0,0.85)]">
          <span className="bg-gradient-to-b from-[#fffdf8] via-[#ebe4d4] to-[#b8b0a0] bg-clip-text text-transparent">
            CINE{' '}
          </span>
          <span className="bg-gradient-to-b from-[#ff3b45] via-[#e50914] to-[#98050d] bg-clip-text text-transparent">
            GO
          </span>
        </h1>

        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{
            scaleX: isReadingOrLater ? 1 : 0,
            opacity: isReadingOrLater ? 0.85 : 0,
          }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 h-[2px] w-[52vw] max-w-[480px] rounded-full bg-gradient-to-r from-transparent via-[#d4a853] to-transparent transform-gpu"
        />
      </motion.div>

      {/* Torn Cream Paper-Fiber Edge Highlight Along Jagged Cut */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200 ${
          isRipping || isFlying ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <path
          d={SEAM_STROKE_D}
          fill="none"
          stroke={side === 'left' ? '#e8dcc8' : '#d8cab2'}
          strokeWidth="2.2"
          vectorEffect="non-scaling-stroke"
          style={{
            filter: 'drop-shadow(0 0 3px rgba(232,220,200,0.55))',
          }}
        />
      </svg>
    </div>
  );

  return (
    <div
      style={{ perspective: 1600 }}
      className={`fixed inset-0 z-50 h-screen w-screen overflow-hidden select-none ${
        isFlying ? 'pointer-events-none' : ''
      }`}
    >
      {/* Hidden SVG ClipPaths matching exact interlocking paper teeth */}
      <svg className="absolute h-0 w-0" aria-hidden="true">
        <defs>
          <clipPath id="cinego-tear-left" clipPathUnits="objectBoundingBox">
            <path d={LEFT_PAGE_CLIP_PATH} />
          </clipPath>
          <clipPath id="cinego-tear-right" clipPathUnits="objectBoundingBox">
            <path d={RIGHT_PAGE_CLIP_PATH} />
          </clipPath>
        </defs>
      </svg>

      {/* Unbroken Single Sheet during Open & Read — Zero early seam before the end tear */}
      {!isRipping && !isFlying && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 z-10 transform-gpu"
        >
          {renderBookPageSurface('left')}
        </motion.div>
      )}

      {/* LEFT TORN PAPER HALF ("CINE") — only separates at end during rip & fly */}
      {(isRipping || isFlying) && (
        <motion.div
          initial={{ opacity: 1, scale: 1, x: '0vw', y: '0vh', rotateZ: 0, rotateY: 0 }}
          animate={
            isFlying
              ? {
                  opacity: [1, 1, 0.85, 0],
                  scale: [1, 1.04, 0.92, 0.82],
                  x: ['0vw', '-22vw', '-68vw', '-115vw'],
                  y: ['0vh', '-4vh', '-12vh', '-20vh'],
                  rotateZ: [0, -7, -18, -28],
                  rotateY: [0, 18, 42, 62],
                  rotateX: [0, 6, 14, 18],
                }
              : {
                  opacity: 1,
                  scale: 1,
                  x: '-1.8vw',
                  y: '0.5vh',
                  rotateZ: -1.4,
                  rotateY: 6,
                  rotateX: 1.5,
                }
          }
          transition={
            isFlying
              ? { duration: 1.25, ease: [0.45, 0, 0.2, 1] }
              : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
          }
          style={{
            clipPath: 'url(#cinego-tear-left)',
            transformOrigin: '15% 85%',
          }}
          className="absolute inset-0 transform-gpu will-change-transform drop-shadow-[16px_12px_36px_rgba(0,0,0,0.85)]"
        >
          {renderBookPageSurface('left')}
        </motion.div>
      )}

      {/* RIGHT TORN PAPER HALF ("GO") — only separates at end during rip & fly */}
      {(isRipping || isFlying) && (
        <motion.div
          initial={{ opacity: 1, scale: 1, x: '0vw', y: '0vh', rotateZ: 0, rotateY: 0 }}
          animate={
            isFlying
              ? {
                  opacity: [1, 1, 0.85, 0],
                  scale: [1, 1.05, 0.9, 0.8],
                  x: ['0vw', '24vw', '70vw', '118vw'],
                  y: ['0vh', '3vh', '10vh', '16vh'],
                  rotateZ: [0, 8, 20, 30],
                  rotateY: [0, -18, -44, -64],
                  rotateX: [0, -5, -12, -16],
                }
              : {
                  opacity: 1,
                  scale: 1,
                  x: '1.8vw',
                  y: '-0.5vh',
                  rotateZ: 1.6,
                  rotateY: -6,
                  rotateX: -1.5,
                }
          }
          transition={
            isFlying
              ? { duration: 1.28, ease: [0.45, 0, 0.2, 1] }
              : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
          }
          style={{
            clipPath: 'url(#cinego-tear-right)',
            transformOrigin: '85% 85%',
          }}
          className="absolute inset-0 transform-gpu will-change-transform drop-shadow-[-16px_12px_36px_rgba(0,0,0,0.85)]"
        >
          {renderBookPageSurface('right')}
        </motion.div>
      )}

      {/* Progressive Top-to-Bottom Tear Line Unzipping Down the Paper Fiber Seam */}
      {isRipping && (
        <motion.svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 h-full w-full"
        >
          <motion.path
            d={SEAM_STROKE_D}
            fill="none"
            stroke="#f5e7cc"
            strokeWidth="3.2"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: [1, 1, 0.3] }}
            transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
            style={{
              filter: 'drop-shadow(0 0 8px rgba(229,9,20,0.75))',
            }}
          />
        </motion.svg>
      )}

      {/* Drifting Paper Scraps Fluttering Off the Tear Seam */}
      {(isRipping || isFlying) &&
        PAPER_SCRAPS.map((scrap) => (
          <motion.span
            key={scrap.id}
            aria-hidden="true"
            initial={{ opacity: 0.9, x: 0, y: 0, rotate: 0, scale: 1 }}
            animate={{
              opacity: [0.95, 0.85, 0],
              x: scrap.x,
              y: scrap.y,
              rotate: scrap.rot,
              scale: 0.6,
            }}
            transition={{
              duration: 1.25,
              delay: scrap.delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ top: scrap.top, left: '50%' }}
            className={`pointer-events-none fixed z-30 -translate-x-1/2 rounded-[1px] border border-[#e8dcc8]/40 bg-[#23202a] shadow-md transform-gpu ${scrap.size}`}
          />
        ))}

      {/* Skip Intro Button */}
      <motion.button
        type="button"
        onClick={onComplete}
        initial={{ opacity: 0 }}
        animate={{ opacity: isFlying ? 0 : 0.7 }}
        whileHover={{ opacity: 1, scale: 1.03 }}
        transition={{ delay: 0.3, duration: 0.3 }}
        className="fixed bottom-10 right-6 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/85 hover:border-white/35 cursor-pointer"
      >
        <span>Skip Intro</span>
        <SkipForward className="h-3.5 w-3.5" />
      </motion.button>
    </div>
  );
};
