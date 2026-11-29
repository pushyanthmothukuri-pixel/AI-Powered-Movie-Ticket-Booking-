import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SkipForward } from 'lucide-react';

interface CinematicIntroViewProps {
  onComplete: () => void;
}

type IntroStage = 'projector' | 'emerge' | 'lock' | 'slice' | 'tear';

export const CinematicIntroView: React.FC<CinematicIntroViewProps> = ({
  onComplete,
}) => {
  const [stage, setStage] = useState<IntroStage>('projector');

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage('emerge'), 400),
      setTimeout(() => setStage('lock'), 1950),
      setTimeout(() => setStage('slice'), 2950),
      setTimeout(() => setStage('tear'), 3220),
      setTimeout(() => onComplete(), 4180),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  const isRevealed =
    stage === 'emerge' ||
    stage === 'lock' ||
    stage === 'slice' ||
    stage === 'tear';
  const isTearing = stage === 'tear';
  const isSlicing = stage === 'slice' || stage === 'tear';

  const renderScreenContent = () => (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#040406]">
      {/* Auditorium Depth & Crimson/Gold Atmosphere matching App Theme */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.15, scale: 0.9 }}
        animate={{
          opacity: isRevealed ? 0.85 : 0.35,
          scale: isRevealed ? 1.06 : 0.92,
        }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 transform-gpu"
        style={{
          background:
            'radial-gradient(ellipse 72% 54% at 50% 50%, rgba(229, 9, 20, 0.24) 0%, rgba(212, 168, 83, 0.1) 42%, rgba(4, 4, 6, 0.98) 78%)',
        }}
      />

      {/* Realistic Volumetric Overhead Cinema Projector Cone */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scaleY: 0.4, scaleX: 0.65 }}
        animate={{
          opacity: [0, 0.55, 0.38],
          scaleY: 1,
          scaleX: isRevealed ? 1.15 : 0.75,
        }}
        transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
        style={{
          transformOrigin: '50% 0%',
          clipPath: 'polygon(46% 0%, 54% 0%, 96% 100%, 4% 100%)',
          background:
            'linear-gradient(180deg, rgba(255, 240, 220, 0.22) 0%, rgba(229, 9, 20, 0.12) 48%, transparent 94%)',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 h-[88vh] transform-gpu"
      />

      {/* Subtle Twin Side Anamorphic Rim Cones */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: isRevealed ? 0.32 : 0 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 transform-gpu"
        style={{
          background:
            'radial-gradient(circle at 22% 52%, rgba(212, 168, 83, 0.12), transparent 46%), radial-gradient(circle at 78% 48%, rgba(229, 9, 20, 0.16), transparent 48%)',
        }}
      />

      {/* Subtle Cinema Film Grain */}
      <div className="cine-grain pointer-events-none absolute inset-0 opacity-45" />

      {/* Full-Bleed Widescreen Letterbox Bars */}
      <motion.div
        initial={{ height: '14vh' }}
        animate={{ height: '7vh' }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute top-0 inset-x-0 z-20 bg-black"
      />
      <motion.div
        initial={{ height: '14vh' }}
        animate={{ height: '7vh' }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute bottom-0 inset-x-0 z-20 bg-black"
      />

      {/* Horizontal Projector Horizon Ignition Line */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{
          scaleX: [0, 1.05, 0.9],
          opacity: [0, 0.95, 0.18],
        }}
        transition={{ duration: 1.45, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-x-[6vw] top-1/2 -translate-y-1/2 h-[1.5px] bg-gradient-to-r from-transparent via-[#ff3b45] to-transparent transform-gpu"
      />

      {/* Acoustic Shockwave Ring */}
      {isRevealed && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0.55, scale: 0.25 }}
          animate={{ opacity: 0, scale: 2.3 }}
          transition={{ duration: 1.75, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute h-[44vmin] w-[44vmin] rounded-full border border-[#e50914]/45 transform-gpu"
        />
      )}

      {/* Brand Wordmark Emerging Out of Screen Depth */}
      <motion.div
        initial={{ opacity: 0, scale: 0.42, y: 12 }}
        animate={{
          opacity: isRevealed ? 1 : 0,
          scale:
            stage === 'lock' || isSlicing
              ? 1
              : isRevealed
              ? 1.02
              : 0.42,
          y: isRevealed ? 0 : 12,
        }}
        transition={{
          type: 'spring',
          stiffness: 190,
          damping: 26,
          mass: 0.9,
          opacity: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
        }}
        className="relative z-10 flex w-full flex-col items-center justify-center px-6 text-center transform-gpu"
      >
        {stage === 'lock' && (
          <motion.div
            aria-hidden="true"
            initial={{ x: '-55vw', opacity: 0 }}
            animate={{ x: '55vw', opacity: [0, 0.75, 0] }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-y-0 w-44 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent transform-gpu"
          />
        )}

        <h1 className="font-cinema whitespace-nowrap font-extrabold leading-none tracking-[0.22em] sm:tracking-[0.28em] lg:tracking-[0.34em] text-[clamp(3.25rem,11.5vw,9.75rem)]">
          <span className="bg-gradient-to-b from-white via-[#f5f5f7] to-[#a9aab8] bg-clip-text text-transparent drop-shadow-[0_6px_38px_rgba(255,255,255,0.28)]">
            CINE{' '}
          </span>
          <span className="bg-gradient-to-b from-[#ff414b] via-[#e50914] to-[#99050d] bg-clip-text text-transparent drop-shadow-[0_0_46px_rgba(229,9,20,0.72)]">
            GO
          </span>
        </h1>

        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{
            scaleX: isRevealed ? 1 : 0,
            opacity: isRevealed ? 0.9 : 0,
          }}
          transition={{ duration: 0.95, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 h-[2px] w-[58vw] max-w-[540px] rounded-full bg-gradient-to-r from-transparent via-[#e50914] via-50% to-transparent shadow-[0_0_24px_rgba(212,168,83,0.45)] transform-gpu"
        />
      </motion.div>
    </div>
  );

  return (
    <div
      style={{ perspective: 1400 }}
      className={`fixed inset-0 z-50 h-screen w-screen overflow-hidden select-none ${
        isTearing ? 'pointer-events-none' : ''
      }`}
    >
      {/* Left Half: Tears cleanly left down the vertical center revealing Home/App beneath */}
      <motion.div
        initial={{ x: '0vw', opacity: 1 }}
        animate={{
          x: isTearing ? '-55vw' : '0vw',
          opacity: isTearing ? 0.92 : 1,
        }}
        transition={{ duration: 0.92, ease: [0.65, 0, 0.2, 1] }}
        style={{ clipPath: 'inset(0 49.9% 0 0)' }}
        className="absolute inset-0 transform-gpu will-change-transform"
      >
        {renderScreenContent()}
        {/* Luminous left tear-edge rim when splitting */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-full w-[3px] bg-gradient-to-b from-transparent via-[#ff3b45] to-transparent transition-opacity duration-200 ${
            isSlicing ? 'opacity-90' : 'opacity-0'
          }`}
        />
      </motion.div>

      {/* Right Half: Tears cleanly right down the vertical center revealing Home/App beneath */}
      <motion.div
        initial={{ x: '0vw', opacity: 1 }}
        animate={{
          x: isTearing ? '55vw' : '0vw',
          opacity: isTearing ? 0.92 : 1,
        }}
        transition={{ duration: 0.92, ease: [0.65, 0, 0.2, 1] }}
        style={{ clipPath: 'inset(0 0 0 49.9%)' }}
        className="absolute inset-0 transform-gpu will-change-transform"
      >
        {renderScreenContent()}
        {/* Luminous right tear-edge rim when splitting */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-1/2 w-[3px] bg-gradient-to-b from-transparent via-[#d4a853] to-transparent transition-opacity duration-200 ${
            isSlicing ? 'opacity-90' : 'opacity-0'
          }`}
        />
      </motion.div>

      {/* Vertical Laser Tear Beam Slicing Center Right Before Halves Part */}
      {isSlicing && (
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{
            scaleY: 1,
            opacity: isTearing ? 0 : 1,
          }}
          transition={{
            scaleY: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
            opacity: { duration: 0.3 },
          }}
          className="pointer-events-none fixed inset-y-0 left-1/2 z-30 w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-white via-50% to-transparent shadow-[0_0_24px_rgba(229,9,20,0.95)] transform-gpu"
        />
      )}

      {/* Skip Intro Button */}
      <motion.button
        type="button"
        onClick={onComplete}
        initial={{ opacity: 0 }}
        animate={{ opacity: isTearing ? 0 : 0.65 }}
        whileHover={{ opacity: 1, scale: 1.03 }}
        transition={{ delay: 0.35, duration: 0.3 }}
        className="fixed bottom-10 right-6 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/85 hover:border-white/35 cursor-pointer"
      >
        <span>Skip Intro</span>
        <SkipForward className="h-3.5 w-3.5" />
      </motion.button>
    </div>
  );
};
