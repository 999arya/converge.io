/**
 * Converge Game - Expanded View Entry Point
 * Light Mode Only - Minecraft Boxy Aesthetic
 */

import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GameApp } from './components/GameApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameApp />
  </StrictMode>
);
