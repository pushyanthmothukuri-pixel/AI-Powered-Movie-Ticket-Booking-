import asyncio
import json
import os
import re
import secrets
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Dict, List, Optional, Set

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from .db import get_connection, init_db
from .security import (
    create_access_token,
    decode_access_token,
    hash_otp,
    hash_password,
    verify_password,
)

# Load .env.local from project root
ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / '.env.local')
load_dotenv(ROOT_DIR / '.env')

GEMINI_API_KEY = (
    os.getenv('GEMINI_API_KEY') or os.getenv('VITE_GEMINI_API_KEY') or ''
).strip()

GEMINI_MODELS = [
    'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
]

app = FastAPI(
    title='CINE GO Backend API',
    version='1.1.0',
    description=(
        'Authentication (Mobile OTP, Email/Password, Google), atomic seat'
        ' locking, database movies, Admin analytics, QR gate verifier, and'
        ' multi-turn Gemini AI proxy.'
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
    ],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


@app.on_event('startup')
def on_startup() -> None:
  init_db()


# ---------- Pydantic Schemas ----------


class OtpRequestBody(BaseModel):
  phone: str = Field(..., min_length=6)


class OtpVerifyBody(BaseModel):
  phone: str = Field(..., min_length=6)
  code: str = Field(..., min_length=6, max_length=6)


class EmailRegisterBody(BaseModel):
  email: str = Field(..., min_length=5)
  password: str = Field(..., min_length=6)
  displayName: str = Field(default='Cinema Member', min_length=1)


class EmailLoginBody(BaseModel):
  email: str = Field(..., min_length=5)
  password: str = Field(..., min_length=1)


class GoogleAuthBody(BaseModel):
  email: str = Field(..., min_length=5)
  displayName: str = Field(..., min_length=1)
  avatarUrl: Optional[str] = None


class ProfileUpdateBody(BaseModel):
  displayName: str = Field(..., min_length=1, max_length=60)
  preferredFormat: str = Field(..., min_length=2, max_length=32)


class SnackOrderItem(BaseModel):
  id: str
  name: str
  qty: int = Field(..., ge=1, le=20)
  price: float = Field(..., ge=0)


class BookingCreateBody(BaseModel):
  movieId: str
  movieTitle: str
  poster: str
  theatreId: str
  theatreName: str
  location: str
  dateLabel: str
  time: str
  format: str
  seats: List[str] = Field(..., min_length=1)
  totalAmount: float
  ticketCode: str
  snacks: Optional[List[SnackOrderItem]] = None
  snacksTotal: float = 0.0
  promoCode: Optional[str] = None
  discountAmount: float = 0.0
  holderKey: Optional[str] = None


class WatchlistToggleBody(BaseModel):
  movieId: str


class AiHistoryTurn(BaseModel):
  role: str  # 'user' | 'model'
  text: str


class AiConciergeBody(BaseModel):
  query: str
  systemPrompt: str
  history: Optional[List[AiHistoryTurn]] = None


class AdminMovieCreateBody(BaseModel):
  title: str = Field(..., min_length=2, max_length=80)
  categoryId: str = 'action'
  genres: List[str] = Field(default_factory=lambda: ['Action', 'Thriller'])
  status: str = 'now-showing'
  poster: str = '/posters/action.jpg'
  rating: float = Field(default=8.5, ge=1.0, le=10.0)
  ageRating: str = 'PG-13'
  duration: str = '2h 15m'
  language: str = 'English'
  releaseYear: int = 2026
  releaseDate: str = 'Now in Theatres'
  director: str = 'CINE GO Studios'
  synopsis: str = Field(..., min_length=10)
  formats: List[str] = Field(
      default_factory=lambda: ['IMAX 2D', 'Dolby Atmos', 'Laser 2D']
  )


class TicketVerifyBody(BaseModel):
  codeOrPayload: str = Field(..., min_length=3)
  markAdmitted: bool = True


class SeatHoldBody(BaseModel):
  movieId: str
  theatreId: str
  dateLabel: str
  showTime: str
  seats: List[str]
  holderKey: str
  holderName: str = 'Viewer'
  roomCode: Optional[str] = None


class RoomCreateBody(BaseModel):
  movieId: str
  theatreId: str
  dateLabel: str
  showTime: str
  hostName: str = 'Cinephile Host'


class PromoValidateBody(BaseModel):
  code: str
  subtotal: float = Field(..., ge=0)
  bookingFormat: str = 'IMAX 2D'


class ReviewCreateBody(BaseModel):
  rating: int = Field(..., ge=1, le=5)
  comment: str = Field(..., min_length=4, max_length=400)


# In-memory SSE subscribers for live seat hold/booking broadcasts
_SEAT_SUBSCRIBERS: Dict[str, Set[asyncio.Queue]] = {}


def _screening_key(
    movie_id: str, theatre_id: str, date_label: str, show_time: str
) -> str:
  return f'{movie_id}|{theatre_id}|{date_label}|{show_time}'


def _cleanup_expired_holds(conn: sqlite3.Connection) -> None:
  now = int(time.time())
  conn.execute('DELETE FROM seat_holds WHERE expires_at <= ?', (now,))


def _fetch_seat_snapshot(
    conn: sqlite3.Connection,
    movie_id: str,
    theatre_id: str,
    date_label: str,
    show_time: str,
) -> dict:
  _cleanup_expired_holds(conn)
  booked_rows = conn.execute(
      """
      SELECT seat_id FROM booked_seats
      WHERE movie_id = ? AND theatre_id = ? AND date_label = ? AND show_time = ?
      """,
      (movie_id, theatre_id, date_label, show_time),
  ).fetchall()
  hold_rows = conn.execute(
      """
      SELECT seat_id, holder_key, holder_name, room_code, expires_at FROM seat_holds
      WHERE movie_id = ? AND theatre_id = ? AND date_label = ? AND show_time = ?
      """,
      (movie_id, theatre_id, date_label, show_time),
  ).fetchall()
  return {
      'bookedSeats': [r['seat_id'] for r in booked_rows],
      'heldSeats': [
          {
              'seatId': r['seat_id'],
              'holderKey': r['holder_key'],
              'holderName': r['holder_name'],
              'roomCode': r['room_code'],
              'expiresAt': r['expires_at'],
          }
          for r in hold_rows
      ],
  }


def _broadcast_seat_update(
    movie_id: str,
    theatre_id: str,
    date_label: str,
    show_time: str,
    snapshot: dict,
) -> None:
  key = _screening_key(movie_id, theatre_id, date_label, show_time)
  queues = _SEAT_SUBSCRIBERS.get(key)
  if not queues:
    return
  payload = json.dumps(snapshot)
  for q in list(queues):
    try:
      q.put_nowait(payload)
    except asyncio.QueueFull:
      pass


# ---------- Helpers ----------


def _serialize_user(row: sqlite3.Row) -> dict:
  return {
      'userKey': row['user_key'],
      'authProvider': row['auth_provider'],
      'phone': row['phone'],
      'email': row['email'],
      'displayName': row['display_name'],
      'preferredFormat': row['preferred_format'],
      'avatarUrl': row['avatar_url'],
  }


def _serialize_booking(r: sqlite3.Row) -> dict:
  snacks_raw = r['snacks_json'] if 'snacks_json' in r.keys() else '[]'
  snacks_total = r['snacks_total'] if 'snacks_total' in r.keys() else 0.0
  promo_code = r['promo_code'] if 'promo_code' in r.keys() else None
  discount_amount = (
      r['discount_amount'] if 'discount_amount' in r.keys() else 0.0
  )
  return {
      'id': r['id'],
      'movieId': r['movie_id'],
      'movieTitle': r['movie_title'],
      'poster': r['poster'],
      'theatreName': r['theatre_name'],
      'location': r['location'],
      'dateLabel': r['date_label'],
      'time': r['show_time'],
      'format': r['format'],
      'seats': json.loads(r['seats_json']),
      'totalAmount': r['total_amount'],
      'bookedAt': r['booked_at'],
      'ticketCode': r['ticket_code'],
      'ticketStatus': r['ticket_status'],
      'admittedAt': r['admitted_at'],
      'snacks': json.loads(snacks_raw or '[]'),
      'snacksTotal': float(snacks_total or 0.0),
      'promoCode': promo_code,
      'discountAmount': float(discount_amount or 0.0),
  }


def _serialize_movie(r: sqlite3.Row) -> dict:
  return {
      'id': r['id'],
      'title': r['title'],
      'categoryId': r['category_id'],
      'genres': json.loads(r['genres_json']),
      'status': r['status'],
      'poster': r['poster'],
      'backdrop': r['backdrop'],
      'rating': r['rating'],
      'ageRating': r['age_rating'],
      'duration': r['duration'],
      'language': r['language'],
      'releaseYear': r['release_year'],
      'releaseDate': r['release_date'],
      'director': r['director'],
      'synopsis': r['synopsis'],
      'formats': json.loads(r['formats_json']),
  }


def get_current_user(authorization: Optional[str] = Header(default=None)) -> dict:
  if not authorization or not authorization.lower().startswith('bearer '):
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Missing Bearer access token.',
    )
  token = authorization.split(' ', 1)[1].strip()
  payload = decode_access_token(token)
  if not payload:
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Invalid or expired session token.',
    )

  conn = get_connection()
  try:
    row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (payload['sub'],)
    ).fetchone()
    if not row:
      raise HTTPException(
          status_code=status.HTTP_401_UNAUTHORIZED,
          detail='User account not found.',
      )
    return _serialize_user(row)
  finally:
    conn.close()


