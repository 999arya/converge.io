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
              <div className="flex items-center gap-1.5">
                <h1 className="font-pixel text-xs sm:text-sm tracking-wider uppercase text-amber-300 drop-shadow-[1px_1px_0_#000]">
                  CONVERGE
                </h1>
                <span className="mc-badge bg-amber-400 text-zinc-950 px-1 py-0.2 font-mono text-[9px] font-black uppercase">
                  DAILY
                </span>
              </div>
              <p className="mc-readable-on-color font-mono text-[10px] sm:text-[11px] font-bold uppercase">
                REDDIT CONNECTION QUEST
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
          className="w-full text-left p-0 border-0 bg-transparent cursor-pointer block select-none touch-manipulation group relative"
          aria-label="Start Game"
        >
          <PixelPalmBanner
            className="mc-card aspect-[200/48] max-h-20 w-full cursor-pointer group-hover:brightness-105 group-active:scale-[0.99] transition-all"
            dark={theme === 'dark'}
          />
          <div className="absolute bottom-2 right-2.5 pointer-events-none opacity-90 group-hover:opacity-100 transition-opacity">
            <span className="mc-badge bg-zinc-950/85 text-amber-300 px-2 py-0.5 font-mono text-[9px] sm:text-[10px] font-bold border border-amber-400/50 shadow-sm backdrop-blur-xs">
              ⚔️ TAP TO PLAY
            </span>
          </div>
        </button>

        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="mc-card bg-white p-1.5 hover:translate-y-[-1px] transition-transform">
            <p className="text-[10px] font-mono font-bold text-zinc-700 dark:text-slate-300 uppercase">Streak</p>
            <p className="font-mono text-[12px] text-amber-800 dark:text-amber-300 font-bold mt-0.5">🔥 {streak}</p>
          </div>
          <div className="mc-card bg-white p-1.5 hover:translate-y-[-1px] transition-transform">
            <p className="text-[10px] font-mono font-bold text-zinc-700 dark:text-slate-300 uppercase">Stars</p>
            <p className="font-mono text-[12px] text-amber-700 dark:text-amber-300 font-bold mt-0.5">⭐ {lifetimeStars}</p>
          </div>
          <div className="mc-card bg-white p-1.5 hover:translate-y-[-1px] transition-transform">
            <p className="text-[10px] font-mono font-bold text-zinc-700 dark:text-slate-300 uppercase">Solved</p>
            <p className="font-mono text-[12px] text-emerald-700 dark:text-emerald-300 font-bold mt-0.5">
              🏆 {totalCompleted}
            </p>
          </div>
          <div className="mc-card bg-white p-1.5 hover:translate-y-[-1px] transition-transform">
            <p className="text-[10px] font-mono font-bold text-zinc-700 dark:text-slate-300 uppercase">Tier</p>
            <p className="font-mono text-[10px] sm:text-[11px] text-purple-700 dark:text-purple-300 font-bold mt-0.5 truncate">
              🛡️ {flairTier}
            </p>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-1 py-2">
        <div className="mc-card flex w-full flex-col items-center justify-center gap-2 bg-white dark:bg-[#16233a] px-3.5 py-3 text-center border-2 border-zinc-950 shadow-[3px_3px_0_#090d16]">
          <div className="flex items-center gap-2">
            <span className="mc-badge bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border-amber-700/40 px-2 py-0.5 font-mono text-[9px] font-bold uppercase">
              📜 Explorer ID
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-slate-400">·</span>
            <span className="font-mono text-[11px] text-purple-700 dark:text-purple-300 font-bold">
              {flairTier}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {avatarUrl && !avatarFailed ? (
              <img
                src={avatarUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                draggable={false}
                onError={() => setAvatarFailed(true)}
                className="h-12 w-12 sm:h-14 sm:w-14 rounded-full object-cover border-2 border-zinc-950 shadow-[2px_2px_0_#090d16]"
              />
            ) : (
              <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-amber-400 border-2 border-zinc-950 shadow-[2px_2px_0_#090d16] flex items-center justify-center text-2xl">
                👤
              </div>
            )}

            <div className="text-left">
              <p
                className="font-mono text-[13px] sm:text-[14px] font-bold text-zinc-900 dark:text-slate-100 leading-tight"
                title={getWelcomeMessage(username)}
              >
                u/
                <span style={{ color: theme === 'dark' ? '#6ee7b7' : '#065f46' }}>
                  {getWelcomeName(username)}
                </span>
              </p>
              <p className="font-mono text-[11px] text-zinc-600 dark:text-slate-300 mt-0.5">
                Ready for today&apos;s connection quest?
              </p>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-auto shrink-0 flex flex-col gap-2 pb-[calc(0.25rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={handleStart}
          className="w-full mc-btn mc-btn-gold py-3 px-4 font-mono text-[12px] sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider animate-btn-glint select-none touch-manipulation active:translate-y-1 relative z-10 shadow-[0_4px_0_#090d16] min-h-[48px]"
        >
          <span>⚔️</span>
          <span>{isCompleted ? "VIEW TODAY'S RESULT" : 'START QUEST'}</span>
          <span>➔</span>
        </button>

        <div className="flex items-center justify-center gap-3 font-mono text-[11px] font-bold text-zinc-700 dark:text-slate-300">
          <button
            type="button"
            className="inline-flex min-h-[40px] items-center hover:text-amber-800 dark:hover:text-amber-300 underline cursor-pointer"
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
            className="inline-flex min-h-[40px] items-center hover:text-amber-800 dark:hover:text-amber-300 underline cursor-pointer"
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
