import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { BookingRecord } from '../types/cinema';
import {
  addWatchlistApi,
  ApiError,
  cancelBookingApi,
  createBookingApi,
  getBookedSeatsApi,
  getStoredToken,
  listBookingsApi,
  listWatchlistApi,
  removeWatchlistApi,
  updateProfileApi,
} from './api';

export class SeatConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SeatConflictError';
  }
}

export interface DbUserProfile {
  phone: string;
  displayName: string;
  preferredFormat: string;
}

/** Upsert user after login and load saved profile preferences. */
export async function syncUserOnLogin(
  userKey: string
): Promise<DbUserProfile | null> {
  if (!isSupabaseConfigured || !supabase || !userKey) return null;

  try {
    const { data: existing } = await supabase
      .from('users')
      .select('phone, display_name, preferred_format')
      .eq('phone', userKey)
      .maybeSingle();

    if (existing) {
      return {
        phone: existing.phone,
        displayName: existing.display_name,
        preferredFormat: existing.preferred_format,
      };
    }

    const { data: created, error } = await supabase
      .from('users')
      .insert({
        phone: userKey,
        display_name: 'Jeremy Soul',
        preferred_format: 'IMAX 2D',
      })
      .select('phone, display_name, preferred_format')
      .single();

    if (error || !created) return null;

    return {
      phone: created.phone,
      displayName: created.display_name,
      preferredFormat: created.preferred_format,
    };
  } catch {
    return null;
  }
}

/** Persist updated profile display name & preferred screening format. */
export async function updateUserPreferencesInDb(
  userKey: string,
  displayName: string,
  preferredFormat: string
): Promise<void> {
  if (getStoredToken()) {
    try {
      await updateProfileApi(displayName, preferredFormat);
    } catch {
      // Fallback to Supabase below
    }
  }

  if (!isSupabaseConfigured || !supabase || !userKey) return;
  try {
    await supabase
      .from('users')
      .update({
        display_name: displayName,
        preferred_format: preferredFormat,
      })
      .eq('phone', userKey);
  } catch {
    // Graceful no-op on transient network errors
  }
}

/** Fetch all bookings belonging to the signed-in user (FastAPI first, then Supabase). */
export async function fetchUserBookingsFromDb(
  userKey: string
): Promise<BookingRecord[] | null> {
  if (getStoredToken()) {
    try {
      return await listBookingsApi();
    } catch {
      // Fall through to Supabase
    }
  }

  if (!isSupabaseConfigured || !supabase || !userKey) return null;

  try {
    const { data, error } = await supabase
      .from('bookings')
      .select(
        'id, movie_id, movie_title, poster, theatre_name, location, date_label, show_time, format, seats, total_amount, ticket_code, booked_at'
      )
      .eq('user_phone', userKey)
      .order('booked_at', { ascending: false });

    if (error || !data) return null;

    return data.map((row) => ({
      id: row.id,
      movieId: row.movie_id,
      movieTitle: row.movie_title,
      poster: row.poster,
      theatreName: row.theatre_name,
      location: row.location,
      dateLabel: row.date_label,
      time: row.show_time,
      format: row.format,
      seats: Array.isArray(row.seats) ? row.seats : [],
      totalAmount: Number(row.total_amount),
      bookedAt: row.booked_at
        ? new Date(row.booked_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
        : '',
      ticketCode: row.ticket_code,
    }));
  } catch {
    return null;
  }
}

/** Save a new booking and lock its seats atomically via FastAPI (and mirror to Supabase). */
export async function createBookingInDb(
  userKey: string,
  theatreId: string,
  booking: BookingRecord,
  holderKey?: string
): Promise<BookingRecord> {
  let savedRecord = booking;

  if (getStoredToken()) {
    try {
      savedRecord = await createBookingApi(theatreId, booking, holderKey);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        throw new SeatConflictError(err.message);
      }
      // Graceful fallback only if backend is unreachable
    }
  }

  if (!isSupabaseConfigured || !supabase || !userKey) return savedRecord;

  try {
    const { data: insertedBooking, error: bookingError } = await supabase
      .from('bookings')
      .insert({
        user_phone: userKey,
        movie_id: booking.movieId,
        movie_title: booking.movieTitle,
        poster: booking.poster,
        theatre_id: theatreId,
        theatre_name: booking.theatreName,
        location: booking.location,
        date_label: booking.dateLabel,
        show_time: booking.time,
        format: booking.format,
        seats: booking.seats,
        total_amount: booking.totalAmount,
        ticket_code: booking.ticketCode,
      })
      .select('id')
      .single();

    if (bookingError || !insertedBooking) {
      return savedRecord;
    }

    const seatRows = booking.seats.map((seatId) => ({
      booking_id: insertedBooking.id,
      movie_id: booking.movieId,
      theatre_id: theatreId,
      date_label: booking.dateLabel,
      show_time: booking.time,
      seat_id: seatId,
    }));

    const { error: seatInsertErr } = await supabase
      .from('booked_seats')
      .insert(seatRows);

    if (seatInsertErr && seatInsertErr.code === '23505') {
      await supabase.from('bookings').delete().eq('id', insertedBooking.id);
      throw new SeatConflictError(
        'One or more selected seats were already booked in PostgreSQL.'
      );
    }

    return getStoredToken()
      ? savedRecord
      : {
          ...booking,
          id: insertedBooking.id,
        };
  } catch (err) {
    if (err instanceof SeatConflictError) throw err;
    return savedRecord;
  }
}

