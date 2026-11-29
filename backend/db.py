import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / 'cinego.db'

SEED_MOVIES = [
    {
        'id': 'ashfall-protocol',
        'title': 'Ashfall Protocol',
        'category_id': 'action',
        'genres': ['Action', 'Adventure'],
        'status': 'now-showing',
        'poster': '/posters/action.jpg',
        'backdrop': '/posters/action.jpg',
        'rating': 8.6,
        'age_rating': 'PG-13',
        'duration': '2h 18m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Elena Rostova',
        'synopsis': 'When a rogue tectonic weapon destabilizes the Himalayan ridge, a disavowed mountaineer must cross contested alpine warzones to disarm the core before midnight.',
        'formats': ['IMAX 2D', 'Dolby Atmos', '4DX'],
    },
    {
        'id': 'neon-ronin-eclipse',
        'title': 'Neon Ronin: Eclipse',
        'category_id': 'animation',
        'genres': ['Animation', 'Action'],
        'status': 'now-showing',
        'poster': '/posters/animation.jpg',
        'backdrop': '/posters/animation.jpg',
        'rating': 9.1,
        'age_rating': 'PG-13',
        'duration': '1h 56m',
        'language': 'Japanese',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Kenji Morimoto',
        'synopsis': 'In a flooded Neo-Kyoto ruled by algorithmic shoguns, a wandering blade-smith uncovers a living ink spirit capable of rewriting memory itself.',
        'formats': ['Dolby Atmos', 'Laser 2D', 'IMAX 2D'],
    },
    {
        'id': 'golden-silence',
        'title': 'Golden Silence',
        'category_id': 'thriller',
        'genres': ['Thriller', 'Mystery'],
        'status': 'now-showing',
        'poster': '/posters/thriller.jpg',
        'backdrop': '/posters/thriller.jpg',
        'rating': 8.8,
        'age_rating': 'R',
        'duration': '2h 09m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'David Kessler',
        'synopsis': 'A forensic acoustics expert hired to authenticate a missing billionaire’s final voice tape discovers an encrypted confession hidden in the room tone.',
        'formats': ['Dolby Atmos', 'Laser 2D'],
    },
    {
        'id': 'orbit-zero',
        'title': 'Orbit Zero',
        'category_id': 'scifi',
        'genres': ['Sci-Fi', 'Adventure'],
        'status': 'now-showing',
        'poster': '/posters/scifi.jpg',
        'backdrop': '/posters/scifi.jpg',
        'rating': 8.9,
        'age_rating': 'PG-13',
        'duration': '2h 34m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Soren Lindqvist',
        'synopsis': 'Stranded on an unmapped Saturnian moon with dwindling oxygen and a fractured AI co-pilot, one astronaut decodes a beacon older than Earth.',
        'formats': ['IMAX 2D', 'Dolby Atmos', 'Laser 2D'],
    },
    {
        'id': 'the-gilded-crown',
        'title': 'The Gilded Crown',
        'category_id': 'drama',
        'genres': ['Drama', 'Biography'],
        'status': 'now-showing',
        'poster': '/posters/drama.jpg',
        'backdrop': '/posters/drama.jpg',
        'rating': 9.0,
        'age_rating': 'R',
        'duration': '2h 26m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Claire Beaumont',
        'synopsis': 'Amidst post-war Birmingham’s industrial shadows, an ambitious steel magnate wages a silent psychological war for control of a collapsing financial dynasty.',
        'formats': ['Laser 2D', 'Dolby Atmos'],
    },
    {
        'id': 'velvet-heist',
        'title': 'Velvet Heist',
        'category_id': 'crime',
        'genres': ['Crime', 'Thriller'],
        'status': 'now-showing',
        'poster': '/posters/crime.jpg',
        'backdrop': '/posters/crime.jpg',
        'rating': 8.5,
        'age_rating': 'R',
        'duration': '2h 04m',
        'language': 'Spanish',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Mateo Valdés',
        'synopsis': 'Six strangers dressed in crimson execute a synchronized vault breach at the Madrid Royal Mint—only to realize one crew member works for Interpol.',
        'formats': ['Dolby Atmos', 'Laser 2D', '4DX'],
    },
    {
        'id': 'the-hollow-veil',
        'title': 'The Hollow Veil',
        'category_id': 'horror',
        'genres': ['Horror', 'Mystery'],
        'status': 'now-showing',
        'poster': '/posters/horror.jpg',
        'backdrop': '/posters/horror.jpg',
        'rating': 8.2,
        'age_rating': 'R',
        'duration': '1h 52m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Arianna Vane',
        'synopsis': 'When a restoration team unseals a 17th-century abbey crypt, each night’s archival film reel captures a figure standing closer to the lens.',
        'formats': ['Dolby Atmos', 'Laser 2D'],
    },
    {
        'id': 'iron-legion',
        'title': 'Iron Legion',
        'category_id': 'history',
        'genres': ['History', 'Action'],
        'status': 'now-showing',
        'poster': '/posters/history.jpg',
        'backdrop': '/posters/history.jpg',
        'rating': 8.7,
        'age_rating': 'R',
        'duration': '2h 41m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Ridley Vance',
        'synopsis': 'Cut off beyond the northern frontier in the winter of 117 AD, a battered Roman legion makes an impossible pact to survive an empire’s betrayal.',
        'formats': ['IMAX 2D', 'Dolby Atmos', 'Laser 2D'],
    },
]


