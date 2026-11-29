import {
  BookingRecord,
  Movie,
  MovieMatchInfo,
  MovieReview,
} from '../types/cinema';

const TOKEN_STORAGE_KEY = 'cinego_access_token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface AuthUser {
  userKey: string;
  authProvider: 'phone_otp' | 'email' | 'google';
  phone?: string | null;
  email?: string | null;
  displayName: string;
  preferredFormat: string;
  avatarUrl?: string | null;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  withAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (withAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.detail) message = String(errData.detail);
    } catch {
      // keep fallback message
    }
    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export async function requestOtpApi(phone: string): Promise<{
  sent: boolean;
  phone: string;
  demoOtp: string;
  expiresInSeconds: number;
}> {
  return apiFetch('/api/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyOtpApi(
  phone: string,
  code: string
): Promise<{ token: string; user: AuthUser }> {
  return apiFetch('/api/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
}

export async function registerEmailApi(
  email: string,
  password: string,
  displayName: string
): Promise<{ token: string; user: AuthUser }> {
  return apiFetch('/api/auth/email/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName }),
  });
}

export async function loginEmailApi(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  return apiFetch('/api/auth/email/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function googleAuthApi(
  email: string,
  displayName: string,
  avatarUrl?: string
): Promise<{ token: string; user: AuthUser }> {
  return apiFetch('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ email, displayName, avatarUrl }),
  });
}

export async function getMeApi(): Promise<{ user: AuthUser }> {
  return apiFetch('/api/auth/me', { method: 'GET' }, true);
}

export async function updateProfileApi(
  displayName: string,
  preferredFormat: string
): Promise<{ user: AuthUser }> {
  return apiFetch(
    '/api/auth/profile',
    {
      method: 'PATCH',
      body: JSON.stringify({ displayName, preferredFormat }),
    },
    true
  );
}

export interface HeldSeatInfo {
  seatId: string;
  holderKey: string;
  holderName?: string;
  roomCode?: string | null;
  expiresAt: number;
}

export interface SeatSnapshotResponse {
  bookedSeats: string[];
  heldSeats: HeldSeatInfo[];
  expiresAt?: number;
}

export async function getBookedSeatsApi(
  movieId: string,
  theatreId: string,
  dateLabel: string,
  showTime: string
): Promise<string[]> {
  const params = new URLSearchParams({
    movieId,
    theatreId,
    dateLabel,
    showTime,
  });
  const data = await apiFetch<SeatSnapshotResponse>(
    `/api/seats?${params.toString()}`,
    { method: 'GET' }
  );
  return data.bookedSeats;
}

export async function holdSeatsApi(
  movieId: string,
  theatreId: string,
  dateLabel: string,
  showTime: string,
  seats: string[],
  holderKey: string,
  holderName = 'Viewer',
  roomCode?: string | null
): Promise<SeatSnapshotResponse> {
  return apiFetch<SeatSnapshotResponse>('/api/seats/hold', {
    method: 'POST',
    body: JSON.stringify({
      movieId,
      theatreId,
      dateLabel,
      showTime,
      seats,
      holderKey,
      holderName,
      roomCode: roomCode ?? null,
    }),
  });
}

export async function listBookingsApi(): Promise<BookingRecord[]> {
  const data = await apiFetch<{ bookings: BookingRecord[] }>(
    '/api/bookings',
    { method: 'GET' },
    true
  );
  return data.bookings;
}

export async function createBookingApi(
  theatreId: string,
  booking: BookingRecord,
  holderKey?: string
): Promise<BookingRecord> {
  const data = await apiFetch<{ booking: BookingRecord }>(
    '/api/bookings',
    {
      method: 'POST',
      body: JSON.stringify({
        movieId: booking.movieId,
        movieTitle: booking.movieTitle,
        poster: booking.poster,
        theatreId,
        theatreName: booking.theatreName,
        location: booking.location,
        dateLabel: booking.dateLabel,
        time: booking.time,
        format: booking.format,
        seats: booking.seats,
        totalAmount: booking.totalAmount,
        ticketCode: booking.ticketCode,
        snacks: booking.snacks ?? [],
        snacksTotal: booking.snacksTotal ?? 0,
        promoCode: booking.promoCode ?? null,
        discountAmount: booking.discountAmount ?? 0,
        holderKey: holderKey ?? null,
      }),
    },
    true
  );
  return data.booking;
}

export async function cancelBookingApi(bookingId: string): Promise<void> {
  await apiFetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'DELETE',
  }, true);
}

export async function listWatchlistApi(): Promise<string[]> {
  const data = await apiFetch<{ movieIds: string[] }>(
    '/api/watchlist',
    { method: 'GET' },
    true
  );
  return data.movieIds;
}

