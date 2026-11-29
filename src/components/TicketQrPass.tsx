import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'qrcode';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Printer,
  QrCode,
  ScanLine,
  Ticket,
  X,
} from 'lucide-react';
import { BookingRecord } from '../types/cinema';

/** Build human-readable ticket payload encoded into the QR so any scanner shows full ticket details. */
export function buildTicketQrPayload(booking: BookingRecord): string {
  const lines = [
    'CINE GO E-TICKET',
    `PASS: ${booking.ticketCode}`,
    `MOVIE: ${booking.movieTitle}`,
    `THEATRE: ${booking.theatreName} (${booking.location})`,
    `DATE: ${booking.dateLabel}`,
    `SHOWTIME: ${booking.time}`,
    `FORMAT: ${booking.format}`,
    `SEATS: ${booking.seats.join(', ')}`,
  ];
  if (booking.snacks && booking.snacks.length > 0) {
    const snackStr = booking.snacks
      .map((s) => `${s.qty}x ${s.name}`)
      .join(', ');
    lines.push(`COMBOS: ${snackStr}`);
  }
  if (booking.promoCode) {
    lines.push(
      `PROMO: ${booking.promoCode} (-₹${booking.discountAmount ?? 0})`
    );
  }
  lines.push(
    `TOTAL: ₹${booking.totalAmount}`,
    `STATUS: ${(booking.ticketStatus ?? 'confirmed').toUpperCase()}`
  );
  return lines.join('\n');
}

interface QrCodeImageProps {
  booking: BookingRecord;
  size?: number;
}

