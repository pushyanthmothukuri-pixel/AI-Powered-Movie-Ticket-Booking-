-- CINE GO PostgreSQL Schema for Supabase
-- Run this script in Supabase Dashboard -> SQL Editor -> New query

-- 1. Users table (Mobile OTP, Email & Google login profiles)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  phone text unique not null,
  display_name text not null default 'Jeremy Soul',
  preferred_format text not null default 'IMAX 2D',
  created_at timestamptz default now()
);

-- 2. Movies catalog table (Database-driven films & admin additions)
create table if not exists movies (
  id text primary key,
  title text not null,
  category_id text not null,
  genres text[] not null,
  status text not null default 'now-showing',
  poster text not null,
  rating numeric not null default 8.5,
  duration text not null,
  language text not null,
  release_year int not null default 2026,
  director text not null,
  synopsis text not null,
  formats text[] not null,
  created_at timestamptz default now()
);

-- 3. Bookings table (Digital passes for My Bookings & Gate QR Verifier)
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  user_phone text not null references users(phone) on delete cascade,
  movie_id text not null,
  movie_title text not null,
  poster text not null,
  theatre_id text not null,
  theatre_name text not null,
  location text not null,
  date_label text not null,
  show_time text not null,
  format text not null,
  seats text[] not null,
  total_amount numeric not null,
  ticket_code text unique not null,
  ticket_status text not null default 'confirmed',
  admitted_at timestamptz,
  booked_at timestamptz default now()
);

-- 4. Booked seats lock table (prevents double-booking the same seat)
create table if not exists booked_seats (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  movie_id text not null,
  theatre_id text not null,
  date_label text not null,
  show_time text not null,
  seat_id text not null,
  unique (movie_id, theatre_id, date_label, show_time, seat_id)
);

-- 5. Watchlist table (My List)
create table if not exists watchlist (
  id uuid primary key default gen_random_uuid(),
  user_phone text not null references users(phone) on delete cascade,
  movie_id text not null,
  created_at timestamptz default now(),
  unique (user_phone, movie_id)
);

-- Enable Row Level Security (RLS) with open demo policies
alter table users enable row level security;
alter table movies enable row level security;
alter table bookings enable row level security;
alter table booked_seats enable row level security;
alter table watchlist enable row level security;

drop policy if exists "Allow public read/write users" on users;
drop policy if exists "Allow public read/write movies" on movies;
drop policy if exists "Allow public read/write bookings" on bookings;
drop policy if exists "Allow public read/write booked_seats" on booked_seats;
drop policy if exists "Allow public read/write watchlist" on watchlist;

create policy "Allow public read/write users" on users for all using (true) with check (true);
create policy "Allow public read/write movies" on movies for all using (true) with check (true);
create policy "Allow public read/write bookings" on bookings for all using (true) with check (true);
create policy "Allow public read/write booked_seats" on booked_seats for all using (true) with check (true);
create policy "Allow public read/write watchlist" on watchlist for all using (true) with check (true);
