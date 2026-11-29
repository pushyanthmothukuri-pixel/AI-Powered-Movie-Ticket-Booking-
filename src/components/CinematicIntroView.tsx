import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioLines, SkipForward } from 'lucide-react';

interface CinematicIntroViewProps {
  onComplete: () => void;
}

type IntroStage = 'dolby' | 'atmos' | 'ai-cinema' | 'cinego' | 'exit';

const FLY_TO_SCREEN_VARIANTS = {
  initial: {
    opacity: 0,
    scale: 3.6,
    filter: 'blur(20px)',
    letterSpacing: '0.32em',
  },
  animate: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    letterSpacing: '0.16em',
    transition: {
      duration: 0.72,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.84,
    filter: 'blur(10px)',
    transition: {
      duration: 0.32,
      ease: [0.4, 0, 1, 1] as const,
    },
  },
};

export const CinematicIntroView: React.FC<CinematicIntroViewProps> = ({
  onComplete,
}) => {
  const [stage, setStage] = useState<IntroStage>('dolby');

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage('atmos'), 1150),
      setTimeout(() => setStage('ai-cinema'), 2300),
      setTimeout(() => setStage('cinego'), 3350),
      setTimeout(() => setStage('exit'), 5200),
      setTimeout(() => onComplete(), 5850),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: stage === 'exit' ? 0 : 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1200 }}
      className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#030305] px-4 select-none"
    >
      {/* Auditorium Ambient Glow */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: stage === 'cinego' ? 0.65 : 0.4,
          scale: stage === 'cinego' ? 1.08 : 1,
        }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            stage === 'cinego'
              ? 'radial-gradient(ellipse 68% 48% at 50% 50%, rgba(229, 9, 20, 0.22), rgba(79, 124, 255, 0.14) 48%, rgba(3, 3, 5, 0.98) 82%)'
              : 'radial-gradient(ellipse 64% 44% at 50% 50%, rgba(0, 229, 255, 0.18), rgba(184, 69, 255, 0.1) 46%, rgba(3, 3, 5, 0.98) 82%)',
        }}
      />

      {/* Widescreen Letterbox Bars */}
      <motion.div
        initial={{ height: '12vh' }}
        animate={{ height: stage === 'exit' ? '0vh' : '7.5vh' }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed top-0 inset-x-0 z-20 bg-black"
      />
      <motion.div
        initial={{ height: '12vh' }}
        animate={{ height: stage === 'exit' ? '0vh' : '7.5vh' }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed bottom-0 inset-x-0 z-20 bg-black"
      />

      {/* Large Edge-Lit Cinema Screen Frame */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: stage === 'exit' ? 0 : 1,
          scale: stage === 'exit' ? 1.08 : 1,
        }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full max-w-[820px] items-center justify-center"
      >
        {/* Outer Multi-Hue Diffused Halo */}
        <div
          aria-hidden="true"
          className="cine-edge-halo pointer-events-none absolute -inset-[10px] rounded-[36px] opacity-80 blur-[30px]"
        />

        {/* Luminous Perimeter Ring */}
        <div className="cine-edge-halo relative w-full rounded-[30px] p-[2.5px] shadow-[0_0_80px_rgba(0,0,0,0.96)]">
          {/* Pitch-Black Cinema Screen */}
          <div className="relative flex aspect-[16/9] w-full flex-col items-center justify-center overflow-hidden rounded-[28px] bg-[#040407] px-6">
            {/* Subtle acoustic ripple ring triggered on each word lock */}
            <motion.div
              key={`ripple-${stage}`}
              initial={{ opacity: 0.55, scale: 0.4 }}
              animate={{ opacity: 0, scale: 1.9 }}
              transition={{ duration: 0.95, ease: 'easeOut' }}
              className={`pointer-events-none absolute h-56 w-56 rounded-full border ${
                stage === 'cinego'
                  ? 'border-[#e50914]/50'
                  : 'border-cyan-300/45'
              }`}
            />

            {/* Horizontal Cinema Flare Sweep */}
            <motion.div
              key={`flare-${stage}`}
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '130%', opacity: [0, 0.9, 0] }}
              transition={{ duration: 1.05, delay: 0.15, ease: 'easeInOut' }}
              className={`pointer-events-none absolute inset-y-0 w-36 -skew-x-12 blur-md ${
                stage === 'cinego'
                  ? 'bg-gradient-to-r from-transparent via-[#ff2d3a]/30 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-cyan-300/25 to-transparent'
              }`}
            />

            {/* Word-by-word 3D Fly-to-Screen Sequence */}
            <AnimatePresence mode="wait">
              {stage === 'dolby' && (
                <motion.div
                  key="word-dolby"
                  variants={FLY_TO_SCREEN_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col items-center text-center"
                >
                  <span className="font-display text-[64px] sm:text-[104px] lg:text-[124px] leading-none text-white drop-shadow-[0_0_32px_rgba(0,229,255,0.75)]">
                    DOLBY
                  </span>
                </motion.div>
              )}

              {stage === 'atmos' && (
                <motion.div
                  key="word-atmos"
                  variants={FLY_TO_SCREEN_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col items-center text-center"
                >
                  <span className="font-display text-[64px] sm:text-[104px] lg:text-[124px] leading-none text-cyan-200 drop-shadow-[0_0_36px_rgba(0,229,255,0.85)]">
                    ATMOS
                  </span>
                </motion.div>
              )}

              {stage === 'ai-cinema' && (
                <motion.div
                  key="word-ai-cinema"
                  variants={FLY_TO_SCREEN_VARIANTS}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col items-center text-center"
                >
                  <span className="font-display text-[54px] sm:text-[88px] lg:text-[106px] leading-none text-white/95 drop-shadow-[0_0_30px_rgba(184,69,255,0.75)]">
                    AI CINEMA
                  </span>
                </motion.div>
              )}

              {(stage === 'cinego' || stage === 'exit') && (
                <motion.div
                  key="word-cinego"
                  initial={{
                    opacity: 0,
                    scale: 4.1,
                    filter: 'blur(24px)',
                    letterSpacing: '0.36em',
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    filter: 'blur(0px)',
                    letterSpacing: '0.16em',
                  }}
                  transition={{
                    duration: 0.85,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="flex flex-col items-center text-center"
                >
                  <div className="flex items-center justify-center gap-4 sm:gap-6">
                    <span className="font-display text-[74px] sm:text-[118px] lg:text-[138px] leading-none text-white drop-shadow-[0_0_32px_rgba(255,255,255,0.55)]">
                      CINE
                    </span>
                    <span className="font-display text-[74px] sm:text-[118px] lg:text-[138px] leading-none text-[#ff1e2b] drop-shadow-[0_0_38px_rgba(229,9,20,0.9)]">
                      GO
                    </span>
                  </div>

                  {/* Locked Screen Subtitle Credit */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.45, duration: 0.55 }}
                    className="mt-4 flex items-center gap-2.5 text-[11px] sm:text-[13px] font-medium uppercase tracking-[0.32em] text-white/75"
                  >
                    <AudioLines className="h-4 w-4 text-cyan-300" />
                    <span>DOLBY ATMOS · AI TICKET BOOKING</span>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Skip Intro Button */}
      <motion.button
        type="button"
        onClick={onComplete}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        whileHover={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.4 }}
        className="fixed bottom-12 right-6 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/85 backdrop-blur-md hover:border-white/35 cursor-pointer"
      >
        <span>Skip Intro</span>
        <SkipForward className="h-3.5 w-3.5" />
      </motion.button>
    </motion.div>
  );
};
