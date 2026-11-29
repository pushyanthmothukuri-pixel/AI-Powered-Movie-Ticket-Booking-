import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface AmbientBackdropProps {
  imageSrc: string;
  ambientTint: string;
  themePrimary?: string;
  themeSecondary?: string;
  themeAmbientRgba?: string;
  themeSecondaryRgba?: string;
  showWatermark?: boolean;
}

export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({
  imageSrc,
  ambientTint,
  themePrimary = '#e50914',
  themeAmbientRgba = 'rgba(229, 9, 20, 0.24)',
  themeSecondaryRgba = 'rgba(212, 168, 83, 0.16)',
  showWatermark = true,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07070b]">
      {/* Richer crossfading reactive cinema backdrop */}
      <AnimatePresence mode="sync">
        <motion.div
          key={imageSrc}
          initial={{ opacity: 0, scale: 1.09 }}
          animate={{ opacity: 0.48, scale: 1.03 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 bg-cover bg-center blur-xl saturate-125"
          style={{ backgroundImage: `url(${imageSrc})` }}
        />
      </AnimatePresence>

      {/* Primary volumetric theme spotlight orb */}
      <motion.div
        className="absolute inset-0"
        animate={{
          background: `radial-gradient(ellipse 68% 58% at 55% 44%, ${themeAmbientRgba}, transparent 72%)`,
        }}
        transition={{ duration: 0.85, ease: 'easeOut' }}
      />

      {/* Secondary drifting atmospheric rim orb */}
      <motion.div
        className="absolute inset-0"
        animate={{
          background: `radial-gradient(ellipse 52% 48% at 24% 72%, ${themeSecondaryRgba}, transparent 70%)`,
          opacity: [0.75, 1, 0.75],
        }}
        transition={{
          background: { duration: 0.85 },
          opacity: { duration: 8, repeat: Infinity, ease: 'easeInOut' },
        }}
      />

      {/* Reactive hover poster tint */}
      <motion.div
        className="absolute inset-0"
        animate={{
          background: `radial-gradient(circle at 60% 50%, ${ambientTint}, transparent 65%)`,
        }}
        transition={{ duration: 0.65 }}
      />

      {/* Angled cinema projector beam across top-center */}
      <div
        className="absolute -top-24 left-1/2 h-[420px] w-[72vw] -translate-x-1/2 rotate-12 opacity-40 blur-3xl"
        style={{
          background: `linear-gradient(180deg, ${themeAmbientRgba} 0%, transparent 78%)`,
        }}
      />

      {/* Slow-Drifting Cinematic "CINE GO" Watermark in Background */}
      {showWatermark && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col justify-between overflow-hidden py-[14vh] select-none"
        >
          {/* Upper slow marquee drifting left */}
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 64, repeat: Infinity, ease: 'linear' }}
            className="flex w-max items-center whitespace-nowrap opacity-[0.042]"
          >
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={`wm-top-${idx}`}
                className="font-display text-[15vw] lg:text-[185px] leading-none tracking-[0.22em] text-white pr-16"
              >
                CINE GO <span className="text-[#e50914]">·</span> AI CINEMA{' '}
                <span className="text-white/40">·</span>{' '}
              </span>
            ))}
          </motion.div>

          {/* Lower slow marquee drifting right */}
          <motion.div
            animate={{ x: ['-50%', '0%'] }}
            transition={{ duration: 76, repeat: Infinity, ease: 'linear' }}
            className="flex w-max items-center whitespace-nowrap opacity-[0.036]"
          >
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={`wm-bot-${idx}`}
                className="font-display text-[13vw] lg:text-[155px] leading-none tracking-[0.24em] text-white pr-16"
              >
                CINE GO <span className="text-[#d4a853]">·</span> DOLBY ATMOS{' '}
                <span className="text-white/40">·</span>{' '}
              </span>
            ))}
          </motion.div>
        </div>
      )}

      {/* Balanced charcoal depth scrims preserving poster contrast & readability */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(7,7,11,0.78) 0%, rgba(10,10,15,0.44) 46%, rgba(7,7,11,0.88) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,7,11,0.88) 0%, rgba(7,7,11,0.34) 24%, rgba(7,7,11,0.28) 80%, rgba(7,7,11,0.82) 100%)',
        }}
      />

      {/* Subtle cinema grain */}
      <div className="cine-grain absolute inset-0 opacity-50" />

      {/* Architectural vertical hairlines with subtle theme accent */}
      <div className="hidden lg:block absolute inset-y-0 left-[242px] w-px bg-white/[0.07]">
        <motion.div
          animate={{ backgroundColor: themePrimary }}
          transition={{ duration: 0.6 }}
          className="h-32 w-px opacity-45 blur-[0.5px]"
        />
      </div>
      <div className="hidden xl:block absolute inset-y-0 right-[210px] w-px bg-white/[0.06]" />
      <div className="hidden lg:block absolute inset-y-0 left-1/2 w-px bg-white/[0.03]" />
    </div>
  );
};
