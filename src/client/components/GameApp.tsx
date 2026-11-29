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
      className="relative flex flex-col min-h-full w-full bg-[#faf8f5] text-zinc-900 dark:bg-[#0b1220] dark:text-slate-100 selection:bg-amber-300 selection:text-zinc-950 touch-pan-y"
      style={{
        backgroundColor: theme === 'dark' ? '#0b1220' : '#faf8f5',
        color: theme === 'dark' ? '#e2e8f0' : '#090d16',
      }}
    >
      <PixelGameBackground dark={theme === 'dark'} />

      <div className="relative z-10 flex flex-col min-h-full w-full">
        <Header />
        <main className="flex-1 w-full">
          <GameBoard />
        </main>
      </div>
    </div>
  );
};
