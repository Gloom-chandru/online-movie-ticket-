import { Movie, Screen, SeatCategory, Showtime, Theatre } from '@/types';

/**
 * Ark Cinema (2K | Dolby 5.1) vs Kino Theatre (4K | Dolby 7.1)
 * Distinct theatre-specific layouts with numeric rows (1..10 / 1..12),
 * traditional left / center / right seat blocks, and aisle gaps.
 */

const ARK_HALL1_ROW_CATEGORIES: Record<string, SeatCategory> = {
  '1': 'standard',
  '2': 'standard',
  '3': 'standard',
  '4': 'standard',
  '5': 'gold',
  '6': 'gold',
  '7': 'gold',
  '8': 'gold',
  '9': 'premium',
  '10': 'premium',
};

const ARK_HALL2_ROW_CATEGORIES: Record<string, SeatCategory> = {
  '1': 'standard',
  '2': 'standard',
  '3': 'standard',
  '4': 'gold',
  '5': 'gold',
  '6': 'gold',
  '7': 'premium',
  '8': 'premium',
};

const KINO_GRAND_ROW_CATEGORIES: Record<string, SeatCategory> = {
  '1': 'standard',
  '2': 'standard',
  '3': 'standard',
  '4': 'standard',
  '5': 'gold',
  '6': 'gold',
  '7': 'gold',
  '8': 'gold',
  '9': 'premium',
  '10': 'premium',
  '11': 'vip',
  '12': 'vip',
};

const KINO_VIP_ROW_CATEGORIES: Record<string, SeatCategory> = {
  '1': 'gold',
  '2': 'gold',
  '3': 'gold',
  '4': 'gold',
  '5': 'premium',
  '6': 'premium',
  '7': 'vip',
  '8': 'vip',
};

export function createArkScreen(id: string, name: string, compact = false): Screen {
  return {
    id,
    theatreId: 'ark-cinema-bukhara',
    name,
    format: '2K • Dolby 5.1',
    rows: compact
      ? ['1', '2', '3', '4', '5', '6', '7', '8']
      : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    seatsPerRow: compact ? 12 : 14,
    aisleAfterCols: compact ? [3, 9] : [3, 11],
    aisleAfterRows: [],
    rowCategories: compact ? ARK_HALL2_ROW_CATEGORIES : ARK_HALL1_ROW_CATEGORIES,
    screenWidthMeters: compact ? 13 : 15.5,
    frontRowDistanceMeters: 5.0,
    rowSpacingMeters: 1.2,
  };
}

export function createKinoScreen(id: string, name: string, vipLounge = false): Screen {
  return {
    id,
    theatreId: 'kino-theatre-bukhara',
    name,
    format: '4K • Dolby 7.1',
    rows: vipLounge
      ? ['1', '2', '3', '4', '5', '6', '7', '8']
      : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    seatsPerRow: vipLounge ? 12 : 16,
    aisleAfterCols: vipLounge ? [2, 10] : [4, 12],
    aisleAfterRows: vipLounge ? [4] : [5],
    rowCategories: vipLounge ? KINO_VIP_ROW_CATEGORIES : KINO_GRAND_ROW_CATEGORIES,
    screenWidthMeters: vipLounge ? 16 : 21.5,
    frontRowDistanceMeters: 5.6,
    rowSpacingMeters: 1.32,
  };
}

/**
 * Strictly TWO registered theatres in Bukhara, Uzbekistan.
 */
export const MOCK_THEATRES: Theatre[] = [
  {
    id: 'ark-cinema-bukhara',
    name: 'Ark Cinema',
    cityId: 'bukhara',
    area: 'Historic Centre',
    address: 'Bahouddin Naqshband St, Bukhara, Uzbekistan',
    distanceKm: 1.8,
    audioSystem: 'Dolby 5.1',
    projectionQuality: '2K',
    category: 'Standard / Premium',
    status: 'ACTIVE',
    isPremiumTier: false,
    formats: ['2K • Dolby 5.1', '2D'],
    facilities: ['2K Projection', '5.1 Surround Sound', 'Lounge Cafe', 'Parking'],
    partnerId: 'partner-ark-1',
    screens: [
      createArkScreen('ark-hall-1', 'Hall 1 • 2K Digital', false),
      createArkScreen('ark-hall-2', 'Hall 2 • 2K Cozy', true),
    ],
  },
  {
    id: 'kino-theatre-bukhara',
    name: 'Kino Theatre',
    cityId: 'bukhara',
    area: 'Central Bukhara',
    address: 'Ibn Sino Ave, Central Bukhara, Uzbekistan',
    distanceKm: 2.6,
    audioSystem: 'Dolby 7.1',
    projectionQuality: '4K',
    category: 'Premium',
    status: 'ACTIVE',
    isPremiumTier: true,
    formats: ['4K • Dolby 7.1', '4K Laser'],
    facilities: ['4K Projection', '7.1 Surround Sound', 'VIP Balcony', 'Valet Parking'],
    partnerId: 'partner-kino-1',
    screens: [
      createKinoScreen('kino-hall-1', 'Grand Hall • 4K Laser', false),
      createKinoScreen('kino-hall-2', 'VIP Lounge • 4K', true),
    ],
  },
];

