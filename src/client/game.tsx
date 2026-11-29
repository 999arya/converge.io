/**
 * Converge Game - Expanded View Entry Point
 * Light Mode Only - Minecraft Boxy Aesthetic
 */

import './index.css';

import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Header } from './components/Header';
import { GameBoard } from './components/GameBoard';
import { PixelGameBackground } from './components/PixelArt';
import { sounds } from './utils/sound';
import { useTheme } from './utils/theme';

export const App = () => {
  const theme = useTheme();

  useEffect(() => {
    sounds.prepareBackgroundSound();
  }, []);

  return (
    <StrictMode>
      <div
        className="relative flex flex-col min-h-screen bg-[#faf8f5] text-zinc-900 dark:bg-[#0b1220] dark:text-slate-100 overflow-x-hidden selection:bg-amber-300 selection:text-zinc-950"
        style={{
          backgroundColor: theme === 'dark' ? '#0b1220' : '#faf8f5',
          color: theme === 'dark' ? '#e2e8f0' : '#090d16',
        }}
      >
        {/* Animated Background Scenery: day birds or a calm night beach */}
        <PixelGameBackground dark={theme === 'dark'} />

        <div className="relative z-10 flex flex-col min-h-screen">
          <Header />
          <main className="flex-1 w-full">
            <GameBoard />
          </main>
        </div>
      </div>
    </StrictMode>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
