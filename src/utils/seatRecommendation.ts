import {
  Screen,
  Seat,
  SeatCategory,
  SeatPreference,
  SeatRecommendation,
  SeatScoreBreakdown,
  SeatState,
  Showtime,
} from '@/types';

const SEAT_PITCH_METERS = 0.78;

export interface WeightProfile {
  centreAlignment: number;
  screenDistance: number;
  viewingAngle: number;
  groupSeating: number;
  pricePreference: number;
}

const DEFAULT_WEIGHTS: WeightProfile = {
  centreAlignment: 0.30,
  screenDistance: 0.25,
  viewingAngle: 0.20,
  groupSeating: 0.15,
  pricePreference: 0.10,
};

export function getWeightsForPreference(preference: SeatPreference): WeightProfile {
  switch (preference) {
    case 'centre_seats':
      return {
        centreAlignment: 0.45,
        screenDistance: 0.20,
        viewingAngle: 0.20,
        groupSeating: 0.10,
        pricePreference: 0.05,
      };
    case 'budget_friendly':
      return {
        centreAlignment: 0.20,
        screenDistance: 0.18,
        viewingAngle: 0.12,
        groupSeating: 0.10,
        pricePreference: 0.40,
      };
    case 'premium_seats':
      return {
        centreAlignment: 0.28,
        screenDistance: 0.30,
        viewingAngle: 0.17,
        groupSeating: 0.10,
        pricePreference: 0.15,
      };
    case 'seats_together':
      return {
        centreAlignment: 0.25,
        screenDistance: 0.20,
        viewingAngle: 0.15,
        groupSeating: 0.32,
        pricePreference: 0.08,
      };
    case 'avoid_front':
      return {
        centreAlignment: 0.26,
        screenDistance: 0.36,
        viewingAngle: 0.18,
        groupSeating: 0.12,
        pricePreference: 0.08,
      };
    case 'best_overall':
    default:
      return DEFAULT_WEIGHTS;
  }
}

/**
 * Generates full Seat objects with spatial geometry and real showtime availability.
 */
export function buildAuditoriumSeats(screen: Screen, showtime: Showtime): Seat[] {
  const occupied = new Set(showtime.occupiedSeatIds);
  const locked = new Set(showtime.lockedSeatIds);
  const unavailable = new Set(showtime.unavailableSeatIds);

  const seats: Seat[] = [];
  const totalRows = screen.rows.length;

  screen.rows.forEach((rowLabel, rowIndex) => {
    const category: SeatCategory = screen.rowCategories[rowLabel] ?? 'gold';
    const price = showtime.prices[category];
    const distanceMeters = Number(
      (screen.frontRowDistanceMeters + rowIndex * screen.rowSpacingMeters).toFixed(1)
    );
    const normalizedZ = totalRows > 1 ? rowIndex / (totalRows - 1) : 0.5;

    for (let col = 1; col <= screen.seatsPerRow; col++) {
      const id = `${rowLabel}${col}`;
      let state: SeatState = 'available';
      if (occupied.has(id)) state = 'occupied';
      else if (locked.has(id)) state = 'locked';
      else if (unavailable.has(id)) state = 'unavailable';

      const centerCol = (screen.seatsPerRow + 1) / 2;
      const offsetCols = col - centerCol;
      const normalizedX = offsetCols / (screen.seatsPerRow / 2);
      const lateralOffsetMeters = Number((offsetCols * SEAT_PITCH_METERS).toFixed(2));
      const viewingAngleRad = Math.atan2(Math.abs(lateralOffsetMeters), distanceMeters);
      const viewingAngleDeg = Number(((viewingAngleRad * 180) / Math.PI).toFixed(1));

      seats.push({
        id,
        row: rowLabel,
        rowIndex,
        col,
        colIndex: col - 1,
        category,
        price,
        state,
        normalizedX,
        normalizedZ,
        distanceMeters,
        viewingAngleDeg,
        lateralOffsetMeters,
      });
    }
  });

  return seats;
}

