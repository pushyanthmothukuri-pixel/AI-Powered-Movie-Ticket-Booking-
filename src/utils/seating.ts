export interface RowSpec {
  label: string;
  count: number;
  tier: 'Classic' | 'Executive' | 'Luxe Recliner';
  surcharge: number;
}

export type SeatState = 'available' | 'booked' | 'sold-out';

/** Amphitheater cinema hall layout (Row I at back -> Row A near screen) with tiered pricing. */
export const HALL_ROWS: RowSpec[] = [
  { label: 'I', count: 14, tier: 'Luxe Recliner', surcharge: 120 },
  { label: 'H', count: 16, tier: 'Luxe Recliner', surcharge: 120 },
  { label: 'G', count: 18, tier: 'Luxe Recliner', surcharge: 120 },
  { label: 'F', count: 16, tier: 'Executive', surcharge: 60 },
  { label: 'E', count: 14, tier: 'Executive', surcharge: 60 },
  { label: 'D', count: 12, tier: 'Executive', surcharge: 60 },
  { label: 'C', count: 10, tier: 'Classic', surcharge: 0 },
  { label: 'B', count: 8, tier: 'Classic', surcharge: 0 },
  { label: 'A', count: 6, tier: 'Classic', surcharge: 0 },
];

export function getSeatTierInfo(
  seatId: string,
  basePrice: number
): { tier: RowSpec['tier']; unitPrice: number } {
  const rowLabel = seatId.charAt(0).toUpperCase();
  const rowSpec = HALL_ROWS.find((r) => r.label === rowLabel);
  const surcharge = rowSpec?.surcharge ?? 0;
  return {
    tier: rowSpec?.tier ?? 'Classic',
    unitPrice: basePrice + surcharge,
  };
}

export interface FareBreakdown {
  subtotal: number;
  convenienceFee: number;
  gst: number;
  grandTotal: number;
}

export function calculateFareBreakdown(
  seats: string[],
  basePrice: number
): FareBreakdown {
  if (seats.length === 0) {
    return { subtotal: 0, convenienceFee: 0, gst: 0, grandTotal: 0 };
  }
  const subtotal = seats.reduce(
    (sum, s) => sum + getSeatTierInfo(s, basePrice).unitPrice,
    0
  );
  const convenienceFee = seats.length * 25;
  const gst = Math.round(convenienceFee * 0.18);
  const grandTotal = subtotal + convenienceFee + gst;
  return { subtotal, convenienceFee, gst, grandTotal };
}

/** Deterministic baseline seat availability for a given movie/theatre/date/showtime seed. */
export function computeSeatState(
  rowLabel: string,
  seatNum: number,
  seedStr: string
): SeatState {
  let hash = 0;
  const key = `${seedStr}-${rowLabel}-${seatNum}`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const mod = hash % 100;
  if (rowLabel === 'D' || rowLabel === 'E') {
    if (mod < 38) return 'sold-out';
    if (mod < 54) return 'booked';
    return 'available';
  }
  if (mod < 16) return 'sold-out';
  if (mod < 36) return 'booked';
  return 'available';
}

/** Build full seat status map for a specific screening. */
export function buildSeatStatusMap(seedStr: string): Map<string, SeatState> {
  const map = new Map<string, SeatState>();
  for (const row of HALL_ROWS) {
    for (let num = 1; num <= row.count; num++) {
      map.set(`${row.label}${num}`, computeSeatState(row.label, num, seedStr));
    }
  }
  return map;
}

/** Pick 2-3 contiguous center-acoustic sweet-spot seats that are guaranteed available. */
export function getAiRecommendedSeats(
  seatStatusMap: Map<string, SeatState>,
  desiredCount = 3
): string[] {
  for (const rowLabel of ['G', 'F', 'H', 'E']) {
    const rowSpec = HALL_ROWS.find((r) => r.label === rowLabel);
    if (!rowSpec) continue;
    const mid = Math.floor(rowSpec.count / 2);
    const offsets = [0, -1, 1, -2, 2, -3, 3];
    for (const offset of offsets) {
      const start = mid + offset;
      const candidates: string[] = [];
      for (let k = 0; k < desiredCount; k++) {
        const seatNum = start + k;
        if (seatNum >= 1 && seatNum <= rowSpec.count) {
          candidates.push(`${rowLabel}${seatNum}`);
        }
      }
      if (
        candidates.length === desiredCount &&
        candidates.every((id) => seatStatusMap.get(id) === 'available')
      ) {
        return candidates;
      }
    }
  }
  for (const [id, state] of seatStatusMap.entries()) {
    if (state === 'available') return [id];
  }
  return [];
}

export interface SeatExperienceMetrics {
  seatId: string;
  rowLabel: string;
  tier: RowSpec['tier'];
  viewingAngleDeg: number;
  immersionScore: number;
  acousticScore: number;
  perspectiveRotateY: number;
  perspectiveScale: number;
  perspectiveShiftX: number;
  verdict: string;
}

/** Compute geometric viewing angle, screen immersion, and Dolby Atmos acoustic score for a seat. */
export function computeSeatExperience(seatId: string): SeatExperienceMetrics {
  const rowLabel = seatId.charAt(0).toUpperCase();
  const seatNum = Number(seatId.slice(1)) || 1;
  const rowIndex = HALL_ROWS.findIndex((r) => r.label === rowLabel);
  const spec = rowIndex >= 0 ? HALL_ROWS[rowIndex] : HALL_ROWS[4];

  // Distance ratio: Row A (index 8) closest -> Row I (index 0) back
  const depthFromFront = Math.max(1, HALL_ROWS.length - Math.max(0, rowIndex));
  const centerSeat = (spec.count + 1) / 2;
  const horizontalOffset = seatNum - centerSeat;
  const normalizedHoriz = horizontalOffset / Math.max(1, spec.count / 2);

  // Geometric viewing angle off center
  const viewingAngleDeg = Math.round(
    Math.abs(Math.atan2(horizontalOffset * 1.1, depthFromFront * 1.45) * (180 / Math.PI))
  );

  // Sweet-spot immersion peaks around rows F-H center
  const idealDepth = 6.5;
  const depthPenalty = Math.abs(depthFromFront - idealDepth) * 4.5;
  const sidePenalty = Math.abs(normalizedHoriz) * 18;
  const immersionScore = Math.max(
    54,
    Math.min(99, Math.round(99 - depthPenalty - sidePenalty))
  );

  const acousticScore = Math.max(
    58,
    Math.min(99, Math.round(98 - Math.abs(depthFromFront - 6.8) * 3.8 - Math.abs(normalizedHoriz) * 22))
  );

  const perspectiveRotateY = Math.round(-normalizedHoriz * 14);
  const perspectiveScale = Number(
    (1.18 - depthFromFront * 0.032).toFixed(2)
  );
  const perspectiveShiftX = Math.round(-normalizedHoriz * 24);

  const verdict =
    acousticScore >= 90
      ? 'Dolby Atmos Reference Sweet-Spot'
      : depthFromFront <= 3
      ? 'Ultra-Wide Front Immersion'
      : viewingAngleDeg <= 12
      ? 'Balanced Center Sightline'
      : 'Angled Side Perspective';

  return {
    seatId,
    rowLabel,
    tier: spec.tier,
    viewingAngleDeg,
    immersionScore,
    acousticScore,
    perspectiveRotateY,
    perspectiveScale,
    perspectiveShiftX,
    verdict,
  };
}
