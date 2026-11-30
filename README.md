# Converge (`converge.io`)

> **Daily Reddit Discovery Quest** — A retro Minecraft/GoaBuilds inspired interactive puzzle experience built for Reddit with Devvit Web.

![Devvit Web](https://img.shields.io/badge/Platform-Devvit%20Web-FF4500?style=for-the-badge&logo=reddit&logoColor=white)
![React 19](https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS 4](https://img.shields.io/badge/Styling-Tailwind%20CSS%204-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Hono](https://img.shields.io/badge/Backend-Hono%20%2B%20Redis-E36002?style=for-the-badge&logo=hono&logoColor=white)

---

## Overview

**Converge** is a daily social puzzle quest executed directly inside Reddit feeds and modal expanded views. Players uncover the hidden cultural, topical, or thematic connection linking three distinct Reddit posts, filter out distractors, and deduce the native subreddit community ("biome") where each post originated.

Designed with an authentic **GoaBuilds & Minecraft boxy pixel-art aesthetic**, Converge features zero-asset procedural chiptune audio, deterministic daily puzzle rotation, and responsive mobile-first touch navigation.

---

## Core Gameplay Loop

Every calendar day brings a new synchronized challenge:

- **5 Real Reddit Posts**: Extracted and verified through Reddit's live API with authentic post media, authors, and upvote scores.
- **3 Connected Posts**: Share an overarching secret theme (e.g., *Cryptids of the Deep*, *Forgotten Space Missions*, *Vintage Analog Tech*).
- **2 Distractor Posts**: Thematically adjacent decoy posts designed to challenge pattern recognition.
- **Speed & Precision Scoring**: Earn up to **3 Gold Stars** depending on completion duration and accuracy.

```
┌─────────────────────────────────────────────────────────────────┐
│                           GAME FLOW                             │
└─────────────────────────────────────────────────────────────────┘
                               │
               ┌───────────────▼───────────────┐
               │   INLINE FEED PREVIEW         │
               │   Daily Stats & Quest Banner  │
               └───────────────┬───────────────┘
                               │ Tap "START GAME"
               ┌───────────────▼───────────────┐
               │   STAGE 1: FIND CONNECTION    │
               │   Select 3 of 5 Reddit Posts  │
               └───────────────┬───────────────┘
                               │ Submit Connection
               ┌───────────────▼───────────────┐
               │   STAGE 2: NAME THE BIOMES    │
               │   Identify Origin Subreddits  │
               └───────────────┬───────────────┘
                               │ Reveal Final Lore
               ┌───────────────▼───────────────┐
               │   REWARD: TREASURE CHEST      │
               │   Animated Stars, XP & Share  │
               └───────────────────────────────┘
```

### Stage 1: Find the Connection
- The player selects exactly 3 cards from the 5 displayed artifacts.
- Clicking **Submit Connection ➔** verifies the selection against the daily puzzle vault.
- Real-time feedback guides the player with the number of correct matches.
- Attempts are unlimited — players can strategize, inspect clues, and reselect until all three connected posts are discovered.

### Stage 2: Identify Source Subreddits
- For each connected artifact, players choose the correct origin community from 3 curated options.
- Selections save instantly to Redis session storage. Answers remain editable until finalized.
- Once all three biomes are chosen, players unlock the final reveal.

### Reward: The Pixel Treasure Chest
- Completing the quest triggers the animated 3D **Pixel Treasure Chest Reveal**.
- The chest shakes, hinges open backwards, bursts with radiant god-rays, and releases glowing pixel stars.
- Displays speed time, streak count, lifetime stars, and a formatted **Share to Reddit** clipboard generator for community discussion.

---

## Technical Highlights

### 1. Perpetual Deterministic Puzzle Engine
A deterministic hash rotation engine (`getDailyPuzzleIndex`) synchronizes global calendar dates with the puzzle bank. Every player across the world gets the exact same daily challenge synchronously, ensuring fresh content indefinitely without manual intervention.

### 2. Zero-Asset Web Audio Chiptune Engine
All auditory feedback is synthesized on the fly via the Web Audio API without external audio asset downloads:
- Custom square and sawtooth wave oscillators for clicks, selections, and error rattles.
- Multi-tone pentatonic fanfare on quest completion.
- Seamless ambient audio loop with background lifecycle suspension and mobile gesture resume.

### 3. Pixel-Crisp GoaBuilds UI System
- Hand-drawn SVG pixel-art components using `shapeRendering="crispEdges"`:
  - Swaying coastal palm trees with daylight and midnight variants.
  - Animated multi-variant flying birds (seagulls, parrots, bluebirds) with stepped wing flaps.
  - 3D Pixel Treasure Chest with metallic corner bands, rivet studs, gold latch, and overflowing gems.
  - Drifting pixel clouds, retro sun, and crescent moon.
- 3D extruded Minecraft-style buttons (`mc-btn`) and beveled inventory slots (`mc-slot`).

### 4. Native Reddit Mobile & Desktop Polish
- Standardized for both Devvit inline feed mode (`splash-final.html`) and expanded view (`game-final.html`).
- Mobile touch-scrolling engine with `-webkit-overflow-scrolling: touch` and `touch-action: pan-y`.
- Widescreen desktop layout with floating HUD controls and high-resolution card breathing room.
- Dynamic dark/light theme switching with instant localStorage persistence.

---

## Progression & Player Flair

Player progression persists across sessions in Redis KV storage:

| Completed Quests | Flair Title | Badge Tier |
|:---:|---|:---:|
| 1 | **Novice** | 🥉 Bronze |
| 5 | **Connector** | 🥈 Silver |
| 15 | **Pattern Seeker** | 🥇 Gold |
| 30 | **Community Explorer** | 💎 Platinum |
| 60+ | **Converger** | 👑 Master |

*Completing a daily quest maintains your active streak. Missing a day resets the active streak counter.*

---

## Project Structure

```
converge.io/
├── devvit.json                     # Devvit app manifest & entrypoint bindings
├── vite.config.ts                  # Vite build configuration (multi-page client)
├── eslint.config.js                # ESLint configuration
├── tools/                          # Shared, client, and server TypeScript configs
├── src/
│   ├── client/
│   │   ├── splash-final.html       # Inline feed post HTML entrypoint
│   │   ├── game-final.html         # Expanded modal game HTML entrypoint
│   │   ├── splash.tsx              # Inline preview component & game transition
│   │   ├── game.tsx                # Standalone expanded game entrypoint
│   │   ├── index.css               # Tailwind CSS 4, GoaBuilds boxy design system, & animations
│   │   ├── components/
│   │   │   ├── GameApp.tsx         # Main game container & pixel backdrop
│   │   │   ├── GameBoard.tsx       # Quest stages, timer HUD, and results screen
│   │   │   ├── Header.tsx          # Title, streak badges, audio toggle, & theme switch
│   │   │   ├── PostCard.tsx        # 3D interactive Reddit post cards
│   │   │   ├── PixelArt.tsx        # SVG pixel renderers (chest, palms, birds, sky)
│   │   │   └── ThemeToggle.tsx     # Light/Dark mode switcher
│   │   ├── hooks/
│   │   │   └── useGame.ts          # Central game state management & server synchronization
│   │   └── utils/
│   │       ├── sound.ts            # Procedural Web Audio API sound effects & ambient player
│   │       └── theme.ts            # Theme detection, localStorage sync, & DOM class applier
│   ├── server/
│   │   ├── index.ts                # Main Hono server & Devvit Web handler
│   │   ├── core/
│   │   │   ├── post.ts             # Custom post submission helper
│   │   │   └── puzzleStore.ts      # Redis KV puzzle retrieval, daily rotation, & streak store
│   │   └── routes/
│   │       ├── gameApi.ts          # Core game endpoints (puzzle, stage1, stage2, finalize)
│   │       ├── api.ts              # System health & initialization routes
│   │       ├── menu.ts             # Moderator post creation actions
│   │       ├── forms.ts            # Devvit form handlers
│   │       └── triggers.ts         # App install and life-cycle triggers
│   └── shared/
│       ├── api.ts                  # End-to-end tRPC / JSON request & response contracts
│       ├── gameConfig.ts           # Game balance constants & configuration flags
│       ├── gameTypes.ts            # Game domain types, flair tiers, & daily puzzle indexer
│       ├── gameTypes.test.ts       # Automated unit tests for puzzle engine & formatting
│       ├── welcome.ts              # Personalized player greetings
│       └── welcome.test.ts         # Automated unit tests for greeting formatters
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/game/puzzle` | Fetches active daily puzzle, user session, streak, and flair tier |
| `POST` | `/api/game/start` | Initiates quest scoring timer upon opening expanded view |
| `POST` | `/api/game/stage1` | Submits and verifies the 3-post connection guess |
| `POST` | `/api/game/stage2` | Saves or updates a subreddit biome selection |
| `POST` | `/api/game/finalize` | Finalizes duration, calculates star score, updates streak, and returns lore |
| `POST` | `/api/game/replay` | Resets current session state for testing (when enabled) |
| `GET` | `/api/game/streak` | Queries current player streak and completed quest stats |
| `POST` | `/api/game/seed` | Manually seeds or refreshes the KV puzzle bank |

---

## Development & Verification

### Prerequisites
- **Node.js**: v22.x or later
- **npm**: v10.x or later
- **Devvit CLI**: `@devvit/web`

### Commands

```bash
# Install dependencies
npm install

# Run TypeScript compilation checks across client, server, and shared
npm run test:types

# Run native automated unit test suite
npm run test:unit

# Run linter
npm run lint

# Build production assets for Devvit deployment
npm run build
```

---

## License

Created for the Reddit Devvit developer community. Built with clean code, type safety, and zero external runtime dependencies.
