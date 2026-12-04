import asyncio
import unittest
from pathlib import Path

import httpx

import backend.db as db_module
from backend.main import app


class CineGoBackendTestSuite(unittest.TestCase):
  @classmethod
  def setUpClass(cls) -> None:
    cls.test_db_path = Path(__file__).resolve().parent / '.test_cinego.db'
    for suffix in ('', '-wal', '-shm'):
      p = Path(str(cls.test_db_path) + suffix)
      if p.exists():
        p.unlink()

    cls._orig_get_conn = db_module.get_connection
    db_module.DB_PATH = cls.test_db_path

    def _test_conn(db_path=cls.test_db_path):
      return cls._orig_get_conn(cls.test_db_path)

    db_module.get_connection = _test_conn
    import backend.main as main_module

    main_module.get_connection = _test_conn
    main_module.init_db = lambda db_path=cls.test_db_path: db_module.init_db(
        cls.test_db_path
    )
    db_module.init_db(cls.test_db_path)

  @classmethod
  def tearDownClass(cls) -> None:
    db_module.get_connection = cls._orig_get_conn
    for suffix in ('', '-wal', '-shm'):
      p = Path(str(cls.test_db_path) + suffix)
      if p.exists():
        try:
          p.unlink()
        except OSError:
          pass

  def _request(self, method: str, path: str, **kwargs) -> httpx.Response:
    async def _run() -> httpx.Response:
      transport = httpx.ASGITransport(app=app)
      async with httpx.AsyncClient(
          transport=transport, base_url='http://testserver'
      ) as client:
        return await client.request(method, path, **kwargs)

    return asyncio.run(_run())

  def test_01_health_and_seeded_movies(self) -> None:
    conn = db_module.get_connection()
    try:
      conn.execute(
          "UPDATE movies SET title = 'Orbit Zero', poster = '/posters/scifi.jpg' "
          "WHERE id = 'orbit-zero'"
      )
      conn.commit()
    finally:
      conn.close()
    db_module.init_db(self.test_db_path)

    res = self._request('GET', '/api/health')
    self.assertEqual(res.status_code, 200)
    data = res.json()
    self.assertEqual(data['status'], 'ok')
    self.assertGreaterEqual(data['movies'], 8)

    movies_res = self._request('GET', '/api/movies')
    self.assertEqual(movies_res.status_code, 200)
    self.assertGreaterEqual(len(movies_res.json()['movies']), 8)
    dog_stars = next(
        movie
        for movie in movies_res.json()['movies']
        if movie['id'] == 'orbit-zero'
    )
    self.assertEqual(dog_stars['title'], 'The Dog Stars')
    self.assertTrue(dog_stars['poster'].startswith('https://image.tmdb.org/'))

  def test_02_mobile_otp_auth_flow(self) -> None:
    req = self._request(
        'POST', '/api/auth/otp/request', json={'phone': '+91 9876543210'}
    )
    self.assertEqual(req.status_code, 200)
    otp = req.json()['demoOtp']
    self.assertEqual(len(otp), 6)

    bad = self._request(
        'POST',
        '/api/auth/otp/verify',
        json={'phone': '+91 9876543210', 'code': '000000'},
    )
    self.assertEqual(bad.status_code, 400)

    ok = self._request(
        'POST',
        '/api/auth/otp/verify',
        json={'phone': '+91 9876543210', 'code': otp},
    )
    self.assertEqual(ok.status_code, 200)
    token = ok.json()['token']
    me = self._request(
        'GET', '/api/auth/me', headers={'Authorization': f'Bearer {token}'}
    )
    self.assertEqual(me.status_code, 200)
    self.assertEqual(me.json()['user']['authProvider'], 'phone_otp')

  def test_03_email_pbkdf2_and_google_auth(self) -> None:
    reg = self._request(
        'POST',
        '/api/auth/email/register',
        json={
            'email': 'student@college.edu',
            'password': 'password123',
            'displayName': 'Student Demo',
        },
    )
    self.assertEqual(reg.status_code, 200)

    wrong = self._request(
        'POST',
        '/api/auth/email/login',
        json={'email': 'student@college.edu', 'password': 'wrongpassword'},
    )
    self.assertEqual(wrong.status_code, 401)

    login = self._request(
        'POST',
        '/api/auth/email/login',
        json={'email': 'student@college.edu', 'password': 'password123'},
    )
    self.assertEqual(login.status_code, 200)
    self.assertEqual(login.json()['user']['displayName'], 'Student Demo')

    google = self._request(
        'POST',
        '/api/auth/google',
        json={'email': 'demo.user@gmail.com', 'displayName': 'Demo Google'},
    )
    self.assertEqual(google.status_code, 200)
    self.assertEqual(google.json()['user']['authProvider'], 'google')

  def test_04_seat_hold_and_conflict(self) -> None:
    hold1 = self._request(
        'POST',
        '/api/seats/hold',
        json={
            'movieId': 'orbit-zero',
            'theatreId': 'cinego-imax-downtown',
            'dateLabel': 'Today, Nov 29',
            'showTime': '21:10',
            'seats': ['E7', 'E8'],
            'holderKey': 'holder-alpha',
        },
    )
    self.assertEqual(hold1.status_code, 200)
    data1 = hold1.json()
    self.assertTrue(any(h['seatId'] == 'E7' for h in data1['heldSeats']))
    self.assertGreater(data1['expiresAt'], 0)

    # Another viewer holding E7 gets 409 Conflict
    hold_conflict = self._request(
        'POST',
        '/api/seats/hold',
        json={
            'movieId': 'orbit-zero',
            'theatreId': 'cinego-imax-downtown',
            'dateLabel': 'Today, Nov 29',
            'showTime': '21:10',
            'seats': ['E7'],
            'holderKey': 'holder-beta',
        },
    )
    self.assertEqual(hold_conflict.status_code, 409)

    # Original holder clears selection -> release hold cleanly
    release = self._request(
        'POST',
        '/api/seats/hold',
        json={
            'movieId': 'orbit-zero',
            'theatreId': 'cinego-imax-downtown',
            'dateLabel': 'Today, Nov 29',
            'showTime': '21:10',
            'seats': [],
            'holderKey': 'holder-alpha',
        },
    )
    self.assertEqual(release.status_code, 200)
    self.assertEqual(release.json()['heldSeats'], [])

  def test_05_atomic_seat_locking_and_qr_gate_verifier(self) -> None:
    google = self._request(
        'POST',
        '/api/auth/google',
        json={'email': 'buyer@gmail.com', 'displayName': 'Buyer'},
    )
    token = google.json()['token']
    headers = {'Authorization': f'Bearer {token}'}

    booking_payload = {
        'movieId': 'orbit-zero',
        'movieTitle': 'The Dog Stars',
        'poster': 'https://image.tmdb.org/t/p/w342/5O616X9vmRzQdB68PHzBewPittd.jpg',
        'theatreId': 'cinego-imax-downtown',
        'theatreName': 'CINE GO Luxe IMAX',
        'location': 'Indiranagar Luxe',
        'dateLabel': 'Today, Nov 29',
        'time': '21:10',
        'format': 'IMAX 2D',
        'seats': ['G8', 'G9'],
        'totalAmount': 989,
        'ticketCode': 'CG-TEST1',
    }
    first = self._request(
        'POST', '/api/bookings', json=booking_payload, headers=headers
    )
    self.assertEqual(first.status_code, 201)

    # Attempt double-booking G8 -> must reject with 409 Conflict
    conflict_payload = {
        **booking_payload,
        'seats': ['G8', 'G10'],
        'ticketCode': 'CG-TEST2',
    }
    conflict = self._request(
        'POST', '/api/bookings', json=conflict_payload, headers=headers
    )
    self.assertEqual(conflict.status_code, 409)

    # Verify Gate QR Verifier marks pass admitted once & rejects duplicate entry
    verify1 = self._request(
        'POST',
        '/api/bookings/verify',
        json={
            'codeOrPayload': 'PASS: CG-TEST1\nMOVIE: The Dog Stars',
            'markAdmitted': True,
        },
    )
    self.assertEqual(verify1.status_code, 200)
    self.assertTrue(verify1.json()['valid'])
    self.assertEqual(verify1.json()['status'], 'admitted')

    verify2 = self._request(
        'POST',
        '/api/bookings/verify',
        json={'codeOrPayload': 'CG-TEST1', 'markAdmitted': True},
    )
    self.assertEqual(verify2.status_code, 200)
    self.assertFalse(verify2.json()['valid'])
    self.assertEqual(verify2.json()['status'], 'already-used')

  def test_06_admin_analytics_heatmap_pricing_and_watchlist(self) -> None:
    google = self._request(
        'POST',
        '/api/auth/google',
        json={'email': 'watcher@gmail.com', 'displayName': 'Watcher'},
    )
    headers = {'Authorization': f'Bearer {google.json()["token"]}'}

    self._request(
        'POST', '/api/watchlist', json={'movieId': 'orbit-zero'}, headers=headers
    )
    wl = self._request('GET', '/api/watchlist', headers=headers)
    self.assertIn('orbit-zero', wl.json()['movieIds'])

    stats = self._request('GET', '/api/admin/analytics')
    self.assertEqual(stats.status_code, 200)
    body = stats.json()
    self.assertGreaterEqual(body['totalBookings'], 1)
    self.assertEqual(len(body['rowHeatmap']), 9)
    self.assertGreaterEqual(len(body['pricingTips']), 1)

  def test_07_rooms_promos_verified_reviews_and_recommendations(self) -> None:
    room_res = self._request(
        'POST',
        '/api/rooms',
        json={
            'movieId': 'orbit-zero',
            'theatreId': 'cinego-imax-downtown',
            'dateLabel': 'Today, Nov 29',
            'showTime': '21:10',
            'hostName': 'Aarav',
        },
    )
    self.assertEqual(room_res.status_code, 200)
    code = room_res.json()['code']
    fetched_room = self._request('GET', f'/api/rooms/{code}')
    self.assertEqual(fetched_room.status_code, 200)
    self.assertEqual(fetched_room.json()['hostName'], 'Aarav')

    promo = self._request(
        'POST',
        '/api/promos/validate',
        json={'code': 'CINE20', 'subtotal': 500, 'bookingFormat': 'IMAX 2D'},
    )
    self.assertEqual(promo.status_code, 200)
    self.assertTrue(promo.json()['valid'])
    self.assertEqual(promo.json()['discountAmount'], 100.0)

    # Buyer logged in -> already owns ticket for orbit-zero, does not own crimson-ledger
    buyer = self._request(
        'POST',
        '/api/auth/google',
        json={'email': 'buyer@gmail.com', 'displayName': 'Buyer'},
    )
    headers = {'Authorization': f'Bearer {buyer.json()["token"]}'}

    blocked_review = self._request(
        'POST',
        '/api/movies/crimson-ledger/reviews',
        json={'rating': 5, 'comment': 'Should fail without booking!'},
        headers=headers,
    )
    self.assertEqual(blocked_review.status_code, 403)

    ok_review = self._request(
        'POST',
        '/api/movies/orbit-zero/reviews',
        json={'rating': 5, 'comment': 'Phenomenal IMAX audio and tension!'},
        headers=headers,
    )
    self.assertEqual(ok_review.status_code, 201)

    listed = self._request('GET', '/api/movies/orbit-zero/reviews')
    self.assertEqual(listed.status_code, 200)
    self.assertGreaterEqual(listed.json()['reviewCount'], 1)
    self.assertEqual(len(listed.json()['aiPulse']), 3)

    # Booking with F&B snacks reflects in snackRevenue analytics
    snack_booking = {
        'movieId': 'crimson-ledger',
        'movieTitle': 'The Crimson Ledger',
        'poster': '/posters/crime.jpg',
        'theatreId': 'cinego-imax-downtown',
        'theatreName': 'CINE GO Luxe IMAX',
        'location': 'Indiranagar Luxe',
        'dateLabel': 'Today, Nov 29',
        'time': '21:10',
        'format': 'Dolby Atmos',
        'seats': ['F5'],
        'totalAmount': 560,
        'ticketCode': 'CG-SNACK1',
        'snacks': [{'id': 'caramel-tub', 'name': 'Caramel Popcorn Tub', 'qty': 1, 'price': 180}],
        'snacksTotal': 180,
        'promoCode': 'CINE20',
        'discountAmount': 100,
    }
    snack_res = self._request(
        'POST', '/api/bookings', json=snack_booking, headers=headers
    )
    self.assertEqual(snack_res.status_code, 201)

    recs = self._request('GET', '/api/recommendations', headers=headers)
    self.assertEqual(recs.status_code, 200)
    self.assertIn('orbit-zero', recs.json()['matches'])

    stats = self._request('GET', '/api/admin/analytics')
    self.assertEqual(stats.status_code, 200)
    self.assertGreaterEqual(stats.json()['snackRevenue'], 180)
    self.assertGreaterEqual(stats.json()['totalReviews'], 1)

  def test_08_checkout_blocked_by_active_other_hold(self) -> None:
    # Holder X locks D4 -> Buyer Y (without holderKey X) cannot check out D4
    hold = self._request(
        'POST',
        '/api/seats/hold',
        json={
            'movieId': 'orbit-zero',
            'theatreId': 'cinego-imax-downtown',
            'dateLabel': 'Today, Nov 29',
            'showTime': '21:10',
            'seats': ['D4'],
            'holderKey': 'holder-x',
            'holderName': 'Friend X',
        },
    )
    self.assertEqual(hold.status_code, 200)

    buyer = self._request(
        'POST',
        '/api/auth/google',
        json={'email': 'buyer@gmail.com', 'displayName': 'Buyer'},
    )
    headers = {'Authorization': f'Bearer {buyer.json()["token"]}'}

    blocked = self._request(
        'POST',
        '/api/bookings',
        json={
            'movieId': 'orbit-zero',
            'movieTitle': 'The Dog Stars',
            'poster': 'https://image.tmdb.org/t/p/w342/5O616X9vmRzQdB68PHzBewPittd.jpg',
            'theatreId': 'cinego-imax-downtown',
            'theatreName': 'CINE GO Luxe IMAX',
            'location': 'Indiranagar Luxe',
            'dateLabel': 'Today, Nov 29',
            'time': '21:10',
            'format': 'IMAX 2D',
            'seats': ['D4'],
            'totalAmount': 420,
            'ticketCode': 'CG-HOLDFAIL',
            'holderKey': 'holder-y',
        },
        headers=headers,
    )
    self.assertEqual(blocked.status_code, 409)

    # Holder X CAN complete checkout on their own held seat D4
    allowed = self._request(
        'POST',
        '/api/bookings',
        json={
            'movieId': 'orbit-zero',
            'movieTitle': 'The Dog Stars',
            'poster': 'https://image.tmdb.org/t/p/w342/5O616X9vmRzQdB68PHzBewPittd.jpg',
            'theatreId': 'cinego-imax-downtown',
            'theatreName': 'CINE GO Luxe IMAX',
            'location': 'Indiranagar Luxe',
            'dateLabel': 'Today, Nov 29',
            'time': '21:10',
            'format': 'IMAX 2D',
            'seats': ['D4'],
            'totalAmount': 420,
            'ticketCode': 'CG-HOLDOK',
            'holderKey': 'holder-x',
        },
        headers=headers,
    )
    self.assertEqual(allowed.status_code, 201)


if __name__ == '__main__':
  unittest.main()
