# Converge - Daily Puzzle Game for Reddit

Converge is a Devvit Web interactive post where players find the hidden connection between five Reddit posts, then identify the source subreddit for each connected post.

## Game Loop

Each daily puzzle contains:

- 5 Reddit posts
- 3 connected posts
- 2 distractors
- 2 stages
- Maximum 3 stars

### Timing and stars

- The timer starts when the expanded game loads and stops when the third Stage 2 answer is saved.
- A large HUD above both stages shows the running clock, the current star estimate, and how long is left before the next tier.
- The same timer covers both stages: under 1:30 earns 3 stars, 1:30 to 3:00 earns 2 stars, and anything over 3:00 earns 1 star.
- Stars are based only on completion time; subreddit correctness is still tracked separately in the reveal and share text.

### Stage 1: Find the connection

- The player selects exactly 3 posts. There is no submit button — the answer checks automatically on the third selection.
- The result appears in a popup for 10 seconds (or until **OK** is tapped), showing how many selected posts were connected.
- Attempts are unlimited: the popup closes, the selection clears, and the player can try a different combination.
- Stage 1 ends only when the correct three posts are found.

### Stage 2: Identify source subreddits

- For each connected post, the player chooses from 3 subreddit options.
- Each tap saves the answer immediately; there is no final reveal button.
- The first two answers can be changed by tapping another option. The third answer automatically finalizes the quest and opens the results.
- Results open with a treasure chest reveal and golden stars before the score breakdown.
- Correctness stays hidden until results are revealed.

### Replay and practice

- Wrong Stage 1 attempts clear the selection after the popup, and a **Replay Daily Challenge** button appears on the results screen.
- Replay clears only the current puzzle session and restarts the timer. Daily stars, streak, and totals are still awarded at most once per day.
- `src/shared/gameConfig.ts` keeps replay enabled for playtesting and Stage 1 attempts unlimited. Change `DEV_REPLAY_ENABLED` and `STAGE1_ATTEMPT_CAP` only when shipping the production three-attempt rule.

## Project Structure

```
src/
├── client/
│   ├── components/
│   │   ├── GameBoard.tsx
│   │   ├── Header.tsx
│   │   └── PostCard.tsx
│   ├── hooks/useGame.ts
│   ├── game.tsx
│   └── splash.tsx
├── server/
│   ├── core/puzzleStore.ts
│   ├── routes/gameApi.ts
│   └── index.ts
└── shared/
    ├── api.ts
    ├── gameConfig.ts
    └── gameTypes.ts
```

Puzzle data lives in `src/server/core/puzzleStore.ts`. Puzzles are seeded into KV automatically on first access and on app install, so no manual seed command is needed.

During seeding, each hand-curated puzzle slot is replaced with a real Reddit post found via the Reddit API. Only safe posts with Reddit-hosted thumbnails are used, so cards show actual Reddit media. This requires the `reddit` permission in `devvit.json`.

## API Endpoints

- `GET /api/game/puzzle` - Load the public puzzle and session.
- `POST /api/game/start` - Start the scoring timer when the expanded game opens.
- `POST /api/game/stage1` - Submit the 3-post selection.
- `POST /api/game/stage2` - Save or replace one subreddit answer.
- `POST /api/game/replay` - Clears the current puzzle session for a replay.
- `POST /api/game/finalize` - Finalize score and return the reveal.
- `GET /api/game/streak` - Load streak, completed count, and flair.
- `POST /api/game/seed` - Re-seed puzzles manually if needed.

## Progression

Flair is based on completed daily puzzles:

| Completed puzzles | Flair |
|---:|---|
| 1 | Novice |
| 5 | Connector |
| 15 | Pattern Seeker |
| 30 | Community Explorer |
| 60 | Converger |

A completed attempt counts even with wrong answers. Missing a day resets the streak.

## Development

```bash
npm install
npm run dev
npm run type-check
npm run lint
npm run build
npm run test:unit
```

Playtest URL:

```
https://www.reddit.com/r/converge_io_dev/?playtest=converge-io
```