def get_connection(db_path: Path = DB_PATH) -> sqlite3.Connection:
  conn = sqlite3.connect(db_path, check_same_thread=False)
  conn.row_factory = sqlite3.Row
  conn.execute('PRAGMA foreign_keys = ON;')
  conn.execute('PRAGMA journal_mode = WAL;')
  return conn


def init_db(db_path: Path = DB_PATH) -> None:
  """Initialize SQLite relational tables, seat-locking constraints, and seed movies."""
  conn = get_connection(db_path)
  try:
    conn.executescript("""
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_key TEXT UNIQUE NOT NULL,
        auth_provider TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        password_hash TEXT,
        display_name TEXT NOT NULL DEFAULT 'Jeremy Soul',
        preferred_format TEXT NOT NULL DEFAULT 'IMAX 2D',
        avatar_url TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS otp_codes (
        phone TEXT PRIMARY KEY,
        code_hash TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS movies (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category_id TEXT NOT NULL,
        genres_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'now-showing',
        poster TEXT NOT NULL,
        backdrop TEXT NOT NULL,
        rating REAL NOT NULL DEFAULT 8.5,
        age_rating TEXT NOT NULL DEFAULT 'PG-13',
        duration TEXT NOT NULL DEFAULT '2h 15m',
        language TEXT NOT NULL DEFAULT 'English',
        release_year INTEGER NOT NULL DEFAULT 2026,
        release_date TEXT NOT NULL DEFAULT 'Now in Theatres',
        director TEXT NOT NULL DEFAULT 'CINE GO Studios',
        synopsis TEXT NOT NULL,
        formats_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        user_key TEXT NOT NULL,
        movie_id TEXT NOT NULL,
        movie_title TEXT NOT NULL,
        poster TEXT NOT NULL,
        theatre_id TEXT NOT NULL,
        theatre_name TEXT NOT NULL,
        location TEXT NOT NULL,
        date_label TEXT NOT NULL,
        show_time TEXT NOT NULL,
        format TEXT NOT NULL,
        seats_json TEXT NOT NULL,
        total_amount REAL NOT NULL,
        ticket_code TEXT UNIQUE NOT NULL,
        ticket_status TEXT NOT NULL DEFAULT 'confirmed',
        admitted_at TEXT,
        booked_at TEXT NOT NULL,
        FOREIGN KEY (user_key) REFERENCES users(user_key) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS booked_seats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id TEXT NOT NULL,
        movie_id TEXT NOT NULL,
        theatre_id TEXT NOT NULL,
        date_label TEXT NOT NULL,
        show_time TEXT NOT NULL,
        seat_id TEXT NOT NULL,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        UNIQUE (movie_id, theatre_id, date_label, show_time, seat_id)
      );

      CREATE TABLE IF NOT EXISTS seat_holds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        movie_id TEXT NOT NULL,
        theatre_id TEXT NOT NULL,
        date_label TEXT NOT NULL,
        show_time TEXT NOT NULL,
        seat_id TEXT NOT NULL,
        holder_key TEXT NOT NULL,
        holder_name TEXT NOT NULL DEFAULT 'Viewer',
        room_code TEXT,
        expires_at INTEGER NOT NULL,
        UNIQUE (movie_id, theatre_id, date_label, show_time, seat_id)
      );

      CREATE TABLE IF NOT EXISTS group_rooms (
        code TEXT PRIMARY KEY,
        movie_id TEXT NOT NULL,
        theatre_id TEXT NOT NULL,
        date_label TEXT NOT NULL,
        show_time TEXT NOT NULL,
        host_name TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        movie_id TEXT NOT NULL,
        user_key TEXT NOT NULL,
        author_name TEXT NOT NULL,
        rating INTEGER NOT NULL,
        comment TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (user_key) REFERENCES users(user_key) ON DELETE CASCADE,
        UNIQUE (movie_id, user_key)
      );

      CREATE TABLE IF NOT EXISTS watchlist (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_key TEXT NOT NULL,
        movie_id TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_key) REFERENCES users(user_key) ON DELETE CASCADE,
        UNIQUE (user_key, movie_id)
      );
    """)

    # Safe schema migrations if an older cinego.db exists without newer columns
    cols = {
        r['name'] for r in conn.execute('PRAGMA table_info(bookings);').fetchall()
    }
    if 'ticket_status' not in cols:
      conn.execute(
          "ALTER TABLE bookings ADD COLUMN ticket_status TEXT NOT NULL DEFAULT 'confirmed';"
      )
    if 'admitted_at' not in cols:
      conn.execute('ALTER TABLE bookings ADD COLUMN admitted_at TEXT;')
    if 'snacks_json' not in cols:
      conn.execute(
          "ALTER TABLE bookings ADD COLUMN snacks_json TEXT NOT NULL DEFAULT '[]';"
      )
    if 'snacks_total' not in cols:
      conn.execute(
          'ALTER TABLE bookings ADD COLUMN snacks_total REAL NOT NULL DEFAULT 0;'
      )
    if 'promo_code' not in cols:
      conn.execute('ALTER TABLE bookings ADD COLUMN promo_code TEXT;')
    if 'discount_amount' not in cols:
      conn.execute(
          'ALTER TABLE bookings ADD COLUMN discount_amount REAL NOT NULL DEFAULT 0;'
      )

    hold_cols = {
        r['name']
        for r in conn.execute('PRAGMA table_info(seat_holds);').fetchall()
    }
    if 'holder_name' not in hold_cols:
      conn.execute(
          "ALTER TABLE seat_holds ADD COLUMN holder_name TEXT NOT NULL DEFAULT 'Viewer';"
      )
    if 'room_code' not in hold_cols:
      conn.execute('ALTER TABLE seat_holds ADD COLUMN room_code TEXT;')

    # Seed movies table once if empty
    movie_count = conn.execute('SELECT COUNT(*) FROM movies').fetchone()[0]
    if movie_count == 0:
      for m in SEED_MOVIES:
        conn.execute(
            """
            INSERT INTO movies (
              id, title, category_id, genres_json, status, poster, backdrop,
              rating, age_rating, duration, language, release_year, release_date,
              director, synopsis, formats_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                m['id'],
                m['title'],
                m['category_id'],
                json.dumps(m['genres']),
                m['status'],
                m['poster'],
                m['backdrop'],
                m['rating'],
                m['age_rating'],
                m['duration'],
                m['language'],
                m['release_year'],
                m['release_date'],
                m['director'],
                m['synopsis'],
                json.dumps(m['formats']),
            ),
        )

    conn.commit()
  finally:
    conn.close()