/**
 * Evaluates a single seat against the mathematical cinema acoustics & sightline model.
 */
export function scoreSeat(
  seat: Seat,
  allSeats: Seat[],
  screen: Screen,
  showtime: Showtime,
  preference: SeatPreference,
  groupSize = 2
): SeatScoreBreakdown {
  const weights = getWeightsForPreference(preference);

  // 1. Centre Alignment (0-100): 100 at dead center, falls off quadratically toward wings
  const absX = Math.min(1, Math.abs(seat.normalizedX));
  const centreAlignmentScore = Math.round(Math.max(0, 100 * (1 - Math.pow(absX, 1.45))));

  // 2. Ideal Screen Distance (0-100): Optimal around 62%-74% auditorium depth (SMPTE ~36 deg FOV)
  const idealDepth = preference === 'avoid_front' ? 0.72 : 0.65;
  const depthDiff = Math.abs(seat.normalizedZ - idealDepth);
  let screenDistanceScore = Math.round(Math.max(10, 100 * Math.exp(-Math.pow(depthDiff / 0.34, 2))));
  if (preference === 'avoid_front' && seat.normalizedZ < 0.3) {
    screenDistanceScore = Math.max(5, screenDistanceScore - 45);
  }

  // 3. Horizontal Viewing Angle (0-100): <= 8 deg is ideal, > 32 deg drops sharply
  const anglePenalty = Math.max(0, seat.viewingAngleDeg - 4) / 36;
  const viewingAngleScore = Math.round(Math.max(10, 100 * (1 - Math.min(1, anglePenalty))));

  // 4. Group / Adjacent Availability (0-100)
  const rowSeats = allSeats.filter((s) => s.row === seat.row);
  let leftFree = 0;
  for (let c = seat.col - 1; c >= 1; c--) {
    const neighbor = rowSeats.find((s) => s.col === c);
    if (neighbor && neighbor.state === 'available' && !screen.aisleAfterCols.includes(c)) {
      leftFree++;
    } else {
      break;
    }
  }
  let rightFree = 0;
  for (let c = seat.col + 1; c <= screen.seatsPerRow; c++) {
    const neighbor = rowSeats.find((s) => s.col === c);
    if (neighbor && neighbor.state === 'available' && !screen.aisleAfterCols.includes(c - 1)) {
      rightFree++;
    } else {
      break;
    }
  }
  const contiguousAvailable = 1 + leftFree + rightFree;
  const groupSeatingScore =
    contiguousAvailable >= groupSize
      ? Math.min(100, 75 + (contiguousAvailable - groupSize) * 8)
      : Math.round((contiguousAvailable / groupSize) * 55);

  // 5. Price Preference (0-100)
  const prices = Object.values(showtime.prices);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceNorm = maxPrice > minPrice ? (seat.price - minPrice) / (maxPrice - minPrice) : 0.5;

  let pricePreferenceScore: number;
  if (preference === 'budget_friendly') {
    pricePreferenceScore = Math.round(100 * (1 - priceNorm));
  } else if (preference === 'premium_seats') {
    pricePreferenceScore = Math.round(45 + 55 * priceNorm);
  } else {
    // Sweet spot value: reward Gold & Premium over ultra-expensive or ultra-front
    pricePreferenceScore = Math.round(100 - Math.abs(priceNorm - 0.45) * 85);
  }

  const totalScore = Math.round(
    centreAlignmentScore * weights.centreAlignment +
      screenDistanceScore * weights.screenDistance +
      viewingAngleScore * weights.viewingAngle +
      groupSeatingScore * weights.groupSeating +
      pricePreferenceScore * weights.pricePreference
  );

  const reasons: string[] = [];
  if (centreAlignmentScore >= 85) reasons.push('Near-perfect center axis');
  if (screenDistanceScore >= 85) reasons.push('Optimal screen eye-level distance');
  if (seat.viewingAngleDeg <= 12) reasons.push(`Low ${seat.viewingAngleDeg}° viewing distortion`);
  if (seat.category === 'recliner' || seat.category === 'premium') {
    reasons.push(`${seat.category === 'recliner' ? 'Luxury recliner' : 'Premium'} comfort tier`);
  }
  if (contiguousAvailable >= groupSize && groupSize > 1) {
    reasons.push(`${groupSize}+ contiguous aisle-free seats`);
  }
  if (reasons.length === 0) {
    reasons.push('Balanced sightline and value');
  }

  return {
    totalScore: Math.min(99, Math.max(1, totalScore)),
    centreAlignmentScore,
    screenDistanceScore,
    viewingAngleScore,
    groupSeatingScore,
    pricePreferenceScore,
    viewingAngleDeg: seat.viewingAngleDeg,
    distanceMeters: seat.distanceMeters,
    lateralOffsetMeters: seat.lateralOffsetMeters,
    reasons,
  };
}

