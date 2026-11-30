import { useState, type MouseEvent } from 'react';
import { navigateTo } from '@devvit/web/client';
import type { PublicPuzzlePost, PuzzlePost } from '../../shared/gameTypes';
import { sounds } from '../utils/sound';

type DisplayPost = PuzzlePost | PublicPuzzlePost;

type PostCardProps = {
  post: DisplayPost;
  selected?: boolean | undefined;
  selectionNumber?: number | undefined;
  disabled?: boolean | undefined;
  revealSubreddit?: boolean | undefined;
  onSelect?: (() => void) | undefined;
};

export const PostCard = ({
  post,
  selected = false,
  selectionNumber,
  disabled = false,
  revealSubreddit = false,
  onSelect,
}: PostCardProps) => {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const openOriginal = (e: MouseEvent) => {
    e.stopPropagation();
    sounds.playClick();
    navigateTo(`https://www.reddit.com${post.permalink}`);
  };

  const handleCardClick = () => {
    if (disabled || !onSelect) return;
    if (selected) {
      sounds.playDeselect();
    } else {
      sounds.playSelect();
    }
    onSelect();
  };

  const showThumbnail = Boolean(post.thumbnailUrl) && !imageFailed;
  const isPostRevealed = revealSubreddit && post.subreddit && post.subreddit !== 'r/????';

  return (
    <div
      onClick={handleCardClick}
      className={`mc-card relative bg-white flex flex-col justify-between overflow-hidden transition-all duration-150 select-none touch-pan-y ${
        selected ? 'mc-card-selected' : 'mc-card-hover'
      } ${disabled ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
      role="checkbox"
      aria-checked={selected}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          handleCardClick();
        }
      }}
    >
      {showThumbnail ? (
        <div className="mc-slot w-full aspect-video max-h-44 overflow-hidden relative group bg-zinc-900 select-none">
          <img
            src={post.thumbnailUrl}
            alt=""
            draggable={false}
            className={`w-full h-full object-cover transition-all duration-300 ease-out group-hover:scale-105 select-none pointer-events-none ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageFailed(true)}
          />
          {!imageLoaded && !imageFailed && (
            <div className="absolute inset-0 bg-zinc-800 animate-pulse flex items-center justify-center font-mono text-[11px] font-bold text-zinc-200">
              FINDING POST...
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
        </div>
      ) : (
        <div className="h-2.5 w-full bg-gradient-to-r from-amber-400 via-emerald-500 to-sky-500 border-b-2 border-zinc-950" />
      )}

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono text-zinc-900 dark:text-slate-100 mb-2">
            <div className="flex items-center gap-1.5">
              {isPostRevealed ? (
                <span className="mc-badge bg-emerald-100 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                  {post.subreddit}
                </span>
              ) : (
                <span className="mc-badge bg-zinc-100 text-zinc-800 dark:text-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                  r/???
                </span>
              )}
              <span className="truncate max-w-[120px] font-semibold">u/{post.author}</span>
            </div>

            <span className="mc-badge bg-orange-100 dark:bg-orange-950/70 text-orange-900 dark:text-orange-200 border-orange-600/40 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              ↑ {post.score.toLocaleString()}
            </span>
          </div>

          <h3 className="font-bold text-[13px] sm:text-sm text-zinc-950 dark:text-slate-100 leading-snug line-clamp-2">
            {post.title}
          </h3>

          {post.content && (
            <p
              className={`mt-1.5 text-[12px] sm:text-[13px] text-zinc-800 dark:text-slate-200 leading-relaxed font-body transition-all duration-200 ${
                expanded ? 'whitespace-pre-wrap' : 'line-clamp-2'
              }`}
            >
              {post.content}
            </p>
          )}

          {post.content && post.content.length > 90 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sounds.playClick();
                setExpanded((prev) => !prev);
              }}
              className="mt-1 inline-flex min-h-[36px] items-center font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer transition-colors"
            >
              {expanded ? '▲ Show less' : '▼ Read full'}
            </button>
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-slate-700 flex items-center justify-between">
          <button
            type="button"
            onClick={openOriginal}
            className="inline-flex min-h-[40px] items-center gap-1 font-mono text-[11px] font-bold text-zinc-700 dark:text-slate-300 hover:text-amber-800 dark:hover:text-amber-300 underline cursor-pointer transition-colors"
          >
            <span>Original Post</span>
            <span>↗</span>
          </button>

          <span
            className={`font-mono text-[11px] font-bold ${
              selected
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-zinc-600 dark:text-slate-400'
            }`}
          >
            {selected ? '✓ SELECTED' : 'TAP TO SELECT'}
          </span>
        </div>
      </div>

      {selected && (
        <div className="absolute top-2 right-2 mc-badge bg-emerald-600 text-white px-2 py-1 font-mono text-[11px] font-bold animate-star-pop shadow-[2px_2px_0_#090d16] border border-emerald-400">
          ✓ #{selectionNumber ?? '1'}
        </div>
      )}
    </div>
  );
};
