import { useEffect, useState } from 'react';
import { navigateTo, showToast } from '@devvit/web/client';
import { DEV_REPLAY_ENABLED } from '../../shared/gameConfig';
import { formatSubreddit } from '../../shared/gameTypes';
import type {
  GameScore,
  PublicGameSession,
  PublicPuzzle,
  PublicPuzzlePost,
  Puzzle,
  PuzzlePost,
} from '../../shared/gameTypes';
import { useGame } from '../hooks/useGame';
import { PixelLoadingScenery, PixelPalmBanner } from './PixelArt';
import { PostCard } from './PostCard';
import { sounds } from '../utils/sound';
import { useTheme } from '../utils/theme';

function isFullPuzzle(value: PublicPuzzle | Puzzle): value is Puzzle {
  return Boolean(value.connection.theme && value.connection.theme !== '???');
}

const padTime = (value: number): string => value.toString().padStart(2, '0');

const getNextQuestIn = (): string => {
  const now = new Date();
  const nextUtcMidnight = new Date(now);
  nextUtcMidnight.setUTCHours(24, 0, 0, 0);

  const seconds = Math.max(0, Math.floor((nextUtcMidnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return `${padTime(hours)}:${padTime(minutes)}:${padTime(seconds % 60)}`;
};

const QuestSteps = ({ current }: { current: 1 | 2 | 3 }) => {
  const steps = ['Find connection', 'Name communities', 'Results'];

  return (
    <div
      className="mc-card mb-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 p-2 text-center text-[10px] font-mono font-bold uppercase leading-tight text-zinc-900 dark:text-slate-100 sm:text-[11px]"
      aria-label="Quest progress"
    >
      {steps.map((label, index) => {
        const step = index + 1;
        const active = step === current;
        const done = step < current;

        return (
          <span key={label} className="flex items-center gap-1.5">
            <span
              className={`mc-badge px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                active
                  ? 'bg-amber-400 text-zinc-950'
                  : done
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-200 text-zinc-700 dark:bg-slate-700 dark:text-slate-200'
              }`}
            >
              {done ? '✓' : step}
            </span>
            <span className={active ? 'text-amber-800 dark:text-amber-300' : ''}>{label}</span>
            {index < steps.length - 1 && (
              <span className="text-zinc-500 dark:text-slate-400">➔</span>
            )}
          </span>
        );
      })}
    </div>
  );
};

const ArcadeLoader = () => (
  <div className="arcade-loader fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#071426] text-white">
    <PixelLoadingScenery />
    <div className="arcade-loader-tiles" aria-hidden="true" />
    <div className="relative z-10 flex flex-col items-center border-2 border-[#FFC247]/40 bg-[#050b16]/70 px-6 py-6 text-center shadow-[6px_6px_0_#050505] sm:px-10">
      <div className="arcade-loader-logo mb-6 flex h-24 w-24 items-center justify-center border-4 border-[#FFC247] bg-[#050505] font-pixel text-4xl font-black text-[#FFC247] shadow-[8px_8px_0_#FF4B18]">
        C
      </div>
      <p className="font-pixel text-lg tracking-[0.35em] text-[#FFC247] uppercase drop-shadow-[2px_2px_0_#050505]">
        Converge
      </p>
      <p className="mc-readable-on-color mt-1 font-mono text-[11px] uppercase tracking-[0.25em]">
        Preparing today&apos;s quest
      </p>
      <div className="arcade-loader-track mt-6">
        <div className="arcade-loader-fill" />
      </div>
      <p className="mc-readable-on-color mt-3 font-mono text-[11px] uppercase tracking-[0.2em]">
        Finding real Reddit posts...
      </p>
    </div>
  </div>
);

const PuzzleSkeleton = () => (
  <div
    className="w-full max-w-5xl xl:max-w-6xl mx-auto p-3 sm:p-5 xl:p-6 pb-[calc(8.5rem+env(safe-area-inset-bottom))] sm:pb-40 flex flex-col"
    role="status"
    aria-busy="true"
  >
    <QuestSteps current={1} />

    <div className="mc-card bg-emerald-700 p-4 mb-4">
      <p className="mc-readable-on-color font-mono text-[12px] font-bold uppercase">
        Preparing today&apos;s Reddit posts...
      </p>
      <p className="mc-readable-on-color mt-1 font-mono text-[11px]">
        Matching the hidden theme before the cards appear.
      </p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 xl:gap-5 mb-6">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="mc-card bg-white p-4" aria-hidden="true">
          <div className="mc-slot h-24 w-full animate-pulse mb-3" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-slate-700" />
          <div className="mt-2 h-3 w-full animate-pulse rounded bg-zinc-200 dark:bg-slate-700" />
          <div className="mt-2 h-3 w-5/6 animate-pulse rounded bg-zinc-200 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  </div>
);

export const GameBoard = () => {
  const theme = useTheme();
  const {
    puzzle,
    session,
    score,
    error,
    loading,
    submitting,
    selectedPostIds,
    stage1Feedback,
    togglePostSelection,
    submitStage1,
    submitStage2,
    finalizeGame,
    replayGame,
    reloadGame,
  } = useGame();

  const [hintOpen, setHintOpen] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 550);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    sounds.startBackgroundSound();
  }, [session?.stage, score]);

  if (booting) {
    return <ArcadeLoader />;
  }

  if (loading || (!puzzle && !error)) {
    return <PuzzleSkeleton />;
  }

  if (error || !puzzle) {
    return (
      <div className="flex items-center justify-center min-h-[420px] p-4">
        <div className="mc-card bg-white max-w-md w-full p-6 text-center">
          <div className="text-3xl mb-3">⚠️</div>
          <h2 className="font-pixel text-sm text-red-600 dark:text-red-400 mb-2 uppercase">
            Quest couldn&apos;t load
          </h2>
          <p className="text-[13px] font-body leading-relaxed text-zinc-900 dark:text-slate-100 mb-2">
            We couldn&apos;t prepare today&apos;s Reddit posts. Check your connection and try again.
          </p>
          <p className="text-[11px] font-mono text-zinc-700 dark:text-slate-300 mb-5">
            {error ?? 'Puzzle data unavailable.'}
          </p>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              void reloadGame();
            }}
            className="mc-btn mc-btn-gold min-h-[48px] px-6 py-2.5 text-[11px] font-mono font-bold uppercase sm:text-xs"
          >
            Try again ➔
          </button>
        </div>
      </div>
    );
  }

  if (score && session) {
    return (
      <ResultsScreen
        puzzle={puzzle}
        session={session}
        score={score}
        onReplay={() => void (DEV_REPLAY_ENABLED ? replayGame() : reloadGame())}
      />
    );
  }

  if (session?.stage1Correct) {
    return (
      <StageTwo
        puzzle={puzzle}
        session={session}
        submitting={submitting}
        error={error}
        onSubmit={async (postId, subreddit) => {
          sounds.playSelect();
          await submitStage2(postId, subreddit);
        }}
        onFinalize={() => {
          sounds.playClick();
          sounds.playWinFanfare();
          void finalizeGame();
        }}
      />
    );
  }

  const attemptsUsed = session?.stage1Attempts ?? 0;

  const handleSubmit = async () => {
    if (selectedPostIds.length !== 3 || submitting) return;
    sounds.playClick();
    await submitStage1();
  };

  const handleToggleHint = () => {
    sounds.playClick();
    setHintOpen((prev) => !prev);
  };

  return (
    <div className="w-full max-w-5xl xl:max-w-6xl mx-auto p-3 sm:p-5 xl:p-6 pb-[calc(8.5rem+env(safe-area-inset-bottom))] sm:pb-40 flex flex-col touch-pan-y">
      <QuestSteps current={1} />

      <div className="mc-card bg-emerald-700 text-white p-3.5 sm:p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="mc-badge bg-amber-400 text-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
              STAGE 1 OF 2
            </span>
            <span className="mc-badge bg-zinc-950 text-emerald-300 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              Attempt #{attemptsUsed + 1} — unlimited tries
            </span>
          </div>
          <h2 className="font-pixel text-sm sm:text-base text-amber-300 uppercase tracking-wide">
            FIND THE CONNECTION
          </h2>
          <p className="mc-readable-on-color text-xs font-mono mt-0.5">
            Select the 3 connected posts sharing a secret theme. 2 posts are distractors.
          </p>
        </div>

        {puzzle.connection.hint && (
          <button
            type="button"
            onClick={handleToggleHint}
            className="mc-btn mc-btn-gold min-h-[40px] py-2 px-3 text-[11px] font-mono font-bold uppercase self-start sm:self-center sm:text-xs"
            title="Unlock thematic clue"
          >
            <span>📜</span>
            <span>{hintOpen ? 'Hide Scroll' : 'Scroll of Clues'}</span>
          </button>
        )}
      </div>

      <PixelPalmBanner
        className="mc-card mb-4 aspect-[200/48] max-h-20 w-full"
        dark={theme === 'dark'}
      />

      {hintOpen && puzzle.connection.hint && (
        <div className="mc-card bg-amber-100 border-amber-600 p-3.5 mb-4 animate-drawer-drop">
          <div className="flex items-center gap-2 mb-1 text-amber-900 dark:text-amber-100">
            <span className="text-base">📜</span>
            <span className="font-mono text-[11px] font-bold uppercase">
              The Alchemist&apos;s Clue
            </span>
          </div>
          <p className="text-[13px] sm:text-sm font-mono text-amber-950 dark:text-amber-100 italic">
            “{puzzle.connection.hint}”
          </p>
        </div>
      )}

      {stage1Feedback && (
        <div className="mc-card bg-amber-100 text-amber-900 dark:text-amber-100 border-amber-600 p-3.5 mb-4 text-[13px] font-mono font-semibold flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
          <span className="text-base">⚡</span>
          <p className="flex-1">
            {stage1Feedback.correctCount === 2
              ? 'So close — 2 of 3 posts are connected. Swap out the odd post and try again.'
              : `Not quite: ${stage1Feedback.correctCount} of 3 selected posts are connected. Change your selection and try again — unlimited attempts!`}
          </p>
          {DEV_REPLAY_ENABLED && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                sounds.playClick();
                void replayGame();
              }}
              className="mc-btn mc-btn-gold min-h-[40px] py-2 px-3 text-[11px] font-mono font-bold uppercase whitespace-nowrap"
            >
              ↻ Try Again
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 xl:gap-5 mb-6">
        {puzzle.posts.map((post) => {
          const selectionIndex = selectedPostIds.indexOf(post.id);
          const isSelected = selectionIndex >= 0;

          return (
            <PostCard
              key={post.id}
              post={post}
              selected={isSelected}
              selectionNumber={isSelected ? selectionIndex + 1 : undefined}
              disabled={submitting}
              onSelect={() => togglePostSelection(post.id)}
            />
          );
        })}
      </div>

      <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 flex justify-center pt-3 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pt-4 sm:px-4 sm:pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          disabled={selectedPostIds.length !== 3 || submitting}
          onClick={handleSubmit}
          className={`pointer-events-auto mc-btn min-h-[52px] py-3 px-6 text-[11px] font-mono font-bold uppercase tracking-wide sm:min-h-[56px] sm:text-xs ${
            selectedPostIds.length === 3 ? 'mc-btn-gold animate-pulse-gold' : 'mc-btn-slate'
          }`}
        >
          {submitting
            ? 'Crafting...'
            : selectedPostIds.length === 3
              ? 'Submit Connection ➔'
              : `Select 3 Posts (${selectedPostIds.length}/3)`}
        </button>
      </div>
    </div>
  );
};