interface CandidateBlock {
  seats: Seat[];
  avgScore: number;
  totalPrice: number;
  breakdown: SeatScoreBreakdown;
}

function findContiguousBlocks(
  allSeats: Seat[],
  screen: Screen,
  showtime: Showtime,
  groupSize: number,
  preference: SeatPreference,
  filterFn?: (seat: Seat) => boolean
): CandidateBlock[] {
  const candidates: CandidateBlock[] = [];

  for (const row of screen.rows) {
    const rowSeats = allSeats
      .filter((s) => s.row === row)
      .sort((a, b) => a.col - b.col);

    for (let i = 0; i <= rowSeats.length - groupSize; i++) {
      const slice = rowSeats.slice(i, i + groupSize);
      const allAvailable = slice.every(
        (s) => s.state === 'available' && (!filterFn || filterFn(s))
      );
      if (!allAvailable) continue;

      // Avoid spanning across a physical aisle when seats together is preferred
      let crossesAisle = false;
      for (let k = 0; k < slice.length - 1; k++) {
        if (screen.aisleAfterCols.includes(slice[k].col)) {
          crossesAisle = true;
          break;
        }
      }
      if (crossesAisle && groupSize <= 4) continue;

      const breakdowns = slice.map((s) =>
        scoreSeat(s, allSeats, screen, showtime, preference, groupSize)
      );
      const avgScore = Math.round(
        breakdowns.reduce((sum, b) => sum + b.totalScore, 0) / slice.length
      );
      const totalPrice = slice.reduce((sum, s) => sum + s.price, 0);
      const centerBreak = breakdowns[Math.floor(breakdowns.length / 2)];

      candidates.push({
        seats: slice,
        avgScore,
        totalPrice,
        breakdown: {
          ...centerBreak,
          totalScore: avgScore,
        },
      });
    }
  }

  return candidates.sort((a, b) => b.avgScore - a.avgScore);
}

/**
 * Computes the three Smart Seat Finder recommendation cards using only AVAILABLE seats.
 */
