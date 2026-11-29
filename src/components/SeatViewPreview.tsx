import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AudioLines, Eye, Maximize2 } from 'lucide-react';
import { computeSeatExperience } from '../utils/seating';

interface SeatViewPreviewProps {
  seatId: string;
  moviePoster: string;
  movieTitle: string;
  format: string;
}

export const SeatViewPreview: React.FC<SeatViewPreviewProps> = ({
  seatId,
  moviePoster,
  movieTitle,
  format,
}) => {
  const metrics = useMemo(() => computeSeatExperience(seatId), [seatId]);

  return (
    <div className="mt-4 w-full max-w-xl rounded-xl border border-white/10 bg-[#101017]/85 p-3.5 backdrop-blur-xl">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
        {/* Mini 3D Auditorium Perspective Simulator */}
        <div
          style={{ perspective: 420 }}
          className="relative flex h-24 w-full sm:w-44 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-gradient-to-b from-[#07070b] to-[#12121b]"
        >
          <motion.div
            animate={{
              rotateY: metrics.perspectiveRotateY,
              scale: metrics.perspectiveScale,
              x: metrics.perspectiveShiftX,
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className="relative h-14 w-28 overflow-hidden rounded-[3px] border border-white/30 shadow-[0_0_24px_rgba(255,255,255,0.2)]"
          >
            <img
              src={moviePoster}
              alt=""
              className="h-full w-full object-cover brightness-95"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
            <span className="absolute bottom-1 inset-x-1 truncate text-center text-[7px] font-semibold uppercase tracking-widest text-white/90">
              {movieTitle}
            </span>
          </motion.div>

          <span className="absolute top-1.5 left-2 text-[9px] uppercase tracking-widest text-white/45">
            View from {metrics.seatId}
          </span>
        </div>

        {/* Geometric & Acoustic Metrics */}
        <div className="flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white">
              {metrics.seatId} · {metrics.tier}
            </span>
            <span className="rounded-full bg-[#d4a853]/15 px-2.5 py-0.5 text-[10.5px] font-medium text-[#e9c478]">
              {metrics.verdict}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
            <div className="rounded-md bg-white/[0.03] px-2.5 py-1.5">
              <span className="flex items-center gap-1 text-white/45">
                <Eye className="h-3 w-3 text-cyan-300" />
                Angle
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {metrics.viewingAngleDeg}° off-axis
              </p>
            </div>
            <div className="rounded-md bg-white/[0.03] px-2.5 py-1.5">
              <span className="flex items-center gap-1 text-white/45">
                <Maximize2 className="h-3 w-3 text-[#d4a853]" />
                Immersion
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {metrics.immersionScore}%
              </p>
            </div>
            <div className="rounded-md bg-white/[0.03] px-2.5 py-1.5">
              <span className="flex items-center gap-1 text-white/45">
                <AudioLines className="h-3 w-3 text-[#e50914]" />
                {format.split(' ')[0]} Audio
              </span>
              <p className="mt-0.5 font-semibold text-[#d4a853]">
                {metrics.acousticScore}%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
