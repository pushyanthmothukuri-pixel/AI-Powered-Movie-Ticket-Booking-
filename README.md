# CINE GO — AI Cinematic Movie Discovery & Ticket Booking Platform

**CINE GO** is a full-stack AI-powered movie discovery and ticket booking web application built with **React 19 + TypeScript + Tailwind CSS + Framer Motion** on the frontend, a **Python FastAPI + SQLite (+ optional Supabase PostgreSQL)** backend, **Google Gemini AI** concierge, **UPI Payment QR checkout**, and **Gate E-Ticket QR verification**.

---

## System Architecture

```mermaid
flowchart LR
    U["User Browser (React + Vite :5173)"] -->|"Mobile OTP / Email / Google JWT"| API["Python FastAPI Backend (:8000)"]
    U -->|"Vite /api Proxy"| API
    API -->|"Atomic Seat Locks & Users"| SQL[("SQLite (cinego.db)")]
    U -.->|"Optional Cloud Sync"| SUP[("Supabase PostgreSQL")]
    API -->|"Multi-Turn Server Proxy"| GEM["Google Gemini AI API"]
    U -->|"UPI Payment QR (upi://pay)"| PAY["GPay / PhonePe / Paytm"]
    U -->|"Gate QR Verification"| API
```

---

## Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ WATCHLIST : saves
    BOOKINGS ||--o{ BOOKED_SEATS : locks
    MOVIES ||--o{ BOOKINGS : screened_in

    USERS {
      int id PK
      text user_key UK
      text auth_provider
      text phone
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
      text ticket_code UK
      text ticket_status
      text admitted_at
    }
    BOOKED_SEATS {
      int id PK
      text booking_id FK
      text movie_id
      text theatre_id
      text date_label
      text show_time
      text seat_id
    }
    WATCHLIST {
      int id PK
      text user_key FK
      text movie_id
    }
```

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

### 3. Live Location & Multi-Turn Gemini AI Concierge
- **Location Detection (`HomeConciergeBar`):** Browser GPS + OpenStreetMap Nominatim reverse geocoding (plus city presets) adapts nearby theatre neighborhoods dynamically.
- **Multi-Turn Gemini AI (`geminiAi.ts`, `/api/ai/concierge`):** Remembers follow-up context, recommends the **Best Screen** (`IMAX 2D`, `Dolby Atmos`, `4DX`, `Laser 2D`), lists today's **Show Timings**, and identifies **Best Vacant Seats** for both catalog and external films.

### 4. Tiered INR Seating, Atomic Seat Locks & UPI Payment QR
- **Tiered Seat Map (`BookingSessionView`):** Amphitheater layout (`Row I` to `Row A`) with **Luxe Recliner**, **Executive**, and **Classic** pricing in **₹ (INR)**, Convenience Fee + 18% GST breakdown, and **AI Best Seat Pick**.
- **Atomic Concurrency Lock:** `UNIQUE(movie_id, theatre_id, date_label, show_time, seat_id)` in SQLite & PostgreSQL prevents double-booking and surfaces `409 Conflict` alerts live.
- **UPI Payment QR (`PaymentSectionModal`):** Generates a scannable `upi://pay?...&cu=INR` QR code that opens Google Pay, PhonePe, Paytm, or BHIM with exact amount and seat reference.
- **Downloadable E-Ticket Pass (`TicketQrPass`):** Renders a scannable entry QR code and lets users download a high-res PNG ticket (`CINEGO-<CODE>.png`).

### 5. Admin Studio & Gate QR Verifier (`AdminPortalView`)
- **Live Box-Office Analytics:** Revenue, tickets sold, admitted passes, and per-movie breakdown via `/api/admin/analytics`.
- **Gate QR Verifier:** Validates Pass IDs or scanned QR text (`/api/bookings/verify`), marks tickets `ADMITTED`, and blocks duplicate entry.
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
