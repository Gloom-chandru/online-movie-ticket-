import { Movie, Screen, SeatCategory, Showtime, Theatre } from '@/types';

const STANDARD_ROW_CATEGORIES: Record<string, SeatCategory> = {
  A: 'silver',
  B: 'silver',
  C: 'silver',
  D: 'gold',
  E: 'gold',
  F: 'gold',
  G: 'gold',
  H: 'premium',
  I: 'premium',
  J: 'premium',
  K: 'recliner',
};

const COMPACT_ROW_CATEGORIES: Record<string, SeatCategory> = {
  A: 'silver',
  B: 'silver',
  C: 'gold',
  D: 'gold',
  E: 'gold',
  F: 'premium',
  G: 'premium',
  H: 'recliner',
};

export function createStandardScreen(
  id: string,
  theatreId: string,
  name: string,
  format: string
): Screen {
  return {
    id,
    theatreId,
    name,
    format,
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'],
    seatsPerRow: 14,
    aisleAfterCols: [4, 10],
    rowCategories: STANDARD_ROW_CATEGORIES,
    screenWidthMeters: format.includes('IMAX') ? 22 : 16,
    frontRowDistanceMeters: 5.2,
    rowSpacingMeters: 1.25,
  };
}

export function createBoutiqueScreen(
  id: string,
  theatreId: string,
  name: string,
  format: string
): Screen {
  return {
    id,
    theatreId,
    name,
    format,
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    seatsPerRow: 12,
    aisleAfterCols: [3, 9],
    rowCategories: COMPACT_ROW_CATEGORIES,
    screenWidthMeters: 14,
    frontRowDistanceMeters: 4.8,
    rowSpacingMeters: 1.3,
  };
}