def get_optional_current_user(
    authorization: Optional[str] = Header(default=None),
) -> Optional[dict]:
  if not authorization or not authorization.lower().startswith('bearer '):
    return None
  token = authorization.split(' ', 1)[1].strip()
  payload = decode_access_token(token)
  if not payload:
    return None
  conn = get_connection()
  try:
    row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (payload['sub'],)
    ).fetchone()
    return _serialize_user(row) if row else None
  finally:
    conn.close()


# ---------- Health Check ----------


@app.get('/api/health')
def health_check() -> dict:
  conn = get_connection()
  try:
    users_count = conn.execute('SELECT COUNT(*) FROM users').fetchone()[0]
    bookings_count = conn.execute('SELECT COUNT(*) FROM bookings').fetchone()[0]
    movies_count = conn.execute('SELECT COUNT(*) FROM movies').fetchone()[0]
    return {
        'status': 'ok',
        'database': 'sqlite-connected',
        'users': users_count,
        'bookings': bookings_count,
        'movies': movies_count,
        'geminiConfigured': bool(GEMINI_API_KEY),
    }
  finally:
    conn.close()


# ---------- Auth Routes ----------


@app.post('/api/auth/otp/request')
def request_otp(body: OtpRequestBody) -> dict:
  phone = body.phone.strip()
  code = f'{secrets.randbelow(900000) + 100000}'
  expires_at = int(time.time()) + 300

  conn = get_connection()
  try:
    conn.execute(
        """
        INSERT INTO otp_codes (phone, code_hash, expires_at)
        VALUES (?, ?, ?)
        ON CONFLICT(phone) DO UPDATE SET
          code_hash = excluded.code_hash,
          expires_at = excluded.expires_at
        """,
        (phone, hash_otp(phone, code), expires_at),
    )
    conn.commit()
    return {
        'sent': True,
        'phone': phone,
        'demoOtp': code,
        'expiresInSeconds': 300,
    }
  finally:
    conn.close()