export async function addWatchlistApi(movieId: string): Promise<void> {
  await apiFetch(
    '/api/watchlist',
    {
      method: 'POST',
      body: JSON.stringify({ movieId }),
    },
    true
  );
}

export async function removeWatchlistApi(movieId: string): Promise<void> {
  await apiFetch(
    `/api/watchlist/${encodeURIComponent(movieId)}`,
    { method: 'DELETE' },
    true
  );
}

export interface AiHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export async function askAiProxyApi(
  query: string,
  systemPrompt: string,
  history?: AiHistoryTurn[]
): Promise<{ rawText: string; model: string }> {
  return apiFetch('/api/ai/concierge', {
    method: 'POST',
    body: JSON.stringify({ query, systemPrompt, history }),
  });
}

export async function listMoviesApi(): Promise<Movie[]> {
  const data = await apiFetch<{ movies: Movie[] }>('/api/movies', {
    method: 'GET',
  });
  return data.movies;
}

export interface AdminMoviePayload {
  title: string;
  categoryId: string;
  genres: string[];
  status: 'now-showing' | 'coming-soon';
  poster: string;
  rating: number;
  duration: string;
  language: string;
  director: string;
  synopsis: string;
  formats: string[];
}

export async function adminCreateMovieApi(
  payload: AdminMoviePayload
): Promise<Movie> {
  const data = await apiFetch<{ movie: Movie }>('/api/admin/movies', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.movie;
}

export async function adminDeleteMovieApi(movieId: string): Promise<void> {
  await apiFetch(`/api/admin/movies/${encodeURIComponent(movieId)}`, {
    method: 'DELETE',
  });
}

export interface AdminAnalyticsResponse {
  totalUsers: number;
  totalMovies: number;
  totalBookings: number;
  totalSeatsSold: number;
  admittedPasses: number;
  totalRevenue: number;
  ticketRevenue?: number;
  snackRevenue?: number;
  totalReviews?: number;
  rowHeatmap?: { row: string; count: number }[];
  pricingTips?: string[];
  movieBreakdown: {
    movieTitle: string;
    bookings: number;
    seats: number;
    revenue: number;
  }[];
  recentBookings: BookingRecord[];
}

export async function adminAnalyticsApi(): Promise<AdminAnalyticsResponse> {
  return apiFetch('/api/admin/analytics', { method: 'GET' });
}

export interface GateVerifyResponse {
  valid: boolean;
  status: 'admitted' | 'confirmed' | 'already-used' | 'invalid';
  message: string;
  booking: BookingRecord | null;
}

export async function verifyGateTicketApi(
  codeOrPayload: string,
  markAdmitted = true
): Promise<GateVerifyResponse> {
  return apiFetch('/api/bookings/verify', {
    method: 'POST',
    body: JSON.stringify({ codeOrPayload, markAdmitted }),
  });
}

export interface GroupRoomInfo {
  code: string;
  movieId: string;
  theatreId: string;
  dateLabel: string;
  showTime: string;
  hostName: string;
}

export async function createGroupRoomApi(
  movieId: string,
  theatreId: string,
  dateLabel: string,
  showTime: string,
  hostName: string
): Promise<GroupRoomInfo> {
  return apiFetch('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({
      movieId,
      theatreId,
      dateLabel,
      showTime,
      hostName,
    }),
  });
}

export async function getGroupRoomApi(code: string): Promise<GroupRoomInfo> {
  return apiFetch(`/api/rooms/${encodeURIComponent(code)}`, {
    method: 'GET',
  });
}

export interface PromoValidationResponse {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
}

export async function validatePromoApi(
  code: string,
  subtotal: number,
  bookingFormat: string
): Promise<PromoValidationResponse> {
  return apiFetch('/api/promos/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal, bookingFormat }),
  });
}

export interface MovieReviewsResponse {
  reviews: MovieReview[];
  averageRating: number | null;
  reviewCount: number;
  aiPulse: string[];
}

export async function listMovieReviewsApi(
  movieId: string
): Promise<MovieReviewsResponse> {
  return apiFetch(`/api/movies/${encodeURIComponent(movieId)}/reviews`, {
    method: 'GET',
  });
}

export async function createMovieReviewApi(
  movieId: string,
  rating: number,
  comment: string
): Promise<MovieReview> {
  const data = await apiFetch<{ review: MovieReview }>(
    `/api/movies/${encodeURIComponent(movieId)}/reviews`,
    {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    },
    true
  );
  return data.review;
}

export async function getRecommendationsApi(): Promise<
  Record<string, MovieMatchInfo>
> {
  try {
    const data = await apiFetch<{ matches: Record<string, MovieMatchInfo> }>(
      '/api/recommendations',
      { method: 'GET' },
      true
    );
    return data.matches;
  } catch {
    return {};
  }
}
