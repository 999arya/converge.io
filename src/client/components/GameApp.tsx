/**
 * Shared shell for the expanded game view.
 * Used by the dedicated game entrypoint and by the splash entrypoint when it is
 * expanded in place, so the same audio element survives the mode change.
 */

import { useEffect } from 'react';
import { GameBoard } from './GameBoard';
import { Header } from './Header';
import { PixelGameBackground } from './PixelArt';
import { sounds } from '../utils/sound';
import { useTheme } from '../utils/theme';

export const GameApp = () => {
  const theme = useTheme();

  useEffect(() => {
    sounds.prepareBackgroundSound();
  }, []);

  return (
    <div
      className="relative flex flex-col min-h-screen bg-[#faf8f5] text-zinc-900 dark:bg-[#0b1220] dark:text-slate-100 overflow-x-hidden selection:bg-amber-300 selection:text-zinc-950"
      style={{
        backgroundColor: theme === 'dark' ? '#0b1220' : '#faf8f5',
        color: theme === 'dark' ? '#e2e8f0' : '#090d16',
      }}
    >
      <PixelGameBackground dark={theme === 'dark'} />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 w-full">
          <GameBoard />
        </main>
      </div>
    </div>
  );
};