@app.post('/api/auth/otp/verify')
def verify_otp(body: OtpVerifyBody) -> dict:
  phone = body.phone.strip()
  code = body.code.strip()
  now = int(time.time())

  conn = get_connection()
  try:
    otp_row = conn.execute(
        'SELECT code_hash, expires_at FROM otp_codes WHERE phone = ?', (phone,)
    ).fetchone()
    if not otp_row:
      raise HTTPException(
          status_code=400, detail='No OTP requested for this number.'
      )
    if otp_row['expires_at'] < now:
      raise HTTPException(
          status_code=400, detail='OTP expired. Please request a new code.'
      )
    if otp_row['code_hash'] != hash_otp(phone, code):
      raise HTTPException(status_code=400, detail='Invalid OTP passcode.')

    conn.execute('DELETE FROM otp_codes WHERE phone = ?', (phone,))
    user_key = f'phone:{phone}'
    user_row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (user_key,)
    ).fetchone()
    if not user_row:
      conn.execute(
          """
          INSERT INTO users (user_key, auth_provider, phone, display_name, preferred_format)
          VALUES (?, 'phone_otp', ?, 'Jeremy Soul', 'IMAX 2D')
          """,
          (user_key, phone),
      )
      user_row = conn.execute(
          'SELECT * FROM users WHERE user_key = ?', (user_key,)
      ).fetchone()
    conn.commit()

    token = create_access_token(user_key, 'phone_otp')
    return {'token': token, 'user': _serialize_user(user_row)}
  finally:
    conn.close()


@app.post('/api/auth/email/register')
def register_email(body: EmailRegisterBody) -> dict:
  email = body.email.strip().lower()
  if '@' not in email or '.' not in email.split('@')[-1]:
    raise HTTPException(status_code=400, detail='Enter a valid email address.')

  user_key = f'email:{email}'
  conn = get_connection()
  try:
    existing = conn.execute(
        'SELECT id FROM users WHERE user_key = ?', (user_key,)
    ).fetchone()
    if existing:
      raise HTTPException(
          status_code=409,
          detail='An account with this email already exists. Please sign in.',
      )

    conn.execute(
        """
        INSERT INTO users (user_key, auth_provider, email, password_hash, display_name, preferred_format)
        VALUES (?, 'email', ?, ?, ?, 'IMAX 2D')
        """,
        (
            user_key,
            email,
            hash_password(body.password),
            body.displayName.strip(),
        ),
    )
    conn.commit()
    user_row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (user_key,)
    ).fetchone()
    token = create_access_token(user_key, 'email')
    return {'token': token, 'user': _serialize_user(user_row)}
  finally:
    conn.close()


@app.post('/api/auth/email/login')
def login_email(body: EmailLoginBody) -> dict:
  email = body.email.strip().lower()
  user_key = f'email:{email}'

  conn = get_connection()
  try:
    user_row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (user_key,)
    ).fetchone()
    if (
        not user_row
        or not user_row['password_hash']
        or not verify_password(body.password, user_row['password_hash'])
    ):
      raise HTTPException(
          status_code=401, detail='Incorrect email or password.'
      )

    token = create_access_token(user_key, 'email')
    return {'token': token, 'user': _serialize_user(user_row)}
  finally:
    conn.close()


@app.post('/api/auth/google')
def google_login(body: GoogleAuthBody) -> dict:
  email = body.email.strip().lower()
  if '@' not in email:
    raise HTTPException(status_code=400, detail='Valid Google email required.')

  user_key = f'google:{email}'
  conn = get_connection()
  try:
    user_row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (user_key,)
    ).fetchone()
    if not user_row:
      conn.execute(
          """
          INSERT INTO users (user_key, auth_provider, email, display_name, preferred_format, avatar_url)
          VALUES (?, 'google', ?, ?, 'IMAX 2D', ?)
          """,
          (user_key, email, body.displayName.strip(), body.avatarUrl),
      )
      conn.commit()
      user_row = conn.execute(
          'SELECT * FROM users WHERE user_key = ?', (user_key,)
      ).fetchone()

    token = create_access_token(user_key, 'google')
    return {'token': token, 'user': _serialize_user(user_row)}
  finally:
    conn.close()


@app.get('/api/auth/me')
def get_me(current_user: dict = Depends(get_current_user)) -> dict:
  return {'user': current_user}


@app.patch('/api/auth/profile')
def update_profile(
    body: ProfileUpdateBody, current_user: dict = Depends(get_current_user)
) -> dict:
  conn = get_connection()
  try:
    conn.execute(
        """
        UPDATE users
        SET display_name = ?, preferred_format = ?
        WHERE user_key = ?
        """,
        (
            body.displayName.strip(),
            body.preferredFormat.strip(),
            current_user['userKey'],
        ),
    )
    conn.commit()
    row = conn.execute(
        'SELECT * FROM users WHERE user_key = ?', (current_user['userKey'],)
    ).fetchone()
    return {'user': _serialize_user(row)}
  finally:
    conn.close()


