import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / 'cinego.db'

SEED_MOVIES = [
    {
        'id': 'ashfall-protocol',
        'title': 'The Hunger Games: Sunrise on the Reaping',
        'category_id': 'action',
        'genres': ['Science Fiction', 'Action', 'Adventure'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/5ffVOGY3x3Sn3jovzvycJeizpks.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/5ffVOGY3x3Sn3jovzvycJeizpks.jpg',
        'rating': 7.6,
        'age_rating': 'PG-13',
        'duration': '2h 18m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Francis Lawrence',
        'synopsis': 'Return to the world of Panem 24 years before Katniss Everdeen volunteers in her sister’s place, commencing on the morning of the reaping of the 50th Hunger Games, also known as the Second Quarter Quell.',
        'formats': ['IMAX 2D', 'Dolby Atmos', '4DX'],
    },
    {
        'id': 'neon-ronin-eclipse',
        'title': 'Steps',
        'category_id': 'animation',
        'genres': ['Animation', 'Family', 'Comedy', 'Adventure', 'Fantasy'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/jtfCcWZ3ZyKdgi0u7JVOxEOSSJP.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/jtfCcWZ3ZyKdgi0u7JVOxEOSSJP.jpg',
        'rating': 7.164,
        'age_rating': 'PG-13',
        'duration': '1h 56m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Alyce Tzue & John Ripa',
        'synopsis': 'After being blamed for disrupting the Royal Ball with a stolen magic wand, a misunderstood stepsister accidentally turns her sister into a frog and must team up with Cinderella and an unlikely ally to save the kingdom and rewrite their fairytale ending.',
        'formats': ['Dolby Atmos', 'Laser 2D', 'IMAX 2D'],
    },
    {
        'id': 'golden-silence',
        'title': 'Heart of the Beast',
        'category_id': 'thriller',
        'genres': ['Adventure', 'Thriller'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/6sYemVUn79UPKz1ZsSG6kPU4RVy.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/6sYemVUn79UPKz1ZsSG6kPU4RVy.jpg',
        'rating': 7.935,
        'age_rating': 'R',
        'duration': '2h 09m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'David Ayer',
        'synopsis': 'After a harrowing plane crash, Special Forces officer James Belmont and his combat dog, Odin, find themselves stranded deep in the Alaskan wilderness. Together, they are forced into a brutal fight for survival against the elements.',
        'formats': ['Dolby Atmos', 'Laser 2D'],
    },
    {
        'id': 'orbit-zero',
        'title': 'The Dog Stars',
        'category_id': 'scifi',
        'genres': ['Action', 'Thriller', 'Science Fiction'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/5O616X9vmRzQdB68PHzBewPittd.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/5O616X9vmRzQdB68PHzBewPittd.jpg',
        'rating': 7.2,
        'age_rating': 'PG-13',
        'duration': '2h 34m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Ridley Scott',
        'synopsis': 'After the world’s population has been ravaged by a pandemic, a man lives a lonesome existence in a Colorado airplane hangar with a dog and a dour gunman he has befriended. When a mysterious transmission comes through on the radio while he’s flying his old Cessna, it sparks a hunt for the provenance of the sound.',
        'formats': ['IMAX 2D', 'Dolby Atmos', 'Laser 2D'],
    },
    {
        'id': 'the-gilded-crown',
        'title': 'The Mosquito Bowl',
        'category_id': 'drama',
        'genres': ['War', 'Drama'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/wf5oOf7Em9bBoXniXiXvnGtZ6qs.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/wf5oOf7Em9bBoXniXiXvnGtZ6qs.jpg',
        'rating': 7.492,
        'age_rating': 'R',
        'duration': '2h 26m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Peter Berg',
        'synopsis': 'In the aftermath of Pearl Harbor, four college football stars enlist in the US Marines, discovering the strength of brotherhood and the cost of war.',
        'formats': ['Laser 2D', 'Dolby Atmos'],
    },
    {
        'id': 'velvet-heist',
        'title': "The Shadow's Edge",
        'category_id': 'crime',
        'genres': ['Action', 'Crime', 'Drama', 'Thriller'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/cHKo3m8N1fwvEy2ZEr0xGmmMODV.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/cHKo3m8N1fwvEy2ZEr0xGmmMODV.jpg',
        'rating': 8.362,
        'age_rating': 'R',
        'duration': '2h 04m',
        'language': 'Chinese',
        'release_year': 2025,
        'release_date': 'Now in Theatres',
        'director': 'Larry Yang Zi',
        'synopsis': 'Macau Police brings a tracking expert police officer out of retirement to help catch a dangerous group of professional thieves.',
        'formats': ['Dolby Atmos', 'Laser 2D', '4DX'],
    },
    {
        'id': 'the-hollow-veil',
        'title': 'Other Mommy',
        'category_id': 'horror',
        'genres': ['Horror'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/fGRNCssTRrhYZxNzykGGCoMsAVq.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/fGRNCssTRrhYZxNzykGGCoMsAVq.jpg',
        'rating': 6.572,
        'age_rating': 'R',
        'duration': '1h 52m',
        'language': 'English',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Rob Savage',
        'synopsis': 'Young Bela forms a relationship with a sinister entity in her home that looks uncannily like her own mother, drawing her into a terrifying and increasingly dark world.',
        'formats': ['Dolby Atmos', 'Laser 2D'],
    },
    {
        'id': 'iron-legion',
        'title': 'Ramayana: Rise of a Legend',
        'category_id': 'history',
        'genres': ['Fantasy', 'Action', 'Adventure'],
        'status': 'now-showing',
        'poster': 'https://image.tmdb.org/t/p/w342/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg',
        'backdrop': 'https://image.tmdb.org/t/p/w342/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg',
        'rating': 7.449,
        'age_rating': 'R',
        'duration': '2h 41m',
        'language': 'Hindi',
        'release_year': 2026,
        'release_date': 'Now in Theatres',
        'director': 'Nitesh Tiwari',
        'synopsis': 'An ancient epic follows a young prince and princess whose marriage and subsequent exile mark the beginning of a legendary journey. Their story of love, duty and destiny sets the stage for greater challenges ahead.',
        'formats': ['IMAX 2D', 'Dolby Atmos', 'Laser 2D'],
    },
]

LEGACY_SEED_MOVIE_TITLES = {
    'ashfall-protocol': 'Ashfall Protocol',
    'neon-ronin-eclipse': 'Neon Ronin: Eclipse',
    'golden-silence': 'Golden Silence',
    'orbit-zero': 'Orbit Zero',
    'the-gilded-crown': 'The Gilded Crown',
    'velvet-heist': 'Velvet Heist',
    'the-hollow-veil': 'The Hollow Veil',
    'iron-legion': 'Iron Legion',
}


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

    # Refresh only unchanged demo seed rows; custom movies and booking snapshots stay intact.
    for m in SEED_MOVIES:
      legacy_title = LEGACY_SEED_MOVIE_TITLES[m['id']]
      conn.execute(
          """
          UPDATE movies
          SET title = ?, category_id = ?, genres_json = ?, status = ?,
              poster = ?, backdrop = ?, rating = ?, language = ?,
              release_year = ?, director = ?, synopsis = ?, formats_json = ?
          WHERE id = ? AND title = ?
          """,
          (
              m['title'],
              m['category_id'],
              json.dumps(m['genres']),
              m['status'],
              m['poster'],
              m['backdrop'],
              m['rating'],
              m['language'],
              m['release_year'],
              m['director'],
              m['synopsis'],
              json.dumps(m['formats']),
              m['id'],
              legacy_title,
          ),
      )

    conn.commit()
  finally:
    conn.close()
