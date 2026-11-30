import { useEffect, useRef, useState } from 'react';
import { useGame } from '../hooks/useGame';
import { sounds } from '../utils/sound';
import { ThemeToggle } from './ThemeToggle';

export const Header = () => {
  const { streak, totalCompleted, flairTier } = useGame();
  const [muted, setMuted] = useState(() => sounds.getMuted());
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const instructionsTriggerRef = useRef<HTMLButtonElement>(null);
  const instructionsCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!instructionsOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setInstructionsOpen(false);
      instructionsTriggerRef.current?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    instructionsCloseRef.current?.focus();

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [instructionsOpen]);

  const closeInstructions = () => {
    sounds.playClick();
    setInstructionsOpen(false);
    instructionsTriggerRef.current?.focus();
  };

  const handleToggleSound = () => {
    if (!muted) {
      sounds.playClick();
    }
    const nextMuted = sounds.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      sounds.playSelect();
    }
  };

  const getTierTarget = (completed: number): { current: number; max: number; nextName: string } => {
    if (completed < 5) return { current: completed, max: 5, nextName: 'Connector' };
    if (completed < 15) return { current: completed - 5, max: 10, nextName: 'Pattern Seeker' };
    if (completed < 30) return { current: completed - 15, max: 15, nextName: 'Community Explorer' };
    if (completed < 60) return { current: completed - 30, max: 30, nextName: 'Converger' };
    return { current: 60, max: 60, nextName: 'Max Level' };
  };

  const xp = getTierTarget(totalCompleted);
  const xpPercent = Math.min(100, Math.round((xp.current / xp.max) * 100));

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-[#101927] border-b-2 border-zinc-950 shadow-[0_3px_0_#090d16] px-3 sm:px-6 py-2.5">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-9 sm:h-9 bg-amber-400 text-zinc-950 border-2 border-zinc-950 shadow-[2px_2px_0_#090d16] flex items-center justify-center font-pixel text-xs sm:text-sm font-black select-none transform hover:-rotate-3 transition-transform">
            C
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-pixel text-xs sm:text-sm tracking-wider text-zinc-950 dark:text-slate-100 uppercase select-none">
                CONVERGE
              </h1>
            </div>
            <p className="text-[10px] font-mono text-zinc-900 dark:text-slate-100">
              DAILY REDDIT PUZZLE
            </p>
          </div>
        </div>

        <div className="hidden md:flex flex-col items-center min-w-[200px] max-w-[260px] flex-1 px-4">
          <div className="w-full flex items-center justify-between text-[10px] font-mono mb-1 text-zinc-900 dark:text-slate-100 font-bold uppercase">
            <span>Tier: {flairTier}</span>
            <span>
              {xp.current}/{xp.max} XP
            </span>
          </div>
          <div className="w-full mc-xp-container" title={`${xpPercent}% to ${xp.nextName}`}>
            <div className="mc-xp-fill" style={{ width: `${xpPercent}%` }} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            ref={instructionsTriggerRef}
            type="button"
            onClick={() => {
              sounds.playClick();
              setInstructionsOpen(true);
            }}
            className="mc-btn mc-btn-dark min-h-[40px] min-w-[40px] px-2.5 font-mono text-[11px] font-bold uppercase flex items-center gap-1.5"
            title="How to play"
            aria-label="How to play"
          >
            <span>ℹ️</span>
            <span>Help</span>
          </button>

          <div
            className="mc-badge bg-amber-100 text-amber-900 dark:text-amber-100 px-2.5 py-1 text-[10px] sm:text-xs font-bold"
            title="Current Daily Streak"
          >
            <span>🔥</span>
            <span>{streak}</span>
          </div>

          <button
            type="button"
            onClick={handleToggleSound}
            className={`mc-btn w-8 h-8 text-xs p-0 flex items-center justify-center transition-colors ${
              muted ? 'mc-btn-slate' : 'mc-btn-gold'
            }`}
            title={muted ? 'Unmute 8-bit sound effects' : 'Mute 8-bit sound effects'}
            aria-label={muted ? 'Unmute 8-bit sound effects' : 'Mute 8-bit sound effects'}
          >
            <span>{muted ? '🔇' : '🔊'}</span>
          </button>

          <ThemeToggle />
        </div>
      </div>

      {instructionsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={closeInstructions}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="converge-how-to-play-title"
            className="mc-card w-full max-w-md bg-white dark:bg-[#16233a] p-4 sm:p-5 text-zinc-900 dark:text-slate-100 border-3 border-zinc-950 shadow-[6px_6px_0_#090d16]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b-2 border-zinc-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span className="text-xl">📜</span>
                <h2
                  id="converge-how-to-play-title"
                  className="font-pixel text-xs sm:text-sm uppercase tracking-wide text-amber-800 dark:text-amber-300"
                >
                  Expedition Rules
                </h2>
              </div>
              <button
                ref={instructionsCloseRef}
                type="button"
                onClick={closeInstructions}
                className="mc-btn mc-btn-slate min-h-[36px] min-w-[36px] font-mono text-sm font-bold p-0"
                aria-label="Close instructions"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="mc-slot p-2.5 flex items-start gap-3 bg-zinc-50 dark:bg-slate-900/60">
                <span className="mc-badge bg-amber-400 text-zinc-950 px-2 py-0.5 font-mono text-xs font-black shrink-0">
                  1
                </span>
                <div className="text-xs sm:text-[13px] font-body leading-relaxed">
                  <strong className="font-mono text-zinc-950 dark:text-amber-300 uppercase block mb-0.5">
                    🧩 Uncover The Link
                  </strong>
                  Find the 3 posts sharing a hidden theme. 2 posts are distractors. Unlimited attempts!
                </div>
              </div>

              <div className="mc-slot p-2.5 flex items-start gap-3 bg-zinc-50 dark:bg-slate-900/60">
                <span className="mc-badge bg-sky-500 text-white px-2 py-0.5 font-mono text-xs font-black shrink-0">
                  2
                </span>
                <div className="text-xs sm:text-[13px] font-body leading-relaxed">
                  <strong className="font-mono text-zinc-950 dark:text-sky-300 uppercase block mb-0.5">
                    🔍 Name The Biome
                  </strong>
                  Match each discovered post to its home subreddit community.
                </div>
              </div>

              <div className="mc-slot p-2.5 flex items-start gap-3 bg-zinc-50 dark:bg-slate-900/60">
                <span className="mc-badge bg-emerald-600 text-white px-2 py-0.5 font-mono text-xs font-black shrink-0">
                  3
                </span>
                <div className="text-xs sm:text-[13px] font-body leading-relaxed">
                  <strong className="font-mono text-zinc-950 dark:text-emerald-300 uppercase block mb-0.5">
                    ⭐ Claim Your Stars
                  </strong>
                  Earn up to 3 stars based on speed and accuracy. Grow your daily streak and tier!
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={closeInstructions}
              className="mc-btn mc-btn-gold w-full mt-4 min-h-[44px] py-2.5 font-mono text-[12px] font-bold uppercase tracking-wider animate-btn-glint"
            >
              Ready For The Quest! ➔
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