# ---------- Movie Catalog & Admin Routes ----------


@app.get('/api/movies')
def list_movies() -> dict:
  conn = get_connection()
  try:
    rows = conn.execute(
        'SELECT * FROM movies ORDER BY rowid ASC'
    ).fetchall()
    return {'movies': [_serialize_movie(r) for r in rows]}
  finally:
    conn.close()


@app.post('/api/admin/movies', status_code=201)
def admin_create_movie(body: AdminMovieCreateBody) -> dict:
  slug = re.sub(r'[^a-z0-9]+', '-', body.title.lower()).strip('-')
  movie_id = f'{slug}-{secrets.token_hex(2)}'

  conn = get_connection()
  try:
    conn.execute(
        """
        INSERT INTO movies (
          id, title, category_id, genres_json, status, poster, backdrop,
          rating, age_rating, duration, language, release_year, release_date,
          director, synopsis, formats_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            movie_id,
            body.title.strip(),
            body.categoryId,
            json.dumps(body.genres),
            body.status,
            body.poster,
            body.poster,
            body.rating,
            body.ageRating,
            body.duration,
            body.language,
            body.releaseYear,
            body.releaseDate,
            body.director,
            body.synopsis.strip(),
            json.dumps(body.formats),
        ),
    )
    conn.commit()
    row = conn.execute(
        'SELECT * FROM movies WHERE id = ?', (movie_id,)
    ).fetchone()
    return {'movie': _serialize_movie(row)}
  finally:
    conn.close()


@app.delete('/api/admin/movies/{movie_id}')
def admin_delete_movie(movie_id: str) -> dict:
  conn = get_connection()
  try:
    cur = conn.execute('DELETE FROM movies WHERE id = ?', (movie_id,))
    conn.commit()
    return {'deleted': cur.rowcount > 0}
  finally:
    conn.close()


@app.get('/api/admin/analytics')
def admin_analytics() -> dict:
  conn = get_connection()
  try:
    total_users = conn.execute('SELECT COUNT(*) FROM users').fetchone()[0]
    total_movies = conn.execute('SELECT COUNT(*) FROM movies').fetchone()[0]
    booking_rows = conn.execute(
        'SELECT * FROM bookings ORDER BY rowid DESC'
    ).fetchall()

    total_revenue = sum(float(r['total_amount']) for r in booking_rows)
    snack_revenue = sum(
        float(r['snacks_total'] or 0.0)
        if 'snacks_total' in r.keys()
        else 0.0
        for r in booking_rows
    )
    ticket_revenue = max(0.0, total_revenue - snack_revenue)
    total_reviews = conn.execute('SELECT COUNT(*) FROM reviews').fetchone()[0]
    total_seats_sold = sum(len(json.loads(r['seats_json'])) for r in booking_rows)
    admitted_passes = sum(
        1 for r in booking_rows if r['ticket_status'] == 'admitted'
    )

    revenue_by_movie: dict = {}
    row_heatmap: dict = {
        row: 0 for row in ['I', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A']
    }
    for r in booking_rows:
      title = r['movie_title']
      seats_list = json.loads(r['seats_json'])
      for s in seats_list:
        row_letter = s[:1].upper()
        if row_letter in row_heatmap:
          row_heatmap[row_letter] += 1

      entry = revenue_by_movie.setdefault(
          title, {'movieTitle': title, 'bookings': 0, 'seats': 0, 'revenue': 0.0}
      )
      entry['bookings'] += 1
      entry['seats'] += len(seats_list)
      entry['revenue'] += float(r['total_amount'])

    pricing_tips = []
    if len(booking_rows) == 0 or total_seats_sold < 5:
      pricing_tips.append(
          'Early-bird 15% matinee discount recommended on 13:30–15:30 Laser 2D'
          ' shows to lift weekday occupancy.'
      )
    else:
      top_movie = max(
          revenue_by_movie.values(), key=lambda x: x['revenue'], default=None
      )
      if top_movie:
        pricing_tips.append(
            f'High demand on {top_movie["movieTitle"]}: prime Luxe Recliner'
            ' rows (G–I) support +₹40 weekend surge.'
        )
      pricing_tips.append(
          'Classic rows (A–C) show lower fill rate — bundle 20% student combo'
          ' to maximize full-hall capacity.'
      )

    return {
        'totalUsers': total_users,
        'totalMovies': total_movies,
        'totalBookings': len(booking_rows),
        'totalSeatsSold': total_seats_sold,
        'admittedPasses': admitted_passes,
        'totalRevenue': round(total_revenue, 2),
        'ticketRevenue': round(ticket_revenue, 2),
        'snackRevenue': round(snack_revenue, 2),
        'totalReviews': total_reviews,
        'rowHeatmap': [
            {'row': k, 'count': v} for k, v in row_heatmap.items()
        ],
        'pricingTips': pricing_tips,
        'movieBreakdown': sorted(
            revenue_by_movie.values(),
            key=lambda x: x['revenue'],
            reverse=True,
        ),
        'recentBookings': [_serialize_booking(r) for r in booking_rows[:10]],
    }
  finally:
    conn.close()


# ---------- Seat Locking, Booking & Gate QR Verification Routes ----------


@app.get('/api/seats')
def get_booked_seats(
    movieId: str = Query(...),
    theatreId: str = Query(...),
    dateLabel: str = Query(...),
    showTime: str = Query(...),
) -> dict:
  conn = get_connection()
  try:
    snapshot = _fetch_seat_snapshot(
        conn, movieId, theatreId, dateLabel, showTime
    )
    conn.commit()
    return snapshot
  finally:
    conn.close()


@app.post('/api/seats/hold')
def hold_seats(body: SeatHoldBody) -> dict:
  """Hold selected seats for 5 minutes for this holderKey and broadcast via SSE."""
  expires_at = int(time.time()) + 300
  seats_clean = sorted(set(body.seats))
  conn = get_connection()
  try:
    conn.execute('BEGIN IMMEDIATE;')
    _cleanup_expired_holds(conn)
    # Remove previous holds by this holder for this screening before applying updated selection
    conn.execute(
        """
        DELETE FROM seat_holds
        WHERE movie_id = ? AND theatre_id = ? AND date_label = ? AND show_time = ? AND holder_key = ?
        """,
        (
            body.movieId,
            body.theatreId,
            body.dateLabel,
            body.showTime,
            body.holderKey,
        ),
    )
    for seat_id in seats_clean:
      is_booked = conn.execute(
          """
          SELECT 1 FROM booked_seats
          WHERE movie_id = ? AND theatre_id = ? AND date_label = ? AND show_time = ? AND seat_id = ?
          """,
          (
              body.movieId,
              body.theatreId,
              body.dateLabel,
              body.showTime,
              seat_id,
          ),
      ).fetchone()
      if is_booked:
        conn.rollback()
        raise HTTPException(
            status_code=409, detail=f'Seat {seat_id} is already booked.'
        )
      conn.execute(
          """
          INSERT INTO seat_holds (
            movie_id, theatre_id, date_label, show_time, seat_id, holder_key, holder_name, room_code, expires_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          """,
          (
              body.movieId,
              body.theatreId,
              body.dateLabel,
              body.showTime,
              seat_id,
              body.holderKey,
              (body.holderName or 'Viewer')[:32],
              body.roomCode.strip().upper() if body.roomCode else None,
              expires_at,
          ),
      )

    snapshot = _fetch_seat_snapshot(
        conn, body.movieId, body.theatreId, body.dateLabel, body.showTime
    )
    conn.commit()
    _broadcast_seat_update(
        body.movieId, body.theatreId, body.dateLabel, body.showTime, snapshot
    )
    return {**snapshot, 'expiresAt': expires_at}
  except sqlite3.IntegrityError:
    conn.rollback()
    raise HTTPException(
        status_code=409,
        detail='Seat is currently held by another viewer.',
    )
  finally:
    conn.close()


@app.get('/api/seats/stream')
async def stream_seats(
    movieId: str = Query(...),
    theatreId: str = Query(...),
    dateLabel: str = Query(...),
    showTime: str = Query(...),
):
  """Real-time SSE feed pushing seat lock & hold updates to connected viewers."""
  key = _screening_key(movieId, theatreId, dateLabel, showTime)
  queue: asyncio.Queue = asyncio.Queue(maxsize=20)
  _SEAT_SUBSCRIBERS.setdefault(key, set()).add(queue)

  async def event_generator():
    try:
      conn = get_connection()
      try:
        initial = _fetch_seat_snapshot(
            conn, movieId, theatreId, dateLabel, showTime
        )
        conn.commit()
      finally:
        conn.close()
      yield f'data: {json.dumps(initial)}\n\n'

      while True:
        try:
          msg = await asyncio.wait_for(queue.get(), timeout=20.0)
          yield f'data: {msg}\n\n'
        except asyncio.TimeoutError:
          yield ': keepalive\n\n'
    finally:
      subs = _SEAT_SUBSCRIBERS.get(key)
      if subs:
        subs.discard(queue)
        if not subs:
          _SEAT_SUBSCRIBERS.pop(key, None)

  return StreamingResponse(event_generator(), media_type='text/event-stream')


@app.get('/api/bookings')
def list_bookings(current_user: dict = Depends(get_current_user)) -> dict:
  conn = get_connection()
  try:
    rows = conn.execute(
        'SELECT * FROM bookings WHERE user_key = ? ORDER BY rowid DESC',
        (current_user['userKey'],),
    ).fetchall()
    return {'bookings': [_serialize_booking(r) for r in rows]}
  finally:
    conn.close()


@app.post('/api/bookings', status_code=201)
def create_booking(
    body: BookingCreateBody, current_user: dict = Depends(get_current_user)
) -> dict:
  booking_id = str(uuid.uuid4())
  booked_at = time.strftime('%H:%M')
  seats_clean = sorted(set(body.seats))

  conn = get_connection()
  try:
    conn.execute('BEGIN IMMEDIATE;')
    _cleanup_expired_holds(conn)
    for seat_id in seats_clean:
      active_hold = conn.execute(
          """
          SELECT holder_key FROM seat_holds
          WHERE movie_id = ? AND theatre_id = ? AND date_label = ? AND show_time = ? AND seat_id = ?
          """,
          (body.movieId, body.theatreId, body.dateLabel, body.time, seat_id),
      ).fetchone()
      if active_hold and active_hold['holder_key'] != (body.holderKey or ''):
        conn.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                f'Seat {seat_id} is currently held in another active'
                ' session. Please pick an available seat.'
            ),
        )

    snacks_payload = [s.model_dump() for s in body.snacks] if body.snacks else []
    conn.execute(
        """
        INSERT INTO bookings (
          id, user_key, movie_id, movie_title, poster,
          theatre_id, theatre_name, location, date_label, show_time,
          format, seats_json, total_amount, ticket_code, ticket_status, booked_at,
          snacks_json, snacks_total, promo_code, discount_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?)
        """,
        (
            booking_id,
            current_user['userKey'],
            body.movieId,
            body.movieTitle,
            body.poster,
            body.theatreId,
            body.theatreName,
            body.location,
            body.dateLabel,
            body.time,
            body.format,
            json.dumps(seats_clean),
            body.totalAmount,
            body.ticketCode,
            booked_at,
            json.dumps(snacks_payload),
            body.snacksTotal,
            body.promoCode.strip().upper() if body.promoCode else None,
            body.discountAmount,
        ),
    )

    for seat_id in seats_clean:
      conn.execute(
          """
          INSERT INTO booked_seats (
            booking_id, movie_id, theatre_id, date_label, show_time, seat_id
          ) VALUES (?, ?, ?, ?, ?, ?)
          """,
          (
              booking_id,
              body.movieId,
              body.theatreId,
              body.dateLabel,
              body.time,
              seat_id,
          ),
      )
      conn.execute(
          """
          DELETE FROM seat_holds
          WHERE movie_id = ? AND theatre_id = ? AND date_label = ? AND show_time = ? AND seat_id = ?
          """,
          (body.movieId, body.theatreId, body.dateLabel, body.time, seat_id),
      )

    snapshot = _fetch_seat_snapshot(
        conn, body.movieId, body.theatreId, body.dateLabel, body.time
    )
    conn.commit()
    _broadcast_seat_update(
        body.movieId, body.theatreId, body.dateLabel, body.time, snapshot
    )
    row = conn.execute(
        'SELECT * FROM bookings WHERE id = ?', (booking_id,)
    ).fetchone()
    return {'booking': _serialize_booking(row)}
  except sqlite3.IntegrityError:
    conn.rollback()
    raise HTTPException(
        status_code=409,
        detail=(
            'One or more selected seats were just booked by another viewer.'
            ' Please pick available seats.'
        ),
    )
  finally:
    conn.close()


@app.delete('/api/bookings/{booking_id}')
def cancel_booking(
    booking_id: str, current_user: dict = Depends(get_current_user)
) -> dict:
  conn = get_connection()
  try:
    row = conn.execute(
        'SELECT movie_id, theatre_id, date_label, show_time FROM bookings WHERE id = ? AND user_key = ?',
        (booking_id, current_user['userKey']),
    ).fetchone()
    cur = conn.execute(
        'DELETE FROM bookings WHERE id = ? AND user_key = ?',
        (booking_id, current_user['userKey']),
    )
    snapshot = None
    if row:
      snapshot = _fetch_seat_snapshot(
          conn,
          row['movie_id'],
          row['theatre_id'],
          row['date_label'],
          row['show_time'],
      )
    conn.commit()
    if row and snapshot:
      _broadcast_seat_update(
          row['movie_id'],
          row['theatre_id'],
          row['date_label'],
          row['show_time'],
          snapshot,
      )
    return {'deleted': cur.rowcount > 0}
  finally:
    conn.close()


@app.post('/api/bookings/verify')
def verify_gate_ticket(body: TicketVerifyBody) -> dict:
  """Verify a Pass ID or scanned QR payload at the cinema gate and mark admitted."""
  raw = body.codeOrPayload.strip()
  match = re.search(r'CG-[A-Z0-9]{4,10}', raw.upper())
  ticket_code = match.group(0) if match else raw.upper()

  conn = get_connection()
  try:
    row = conn.execute(
        'SELECT * FROM bookings WHERE UPPER(ticket_code) = ?', (ticket_code,)
    ).fetchone()
    if not row:
      return {
          'valid': False,
          'status': 'invalid',
          'message': f'Ticket pass "{ticket_code}" was not found or was cancelled.',
          'booking': None,
      }

    if row['ticket_status'] == 'admitted':
      return {
          'valid': False,
          'status': 'already-used',
          'message': f'Pass {ticket_code} was already scanned at {row["admitted_at"]}.',
          'booking': _serialize_booking(row),
      }

    if body.markAdmitted:
      admitted_time = time.strftime('%Y-%m-%d %H:%M:%S')
      conn.execute(
          "UPDATE bookings SET ticket_status = 'admitted', admitted_at = ? WHERE id = ?",
          (admitted_time, row['id']),
      )
      conn.commit()
      row = conn.execute(
          'SELECT * FROM bookings WHERE id = ?', (row['id'],)
      ).fetchone()

    return {
        'valid': True,
        'status': 'admitted' if body.markAdmitted else 'confirmed',
        'message': f'Pass {ticket_code} verified. Entry granted for seats {", ".join(json.loads(row["seats_json"]))}.',
        'booking': _serialize_booking(row),
    }
  finally:
    conn.close()


# ---------- Watchlist Routes ----------


@app.get('/api/watchlist')
def get_watchlist(current_user: dict = Depends(get_current_user)) -> dict:
  conn = get_connection()
  try:
    rows = conn.execute(
        'SELECT movie_id FROM watchlist WHERE user_key = ? ORDER BY id DESC',
        (current_user['userKey'],),
    ).fetchall()
    return {'movieIds': [r['movie_id'] for r in rows]}
  finally:
    conn.close()


@app.post('/api/watchlist')
def add_watchlist(
    body: WatchlistToggleBody, current_user: dict = Depends(get_current_user)
) -> dict:
  conn = get_connection()
  try:
    conn.execute(
        'INSERT OR IGNORE INTO watchlist (user_key, movie_id) VALUES (?, ?)',
        (current_user['userKey'], body.movieId),
    )
    conn.commit()
    return {'added': True}
  finally:
    conn.close()


@app.delete('/api/watchlist/{movie_id}')
def remove_watchlist(
    movie_id: str, current_user: dict = Depends(get_current_user)
) -> dict:
  conn = get_connection()
  try:
    conn.execute(
        'DELETE FROM watchlist WHERE user_key = ? AND movie_id = ?',
        (current_user['userKey'], movie_id),
    )
    conn.commit()
    return {'removed': True}
  finally:
    conn.close()


# ---------- Server-Side Multi-Turn Gemini AI Proxy ----------


@app.post('/api/ai/concierge')
async def ai_concierge_proxy(body: AiConciergeBody) -> dict:
  if not GEMINI_API_KEY:
    raise HTTPException(
        status_code=503, detail='Gemini API key is not configured on backend.'
    )

  contents = []
  if body.history:
    for turn in body.history[-6:]:
      role = 'model' if turn.role == 'model' else 'user'
      contents.append({'role': role, 'parts': [{'text': turn.text}]})
  contents.append({'role': 'user', 'parts': [{'text': body.query}]})

  async with httpx.AsyncClient(timeout=15.0) as client:
    for model in GEMINI_MODELS:
      try:
        resp = await client.post(
            f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
            params={'key': GEMINI_API_KEY},
            json={
                'systemInstruction': {'parts': [{'text': body.systemPrompt}]},
                'contents': contents,
                'generationConfig': {
                    'temperature': 0.3,
                    'maxOutputTokens': 2048,
                    'responseMimeType': 'application/json',
                },
            },
        )
        if resp.status_code != 200:
          continue
        payload = resp.json()
        text = (
            payload.get('candidates', [{}])[0]
            .get('content', {})
            .get('parts', [{}])[0]
            .get('text')
        )
        if text:
          return {'rawText': text, 'model': model}
      except Exception:
        continue

  raise HTTPException(
      status_code=502, detail='All Gemini models temporarily unavailable.'
  )


# ---------- Group Book-Together Rooms, Promos, Verified Reviews & AI Match ----------


@app.post('/api/rooms')
def create_group_room(body: RoomCreateBody) -> dict:
  code = f'CG{secrets.randbelow(90) + 10}{secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ")}'
  now = int(time.time())
  conn = get_connection()
  try:
    conn.execute(
        """
        INSERT INTO group_rooms (
          code, movie_id, theatre_id, date_label, show_time, host_name, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            code,
            body.movieId,
            body.theatreId,
            body.dateLabel,
            body.showTime,
            body.hostName.strip()[:32] or 'Host',
            now,
        ),
    )
    conn.commit()
    return {
        'code': code,
        'movieId': body.movieId,
        'theatreId': body.theatreId,
        'dateLabel': body.dateLabel,
        'showTime': body.showTime,
        'hostName': body.hostName.strip()[:32] or 'Host',
    }
  finally:
    conn.close()


@app.get('/api/rooms/{code}')
def get_group_room(code: str) -> dict:
  clean = code.strip().upper().lstrip('#')
  conn = get_connection()
  try:
    row = conn.execute(
        'SELECT * FROM group_rooms WHERE code = ?', (clean,)
    ).fetchone()
    if not row:
      raise HTTPException(status_code=404, detail='Book-Together room not found.')
    return {
        'code': row['code'],
        'movieId': row['movie_id'],
        'theatreId': row['theatre_id'],
        'dateLabel': row['date_label'],
        'showTime': row['show_time'],
        'hostName': row['host_name'],
    }
  finally:
    conn.close()


@app.post('/api/promos/validate')
def validate_promo_code(body: PromoValidateBody) -> dict:
  code = body.code.strip().upper()
  subtotal = float(body.subtotal)
  fmt = body.bookingFormat.upper()

  if code == 'CINE20':
    discount = round(min(150.0, subtotal * 0.2))
    return {
        'valid': True,
        'code': code,
        'discountAmount': discount,
        'message': f'CINE20 applied: 20% instant savings (-₹{int(discount)})',
    }
  if code == 'STUDENT100':
    if subtotal < 350:
      return {
          'valid': False,
          'code': code,
          'discountAmount': 0.0,
          'message': 'STUDENT100 requires a minimum order of ₹350.',
      }
    return {
        'valid': True,
        'code': code,
        'discountAmount': 100.0,
        'message': 'STUDENT100 applied: Flat ₹100 campus concession (-₹100)',
    }
  if code == 'IMAX15':
    if 'IMAX' not in fmt and 'ATMOS' not in fmt:
      return {
          'valid': False,
          'code': code,
          'discountAmount': 0.0,
          'message': 'IMAX15 is valid on IMAX 2D and Dolby Atmos shows.',
      }
    discount = round(min(180.0, subtotal * 0.15))
    return {
        'valid': True,
        'code': code,
        'discountAmount': discount,
        'message': f'IMAX15 applied: 15% premium screen perk (-₹{int(discount)})',
    }

  return {
      'valid': False,
      'code': code,
      'discountAmount': 0.0,
      'message': 'Unknown promo code. Try CINE20, STUDENT100, or IMAX15.',
  }


@app.get('/api/movies/{movie_id}/reviews')
def list_movie_reviews(movie_id: str) -> dict:
  conn = get_connection()
  try:
    movie_row = conn.execute(
        'SELECT genres_json, formats_json, title FROM movies WHERE id = ?',
        (movie_id,),
    ).fetchone()
    rows = conn.execute(
        """
        SELECT * FROM reviews
        WHERE movie_id = ?
        ORDER BY created_at DESC
        """,
        (movie_id,),
    ).fetchall()
    reviews = [
        {
            'id': r['id'],
            'movieId': r['movie_id'],
            'authorName': r['author_name'],
            'rating': r['rating'],
            'comment': r['comment'],
            'createdAt': r['created_at'],
            'verifiedBuyer': True,
        }
        for r in rows
    ]
    avg = (
        round(sum(r['rating'] for r in reviews) / len(reviews), 1)
        if reviews
        else None
    )
    genres = json.loads(movie_row['genres_json']) if movie_row else ['Cinema']
    formats = (
        json.loads(movie_row['formats_json']) if movie_row else ['IMAX 2D']
    )
    pulse = [
        f'Standout {" & ".join(genres[:2])} pacing praised by early viewers.',
        f'Recommended audio-visual format: {formats[0] if formats else "IMAX 2D"}.',
        (
            f'Verified buyer score {avg}/5 across {len(reviews)} checked-in'
            ' patrons.'
            if avg is not None
            else 'Spoiler-free crowd consensus: crisp acoustic staging and finale.'
        ),
    ]
    return {
        'reviews': reviews,
        'averageRating': avg,
        'reviewCount': len(reviews),
        'aiPulse': pulse,
    }
  finally:
    conn.close()


@app.post('/api/movies/{movie_id}/reviews', status_code=201)
def create_verified_review(
    movie_id: str,
    body: ReviewCreateBody,
    current_user: dict = Depends(get_current_user),
) -> dict:
  conn = get_connection()
  try:
    has_booking = conn.execute(
        """
        SELECT 1 FROM bookings
        WHERE user_key = ? AND movie_id = ?
        LIMIT 1
        """,
        (current_user['userKey'], movie_id),
    ).fetchone()
    if not has_booking:
      raise HTTPException(
          status_code=403,
          detail=(
              'Verified Buyers Only — book a ticket for this film first to'
              ' unlock review submission.'
          ),
      )

    review_id = str(uuid.uuid4())
    now = int(time.time())
    conn.execute(
        """
        INSERT INTO reviews (
          id, movie_id, user_key, author_name, rating, comment, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(movie_id, user_key) DO UPDATE SET
          rating = excluded.rating,
          comment = excluded.comment,
          created_at = excluded.created_at
        """,
        (
            review_id,
            movie_id,
            current_user['userKey'],
            current_user['displayName'],
            body.rating,
            body.comment.strip(),
            now,
        ),
    )
    conn.commit()
    return {
        'review': {
            'id': review_id,
            'movieId': movie_id,
            'authorName': current_user['displayName'],
            'rating': body.rating,
            'comment': body.comment.strip(),
            'createdAt': now,
            'verifiedBuyer': True,
        }
    }
  finally:
    conn.close()


@app.get('/api/recommendations')
def get_personalized_recommendations(
    current_user: Optional[dict] = Depends(get_optional_current_user),
) -> dict:
  conn = get_connection()
  try:
    movies = conn.execute('SELECT * FROM movies').fetchall()
    preferred_genres: set = set()
    booked_movie_ids: set = set()
    preferred_format = 'IMAX 2D'

    if current_user:
      preferred_format = current_user.get('preferredFormat') or 'IMAX 2D'
      b_rows = conn.execute(
          'SELECT movie_id FROM bookings WHERE user_key = ?',
          (current_user['userKey'],),
      ).fetchall()
      w_rows = conn.execute(
          'SELECT movie_id FROM watchlist WHERE user_key = ?',
          (current_user['userKey'],),
      ).fetchall()
      history_ids = {r['movie_id'] for r in b_rows} | {
          r['movie_id'] for r in w_rows
      }
      booked_movie_ids = {r['movie_id'] for r in b_rows}
      for m in movies:
        if m['id'] in history_ids:
          for g in json.loads(m['genres_json']):
            preferred_genres.add(g.lower())

    matches = {}
    for m in movies:
      genres = json.loads(m['genres_json'])
      formats = json.loads(m['formats_json'])
      score = 76 + int(round(float(m['rating']) * 1.4))
      reasons = []

      overlap = [g for g in genres if g.lower() in preferred_genres]
      if overlap:
        score += 7
        reasons.append(f'Matches your {overlap[0]} taste')
      elif m['id'] in booked_movie_ids:
        score += 6
        reasons.append('Re-watch favorite')

      if preferred_format in formats:
        score += 4
        reasons.append(f'Available in {preferred_format}')

      if not reasons:
        reasons.append(
            f'Top {genres[0] if genres else "Cinema"} pick · {float(m["rating"]):.1f}★'
        )

      matches[m['id']] = {
          'score': min(98, max(82, score)),
          'reason': ' · '.join(reasons),
      }
    return {'matches': matches}
  finally:
    conn.close()
