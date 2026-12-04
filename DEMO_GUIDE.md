# CINE GO — 4-Minute College Viva & Live Demo Script

Run `npm run dev:all` (or double-click `start.bat`) and open **`http://localhost:5173/`**.

---

### 0:00 – 0:30 | Theatrical Opening & Multi-Provider Auth
1. Watch the **CINE GO** fly-to-screen intro sequence (or click **Skip Intro**).
2. Point out the **3 real authentication modes** backed by FastAPI + SQLite JWT:
   - **Mobile OTP** (salted 6-digit demo OTP printed live with 5-min expiry)
   - **Email & Password** (`PBKDF2-HMAC-SHA256` per-user salted hash)
   - **Google Account** sign-in
3. Sign in seamlessly (e.g., **Continue with Google** or **Email**).

---

### 0:30 – 1:15 | Full-Screen AI Discovery, Voice Search & Film Match
1. Notice the **responsive Cinzel marquee header**, drifting **CINE GO** cinema watermark, and **120Hz GPU-spring poster hover**.
2. Click the **Voice Mic** button in the concierge bar and say:
   > *"Find a Sci-Fi movie in IMAX 2D tonight"*
3. Show Gemini's multi-turn AI recommendation (best screen, timings, sweet-spot seats) and click a card (`The Dog Stars` or `The Hunger Games: Sunrise on the Reaping`) to open the **Full-Screen Film Showcase**:
   - Point out the personalized **`% Match`** badge (`/api/recommendations`).
   - Click **Watch Trailer** -> toggle between **CINE GO Reel** (offline Web Audio Atmos score synth) and **YouTube Trailer**.
   - Scroll to **AI Audience Pulse & Verified Buyer Reviews** (reviews locked to `403` until a user actually books a ticket).

---

### 1:15 – 2:30 | Book-Together Room, 3D Seat View & Live SSE Holds
1. Click **Book Tickets** -> Full-screen **Seat Selection Hall**:
   - Hover seats from back row `I` to front row `A` while watching the **3D "View From Your Seat" Perspective & Acoustic Simulator** tilt and score immersion dynamically.
   - Click **AI Best Seat Pick** (selects row G/E sweet-spot center seats) and watch the **`Hold: 05:00`** timer start via `POST /api/seats/hold`.
   - Click **Create Room** under **Book Together** (`Room #CGxx · Live SSE Sync`).
   - *(Optional Dual-Tab WOW Moment)*: Open a second browser tab, join the same show/room, and show held seats glowing amber live across both tabs via **Server-Sent Events** (`/api/seats/stream`) — trying to book held seats returns **`409 Conflict`**.

---

### 2:30 – 3:20 | F&B Combos, Promo Engine & Split-Fare UPI Checkout
1. Click **Proceed to Pay** -> Full-screen **Checkout Stage**:
   - Add **Caramel Popcorn Tub (₹180)** under **In-Seat Combos**.
   - Tap coupon chip **`CINE20`** (`/api/promos/validate`) -> instant discount applied.
   - Toggle **Split Fare With Friends (`÷2` or `÷3`)** -> point your phone camera at the QR code to show the exact split `₹` amount pre-filled in Google Pay / PhonePe / Paytm!
2. Click **I've Paid · Issue Ticket** -> saves booking atomically to SQLite and shows your **Digital QR Pass** (`Download 2× Retina PNG`, `Print Pass`, and offline-cached via Service Worker).

---

### 3:20 – 4:00 | Admin Operations Studio & Live Webcam Gate QR Verification
1. Click your **Profile Avatar (top right) -> Admin Studio**:
   - Show **Tickets vs F&B Revenue**, **`I → A` Row Occupancy Heatmap**, and **AI Dynamic Pricing Advisor**.
2. Switch to **Gate QR Verifier**:
   - Click **Scan QR via Live Webcam** and hold up your generated E-Ticket QR (or paste the `CG-XXXXX` code).
   - **First scan -> `ADMITTED`** (timestamped in SQLite).
   - **Second scan -> `ALREADY USED`** (duplicate entry blocked!).