export function getSeatRecommendations(
  allSeats: Seat[],
  screen: Screen,
  showtime: Showtime,
  groupSize: number,
  preference: SeatPreference
): SeatRecommendation[] {
  const safeGroup = Math.max(1, Math.min(6, groupSize));
  const recommendations: SeatRecommendation[] = [];

  // 1. BEST OVERALL
  let overallPool = findContiguousBlocks(allSeats, screen, showtime, safeGroup, preference);
  if (overallPool.length === 0 && safeGroup > 1) {
    // Fallback to single seats if no contiguous block exists
    const singles = allSeats
      .filter((s) => s.state === 'available')
      .map((s) => {
        const b = scoreSeat(s, allSeats, screen, showtime, preference, 1);
        return { seats: [s], avgScore: b.totalScore, totalPrice: s.price, breakdown: b };
      })
      .sort((a, b) => b.avgScore - a.avgScore);
    overallPool = singles;
  }

  if (overallPool.length > 0) {
    const top = overallPool[0];
    recommendations.push({
      category: 'BEST OVERALL',
      seats: top.seats,
      averageScore: top.avgScore,
      totalPrice: top.totalPrice,
      reason: `${top.breakdown.reasons.slice(0, 2).join(' • ')} (${top.breakdown.distanceMeters}m from screen)`,
      breakdown: top.breakdown,
    });
  }

  // 2. BEST VALUE
  const valuePool = findContiguousBlocks(
    allSeats,
    screen,
    showtime,
    safeGroup,
    'budget_friendly',
    (s) => s.category === 'silver' || s.category === 'gold'
  );
  const chosenValue =
    valuePool.find(
      (c) =>
        !recommendations.some(
          (r) => r.seats.map((x) => x.id).join(',') === c.seats.map((x) => x.id).join(',')
        )
    ) ?? valuePool[0];

  if (chosenValue) {
    recommendations.push({
      category: 'BEST VALUE',
      seats: chosenValue.seats,
      averageScore: chosenValue.avgScore,
      totalPrice: chosenValue.totalPrice,
      reason: `Lowest cost per sightline score • ${chosenValue.seats[0].category.toUpperCase()} tier at ₹${chosenValue.seats[0].price}/seat`,
      breakdown: chosenValue.breakdown,
    });
  }

  // 3. PREMIUM EXPERIENCE
  const premiumPool = findContiguousBlocks(
    allSeats,
    screen,
    showtime,
    safeGroup,
    'premium_seats',
    (s) => s.category === 'recliner' || s.category === 'premium'
  );
  const chosenPremium =
    premiumPool.find(
      (c) =>
        !recommendations.some(
          (r) => r.seats.map((x) => x.id).join(',') === c.seats.map((x) => x.id).join(',')
        )
    ) ?? premiumPool[0];

  if (chosenPremium) {
    recommendations.push({
      category: 'PREMIUM EXPERIENCE',
      seats: chosenPremium.seats,
      averageScore: chosenPremium.avgScore,
      totalPrice: chosenPremium.totalPrice,
      reason: `Elevated ${chosenPremium.seats[0].category === 'recliner' ? 'Recliner lounge' : 'Premium acoustic'} zone with ${chosenPremium.breakdown.viewingAngleDeg}° axis angle`,
      breakdown: chosenPremium.breakdown,
    });
  }

  return recommendations;
}

export interface SeatComparisonResult {
  seatA: Seat;
  seatB: Seat;
  scoreA: SeatScoreBreakdown;
  scoreB: SeatScoreBreakdown;
  winnerId: string;
  summary: string;
}

export function compareSeats(
  seatA: Seat,
  seatB: Seat,
  allSeats: Seat[],
  screen: Screen,
  showtime: Showtime,
  preference: SeatPreference
): SeatComparisonResult {
  const scoreA = scoreSeat(seatA, allSeats, screen, showtime, preference, 1);
  const scoreB = scoreSeat(seatB, allSeats, screen, showtime, preference, 1);

  const winner = scoreA.totalScore >= scoreB.totalScore ? seatA : seatB;
  const loser = winner.id === seatA.id ? seatB : seatA;
  const winScore = winner.id === seatA.id ? scoreA : scoreB;
  const loseScore = winner.id === seatA.id ? scoreB : scoreA;

  const angleDiff = Math.abs(winScore.viewingAngleDeg - loseScore.viewingAngleDeg).toFixed(1);
  const summary =
    winScore.totalScore === loseScore.totalScore
      ? `Both ${seatA.id} and ${seatB.id} offer virtually identical sightlines.`
      : `Seat ${winner.id} scores ${winScore.totalScore}/100 vs ${loser.id}'s ${loseScore.totalScore}/100 (${angleDiff}° viewing angle difference).`;

  return {
    seatA,
    seatB,
    scoreA,
    scoreB,
    winnerId: winner.id,
    summary,
  };
}
