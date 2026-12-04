import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { CATEGORIES, MOVIES } from './data/movies';
import {
  BookingRecord,
  CategoryId,
  Movie,
  MovieMatchInfo,
  NavSection,
} from './types/cinema';
import {
  AiTheatrePick,
  PRESET_LOCATIONS,
  UserLocation,
} from './services/locationAndAi';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { SidebarNav } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import {
  GallerySliceItem,
  VerticalPosterGallery,
} from './components/VerticalPosterGallery';
import { HomeConciergeBar } from './components/HomeConciergeBar';
import { OtpLoginView } from './components/OtpLoginView';
import { CinematicIntroView } from './components/CinematicIntroView';
import { resolveCinemaTheme } from './utils/theme';
import {
  cancelBookingInDb,
  createBookingInDb,
  fetchUserBookingsFromDb,
  fetchWatchlistFromDb,
  syncUserOnLogin,
  toggleWatchlistInDb,
  updateUserPreferencesInDb,
} from './services/database';
import {
  AuthUser,
  getMeApi,
  getRecommendationsApi,
  getStoredToken,
  googleAuthApi,
  listMoviesApi,
  setStoredToken,
} from './services/api';
import { isSupabaseConfigured, supabase } from './lib/supabase';

// Lazy-loaded heavy views & modals for smaller initial JS chunk
const SearchOverlay = lazy(() =>
  import('./components/SearchOverlay').then((m) => ({
    default: m.SearchOverlay,
  }))
);
const MovieDetailModal = lazy(() =>
  import('./components/MovieDetailModal').then((m) => ({
    default: m.MovieDetailModal,
  }))
);
const BookingSessionView = lazy(() =>
  import('./components/BookingSessionView').then((m) => ({
    default: m.BookingSessionView,
  }))
);
const MyBookingsView = lazy(() =>
  import('./components/BookingsAndListView').then((m) => ({
    default: m.MyBookingsView,
  }))
);
const MyListView = lazy(() =>
  import('./components/BookingsAndListView').then((m) => ({
    default: m.MyListView,
  }))
);
const AccountSettingsModal = lazy(() =>
  import('./components/AccountSettingsModal').then((m) => ({
    default: m.AccountSettingsModal,
  }))
);
const AdminPortalView = lazy(() =>
  import('./components/AdminPortalView').then((m) => ({
    default: m.AdminPortalView,
  }))
);

interface BookingPreset {
  movie: Movie;
  theatreId?: string;
  showtimeId?: string;
  seats?: string[];
}

