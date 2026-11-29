import { CategoryId, NavSection } from '../types/cinema';

export interface CinemaTheme {
  id: string;
  label: string;
  primary: string;
  secondary: string;
  ambientRgba: string;
  secondaryRgba: string;
}

const SECTION_THEMES: Record<NavSection, CinemaTheme> = {
  home: {
    id: 'home',
    label: 'Premier Spotlight',
    primary: '#e50914',
    secondary: '#d4a853',
    ambientRgba: 'rgba(229, 9, 20, 0.24)',
    secondaryRgba: 'rgba(212, 168, 83, 0.16)',
  },
  movies: {
    id: 'movies',
    label: 'Prestige Cinema',
    primary: '#d4a853',
    secondary: '#e50914',
    ambientRgba: 'rgba(212, 168, 83, 0.24)',
    secondaryRgba: 'rgba(229, 9, 20, 0.16)',
  },
  'now-showing': {
    id: 'now-showing',
    label: 'Live In Theatres',
    primary: '#ff2432',
    secondary: '#f97316',
    ambientRgba: 'rgba(255, 36, 50, 0.25)',
    secondaryRgba: 'rgba(249, 115, 22, 0.16)',
  },
  'coming-soon': {
    id: 'coming-soon',
    label: 'Future Premieres',
    primary: '#38bdf8',
    secondary: '#818cf8',
    ambientRgba: 'rgba(56, 189, 248, 0.24)',
    secondaryRgba: 'rgba(129, 140, 248, 0.18)',
  },
  categories: {
    id: 'categories',
    label: 'Genre Portals',
    primary: '#a855f7',
    secondary: '#00e5ff',
    ambientRgba: 'rgba(168, 85, 247, 0.24)',
    secondaryRgba: 'rgba(0, 229, 255, 0.16)',
  },
  'my-bookings': {
    id: 'my-bookings',
    label: 'Digital Passes',
    primary: '#10b981',
    secondary: '#d4a853',
    ambientRgba: 'rgba(16, 185, 129, 0.22)',
    secondaryRgba: 'rgba(212, 168, 83, 0.16)',
  },
  'my-list': {
    id: 'my-list',
    label: 'Personal Watchlist',
    primary: '#eab308',
    secondary: '#f43f5e',
    ambientRgba: 'rgba(234, 179, 8, 0.22)',
    secondaryRgba: 'rgba(244, 63, 94, 0.16)',
  },
};

const CATEGORY_THEMES: Record<CategoryId, CinemaTheme> = {
  action: {
    id: 'action',
    label: 'Action & Adventure',
    primary: '#f59e0b',
    secondary: '#ef4444',
    ambientRgba: 'rgba(245, 158, 11, 0.24)',
    secondaryRgba: 'rgba(239, 68, 68, 0.16)',
  },
  animation: {
    id: 'animation',
    label: 'Animation',
    primary: '#f43f5e',
    secondary: '#fb923c',
    ambientRgba: 'rgba(244, 63, 94, 0.26)',
    secondaryRgba: 'rgba(251, 146, 60, 0.16)',
  },
  thriller: {
    id: 'thriller',
    label: 'Thriller',
    primary: '#eab308',
    secondary: '#f59e0b',
    ambientRgba: 'rgba(234, 179, 8, 0.24)',
    secondaryRgba: 'rgba(245, 158, 11, 0.14)',
  },
  scifi: {
    id: 'scifi',
    label: 'Sci-Fi',
    primary: '#00d8ff',
    secondary: '#6366f1',
    ambientRgba: 'rgba(0, 216, 255, 0.24)',
    secondaryRgba: 'rgba(99, 102, 241, 0.18)',
  },
  drama: {
    id: 'drama',
    label: 'Drama',
    primary: '#d4a853',
    secondary: '#a8a29e',
    ambientRgba: 'rgba(212, 168, 83, 0.22)',
    secondaryRgba: 'rgba(168, 162, 158, 0.14)',
  },
  crime: {
    id: 'crime',
    label: 'Crime',
    primary: '#dc2626',
    secondary: '#991b1b',
    ambientRgba: 'rgba(220, 38, 38, 0.26)',
    secondaryRgba: 'rgba(153, 27, 27, 0.16)',
  },
  horror: {
    id: 'horror',
    label: 'Horror',
    primary: '#94a3b8',
    secondary: '#6366f1',
    ambientRgba: 'rgba(148, 163, 184, 0.2)',
    secondaryRgba: 'rgba(99, 102, 241, 0.16)',
  },
  history: {
    id: 'history',
    label: 'History',
    primary: '#d97706',
    secondary: '#b45309',
    ambientRgba: 'rgba(217, 119, 6, 0.24)',
    secondaryRgba: 'rgba(180, 83, 9, 0.16)',
  },
};

export function resolveCinemaTheme(
  section: NavSection,
  categoryId: CategoryId | null
): CinemaTheme {
  if (categoryId && CATEGORY_THEMES[categoryId]) {
    return CATEGORY_THEMES[categoryId];
  }
  return SECTION_THEMES[section] ?? SECTION_THEMES.home;
}
