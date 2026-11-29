# CINE GO — AI Cinematic Movie Discovery & Ticket Booking Platform

**CINE GO** is a full-stack AI-powered movie discovery and ticket booking web application built with **React 19 + TypeScript + Tailwind CSS + Framer Motion** on the frontend, a **Python FastAPI + SQLite (+ optional Supabase PostgreSQL)** backend, **Google Gemini AI** concierge, **UPI Payment QR checkout**, and **Gate E-Ticket QR verification**.

---

## System Architecture

```mermaid
flowchart LR
    U["User Browser (React + PWA Service Worker :5173)"] -->|"Mobile OTP / Email / Google JWT"| API["Python FastAPI Backend (:8000)"]
    U -->|"SSE Live Seat Stream & Book-Together Rooms"| API
    API -->|"BEGIN IMMEDIATE Locks + WAL"| SQL[("SQLite (cinego.db)")]
    U -.->|"Optional Cloud Mirror"| SUP[("Supabase PostgreSQL")]
    API -->|"Multi-Turn Server Proxy"| GEM["Google Gemini AI API"]
    U -->|"Split-Fare UPI QR (upi://pay)"| PAY["GPay / PhonePe / Paytm"]
    CAM["Admin Webcam QR Scanner (jsQR)"] -->|"Gate Verification"| API
```

---

## Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ WATCHLIST : saves
    USERS ||--o{ REVIEWS : writes
    BOOKINGS ||--o{ BOOKED_SEATS : locks
    MOVIES ||--o{ BOOKINGS : screened_in
    MOVIES ||--o{ REVIEWS : rated_in
    GROUP_ROOMS ||--o{ SEAT_HOLDS : syncs

    USERS {
      int id PK
      text user_key UK
      text auth_provider
      text email
      text password_hash
      text display_name
      text preferred_format
    }
    MOVIES {
      text id PK
      text title
      text category_id
      text status
      real rating
      text language
    }
    BOOKINGS {
      text id PK
      text user_key FK
      text movie_id
      text theatre_id
      text show_time
      real total_amount
      real snacks_total
      text promo_code
      real discount_amount
      text ticket_code UK
      text ticket_status
    }
    BOOKED_SEATS {
      int id PK
      text booking_id FK
      text movie_id
      text theatre_id
      text show_time
      text seat_id
    }
    SEAT_HOLDS {
      int id PK
      text movie_id
      text seat_id
      text holder_key
      text holder_name
      text room_code
      int expires_at
    }
    GROUP_ROOMS {
      text code PK
      text movie_id
      text theatre_id
      text show_time
      text host_name
    }
    REVIEWS {
      text id PK
      text movie_id
      text user_key FK
      int rating
      text comment
    }
    WATCHLIST {
      int id PK
      text user_key FK
      text movie_id
    }
```

---

## REST & SSE API Summary

| Method & Route | Purpose |
| :--- | :--- |
| `POST /api/auth/otp/request`, `/verify` | Mobile OTP login with TTL |
| `POST /api/auth/email/register`, `/login` | PBKDF2-HMAC-SHA256 salted password auth |
| `POST /api/auth/google` | Google instant sign-in & JWT issuance |
| `GET /api/recommendations` | Personalized `% Match` scores from user history & format |
| `GET /api/movies/{id}/reviews`, `POST` | Spoiler-free AI Pulse + Verified Buyer reviews |
| `POST /api/seats/hold`, `GET /api/seats/stream` | 5-min temporary holds pushed live over Server-Sent Events |
| `POST /api/rooms`, `GET /api/rooms/{code}` | Multi-device Book-Together shared screening rooms |
| `POST /api/promos/validate` | Coupon engine (`CINE20`, `STUDENT100`, `IMAX15`) |
| `POST /api/bookings` | Atomic booking lock + F&B snacks + promo persistence |
| `POST /api/bookings/verify` | Gate QR verification & duplicate admission prevention |
| `GET /api/admin/analytics` | Ticket vs F&B revenue, row occupancy heatmap & AI pricing tips |

---

## Key Features

### 1. Theatrical Intro & Multi-Mode Authentication
- **3D Dolby-Atmos-Style Intro (`CinematicIntroView`):** Word-by-word fly-to-screen sequence locking **CINE GO** into an edge-lit widescreen frame.
- **3 Sign-In Methods (`OtpLoginView`):**
  - **Mobile OTP** (salted OTP verification with 5-minute TTL)
  - **Email & Password** (Register & Sign In with PBKDF2-HMAC-SHA256 password hashing)
  - **Google Account Sign-In** (instant account chooser + optional Supabase OAuth)
- **JWT Session Persistence:** HMAC-SHA256 signed JWT tokens stored cleanly across refreshes.

### 2. Cinematic Discovery Stage
- **Volumetric Theme Backdrop (`AmbientBackdrop`):** Reactive blurred artwork, theme-synced projector lighting, and slow-drifting `CINE GO` background marquee watermarks.
- **Interactive Vertical-Slice Poster Gallery (`VerticalPosterGallery`):** Staggered vertical poster strips with smooth accordion hover expansion and theme-matched curtain shimmer loading.
- **Spotlight Left Sidebar (`SidebarNav`):** Matches the poster gallery's neighbor-dimming hover physics and glides a theme-colored active indicator across `HOME`, `MOVIES`, `NOW SHOWING`, `COMING SOON`, `CATEGORIES`, `MY BOOKINGS`, and `MY LIST`.

### 3. Live Location, Personalized Match & Voice Gemini AI Concierge
- **Location Detection (`HomeConciergeBar`):** Browser GPS + OpenStreetMap Nominatim reverse geocoding adapts nearby theatres dynamically.
- **Hands-Free Voice & Multi-Turn Gemini AI (`geminiAi.ts`, `/api/ai/concierge`):** Supports microphone voice search (Web Speech API), follow-up history, **Best Screen**, **Show Timings**, and **AI Best Seat Pick**.
- **AI Taste Profile & Verified Reviews (`MovieDetailModal`):** Shows personalized `% Match` scores (`/api/recommendations`), spoiler-free AI Audience Pulse bullets, and verified-buyer reviews unlocked strictly after booking.

### 4. Tiered INR Seating, 3D Seat View, Book-Together Rooms & Split-Fare UPI
- **3D Seat View & Live SSE Holds (`BookingSessionView`, `SeatViewPreview`):** Live viewing-angle perspective & Dolby acoustic score simulator on hover, backed by 5-minute `seat_holds` synchronized via SSE (`/api/seats/stream`).
- **Book-Together Rooms:** Shareable room codes (`POST /api/rooms`) sync friends picking adjacent seats live across devices.
- **Snacks, Promos & Split-Fare UPI (`PaymentSectionModal`):** Pre-order in-seat F&B combos, apply promo codes (`CINE20`, `STUDENT100`, `IMAX15`), split the UPI QR (`am=`) across 2–4 friends, and cache passes cleanly via PWA (`manifest.json` + `sw.js`).

### 5. Admin Studio, Hall Heatmap & Live Webcam Gate QR Scanner (`AdminPortalView`)
- **Live Analytics & Pricing Advisor:** Tracks Tickets vs F&B revenue, verified reviews, `I → A` row occupancy heatmaps, and automated pricing suggestions.
- **Live Webcam QR Verifier:** Scans phone QR passes in real time via `getUserMedia` + `jsQR`, marks tickets `ADMITTED`, and blocks duplicate entry.
- **Database Movie Publisher:** Adds new films directly to the SQLite `movies` table.

---

## Getting Started

### Prerequisites
- **Node.js 18+** and **npm**
- **Python 3.10+** and **pip**

### 1. Install Frontend & Backend Dependencies

```bash
npm install
python -m pip install -r backend/requirements.txt
```

### 2. Configure Environment (`.env.local`)

Create `.env.local` in the project root:

```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

*(Optionally run `supabase/schema.sql` in Supabase SQL Editor if mirroring to cloud PostgreSQL.)*

### 3. Run Both Frontend & Backend Together

```bash
npm run dev:all
```

Or double-click `start.bat` on Windows:
- **Frontend:** `http://localhost:5173/`
- **FastAPI Backend & Swagger Docs:** `http://127.0.0.1:8000/docs`

### 4. Run Automated Backend Tests & Production Build

```bash
python -m unittest backend/test_api.py -v
npm run build
```