/** Cancel a booking and release locked seats. */
export async function cancelBookingInDb(bookingId: string): Promise<void> {
  if (getStoredToken()) {
    try {
      await cancelBookingApi(bookingId);
    } catch {
      // Continue
    }
  }

  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('bookings').delete().eq('id', bookingId);
  } catch {
    // Ignore local sample-pass IDs or network errors
  }
}

/** Fetch seats already booked in FastAPI SQLite + Supabase PostgreSQL. */
export async function fetchBookedSeatsFromDb(
  movieId: string,
  theatreId: string,
  dateLabel: string,
  showTime: string
): Promise<string[]> {
  const locked = new Set<string>();

  try {
    const apiSeats = await getBookedSeatsApi(
      movieId,
      theatreId,
      dateLabel,
      showTime
    );
    for (const s of apiSeats) locked.add(s);
  } catch {
    // FastAPI server might not be running; fallback cleanly
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('booked_seats')
        .select('seat_id')
        .eq('movie_id', movieId)
        .eq('theatre_id', theatreId)
        .eq('date_label', dateLabel)
        .eq('show_time', showTime);

      if (!error && data) {
        for (const row of data) {
          locked.add(row.seat_id as string);
        }
      }
    } catch {
      // Ignore
    }
  }

  return Array.from(locked);
}

/** Fetch the user's saved My List movie IDs. */
export async function fetchWatchlistFromDb(
  userKey: string
): Promise<string[] | null> {
  if (getStoredToken()) {
    try {
      return await listWatchlistApi();
    } catch {
      // Fall through to Supabase
    }
  }

  if (!isSupabaseConfigured || !supabase || !userKey) return null;

  try {
    const { data, error } = await supabase
      .from('watchlist')
      .select('movie_id')
      .eq('user_phone', userKey);

    if (error || !data) return null;
    return data.map((row) => row.movie_id as string);
  } catch {
    return null;
  }
}

/** Add or remove a movie from the user's watchlist. */
export async function toggleWatchlistInDb(
  userKey: string,
  movieId: string,
  shouldAdd: boolean
): Promise<void> {
  if (getStoredToken()) {
    try {
      if (shouldAdd) {
        await addWatchlistApi(movieId);
      } else {
        await removeWatchlistApi(movieId);
      }
    } catch {
      // Continue
    }
  }

  if (!isSupabaseConfigured || !supabase || !userKey) return;

  try {
    if (shouldAdd) {
      await supabase.from('watchlist').upsert(
        { user_phone: userKey, movie_id: movieId },
        { onConflict: 'user_phone,movie_id' }
      );
    } else {
      await supabase
        .from('watchlist')
        .delete()
        .eq('user_phone', userKey)
        .eq('movie_id', movieId);
    }
  } catch {
    // Graceful no-op
  }
}
