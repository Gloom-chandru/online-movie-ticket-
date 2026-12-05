export type UserRole = 'USER' | 'ADMIN';

export type SeatCategory = 'standard' | 'gold' | 'premium' | 'vip';

export type SeatState = 'available' | 'selected' | 'occupied' | 'locked' | 'unavailable';

export type MovieStatus = 'now_showing' | 'upcoming' | 'streaming';

export type StreamingAvailabilityType =
  | 'subscription'
  | 'rental'
  | 'purchase'
  | 'free_with_ads';

export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED';

export type ShowtimeStatus = 'available' | 'filling_fast' | 'sold_out' | 'cancelled';

export type SeatPreference =
  | 'best_overall'
  | 'budget_friendly'
  | 'centre_seats'
  | 'premium_seats'
  | 'seats_together'
  | 'avoid_front';

export type SupportedLocale = 'en' | 'uz' | 'ru';

export type PaymentProviderId =
  | 'uzum'
  | 'octo'
  | 'globalpay'
  | 'click'
  | 'payme'
  | 'sandbox_mock';

export type PaymentMethod =
  | 'uzcard'
  | 'humo'
  | 'click'
  | 'payme'
  | 'uzum_bank'
  | 'visa'
  | 'mastercard'
  | 'credit_card';

export type PaymentLifecycleStatus =
  | 'CREATED'
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED'
  | 'EXPIRED'
  | 'PAID';

export type BookingLifecycleStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'UPCOMING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export type RefundLifecycleStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'REJECTED';

export interface SeatLockRecord {
  id: string;
  showId: string;
  seatIds: string[];
  userId: string;
  expiresAt: string;
  lockStatus: 'ACTIVE' | 'RELEASED' | 'EXPIRED' | 'CONVERTED';
  createdAt: string;
}

export interface PaymentEventLog {
  id: string;
  paymentId: string;
  eventType: string;
  providerReference: string | null;
  verificationStatus: string;
  eventPayload: string;
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  paymentId: string;
  bookingId: string;
  bookingRef: string;
  refundAmount: number;
  cancellationFee: number;
  refundReference: string;
  reason?: string;
  refundStatus: RefundLifecycleStatus;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  bookingId: string;
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  provider: PaymentProviderId;
  paymentMethod: PaymentMethod;
  providerTransactionId: string | null;
  idempotencyKey: string;
  amount: number;
  currency: 'UZS';
  paymentStatus: PaymentLifecycleStatus;
  failureMessage?: string;
  sandboxMode: boolean;
  createdAt: string;
  updatedAt: string;
  events: PaymentEventLog[];
}

export interface PaymentProviderConfig {
  id: PaymentProviderId;
  name: string;
  mode: 'SANDBOX_MOCK' | 'SANDBOX_CONFIGURED';
  configured: boolean;
  supportedMethods: PaymentMethod[];
  supportsAutoRefund: boolean;
  note: string;
}

export interface CastMember {
  name: string;
  role: string;
  profileUrl?: string | null;
}

export interface MovieReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
}

export interface StreamingListing {
  provider: string;
  region: 'UZ' | 'GLOBAL';
  availabilityType: StreamingAvailabilityType;
  officialUrl: string;
  verifiedRegion: boolean;
  lastVerifiedAt: string;
}

export interface Movie {
  id: string;
  tmdbId?: number;
  title: string;
  originalTitle: string;
  tagline: string;
  synopsis: string;
  industry: 'Uzbek' | 'Indian' | 'International';
  genres: string[];
  language: string;
  availableLanguages: string[];
  dubbedLanguages: string[];
  rating: number | null;
  ratingSource?: 'TMDB' | 'IMDb';
  votesCount: string | null;
  durationMinutes: number | null;
  releaseDate: string | null;
  releaseDateConfirmed: boolean;
  releaseYear: number | null;
  certificate: string | null;
  status: MovieStatus;
  isRerelease?: boolean;
  trending?: boolean;
  recommended?: boolean;
  formats: string[];
  director: string | null;
  productionCompanies: string[];
  cast: CastMember[];
  trailerYoutubeKey: string | null;
  trailerOfficialUrl: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  accentHex: string;
  popularityScore: number;
  theatricalCities: string[];
  streamingUZ: StreamingListing[];
  similarMovieIds: string[];
  reviews: MovieReview[];
  lastUpdatedAt: string;
  dataSource: 'TMDB_LIVE' | 'VERIFIED_REFERENCE';
  publishStatus?: PublishStatus;
  isFeatured?: boolean;
}