export const MOCK_THEATRES: Theatre[] = [
  {
    id: 'pvr-luxe-chennai',
    name: 'PVR Luxe Phoenix Marketcity',
    cityId: 'chennai',
    area: 'Velachery',
    address: 'Velachery Main Rd, Indira Gandhi Nagar, Chennai',
    distanceKm: 3.4,
    formats: ['IMAX 2D', 'Dolby Atmos', '4DX', '2D'],
    facilities: ['4K Laser', 'Dolby Atmos', 'Recliners', 'Valet Parking'],
    partnerId: 'partner-chennai-1',
    screens: [
      createStandardScreen('scr-chn-1', 'pvr-luxe-chennai', 'Audi 01 • IMAX Laser', 'IMAX 2D'),
      createStandardScreen('scr-chn-2', 'pvr-luxe-chennai', 'Audi 02 • Atmos Gold', 'Dolby Atmos'),
    ],
  },
  {
    id: 'sathyam-royapettah',
    name: 'SPI Sathyam Cinemas',
    cityId: 'chennai',
    area: 'Royapettah',
    address: '8, Thiru-Vi-Ka Rd, Royapettah, Chennai',
    distanceKm: 5.1,
    formats: ['Dolby Atmos', '2D'],
    facilities: ['Dolby Atmos', 'Wheelchair Access', 'EV Charging'],
    partnerId: 'partner-chennai-2',
    screens: [
      createStandardScreen('scr-chn-3', 'sathyam-royapettah', 'Sathyam Main Screen', 'Dolby Atmos'),
      createBoutiqueScreen('scr-chn-4', 'sathyam-royapettah', 'Studio 5', '2D'),
    ],
  },
  {
    id: 'pvr-orion-bengaluru',
    name: 'PVR Director’s Cut Orion Mall',
    cityId: 'bengaluru',
    area: 'Rajajinagar',
    address: 'Brigade Gateway, Dr Rajkumar Rd, Bengaluru',
    distanceKm: 4.2,
    formats: ['IMAX 2D', 'Dolby Atmos', '2D'],
    facilities: ['IMAX Laser', 'Recliners', 'In-Seat Dining', 'Valet Parking'],
    partnerId: 'partner-blr-1',
    screens: [
      createStandardScreen('scr-blr-1', 'pvr-orion-bengaluru', 'Audi 01 • IMAX', 'IMAX 2D'),
      createBoutiqueScreen('scr-blr-2', 'pvr-orion-bengaluru', 'Luxe Lounge 02', 'Dolby Atmos'),
    ],
  },
  {
    id: 'amb-cinemas-hyd',
    name: 'AMB Cinemas Gachibowli',
    cityId: 'hyderabad',
    area: 'Gachibowli',
    address: 'Sarath City Capital Mall, Kondapur, Hyderabad',
    distanceKm: 4.7,
    formats: ['Dolby Atmos', 'IMAX 2D', '2D'],
    facilities: ['Laser 4K', 'Dolby Atmos', 'VIP Lounges', 'Parking'],
    partnerId: 'partner-hyd-1',
    screens: [
      createStandardScreen('scr-hyd-1', 'amb-cinemas-hyd', 'Screen 01 • Laser Atmos', 'Dolby Atmos'),
      createBoutiqueScreen('scr-hyd-2', 'amb-cinemas-hyd', 'Screen 02 • Classic', '2D'),
    ],
  },
  {
    id: 'pvr-icon-mumbai',
    name: 'PVR ICON Maison Jio World',
    cityId: 'mumbai',
    area: 'Bandra Kurla Complex',
    address: 'Jio World Drive, BKC, Mumbai',
    distanceKm: 3.9,
    formats: ['IMAX 2D', 'Dolby Atmos', '4DX', '2D'],
    facilities: ['IMAX with Laser', 'Artisan Cafe', 'Recliners', 'Valet Parking'],
    partnerId: 'partner-mum-1',
    screens: [
      createStandardScreen('scr-mum-1', 'pvr-icon-mumbai', 'IMAX Auditorium', 'IMAX 2D'),
      createStandardScreen('scr-mum-2', 'pvr-icon-mumbai', 'Atmos Premier', 'Dolby Atmos'),
    ],
  },
  {
    id: 'pvr-select-delhi',
    name: 'PVR Director’s Cut Select Citywalk',
    cityId: 'delhi',
    area: 'Saket',
    address: 'Select Citywalk Mall, Saket District Centre, New Delhi',
    distanceKm: 4.5,
    formats: ['IMAX 2D', 'Dolby Atmos', '2D'],
    facilities: ['IMAX Laser', 'Dolby Atmos', 'Butler Service', 'Valet'],
    partnerId: 'partner-del-1',
    screens: [
      createStandardScreen('scr-del-1', 'pvr-select-delhi', 'Audi 01 • IMAX', 'IMAX 2D'),
      createBoutiqueScreen('scr-del-2', 'pvr-select-delhi', 'Audi 02 • 2D', '2D'),
    ],
  },
  {
    id: 'inox-bund-pune',
    name: 'INOX Insignia Bund Garden',
    cityId: 'pune',
    area: 'Bund Garden',
    address: 'Bund Garden Rd, Sangamvadi, Pune',
    distanceKm: 3.8,
    formats: ['Dolby Atmos', 'IMAX 2D', '2D'],
    facilities: ['4K Laser', 'Recliners', 'Valet Parking'],
    partnerId: 'partner-pun-1',
    screens: [
      createStandardScreen('scr-pun-1', 'inox-bund-pune', 'Insignia Screen 01', 'Dolby Atmos'),
      createBoutiqueScreen('scr-pun-2', 'inox-bund-pune', 'Screen 02 • 2D', '2D'),
    ],
  },
  {
    id: 'pvr-lulu-kochi',
    name: 'PVR Luxe P[XL] Lulu Mall',
    cityId: 'kochi',
    area: 'Edappally',
    address: 'Lulu International Shopping Mall, Edappally, Kochi',
    distanceKm: 3.1,
    formats: ['Dolby Atmos', '4DX', '2D'],
    facilities: ['P[XL] Screen', 'Dolby Atmos', 'Recliners', 'Metro Access'],
    partnerId: 'partner-koc-1',
    screens: [
      createStandardScreen('scr-koc-1', 'pvr-lulu-kochi', 'P[XL] Atmos Hall', 'Dolby Atmos'),
    ],
  },
  {
    id: 'broadway-coimbatore',
    name: 'Broadway Cinemas IMAX',
    cityId: 'coimbatore',
    area: 'Avinashi Road',
    address: 'Off Avinashi Rd, Goldwins, Coimbatore',
    distanceKm: 5.4,
    formats: ['IMAX 2D', 'Dolby Atmos', '2D'],
    facilities: ['IMAX Laser', 'Dolby Atmos', 'Parking'],
    partnerId: 'partner-cbe-1',
    screens: [
      createStandardScreen('scr-cbe-1', 'broadway-coimbatore', 'Audi 01 • Atmos', 'Dolby Atmos'),
      createBoutiqueScreen('scr-cbe-2', 'broadway-coimbatore', 'Audi 02 • 2D', '2D'),
    ],
  },
  {
    id: 'inox-southcity-kolkata',
    name: 'INOX South City Mall',
    cityId: 'kolkata',
    area: 'Prince Anwar Shah Rd',
    address: '375, Prince Anwar Shah Rd, Jadavpur, Kolkata',
    distanceKm: 4.3,
    formats: ['IMAX 2D', 'Dolby Atmos', '2D'],
    facilities: ['IMAX', '4K Projection', 'Parking'],
    partnerId: 'partner-kol-1',
    screens: [
      createStandardScreen('scr-kol-1', 'inox-southcity-kolkata', 'IMAX Laser', 'IMAX 2D'),
      createBoutiqueScreen('scr-kol-2', 'inox-southcity-kolkata', 'Audi 02 • 2D', '2D'),
    ],
  },
  {
    id: 'pvr-acropolis-ahmedabad',
    name: 'PVR Acropolis Mall',
    cityId: 'ahmedabad',
    area: 'Thaltej',
    address: 'Sarkhej - Gandhinagar Hwy, Thaltej, Ahmedabad',
    distanceKm: 4.9,
    formats: ['Dolby Atmos', '4DX', '2D'],
    facilities: ['Dolby Atmos', '4K Projection', 'Parking'],
    partnerId: 'partner-amd-1',
    screens: [
      createStandardScreen('scr-amd-1', 'pvr-acropolis-ahmedabad', 'Audi 01 • Atmos', 'Dolby Atmos'),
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
    for (let col = 1; col <= screen.seatsPerRow; col++) {
      const seatId = `${row}${col}`;
      const r = nextRand();
      const isSweetSpot = ['F', 'G', 'H', 'I'].includes(row) && col >= 5 && col <= 10;
      const effectiveThreshold = isSweetSpot ? occupancyRatio * 0.58 : occupancyRatio;

      if (r < effectiveThreshold) {
        occupiedSeatIds.push(seatId);
      } else if (r < effectiveThreshold + 0.03) {
        lockedSeatIds.push(seatId);
      } else if (row === 'A' && (col === 1 || col === screen.seatsPerRow) && nextRand() < 0.4) {
        unavailableSeatIds.push(seatId);
      }
    }
  }

  return { occupiedSeatIds, lockedSeatIds, unavailableSeatIds };
}

const SHOW_SLOTS = [
  { time: '10:30', factor: 0.85, occ: 0.25 },
  { time: '14:00', factor: 0.95, occ: 0.36 },
  { time: '17:30', factor: 1.0, occ: 0.52 },
  { time: '20:45', factor: 1.15, occ: 0.64 },
  { time: '22:45', factor: 1.0, occ: 0.3 },
];

/**
 * Generates showtime inventory ONLY for movies currently showing in that city.
 * Never invents theatrical tickets for upcoming/streaming-only movies or unsupported cities.
 */
export function generateCityScopedShowtimes(movies: Movie[]): Showtime[] {
  const dates = getUpcomingDates(4);
  const showtimes: Showtime[] = [];
  const nowShowing = movies.filter((m) => m.status === 'now_showing');

  MOCK_THEATRES.forEach((theatre) => {
    const cityMovies = nowShowing.filter((m) => m.theatricalCities.includes(theatre.cityId));
    if (cityMovies.length === 0) return;

    theatre.screens.forEach((screen, sIdx) => {
      dates.forEach((date, dIdx) => {
        SHOW_SLOTS.forEach((slot, slotIdx) => {
          const movie = cityMovies[(sIdx + slotIdx + dIdx) % cityMovies.length];
          const id = `show-${theatre.id}-${screen.id}-${date}-${slot.time.replace(':', '')}`;
          const formatPremium = screen.format.includes('IMAX')
            ? 140
            : screen.format.includes('4DX')
            ? 180
            : screen.format.includes('Dolby')
            ? 60
            : 0;

          const baseSilver = Math.round((160 + formatPremium * 0.4) * slot.factor / 10) * 10;
          const baseGold = Math.round((240 + formatPremium * 0.6) * slot.factor / 10) * 10;
          const basePremium = Math.round((340 + formatPremium * 0.85) * slot.factor / 10) * 10;
          const baseRecliner = Math.round((520 + formatPremium) * slot.factor / 10) * 10;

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
              silver: baseSilver,
              gold: baseGold,
              premium: basePremium,
              recliner: baseRecliner,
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
