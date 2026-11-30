export const THREE_STAR_SECONDS = 90;
export const TWO_STAR_SECONDS = 180;

export type PuzzlePost = {
  id: string;
  title: string;
  author: string;
  subreddit: string;
  score: number;
  thumbnailUrl?: string;
  permalink: string;
  content?: string;
  isConnected?: boolean;
};

export type Connection = {
  theme: string;
  explanation: string;
  hint?: string;
  connectedPostIds: string[];
  distractorPostIds: string[];
};

export type DiscoveredCommunity = {
  name: string;
  description: string;
  puzzleDate: string;
};

export type Puzzle = {
  id: string;
  date: string;
  posts: PuzzlePost[];
  connection: Connection;
  subredditQuestions: SubredditQuestion[];
};

export type SubredditQuestion = {
  postId: string;
  correctSubreddit: string;
  options: string[];
  description?: string;
};

export type PublicPuzzlePost = Omit<PuzzlePost, 'subreddit' | 'isConnected'> & {
  subreddit: string;
  isConnected?: undefined;
};

export type PublicSubredditQuestion = Omit<SubredditQuestion, 'correctSubreddit'> & {
  correctSubreddit?: undefined;
};

export type DisplaySubredditQuestion = SubredditQuestion | PublicSubredditQuestion;

export type PublicConnection = Connection;

export type PublicPuzzle = Omit<Puzzle, 'posts' | 'connection' | 'subredditQuestions'> & {
  posts: PublicPuzzlePost[];
  connection: Connection;
  subredditQuestions: PublicSubredditQuestion[];
};

export type PlayerGroup = {
  groupId: number;
  postIds: string[];
};

export type Stage2Answer = {
  postId: string;
  selectedSubreddit: string;
  isCorrect: boolean;
  lockedAt: number;
};

export type GameState =
  | 'INTRO'
  | 'STAGE_1_READY'
  | 'STAGE_1_FIRST_SUBMISSION'
  | 'STAGE_1_SECOND_CHANCE'
  | 'STAGE_1_SUCCESS'
  | 'STAGE_1_FAILED'
  | 'STAGE_2_READY'
  | 'STAGE_2_QUESTION_2'
  | 'STAGE_2_QUESTION_3'
  | 'RESULTS'
  | 'COMPLETED';

export type GameSession = {
  puzzleId: string;
  stage: GameState;
  selectedPostIds: string[];
  stage1Attempts: number;
  stage1Correct: boolean;
  stage2Answers: Stage2Answer[];
  stage2CurrentQuestion: number;
  startedAt: number;
  timerStarted?: boolean;
  completedAt?: number;
  score?: GameScore;
  streak?: number;
};

export type PublicStage2Answer = Omit<Stage2Answer, 'isCorrect'> & {
  isCorrect?: undefined;
};

export type PublicGameSession = Omit<GameSession, 'stage2Answers'> & {
  stage2Answers: PublicStage2Answer[];
};

export type GameScore = {
  connectionSolved: boolean;
  correctSubredditGuesses: number;
  starsEarned: number;
  elapsedMs?: number;
  streak: number;
  totalCompleted: number;
  lifetimeStars: number;
  flairTier: string;
};

export const FLAIR_TIERS = [
  { minPuzzles: 0, tier: 'Novice', label: 'Novice' },
  { minPuzzles: 5, tier: 'Connector', label: 'Connector' },
  { minPuzzles: 15, tier: 'Pattern Seeker', label: 'Pattern Seeker' },
  { minPuzzles: 30, tier: 'Community Explorer', label: 'Community Explorer' },
  { minPuzzles: 60, tier: 'Converger', label: 'Converger' },
] as const;

export type FlairTier = typeof FLAIR_TIERS[number]['tier'];

export function getFlairTier(totalCompleted: number): FlairTier {
  const novice: FlairTier = 'Novice';
  for (let i = FLAIR_TIERS.length - 1; i >= 0; i--) {
    const tier = FLAIR_TIERS[i];
    if (tier && totalCompleted >= tier.minPuzzles) {
      return tier.tier;
    }
  }
  return novice;
}

export function getTodayPuzzleId(): string {
  const now = new Date();
  const isoString = now.toISOString();
  const parts = isoString.split('T');
  const datePart = parts[0];
  return datePart ?? '2026-11-24';
}

export function formatSubreddit(subreddit: string): string {
  return subreddit.startsWith('r/') ? subreddit : `r/${subreddit}`;
}

export function getDailyPuzzleIndex(dateString: string, bankLength: number): number {
  if (bankLength <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < dateString.length; i++) {
    hash = (hash << 5) - hash + dateString.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % bankLength;
}

export function shuffleWithSeed<T>(items: readonly T[], seed: string): T[] {
  const result = [...items];
  let state = getDailyPuzzleIndex(seed, Number.MAX_SAFE_INTEGER) || 1;

  const nextRandom = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(nextRandom() * (index + 1));
    const current = result[index];
    const swap = result[swapIndex];
    if (current !== undefined && swap !== undefined) {
      result[index] = swap;
      result[swapIndex] = current;
    }
  }

  return result;
}

export function getStarsForElapsedMs(elapsedMs: number): 1 | 2 | 3 {
  const seconds = Math.max(0, elapsedMs) / 1000;
  if (seconds < THREE_STAR_SECONDS) return 3;
  if (seconds <= TWO_STAR_SECONDS) return 2;
  return 1;
}

export function formatDuration(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${padNumber(seconds)}`;
}

function padNumber(value: number): string {
  return value.toString().padStart(2, '0');
}

