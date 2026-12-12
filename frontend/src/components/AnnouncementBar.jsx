import { LuSun, LuMoon, LuActivity, LuPause } from 'react-icons/lu';
import { useTheme } from '../context/ThemeContext';

export default function AnnouncementBar() {
  const { darkMode, toggleTheme, isReducedMotion, toggleMotion } = useTheme();

  return (
    <div
      className="bg-[#111111] text-[#F5F5F2] dark:bg-surface dark:text-ink border-b border-grid text-[11px] font-mono tracking-wider uppercase"
      role="region"
      aria-label="Store announcements and display controls"
    >
      <div className="max-w-rail mx-auto px-4 min-h-[38px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="inline-block w-2 h-2 bg-vermilion shrink-0" aria-hidden="true" />
          <p className="truncate">
            64 DISTRICTS DELIVERY · COD / BKASH / NAGAD · BUNDLE UP TO 40% OFF
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? 'Switch to Light Gallery theme' : 'Switch to Dark Gallery theme'}
            className="min-h-[32px] px-2 inline-flex items-center gap-1.5 border border-white/25 dark:border-grid hover:border-white/60 dark:hover:border-ink rounded-control transition-colors cursor-pointer"
          >
            {darkMode ? (
              <>
                <LuSun className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <LuMoon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleMotion}
            aria-label={isReducedMotion ? 'Enable live 3D motion' : 'Enable reduced motion'}
            className="min-h-[32px] px-2 inline-flex items-center gap-1.5 border border-white/25 dark:border-grid hover:border-white/60 dark:hover:border-ink rounded-control transition-colors cursor-pointer"
          >
            {isReducedMotion ? (
              <>
                <LuPause className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Motion: Reduced</span>
              </>
            ) : (
              <>
                <LuActivity className="w-3.5 h-3.5 text-vermilion" aria-hidden="true" />
                <span className="hidden sm:inline">Motion: Live</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