export interface City {
  id: 'bukhara';
  name: 'Bukhara';
  region: 'Bukhara';
  country: 'Uzbekistan';
  state: 'Bukhara, Uzbekistan';
  popular: true;
}

export interface Screen {
  id: string;
  theatreId: string;
  name: string;
  format: string;
  rows: string[];
  seatsPerRow: number;
  aisleAfterCols: number[];
  aisleAfterRows: number[];
  rowCategories: Record<string, SeatCategory>;
  screenWidthMeters: number;
  frontRowDistanceMeters: number;
  rowSpacingMeters: number;
}

export interface Theatre {
  id: string;
  name: string;
  cityId: 'bukhara';
  area: string;
  address: string;
  distanceKm: number;
  audioSystem: string;
  projectionQuality: string;
  category: string;
  status: 'ACTIVE';
  isPremiumTier: boolean;
  formats: string[];
  facilities: string[];
  partnerId: string;
  screens: Screen[];
  publishStatus?: PublishStatus;
}

export interface Showtime {
  id: string;
  movieId: string;
  theatreId: string;
  screenId: string;
  date: string;
  time: string;
  format: string;
  language: string;
  prices: Record<SeatCategory, number>;
  occupiedSeatIds: string[];
  lockedSeatIds: string[];
  unavailableSeatIds: string[];
  status: ShowtimeStatus;
  publishStatus?: PublishStatus;
}

export interface Seat {
  id: string;
  row: string;
  rowIndex: number;
  col: number;
  colIndex: number;
  block: 'left' | 'center' | 'right';
  category: SeatCategory;
  price: number;
  state: SeatState;
  normalizedX: number;
  normalizedZ: number;
  distanceMeters: number;
  viewingAngleDeg: number;
  lateralOffsetMeters: number;
}

export interface SeatScoreBreakdown {
  totalScore: number;
  centreAlignmentScore: number;
  screenDistanceScore: number;
  viewingAngleScore: number;
  groupSeatingScore: number;
  pricePreferenceScore: number;
  viewingAngleDeg: number;
  distanceMeters: number;
  lateralOffsetMeters: number;
  reasons: string[];
}

export interface SeatRecommendation {
  category: 'BEST OVERALL' | 'BEST VALUE' | 'PREMIUM EXPERIENCE';
  seats: Seat[];
  averageScore: number;
  totalPrice: number;
  reason: string;
  breakdown: SeatScoreBreakdown;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  cityId: 'bukhara';
  createdAt: string;
}

export interface Coupon {
  id?: string;
  code: string;
  title?: string;
  subtitle?: string;
  description: string;
  discountType: 'percent' | 'flat';
  value: number;
  maxDiscount?: number;
  minOrder: number;
  badge?: string;
  validUntil?: string;
  accentHex?: string;
  active: boolean;
  publishStatus?: PublishStatus;
}

export interface BookedSeatSummary {
  id: string;
  category: SeatCategory;
  price: number;
}

export interface Booking {
  id: string;
  bookingRef: string;
  userId: string;
  showtimeId: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string | null;
  theatreId: string;
  theatreName: string;
  screenName: string;
  cityName: string;
  date: string;
  time: string;
  format: string;
  seats: BookedSeatSummary[];
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  subtotal: number;
  convenienceFee: number;
  taxes: number;
  discount: number;
  couponCode?: string;
  totalAmount: number;
  currency: 'UZS';
  paymentProvider?: PaymentProviderId;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  lockId?: string;
  paymentStatus: PaymentLifecycleStatus;
  bookingStatus: BookingLifecycleStatus;
  createdAt: string;
  qrPayload: string;
  emailDispatchedAt?: string;
}

export interface OfferItem {
  id: string;
  title: string;
  subtitle: string;
  description?: string;
  code: string;
  badge: string;
  validUntil: string;
  accentHex: string;
  discountType?: 'percent' | 'flat';
  value?: number;
  maxDiscount?: number;
  minOrder?: number;
  active?: boolean;
  publishStatus?: PublishStatus;
}

export interface AuditLogEntry {
  id: string;
  adminId: string;
  adminEmail?: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValues?: Record<string, unknown> | null;
  updatedValues?: Record<string, unknown> | null;
  createdAt: string;
}

export interface CustomerNotification {
  id: string;
  userId: string;
  bookingId?: string;
  showId?: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface MovieReminder {
  movieId: string;
  movieTitle: string;
  releaseDate: string | null;
  language: string;
  createdAt: string;
}