export function getUpcomingDates(days = 5): string[] {
  const result: string[] = [];
  const base = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

function deterministicSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function generateShowSeatsState(
  screen: Screen,
  seedKey: string,
  occupancyRatio: number
): { occupiedSeatIds: string[]; lockedSeatIds: string[]; unavailableSeatIds: string[] } {
  const occupiedSeatIds: string[] = [];
  const lockedSeatIds: string[] = [];
  const unavailableSeatIds: string[] = [];

  let seed = deterministicSeed(seedKey);
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const row of screen.rows) {
    const rowNum = Number(row);
    for (let col = 1; col <= screen.seatsPerRow; col++) {
      const seatId = `R${row}-${col}`;
      const r = nextRand();
      const isSweetSpot = rowNum >= 5 && rowNum <= 9 && col >= 5 && col <= screen.seatsPerRow - 4;
      const effectiveThreshold = isSweetSpot ? occupancyRatio * 0.55 : occupancyRatio;

      if (rowNum === 1 && (col === 1 || col === screen.seatsPerRow)) {
        unavailableSeatIds.push(seatId);
      } else if (r < effectiveThreshold) {
        occupiedSeatIds.push(seatId);
      } else if (r < effectiveThreshold + 0.025) {
        lockedSeatIds.push(seatId);
      }
    }
  }

  return { occupiedSeatIds, lockedSeatIds, unavailableSeatIds };
}

const SHOW_SLOTS = [
  { time: '11:00', factor: 0.9, occ: 0.22 },
  { time: '14:30', factor: 1.0, occ: 0.34 },
  { time: '18:00', factor: 1.05, occ: 0.48 },
  { time: '20:45', factor: 1.15, occ: 0.58 },
  { time: '23:00', factor: 1.0, occ: 0.28 },
];

export function generateCityScopedShowtimes(movies: Movie[]): Showtime[] {
  const dates = getUpcomingDates(4);
  const showtimes: Showtime[] = [];
  const nowShowing = movies.filter(
    (m) => m.status === 'now_showing' && m.theatricalCities.includes('bukhara')
  );

  if (nowShowing.length === 0) return showtimes;

  MOCK_THEATRES.forEach((theatre) => {
    const isKino = theatre.id === 'kino-theatre-bukhara';

    theatre.screens.forEach((screen, sIdx) => {
      dates.forEach((date, dIdx) => {
        SHOW_SLOTS.forEach((slot, slotIdx) => {
          const movie = nowShowing[(sIdx + slotIdx + dIdx + (isKino ? 1 : 0)) % nowShowing.length];
          const id = `show-${theatre.id}-${screen.id}-${date}-${slot.time.replace(':', '')}`;

          const baseStandard = isKino ? 55000 : 45000;
          const baseGold = isKino ? 75000 : 55000;
          const basePremium = isKino ? 95000 : 75000;
          const baseVip = isKino ? 120000 : 90000;

          const roundUzs = (val: number) => Math.round((val * slot.factor) / 5000) * 5000;

          const seatStates = generateShowSeatsState(screen, id, slot.occ);
          const totalSeats = screen.rows.length * screen.seatsPerRow;
          const taken =
            seatStates.occupiedSeatIds.length +
            seatStates.lockedSeatIds.length +
            seatStates.unavailableSeatIds.length;
          const freeRatio = (totalSeats - taken) / totalSeats;

          const status =
            freeRatio <= 0.04 ? 'sold_out' : freeRatio < 0.35 ? 'filling_fast' : 'available';

          showtimes.push({
            id,
            movieId: movie.id,
            theatreId: theatre.id,
            screenId: screen.id,
            date,
            time: slot.time,
            format: screen.format,
            language: movie.language,
            prices: {
              standard: roundUzs(baseStandard),
              gold: roundUzs(baseGold),
              premium: roundUzs(basePremium),
              vip: roundUzs(baseVip),
            },
            ...seatStates,
            status,
          });
        });
      });
    });
  });

  return showtimes;
}
