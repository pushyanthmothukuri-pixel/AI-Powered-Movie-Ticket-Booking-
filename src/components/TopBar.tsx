import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronDown,
  LogIn,
  LogOut,
  Search,
  Settings,
  Sparkles,
  Ticket,
  User,
} from 'lucide-react';
import { NavSection } from '../types/cinema';

interface TopBarProps {
  onGoHome: () => void;
  onOpenSearch: () => void;
  onSelectSection: (section: NavSection) => void;
  onOpenAccountSettings: () => void;
  onOpenAdminStudio: () => void;
  userName: string;
  isSignedIn: boolean;
  onToggleSignIn: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onGoHome,
  onOpenSearch,
  onSelectSection,
  onOpenAccountSettings,
  onOpenAdminStudio,
  userName,
  isSignedIn,
  onToggleSignIn,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex h-[74px] sm:h-[86px] lg:h-[94px] items-center justify-between gap-3 bg-gradient-to-b from-[#09090c]/88 via-[#09090c]/42 to-transparent px-4 sm:px-6 md:pl-[96px] lg:pl-[256px] lg:pr-8 pointer-events-none">
      {/* Mobile Left Search Button */}
      <div className="flex md:hidden shrink-0 items-center pointer-events-auto">
        <button
          onClick={onOpenSearch}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/80 hover:text-white transition-colors"
          aria-label="Open search"
        >
          <Search className="h-4 w-4 stroke-[1.6]" />
        </button>
      </div>

      {/* Responsive Centered Cinema Brand Wordmark — scales smoothly across all screens */}
      <div className="pointer-events-auto flex flex-1 min-w-0 items-center justify-center px-1 sm:px-4">
        <button
          onClick={onGoHome}
          className="group flex flex-col items-center focus:outline-none cursor-pointer"
          aria-label="CINE GO Home"
        >
          <span className="font-cinema whitespace-nowrap select-none text-[clamp(1.65rem,4.7vw,4.35rem)] font-extrabold leading-none tracking-[0.16em] sm:tracking-[0.24em] lg:tracking-[0.32em] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] transform-gpu">
            <span className="bg-gradient-to-b from-white via-[#f5f5f7] to-[#b8b9c6] bg-clip-text text-transparent drop-shadow-[0_2px_18px_rgba(255,255,255,0.22)]">
              CINE{' '}
            </span>
            <span className="bg-gradient-to-b from-[#ff3b45] via-[#e50914] to-[#a60710] bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(229,9,20,0.65)]">
              GO
            </span>
          </span>
          <span
            aria-hidden="true"
            className="mt-1 h-[1.5px] w-3/4 max-w-[340px] rounded-full bg-gradient-to-r from-transparent via-[#e50914]/75 to-transparent opacity-80 transition-all duration-300 group-hover:w-full group-hover:via-[#d4a853]"
          />
        </button>
      </div>

      {/* Right User Profile Area */}
      <div
        ref={dropdownRef}
        className="relative shrink-0 pointer-events-auto"
      >
        <button
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="group flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-white/[0.05] cursor-pointer focus:outline-none"
          aria-expanded={dropdownOpen}
          aria-haspopup="menu"
        >
          <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-zinc-700 via-zinc-800 to-black shadow-inner">
            {isSignedIn ? (
              <span className="text-xs font-semibold tracking-wider text-white/90">
                {userName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
            ) : (
              <User className="h-4 w-4 text-white/60" />
            )}
            <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#0b0b0f] bg-emerald-400" />
          </div>

          <span className="hidden sm:inline text-[15px] font-normal tracking-[0.02em] text-white/85 group-hover:text-white transition-colors">
            {isSignedIn ? userName : 'Guest Pass'}
          </span>

          <ChevronDown
            className={`h-3.5 w-3.5 text-white/45 transition-transform duration-200 ${
              dropdownOpen ? 'rotate-180 text-white/80' : ''
            }`}
          />
        </button>

        <AnimatePresence>
          {dropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 mt-2.5 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#121218]/95 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
              role="menu"
            >
              <div className="border-b border-white/[0.07] px-3 py-2.5">
                <p className="text-sm font-medium text-white">
                  {isSignedIn ? userName : 'Guest Viewer'}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-white/50">
                  <Sparkles className="h-3 w-3 text-[#d4a853]" />
                  <span>
                    {isSignedIn ? 'CINE GO Noir Member' : 'Sign in for AI picks'}
                  </span>
                </p>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onSelectSection('my-bookings');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] text-white/80 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                  role="menuitem"
                >
                  <Ticket className="h-4 w-4 text-white/55" />
                  <span>My Bookings</span>
                </button>

                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenAccountSettings();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] text-white/80 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                  role="menuitem"
                >
                  <Settings className="h-4 w-4 text-white/55" />
                  <span>Account Settings</span>
                </button>

                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenAdminStudio();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] text-[#e9c478] hover:bg-white/[0.06] transition-colors cursor-pointer"
                  role="menuitem"
                >
                  <BarChart3 className="h-4 w-4 text-[#d4a853]" />
                  <span>Admin Studio &amp; QR Gate</span>
                </button>
              </div>

              <div className="border-t border-white/[0.07] pt-1">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onToggleSignIn();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] text-white/80 hover:bg-[#e50914]/15 hover:text-[#ff5d65] transition-colors cursor-pointer"
                  role="menuitem"
                >
                  {isSignedIn ? (
                    <>
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Logout</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