export function App() {
  const [showIntro, setShowIntro] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthInitialized, setIsAuthInitialized] = useState(false);
  const [userKey, setUserKey] = useState('');

  const [catalogMovies, setCatalogMovies] = useState<Movie[]>(MOVIES);
  const [toast, setToast] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<CategoryId | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<GallerySliceItem | null>(
    null
  );

  const [location, setLocation] = useState<UserLocation>(PRESET_LOCATIONS[0]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [detailMovie, setDetailMovie] = useState<Movie | null>(null);
  const [bookingPreset, setBookingPreset] = useState<BookingPreset | null>(
    null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const [userName, setUserName] = useState('Jeremy Soul');
  const [preferredFormat, setPreferredFormat] = useState('IMAX 2D');

  const [myListIds, setMyListIds] = useState<string[]>([
    'orbit-zero',
    'the-gilded-crown',
  ]);

  const [bookings, setBookings] = useState<BookingRecord[]>(() => {
    try {
      const cached = localStorage.getItem('cinego_offline_bookings');
      if (cached) {
        const parsed = JSON.parse(cached) as BookingRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read failure
    }
    return [
      {
        id: 'sample-pass-1',
        movieId: 'orbit-zero',
        movieTitle: 'The Dog Stars',
        poster: 'https://image.tmdb.org/t/p/w342/5O616X9vmRzQdB68PHzBewPittd.jpg',
        theatreName: 'CINE GO Luxe IMAX',
        location: 'Indiranagar Luxe',
        dateLabel: 'Today, Nov 29',
        time: '21:10',
        format: 'IMAX 2D',
        seats: ['G8', 'G9'],
        totalAmount: 989,
        bookedAt: '16:20',
        ticketCode: 'CG-8492A',
        ticketStatus: 'confirmed',
      },
    ];
  });
  const [recommendations, setRecommendations] = useState<
    Record<string, MovieMatchInfo>
  >({});

  // Persist passes locally so Digital QR Passes remain accessible in zero-signal basements
  useEffect(() => {
    try {
      localStorage.setItem('cinego_offline_bookings', JSON.stringify(bookings));
    } catch {
      // Ignore storage write failure
    }
  }, [bookings]);

  // Refresh AI Personalized Taste Profile % Match whenever bookings or watchlist change
  useEffect(() => {
    let active = true;
    getRecommendationsApi().then((matches) => {
      if (active && Object.keys(matches).length > 0) {
        setRecommendations(matches);
      }
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, bookings.length, myListIds.length, catalogMovies.length]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Fetch custom admin movies from FastAPI SQLite & restore saved session
  useEffect(() => {
    let active = true;

    const loadDbMovies = async () => {
      try {
        const dbMovies = await listMoviesApi();
        if (!active || dbMovies.length === 0) return;
        setCatalogMovies((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const additions = dbMovies
            .filter((m) => !existingIds.has(m.id))
            .map((m) => ({
              ...m,
              cast: [{ name: 'Featured Cast', role: 'Starring' }],
              aiInsight: `${m.rating}/10 · Added via CINE GO Admin Studio.`,
              trailerPreviewTagline: `Experience ${m.title} in ${m.formats[0] ?? 'IMAX 2D'}.`,
              staggerY: -10,
              ambientColor: 'rgba(229, 9, 20, 0.22)',
            }));
          return additions.length > 0 ? [...additions, ...prev] : prev;
        });
      } catch {
        // Fallback cleanly to local catalog if FastAPI isn't running
      }
    };

    const hydrateUserData = async (key: string, name: string, fmt: string) => {
      if (!active) return;
      setUserKey(key);
      setUserName(name);
      setPreferredFormat(fmt);
      setShowIntro(true);
      setIsAuthenticated(true);

      const dbBookings = await fetchUserBookingsFromDb(key);
      if (active && dbBookings !== null) {
        setBookings(dbBookings);
      }
      const dbWatchlist = await fetchWatchlistFromDb(key);
      if (active && dbWatchlist !== null) {
        setMyListIds(dbWatchlist);
      }
    };

    const restore = async () => {
      void loadDbMovies();

      try {
        if (getStoredToken()) {
          try {
            const { user } = await getMeApi();
            await hydrateUserData(
              user.userKey,
              user.displayName,
              user.preferredFormat
            );
            return;
          } catch {
            setStoredToken(null);
          }
        }

        if (isSupabaseConfigured && supabase) {
          try {
            const { data } = await supabase.auth.getSession();
            const email = data?.session?.user?.email;
            if (email) {
              const fullName =
                (data.session?.user?.user_metadata?.full_name as string) ||
                email.split('@')[0];
              try {
                const res = await googleAuthApi(email, fullName);
                setStoredToken(res.token);
                await hydrateUserData(
                  res.user.userKey,
                  res.user.displayName,
                  res.user.preferredFormat
                );
              } catch {
                await hydrateUserData(`google:${email}`, fullName, 'IMAX 2D');
              }
            }
          } catch {
            // Ignore session lookup error
          }
        }
      } finally {
        if (active) setIsAuthInitialized(true);
      }
    };

    void restore();
    return () => {
      active = false;
    };
  }, []);

  // Distinguish HOME (AI Spotlight & Now Showing movies near user) from CATEGORIES (8 genre portals)
  const galleryItems: GallerySliceItem[] = useMemo(() => {
    const showCategories =
      activeSection === 'categories' && selectedCategoryId === null;

    if (showCategories) {
      return CATEGORIES.map((cat) => ({
        id: cat.id,
        kind: 'category',
        title: cat.label,
        subtitle: cat.tagline,
        poster: cat.poster,
        staggerY: cat.staggerY,
        ambientColor: cat.ambientColor,
        categoryRef: cat,
      }));
    }

    let filtered = catalogMovies;
    if (selectedCategoryId) {
      filtered = catalogMovies.filter(
        (m) => m.categoryId === selectedCategoryId
      );
    } else if (activeSection === 'home') {
      filtered = catalogMovies
        .filter((m) => m.status === 'now-showing')
        .slice(0, 8);
    } else if (activeSection === 'now-showing') {
      filtered = catalogMovies.filter((m) => m.status === 'now-showing');
    } else if (activeSection === 'coming-soon') {
      filtered = catalogMovies.filter((m) => m.status === 'coming-soon');
    } else if (activeSection === 'movies') {
      filtered = [...catalogMovies]
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 8);
    }

    return filtered.map((m, idx) => ({
      id: m.id,
      kind: 'movie',
      title: m.title,
      subtitle: `${m.genres[0]} · ${m.language}`,
      poster: m.poster,
      staggerY: m.staggerY ?? (idx % 2 === 0 ? -14 : 14),
      ambientColor: m.ambientColor,
      rating: m.rating,
      status: m.status,
      language: m.language,
      duration: m.duration,
      matchScore: recommendations[m.id]?.score,
      matchReason: recommendations[m.id]?.reason,
      movieRef: m,
    }));
  }, [activeSection, selectedCategoryId, catalogMovies, recommendations]);

  const activeCategoryObj = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategoryId) ?? null,
    [selectedCategoryId]
  );

  const backdropImage =
    bookingPreset?.movie.backdrop ??
    detailMovie?.backdrop ??
    hoveredSlice?.poster ??
    galleryItems[4]?.poster ??
    galleryItems[0]?.poster ??
    '/posters/drama.jpg';

  const ambientTint =
    bookingPreset?.movie.ambientColor ??
    detailMovie?.ambientColor ??
    hoveredSlice?.ambientColor ??
    galleryItems[4]?.ambientColor ??
    'rgba(182, 158, 132, 0.18)';

  const handleSelectNavSection = (section: NavSection) => {
    setActiveSection(section);
    setSelectedCategoryId(null);
    setHoveredSlice(null);
    setBookingPreset(null);
  };

  const handleSelectGalleryItem = (item: GallerySliceItem) => {
    if (item.kind === 'category' && item.categoryRef) {
      setSelectedCategoryId(item.categoryRef.id);
      setHoveredSlice(null);
      return;
    }
    if (item.kind === 'movie' && item.movieRef) {
      setDetailMovie(item.movieRef);
    }
  };

  const handleToggleMyList = (movieId: string) => {
    const shouldAdd = !myListIds.includes(movieId);
    setMyListIds((prev) =>
      shouldAdd ? [...prev, movieId] : prev.filter((id) => id !== movieId)
    );
    showToast(shouldAdd ? 'Saved to My List' : 'Removed from My List');
    void toggleWatchlistInDb(userKey, movieId, shouldAdd);
  };

  const handleReserveAiPick = (movie: Movie, pick: AiTheatrePick) => {
    setBookingPreset({
      movie,
      theatreId: pick.theatre.id,
      showtimeId: pick.showtime.id,
      seats: pick.bestSeats,
    });
  };

  const myListMovies = useMemo(
    () => catalogMovies.filter((m) => myListIds.includes(m.id)),
    [myListIds, catalogMovies]
  );

  const galleryHeading = useMemo(() => {
    if (activeCategoryObj) return activeCategoryObj.label;
    if (activeSection === 'categories') return 'Browse by Genre';
    if (activeSection === 'movies') return 'Top Rated Cinema';
    if (activeSection === 'now-showing') return 'Now Showing in Theatres';
    if (activeSection === 'coming-soon') return 'Upcoming Premieres';
    return undefined;
  }, [activeCategoryObj, activeSection]);

  const gallerySubheading = useMemo(() => {
    if (activeCategoryObj) return activeCategoryObj.tagline;
    if (activeSection === 'categories')
      return 'Select a genre portal to explore matching releases';
    if (activeSection === 'movies')
      return 'Critically acclaimed picks across all languages & formats';
    if (activeSection === 'now-showing')
      return `Showing in ${preferredFormat} & Dolby Atmos in ${location.city}`;
    if (activeSection === 'coming-soon')
      return 'Pre-booking alerts & early IMAX seat reservations';
    return undefined;
  }, [activeCategoryObj, activeSection, preferredFormat, location.city]);

  const activeTheme = useMemo(
    () => resolveCinemaTheme(activeSection, selectedCategoryId),
    [activeSection, selectedCategoryId]
  );

  const stageKey = `${activeSection}-${selectedCategoryId ?? 'root'}`;

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.7 }}
    >
      <AnimatePresence mode="wait">
      {!isAuthenticated && isAuthInitialized ? (
        <OtpLoginView
          key="otp-login-gate"
          onSuccess={(authUser: AuthUser) => {
            setUserKey(authUser.userKey);
            setUserName(authUser.displayName);
            setPreferredFormat(authUser.preferredFormat);
            setActiveSection('home');
            setSelectedCategoryId(null);
            setShowIntro(true);
            setIsAuthenticated(true);

            void (async () => {
              const profile = await syncUserOnLogin(authUser.userKey);
              if (profile && !getStoredToken()) {
                setUserName(profile.displayName);
                setPreferredFormat(profile.preferredFormat);
              }
              const dbBookings = await fetchUserBookingsFromDb(
                authUser.userKey
              );
              if (dbBookings !== null) {
                setBookings(dbBookings);
              }
              const dbWatchlist = await fetchWatchlistFromDb(authUser.userKey);
              if (dbWatchlist !== null) {
                setMyListIds(dbWatchlist);
              }
            })();
          }}
        />
      ) : (
        <motion.div
          key="cine-go-main-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="relative h-screen w-screen overflow-hidden bg-[#09090c] text-[#f3f3f6]"
        >
          {/* Full-viewport atmospheric dark background with drifting CINE GO watermark */}
          <AmbientBackdrop
            imageSrc={backdropImage}
            ambientTint={ambientTint}
            themePrimary={activeTheme.primary}
            themeSecondary={activeTheme.secondary}
            themeAmbientRgba={activeTheme.ambientRgba}
            themeSecondaryRgba={activeTheme.secondaryRgba}
          />

          {/* Minimal Left Sidebar Navigation */}
          <SidebarNav
            activeSection={activeSection}
            onSelectSection={handleSelectNavSection}
            onOpenSearch={() => setSearchOpen(true)}
            bookingsCount={bookings.length}
            myListCount={myListIds.length}
            themePrimary={activeTheme.primary}
          />

          {/* Centered CINE GO Wordmark & Top-Right User Profile */}
          <TopBar
            onGoHome={() => handleSelectNavSection('home')}
            onOpenSearch={() => setSearchOpen(true)}
            onSelectSection={handleSelectNavSection}
            onOpenAccountSettings={() => setSettingsOpen(true)}
            onOpenAdminStudio={() => setAdminOpen(true)}
            userName={userName}
            isSignedIn={isAuthenticated}
            onToggleSignIn={() => {
              setStoredToken(null);
              if (isSupabaseConfigured && supabase) {
                void supabase.auth.signOut();
              }
              setIsAuthenticated(false);
              setUserKey('');
              setBookingPreset(null);
              setDetailMovie(null);
            }}
          />

          {/* Main Content Stage */}
          <main className="relative h-full w-full">
            <Suspense fallback={null}>
              <AnimatePresence mode="wait">
                {activeSection === 'my-bookings' ? (
                  <motion.div
                    key="stage-my-bookings"
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.995 }}
                    transition={{
                      type: 'spring',
                      stiffness: 340,
                      damping: 32,
                      mass: 0.7,
                      opacity: { duration: 0.24 },
                    }}
                    className="relative h-full w-full transform-gpu"
                  >
                    <MyBookingsView
                      bookings={bookings}
                      onCancelBooking={(id) => {
                        setBookings((prev) => prev.filter((b) => b.id !== id));
                        showToast('Booking cancelled & seats released');
                        void cancelBookingInDb(id);
                      }}
                      onExploreNowShowing={() =>
                        handleSelectNavSection('now-showing')
                      }
                    />
                  </motion.div>
                ) : activeSection === 'my-list' ? (
                  <motion.div
                    key="stage-my-list"
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.995 }}
                    transition={{
                      type: 'spring',
                      stiffness: 340,
                      damping: 32,
                      mass: 0.7,
                      opacity: { duration: 0.24 },
                    }}
                    className="relative h-full w-full transform-gpu"
                  >
                    <MyListView
                      movies={myListMovies}
                      onSelectMovie={(m) => setDetailMovie(m)}
                      onRemoveFromList={(id) => handleToggleMyList(id)}
                      onExploreMovies={() => handleSelectNavSection('movies')}
                    />
                  </motion.div>
                ) : (
                  <VerticalPosterGallery
                    key={stageKey}
                    items={galleryItems}
                    heading={galleryHeading}
                    subheading={gallerySubheading}
                    canGoBack={selectedCategoryId !== null}
                    onGoBack={() => setSelectedCategoryId(null)}
                    onHoverItem={setHoveredSlice}
                    onSelectItem={handleSelectGalleryItem}
                    themePrimary={activeTheme.primary}
                    themeSecondary={activeTheme.secondary}
                    headerSlot={
                      activeSection === 'home' &&
                      selectedCategoryId === null ? (
                        <HomeConciergeBar
                          location={location}
                          onChangeLocation={setLocation}
                          preferredFormat={preferredFormat}
                          onSelectMovieDetails={(m) => setDetailMovie(m)}
                          onReserveAiPick={handleReserveAiPick}
                          onReturnHome={() => {
                            setActiveSection('home');
                            setSelectedCategoryId(null);
                          }}
                          onNavigateHint={(hint) => {
                            if (hint === 'open-bookings') {
                              handleSelectNavSection('my-bookings');
                            } else if (hint === 'open-mylist') {
                              handleSelectNavSection('my-list');
                            } else {
                              handleSelectNavSection('coming-soon');
                            }
                          }}
                        />
                      ) : undefined
                    }
                  />
                )}
              </AnimatePresence>
            </Suspense>
          </main>

          {/* Toast Feedback Banner */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="fixed bottom-20 md:bottom-6 right-6 z-50 rounded-full border border-white/15 bg-[#12121a]/95 px-4 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur-xl"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lazy-Loaded Modals & Flows */}
          <Suspense fallback={null}>
            <SearchOverlay
              isOpen={searchOpen}
              onClose={() => setSearchOpen(false)}
              onSelectMovie={(movie) => setDetailMovie(movie)}
            />

            <MovieDetailModal
              movie={detailMovie}
              isInMyList={
                detailMovie ? myListIds.includes(detailMovie.id) : false
              }
              matchInfo={
                detailMovie ? recommendations[detailMovie.id] : undefined
              }
              canReview={
                detailMovie
                  ? isAuthenticated &&
                    bookings.some((b) => b.movieId === detailMovie.id)
                  : false
              }
              onNotify={showToast}
              onToggleMyList={handleToggleMyList}
              onClose={() => setDetailMovie(null)}
              onBookTickets={(movie) => {
                setBookingPreset({ movie });
                setDetailMovie(null);
              }}
            />

            <AnimatePresence>
              {bookingPreset && (
                <BookingSessionView
                  movie={bookingPreset.movie}
                  location={location}
                  userName={userName}
                  isSignedIn={isAuthenticated}
                  preferredFormat={preferredFormat}
                  initialTheatreId={bookingPreset.theatreId}
                  initialShowtimeId={bookingPreset.showtimeId}
                  initialSeats={bookingPreset.seats}
                  onBack={() => setBookingPreset(null)}
                  onConfirmBooking={async (newBooking, theatreId, holderKey) => {
                    const saved = await createBookingInDb(
                      userKey,
                      theatreId,
                      newBooking,
                      holderKey
                    );
                    setBookings((prev) => [saved, ...prev]);
                    showToast(`Ticket ${saved.ticketCode} confirmed!`);
                  }}
                  onViewMyBookings={() => {
                    setBookingPreset(null);
                    setActiveSection('my-bookings');
                  }}
                />
              )}
            </AnimatePresence>

            <AccountSettingsModal
              isOpen={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              userName={userName}
              onUpdateUserName={(name) => {
                setUserName(name);
                showToast('Preferences saved');
                void updateUserPreferencesInDb(userKey, name, preferredFormat);
              }}
              preferredFormat={preferredFormat}
              onUpdatePreferredFormat={(fmt) => {
                setPreferredFormat(fmt);
                showToast(`Format set to ${fmt}`);
                void updateUserPreferencesInDb(userKey, userName, fmt);
              }}
            />

            <AdminPortalView
              isOpen={adminOpen}
              onClose={() => setAdminOpen(false)}
              onMovieAdded={(created) => {
                const fullMovie: Movie = {
                  ...created,
                  cast: [{ name: 'Featured Cast', role: 'Lead' }],
                  aiInsight: `${created.rating}/10 · Added via CINE GO Admin Studio.`,
                  trailerPreviewTagline: `Experience ${created.title} in ${created.formats[0] ?? 'IMAX 2D'}.`,
                  staggerY: -12,
                  ambientColor: 'rgba(229, 9, 20, 0.24)',
                };
                setCatalogMovies((prev) => [fullMovie, ...prev]);
                showToast(`Published "${created.title}"`);
              }}
            />
          </Suspense>
        </motion.div>
      )}
    </AnimatePresence>
    {isAuthenticated && showIntro && (
      <CinematicIntroView
        key="cine-go-intro"
        onComplete={() => setShowIntro(false)}
      />
    )}
    </MotionConfig>
  );
}

export default App;
