import './index.css';

import { StrictMode, Suspense, lazy, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  addWebViewModeListener,
  getWebViewMode,
  navigateTo,
  removeWebViewModeListener,
  requestExpandedMode,
  type WebViewMode,
} from '@devvit/web/client';
import type { GetPuzzleResponse } from '../shared/api';
import type { PublicGameSession } from '../shared/gameTypes';
import { getWelcomeMessage, getWelcomeName } from '../shared/welcome';
import { PixelPalmBanner } from './components/PixelArt';
import { ThemeToggle } from './components/ThemeToggle';
import { sounds } from './utils/sound';
import { useTheme } from './utils/theme';

const LazyGameApp = lazy(async () => ({ default: (await import('./components/GameApp')).GameApp }));

type SplashProps = {
  onStart?: (() => void) | undefined;
};

export const Splash = ({ onStart }: SplashProps) => {
  const theme = useTheme();
  const [session, setSession] = useState<PublicGameSession | null>(null);
  const [streak, setStreak] = useState(0);
  const [totalCompleted, setTotalCompleted] = useState(0);
  const [lifetimeStars, setLifetimeStars] = useState(0);
  const [flairTier, setFlairTier] = useState('Novice');
  const [username, setUsername] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const response = await fetch('/api/game/puzzle');
        if (!response.ok) return;
        const data: GetPuzzleResponse = await response.json();
        if (active) {
          setSession(data.session ?? null);
          setStreak(data.streak);
          setTotalCompleted(data.totalCompleted);
          setLifetimeStars(data.lifetimeStars);
          setFlairTier(data.flairTier);
          setUsername(data.username ?? null);
          setAvatarUrl(data.avatarUrl ?? null);
        }
      } catch {
        // Stats stay at their defaults if the feed preview cannot load.
      }
    };

    void loadData();
    return () => {
      active = false;
    };
  }, []);

  const isCompleted = Boolean(
    session?.completedAt || session?.stage === 'COMPLETED' || session?.score
  );

  const handleStart = (e: MouseEvent<HTMLButtonElement>) => {
    try {
      sounds.prepareBackgroundSound();
      sounds.startBackgroundSound();
      sounds.playSelect();
    } catch {
      // Audio playback restrictions on mobile must never block game launch
    }

    // Some Reddit clients only honor the no-entry expansion, while others only
    // open the dedicated `game` entrypoint when it is provided. Request both
    // synchronously from the trusted click so either path can open the full game.
    try {
      // @ts-expect-error The runtime supports omitting `entry`; the published type does not.
      requestExpandedMode(e.nativeEvent);
    } catch (error) {
      console.warn('Current web view expansion failed:', error);
    }

    try {
      requestExpandedMode(e.nativeEvent, 'game');
    } catch (error) {
      console.warn('Dedicated game entry expansion failed:', error);
    }

    onStart?.();
  };

  return (
    <div
      className="flex flex-col h-full min-h-screen gap-2 bg-[#faf8f5] bg-pixel-grid p-2.5 sm:p-4 text-zinc-900 dark:bg-[#0b1220] dark:text-slate-100 box-border overflow-hidden"
      style={{
        backgroundColor: theme === 'dark' ? '#0b1220' : '#faf8f5',
        color: theme === 'dark' ? '#e2e8f0' : '#090d16',
      }}
    >
      <div className="flex flex-col gap-2 shrink-0">
        <div className="mc-card bg-emerald-700 text-white p-2.5 sm:p-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-amber-400 text-zinc-950 border-2 border-zinc-950 shadow-[2px_2px_0_#090d16] flex items-center justify-center font-pixel text-xs font-black">
              C
            </div>
            <div>
              <h1 className="font-pixel text-xs sm:text-sm tracking-wider uppercase text-amber-300 drop-shadow-[1px_1px_0_#000]">
                CONVERGE
              </h1>
              <p className="mc-readable-on-color text-[9px] font-mono uppercase">
                DAILY REDDIT DISCOVERY QUEST
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle />
          </div>
        </div>

        <button
          type="button"
          onClick={handleStart}
          className="w-full text-left p-0 border-0 bg-transparent cursor-pointer block select-none touch-manipulation group"
          aria-label="Start Game"
        >
          <PixelPalmBanner
            className="mc-card aspect-[200/48] max-h-20 w-full cursor-pointer group-hover:brightness-105 group-active:scale-[0.99] transition-transform"
            dark={theme === 'dark'}
          />
        </button>

        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="mc-card bg-white p-1.5">
            <p className="text-[9px] font-mono text-zinc-900 dark:text-slate-100 uppercase">Streak</p>
            <p className="font-pixel text-[11px] text-amber-800 dark:text-amber-300 font-bold mt-0.5">🔥{streak}</p>
          </div>
          <div className="mc-card bg-white p-1.5">
            <p className="text-[9px] font-mono text-zinc-900 dark:text-slate-100 uppercase">Stars</p>
            <p className="font-pixel text-[11px] text-amber-700 dark:text-amber-300 font-bold mt-0.5">⭐{lifetimeStars}</p>
          </div>
          <div className="mc-card bg-white p-1.5">
            <p className="text-[9px] font-mono text-zinc-900 dark:text-slate-100 uppercase">Solved</p>
            <p className="font-pixel text-[11px] text-emerald-700 font-bold mt-0.5">
              {totalCompleted}
            </p>
          </div>
          <div className="mc-card bg-white p-1.5">
            <p className="text-[9px] font-mono text-zinc-900 dark:text-slate-100 uppercase">Tier</p>
            <p className="font-pixel text-[8px] text-purple-800 dark:text-purple-300 font-bold mt-1 truncate">
              {flairTier}
            </p>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-1 py-2">
        <div className="mc-card flex w-full items-center justify-center gap-2.5 bg-white px-3 py-2 text-center">
          {avatarUrl && !avatarFailed ? (
            <img
              src={avatarUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              draggable={false}
              onError={() => setAvatarFailed(true)}
              className="h-8 w-8 shrink-0 rounded-full border-2 border-zinc-950 bg-amber-100 object-cover shadow-[2px_2px_0_#090d16] sm:h-9 sm:w-9"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-zinc-950 bg-amber-100 font-pixel text-[11px] text-zinc-950 shadow-[2px_2px_0_#090d16] sm:h-9 sm:w-9"
            >
              👤
            </span>
          )}

          <p
            className="font-mono text-[12px] font-semibold leading-snug text-zinc-800 dark:text-slate-200 sm:text-[13px]"
            title={getWelcomeMessage(username)}
          >
            Hey{' '}
            <span
              className="font-bold"
              style={{ color: theme === 'dark' ? '#6ee7b7' : '#065f46' }}
            >
              {getWelcomeName(username)}
            </span>{' '}
            — ready to make it spotless?
          </p>
        </div>
      </div>

      <footer className="mt-auto shrink-0 flex flex-col gap-2 pb-1">
        <button
          type="button"
          onClick={handleStart}
          className="w-full mc-btn mc-btn-gold py-3 px-4 text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider animate-pulse-gold select-none touch-manipulation active:translate-y-1 relative z-10 shadow-[0_4px_0_#090d16] min-h-[48px]"
        >
          <span>⚔️</span>
          <span>{isCompleted ? "VIEW TODAY'S RESULT" : 'START GAME'}</span>
          <span>➔</span>
        </button>

        <div className="flex items-center justify-center gap-3 text-[10px] font-mono text-zinc-900 dark:text-slate-100">
          <button
            type="button"
            className="hover:text-amber-800 dark:hover:text-amber-300 underline cursor-pointer"
            onClick={() => {
              sounds.playClick();
              navigateTo('https://developers.reddit.com/docs');
            }}
          >
            Devvit Docs
          </button>
          <span>·</span>
          <button
            type="button"
            className="hover:text-amber-800 dark:hover:text-amber-300 underline cursor-pointer"
            onClick={() => {
              sounds.playClick();
              navigateTo('https://www.reddit.com/r/Devvit');
            }}
          >
            r/Devvit
          </button>
        </div>
      </footer>
    </div>
  );
};

const App = () => {
  const [expanded, setExpanded] = useState(() => getWebViewMode() === 'expanded');

  useEffect(() => {
    sounds.prepareBackgroundSound();
  }, []);

  useEffect(() => {
    const update = (mode: WebViewMode) => {
      setExpanded(mode === 'expanded');
      if (mode === 'expanded') {
        sounds.startBackgroundSound();
      }
    };
    const updateFromGlobal = () => update(getWebViewMode());

    addWebViewModeListener(update);
    window.addEventListener('focus', updateFromGlobal);

    return () => {
      removeWebViewModeListener(update);
      window.removeEventListener('focus', updateFromGlobal);
    };
  }, []);

  if (expanded) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#071426] font-pixel text-xs uppercase text-[#FFC247]">
            Loading Converge...
          </div>
        }
      >
        <LazyGameApp />
      </Suspense>
    );
  }

  return <Splash onStart={() => setExpanded(true)} />;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