export const QrCodeImage: React.FC<QrCodeImageProps> = ({
  booking,
  size = 180,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const payload = useMemo(() => buildTicketQrPayload(booking), [booking]);

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(payload, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#09090c',
        light: '#f7f7fa',
      },
    })
      .then((url) => {
        if (mounted) setDataUrl(url);
      })
      .catch(() => {
        if (mounted) setDataUrl('');
      });

    return () => {
      mounted = false;
    };
  }, [payload, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg bg-[#f7f7fa] text-[#09090c]"
      >
        <QrCode className="h-8 w-8 opacity-40" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR Ticket Pass for ${booking.movieTitle} (${booking.ticketCode})`}
      style={{ width: size, height: size }}
      className="rounded-lg shadow-inner"
    />
  );
};

async function downloadTicketPng(booking: BookingRecord): Promise<void> {
  const payload = buildTicketQrPayload(booking);
  const qrUrl = await QRCode.toDataURL(payload, {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#09090c', light: '#f7f7fa' },
  });

  // High-DPI 2x Retina export (1520x840 physical pixels -> 760x420 logical layout)
  const scale = 2;
  const width = 760;
  const height = 420;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Charcoal pass card background
  ctx.fillStyle = '#0d0d13';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // Header brand
  ctx.fillStyle = '#e50914';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('CINE GO', 36, 62);

  ctx.fillStyle = '#d4a853';
  ctx.font = '600 14px sans-serif';
  ctx.fillText(
    `${booking.format.toUpperCase()}  ·  PASS ${booking.ticketCode}`,
    36,
    92
  );

  // Movie title & details
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(booking.movieTitle, 36, 152);

  ctx.fillStyle = '#b4b4c0';
  ctx.font = '18px sans-serif';
  ctx.fillText(`${booking.theatreName} (${booking.location})`, 36, 188);
  ctx.fillText(`${booking.dateLabel}  ·  Showtime: ${booking.time}`, 36, 224);

  ctx.fillStyle = '#d4a853';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`Seats: ${booking.seats.join(', ')}`, 36, 276);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(`Total Paid: ₹${booking.totalAmount}`, 36, 314);

  if (booking.snacks && booking.snacks.length > 0) {
    ctx.fillStyle = '#e9c478';
    ctx.font = '13px sans-serif';
    const comboText = booking.snacks
      .map((s) => `${s.qty}x ${s.name}`)
      .join(' · ');
    ctx.fillText(`Combos: ${comboText}`, 36, 342);
  }

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '14px sans-serif';
  ctx.fillText(
    `Status: ${(booking.ticketStatus ?? 'confirmed').toUpperCase()}`,
    36,
    372
  );

  // Draw QR code on right side
  const qrImg = new Image();
  qrImg.onload = () => {
    ctx.fillStyle = '#f7f7fa';
    ctx.fillRect(468, 72, 248, 248);
    ctx.drawImage(qrImg, 480, 84, 224, 224);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.fillText('SCAN AT CINEMA GATE', 515, 348);

    const link = document.createElement('a');
    link.download = `CINEGO-${booking.ticketCode}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  qrImg.src = qrUrl;
}

interface TicketQrModalProps {
  booking: BookingRecord | null;
  onClose: () => void;
}

export const TicketQrModal: React.FC<TicketQrModalProps> = ({
  booking,
  onClose,
}) => {
  const [scanPreviewOpen, setScanPreviewOpen] = useState(false);

  useEffect(() => {
    setScanPreviewOpen(false);
  }, [booking?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && booking) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [booking, onClose]);

  const qrPayload = useMemo(
    () => (booking ? buildTicketQrPayload(booking) : ''),
    [booking]
  );

  return (
    <AnimatePresence>
      {booking && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-50 h-screen w-screen flex items-center justify-center bg-[#09090c] p-5 sm:p-10 overflow-y-auto cine-scrollbar"
          role="dialog"
          aria-modal="true"
          aria-label={`Ticket QR Pass for ${booking.movieTitle}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.7 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#0f0f15] shadow-[0_32px_90px_rgba(0,0,0,0.92)]"
          >
            {/* Top Ticket Header Strip */}
            <div className="relative flex items-center gap-4 border-b border-dashed border-white/15 bg-[#14141d] p-5">
              <img
                src={booking.poster}
                alt={booking.movieTitle}
                className="h-24 w-16 rounded-[4px] object-cover ring-1 ring-white/15 shrink-0"
              />
              <div className="min-w-0 flex-1 pr-7">
                <div className="flex items-center gap-2">
                  <span className="rounded-sm bg-[#e50914] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                    {booking.format}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" />
                    {booking.ticketStatus === 'admitted'
                      ? 'Admitted'
                      : 'Confirmed'}
                  </span>
                </div>
                <h2 className="mt-1.5 truncate font-display text-2xl tracking-[0.06em] text-white">
                  {booking.movieTitle}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-white/60 truncate">
                  <MapPin className="h-3 w-3 shrink-0 text-[#e50914]" />
                  <span>
                    {booking.theatreName} · {booking.location}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white/65 hover:border-white/30 hover:text-white transition-colors cursor-pointer"
                aria-label="Close ticket pass"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Ticket Details Grid */}
            <div className="grid grid-cols-3 gap-3 border-b border-dashed border-white/15 px-5 py-4 text-sm">
              <div>
                <span className="flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-white/45">
                  <Calendar className="h-3.5 w-3.5" />
                  Date
                </span>
                <p className="mt-1 font-medium text-white">
                  {booking.dateLabel}
                </p>
              </div>

              <div>
                <span className="flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-white/45">
                  <Clock className="h-3.5 w-3.5" />
                  Showtime
                </span>
                <p className="mt-1 font-medium text-white">{booking.time}</p>
              </div>

              <div>
                <span className="flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-white/45">
                  <Ticket className="h-3.5 w-3.5" />
                  Seats
                </span>
                <p className="mt-1 font-semibold text-[#d4a853]">
                  {booking.seats.join(', ')}
                </p>
              </div>
            </div>

            {/* Scannable QR Code Stage */}
            <div className="flex flex-col items-center px-5 pt-5 pb-6 text-center">
              <div className="relative rounded-xl border border-white/15 bg-[#f7f7fa] p-3 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
                <QrCodeImage booking={booking} size={172} />

                <motion.div
                  aria-hidden="true"
                  animate={{ top: ['12%', '84%', '12%'] }}
                  transition={{
                    duration: 3.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="pointer-events-none absolute left-3 right-3 h-[2px] bg-[#e50914]/65 shadow-[0_0_10px_rgba(229,9,20,0.8)]"
                />
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-white/45">
                  Pass ID:
                </span>
                <span className="font-mono text-xs font-semibold tracking-[0.16em] text-white">
                  {booking.ticketCode}
                </span>
                <span className="text-xs text-[#d4a853] font-medium">
                  · ₹{booking.totalAmount}
                </span>
              </div>

              <p className="mt-1.5 text-[11.5px] text-white/55">
                Scan this QR at the cinema gate or download your E-Ticket pass.
              </p>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => void downloadTicketPng(booking)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#e50914] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#f6121d] transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download E-Ticket</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/80 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-white/75" />
                  <span>Print Pass</span>
                </button>

                <button
                  type="button"
                  onClick={() => setScanPreviewOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/80 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
                >
                  <ScanLine className="h-3.5 w-3.5 text-[#d4a853]" />
                  <span>
                    {scanPreviewOpen ? 'Hide Data' : 'Preview QR Data'}
                  </span>
                </button>
              </div>

              <AnimatePresence>
                {scanPreviewOpen && (
                  <motion.pre
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    className="w-full overflow-hidden rounded-lg border border-white/10 bg-[#09090d] p-3 text-left font-mono text-[10.5px] leading-relaxed text-emerald-300/90 whitespace-pre-wrap"
                  >
                    {qrPayload}
                  </motion.pre>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