const StageTwoArtifact = ({
  post,
  index,
}: {
  post: PuzzlePost | PublicPuzzlePost | undefined;
  index: number;
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(post?.thumbnailUrl) && !imageFailed;

  return (
    <div className="mc-card bg-amber-50/50 p-3 sm:p-4 mb-5 border-2 border-zinc-950 flex flex-col sm:flex-row gap-3 select-none touch-pan-y">
      <div className="mc-slot relative h-28 w-full shrink-0 overflow-hidden bg-zinc-900 sm:w-40 select-none">
        {showImage ? (
          <img
            src={post?.thumbnailUrl}
            alt=""
            draggable={false}
            className="h-full w-full object-cover select-none pointer-events-none"
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mono text-[11px] font-bold text-amber-300 uppercase select-none">
            No preview
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 select-none">
        <h3 className="font-bold text-sm sm:text-base leading-snug text-zinc-950 dark:text-slate-100">
          {post?.title ?? `Artifact #${index + 1}`}
        </h3>
        {post?.content && (
          <p className="mt-2 line-clamp-4 text-xs sm:text-sm leading-relaxed text-zinc-700 dark:text-slate-300 font-body">
            {post.content}
          </p>
        )}
      </div>
    </div>
  );
};

type StageTwoProps = {
  puzzle: PublicPuzzle | Puzzle;
  session: PublicGameSession;
  submitting: boolean;
  error: string | null;
  onSubmit: (postId: string, selectedSubreddit: string) => Promise<void>;
  onFinalize: () => void;
};

const StageTwo = ({
  puzzle,
  session,
  submitting,
  error,
  onSubmit,
  onFinalize,
}: StageTwoProps) => {
  const theme = useTheme();
  const answers = session.stage2Answers;
  const questions = puzzle.subredditQuestions;
  const answeredCount = answers.length;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);
  const allAnswered = answeredCount === questions.length;

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-5 pb-[calc(8.5rem+env(safe-area-inset-bottom))] sm:pb-40 flex flex-col touch-pan-y">
      <QuestSteps current={2} />

      <div className="mc-card bg-sky-700 text-white p-3.5 sm:p-4 mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="mc-badge bg-amber-400 text-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
            STAGE 2 OF 2
          </span>
          <span className="mc-readable-on-color font-mono text-[11px] font-bold uppercase">
            Biomes answered: {answeredCount}/{questions.length}
          </span>
        </div>

        <h2 className="font-pixel text-sm sm:text-base text-amber-300 uppercase tracking-wide">
          NAME THE SUBREDDIT
        </h2>
        <p className="mc-readable-on-color text-[13px] font-mono mt-0.5 sm:text-sm">
          Pick a home community for each post. You can change any answer until you reveal results.
        </p>

        <div className="mt-3 mc-xp-container">
          <div className="mc-xp-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <PixelPalmBanner
        className="mc-card mb-4 aspect-[200/48] max-h-20 w-full"
        dark={theme === 'dark'}
      />

      {error && (
        <div className="mc-card bg-red-100 border-red-600 text-red-900 p-3 text-[12px] font-mono font-bold mb-4">
          ⚠️ Couldn&apos;t save that answer. {error}
        </div>
      )}

      <div className="space-y-4">
        {questions.map((question, index) => {
          const post = puzzle.posts.find((item) => item.id === question.postId);
          const answer = answers.find((item) => item.postId === question.postId);

          return (
            <div key={question.postId} className="mc-card bg-white p-4 sm:p-6 touch-pan-y">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="mc-badge bg-zinc-900 text-amber-300 px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                  Artifact #{index + 1}
                </span>
                {post && (
                  <span className="text-[11px] font-mono text-zinc-900 dark:text-slate-100 font-bold">
                    u/{post.author} · ↑ {post.score.toLocaleString()}
                  </span>
                )}
              </div>

              <StageTwoArtifact post={post} index={index} />

              <p className="font-mono text-[12px] font-bold text-zinc-950 dark:text-slate-100 uppercase mb-3 text-center select-none sm:text-[13px]">
                Which subreddit biome did this post originate from?
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {question.options.map((option) => {
                  const isSelected = answer?.selectedSubreddit === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={submitting}
                      aria-pressed={isSelected}
                      onClick={() => void onSubmit(question.postId, option)}
                      className={`mc-btn min-h-[48px] py-3.5 px-3 text-center font-mono text-[11px] font-bold uppercase tracking-wide transition-colors select-none touch-manipulation active:scale-[0.98] sm:text-xs ${
                        isSelected
                          ? 'mc-btn-gold'
                          : 'mc-btn-slate hover:bg-amber-400 hover:text-zinc-950'
                      }`}
                    >
                      {formatSubreddit(option)}
                    </button>
                  );
                })}
              </div>

              {answer && (
                <p className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300 mt-3 text-center font-bold select-none">
                  Saved: {formatSubreddit(answer.selectedSubreddit)} — tap another option to change
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mc-card bg-emerald-50 border-emerald-600 p-5 text-center mt-5 mb-8">
        <h3 className="font-pixel text-xs text-emerald-800 dark:text-emerald-300 uppercase mb-2">
          {allAnswered ? 'All Biomes Explored!' : 'Finish Your Expedition'}
        </h3>
        <p className="text-[13px] font-mono text-zinc-900 dark:text-slate-100 mb-4 sm:text-sm">
          {allAnswered
            ? 'Your answers are saved. Reveal results when you are ready — correct communities stay hidden until then.'
            : `Answer all ${questions.length} questions to unlock the final reveal.`}
        </p>
        <button
          type="button"
          onClick={onFinalize}
          disabled={!allAnswered || submitting}
          className="mc-btn mc-btn-gold min-h-[48px] py-3 px-8 font-mono text-[11px] font-bold uppercase select-none touch-manipulation active:scale-[0.98] sm:text-xs"
        >
          Reveal Final Stars & Lore ➔
        </button>
      </div>
    </div>
  );
};

type ResultsScreenProps = {
  puzzle: PublicPuzzle | Puzzle;
  session: PublicGameSession;
  score: GameScore;
  onReplay: () => void;
};

const ResultsScreen = ({ puzzle, session, score, onReplay }: ResultsScreenProps) => {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'reveal' | 'codex'>('reveal');
  const [nextQuestIn, setNextQuestIn] = useState(getNextQuestIn);

  useEffect(() => {
    const timer = window.setInterval(() => setNextQuestIn(getNextQuestIn()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!isFullPuzzle(puzzle)) {
    return (
      <div className="mc-card bg-white p-8 text-center my-8 max-w-md mx-auto">
        <p className="font-pixel text-xs text-amber-800 dark:text-amber-300 uppercase">Deciphering Lore...</p>
      </div>
    );
  }

  const connectedPosts = puzzle.posts.filter((post) =>
    puzzle.connection.connectedPostIds.includes(post.id)
  );

  const handleShare = async () => {
    sounds.playSelect();
    const starEmoji = '⭐'.repeat(score.starsEarned) + '☆'.repeat(3 - score.starsEarned);
    const connStatus = score.connectionSolved ? '🟩 Solved' : '🟥 Missed';

    const shareText = [
      `🧩 CONVERGE #${puzzle.date}`,
      `Connection: ${connStatus}`,
      `Stars: ${starEmoji} (${score.starsEarned}/3)`,
      `Streak: 🔥 ${score.streak} days`,
      `Tier: ${score.flairTier}`,
      `Play on Reddit!`,
    ].join('\n');

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        showToast('Result copied — paste it in a comment!');
        setTimeout(() => setCopied(false), 2500);
      } else {
        showToast('Clipboard is unavailable in this client.');
      }
    } catch {
      showToast('Could not copy the result. Try again.');
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-5 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-24 flex flex-col">
      <QuestSteps current={3} />

      <div className="mc-card bg-amber-400 text-zinc-950 p-6 text-center mb-4">
        <div className="flex items-center justify-center gap-3 my-3">
          {[0, 1, 2].map((starIdx) => {
            const isEarned = starIdx < score.starsEarned;
            return (
              <div
                key={starIdx}
                className={`w-12 h-12 sm:w-16 sm:h-16 mc-card flex items-center justify-center text-2xl sm:text-3xl font-black animate-star-pop ${
                  isEarned
                    ? 'bg-amber-300 text-zinc-950 border-zinc-950'
                    : 'bg-zinc-200 text-zinc-900 dark:text-slate-100 border-zinc-500'
                }`}
                style={{ animationDelay: `${starIdx * 150}ms` }}
              >
                {isEarned ? '★' : '☆'}
              </div>
            );
          })}
        </div>

        <h2 className="font-pixel text-base sm:text-lg uppercase tracking-wider text-zinc-950">
          {score.connectionSolved ? 'QUEST COMPLETED!' : 'CHALLENGE FINISHED'}
        </h2>

        <p className="text-[13px] sm:text-sm font-mono text-zinc-800 dark:text-slate-200 mt-1">
          {score.connectionSolved
            ? `Discovered the connection & identified ${score.correctSubredditGuesses} of 3 subreddits.`
            : `Connection missed, but your daily streak has been preserved!`}
        </p>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="mc-btn mc-btn-dark min-h-[44px] py-2.5 px-5 font-mono text-[11px] font-bold uppercase sm:text-xs"
          >
            <span>📋</span>
            <span>{copied ? 'Copied to Clipboard!' : 'Share Quest Result'}</span>
          </button>
        </div>
      </div>

      <PixelPalmBanner
        className="mc-card mb-4 aspect-[200/48] max-h-20 w-full"
        dark={theme === 'dark'}
      />

      <div className="grid grid-cols-4 gap-2 mb-4 text-center">
        <div className="mc-card bg-white p-2.5">
          <p className="text-[10px] font-mono font-bold text-zinc-900 dark:text-slate-100 uppercase">Streak</p>
          <p className="font-mono text-[12px] text-amber-800 dark:text-amber-300 font-bold mt-1">🔥 {score.streak}</p>
        </div>
        <div className="mc-card bg-white p-2.5">
          <p className="text-[10px] font-mono font-bold text-zinc-900 dark:text-slate-100 uppercase">Total Stars</p>
          <p className="font-mono text-[12px] text-amber-700 dark:text-amber-300 font-bold mt-1">⭐ {score.lifetimeStars}</p>
        </div>
        <div className="mc-card bg-white p-2.5">
          <p className="text-[10px] font-mono font-bold text-zinc-900 dark:text-slate-100 uppercase">Solved</p>
          <p className="font-mono text-[12px] text-emerald-700 dark:text-emerald-300 font-bold mt-1">
            {score.totalCompleted}
          </p>
        </div>
        <div className="mc-card bg-white p-2.5">
          <p className="text-[10px] font-mono font-bold text-zinc-900 dark:text-slate-100 uppercase">Tier</p>
          <p className="font-mono text-[10px] sm:text-[11px] text-purple-700 dark:text-purple-300 font-bold mt-1 truncate">
            {score.flairTier}
          </p>
        </div>
      </div>

      <p className="mb-4 text-center text-[12px] font-mono font-bold text-zinc-900 dark:text-slate-100">
        Next daily quest in{' '}
        <span className="text-amber-800 dark:text-amber-300">{nextQuestIn}</span>
      </p>

      <div className="flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            setActiveTab('reveal');
          }}
          className={`flex-1 mc-btn min-h-[40px] py-2 font-mono text-[11px] font-bold uppercase sm:text-xs ${
            activeTab === 'reveal' ? 'mc-btn-gold' : 'mc-btn-slate'
          }`}
        >
          🔍 The Connection & Answers
        </button>
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            setActiveTab('codex');
          }}
          className={`flex-1 mc-btn min-h-[40px] py-2 font-mono text-[11px] font-bold uppercase sm:text-xs ${
            activeTab === 'codex' ? 'mc-btn-gold' : 'mc-btn-slate'
          }`}
        >
          📚 Discovered Communities
        </button>
      </div>

      {activeTab === 'reveal' ? (
        <div className="space-y-4">
          <div className="mc-card bg-amber-50 border-amber-600 p-4">
            <span className="mc-badge bg-amber-500 text-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold uppercase mb-2">
              THE HIDDEN THEME
            </span>
            <h3 className="font-pixel text-sm sm:text-base text-zinc-950 dark:text-slate-100 mt-1 uppercase">
              {puzzle.connection.theme}
            </h3>
            <h4 className="mt-3 font-mono text-[11px] font-bold uppercase text-amber-800 dark:text-amber-300">
              Why these three connect
            </h4>
            <p className="text-[13px] sm:text-sm font-mono text-zinc-800 dark:text-slate-200 mt-1 leading-relaxed">
              {puzzle.connection.explanation}
            </p>
          </div>

          <div className="mc-card bg-white p-4">
            <p className="font-mono text-[11px] font-bold uppercase text-zinc-900 dark:text-slate-100">
              Pattern check
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <div className="mc-slot p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  ✓ Connected
                </p>
                <ul className="mt-1 space-y-1">
                  {connectedPosts.map((post) => (
                    <li key={post.id} className="text-[12px] font-body leading-snug text-zinc-800 dark:text-slate-200">
                      {post.title}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mc-slot p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-zinc-700 dark:text-slate-300">
                  ✕ Distractors
                </p>
                <ul className="mt-1 space-y-1">
                  {puzzle.posts
                    .filter((post) => puzzle.connection.distractorPostIds.includes(post.id))
                    .map((post) => (
                      <li key={post.id} className="text-[12px] font-body leading-snug text-zinc-800 dark:text-slate-200">
                        {post.title}
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-pixel text-xs text-zinc-900 dark:text-slate-100 uppercase">
              Post & Community Breakdown
            </h4>

            {connectedPosts.map((post) => {
              const answer = session.stage2Answers.find((item) => item.postId === post.id);
              const question = puzzle.subredditQuestions.find(
                (item) => item.postId === post.id
              );
              const correctSubreddit = question?.correctSubreddit ?? post.subreddit;
              const wasCorrect = answer?.selectedSubreddit === correctSubreddit;

              return (
                <div
                  key={post.id}
                  className="mc-card bg-white p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h5 className="font-bold text-xs sm:text-sm text-zinc-950 dark:text-slate-100">
                      {post.title}
                    </h5>
                    <p className="text-[12px] font-mono text-zinc-900 dark:text-slate-100 mt-0.5">
                      u/{post.author} · ↑ {post.score.toLocaleString()}
                    </p>
                  </div>

                  <div className="mc-slot p-3 bg-zinc-50 text-xs font-mono space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-900">Correct Subreddit:</span>
                      <span className="text-emerald-700 font-bold">
                        {formatSubreddit(correctSubreddit)}
                      </span>
                    </div>

                    {answer && (
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-900">Your Answer:</span>
                        <span
                          className={`font-bold ${wasCorrect ? 'text-emerald-700' : 'text-red-600'}`}
                        >
                          {formatSubreddit(answer.selectedSubreddit)} {wasCorrect ? '✓' : '✗'}
                        </span>
                      </div>
                    )}

                    {question?.description && (
                      <p className="text-[12px] text-zinc-700 dark:text-slate-300 pt-1 border-t border-zinc-200 italic">
                        {question.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        navigateTo(
                          `https://www.reddit.com/${question?.correctSubreddit ?? post.subreddit}`
                        );
                      }}
                      className="min-h-[40px] text-amber-700 dark:text-amber-300 hover:underline font-bold cursor-pointer"
                    >
                      Visit {question?.correctSubreddit ?? post.subreddit} ↗
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        navigateTo(`https://www.reddit.com${post.permalink}`);
                      }}
                      className="min-h-[40px] text-zinc-700 dark:text-slate-300 hover:underline cursor-pointer"
                    >
                      View Original Post ↗
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="mc-card bg-white p-4">
            <h4 className="font-pixel text-xs text-amber-800 dark:text-amber-300 uppercase mb-1">
              Community Biome Codex
            </h4>
            <p className="text-[13px] font-mono text-zinc-900 dark:text-slate-100 mb-4 sm:text-sm">
              Subreddits discovered and cataloged during your Converge expeditions.
            </p>

            <div className="grid grid-cols-1 gap-3">
              {puzzle.subredditQuestions.map((subQuestion) => {
                return (
                  <div
                    key={subQuestion.postId}
                    className="mc-card bg-zinc-50 p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[12px] font-bold text-emerald-700 dark:text-emerald-300">
                        {formatSubreddit(subQuestion.correctSubreddit)}
                      </span>
                      <span className="mc-badge bg-zinc-200 text-zinc-800 dark:text-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        DISCOVERED
                      </span>
                    </div>
                    {subQuestion.description && (
                      <p className="text-xs font-mono text-zinc-700 dark:text-slate-300">
                        {subQuestion.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        navigateTo(`https://www.reddit.com/${subQuestion.correctSubreddit}`);
                      }}
                      className="text-[11px] font-mono text-amber-700 dark:text-amber-300 hover:underline self-start font-bold cursor-pointer"
                    >
                      Explore {formatSubreddit(subQuestion.correctSubreddit)} ➔
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onReplay();
          }}
          className="mc-btn mc-btn-gold py-3 px-8 text-xs uppercase font-bold"
        >
          {DEV_REPLAY_ENABLED
            ? '↻ Replay Daily Challenge'
            : '↻ Refresh Daily Challenge'}
        </button>
      </div>
    </div>
  );
};
