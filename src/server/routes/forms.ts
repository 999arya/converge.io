import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit, redis } from '@devvit/web/server';
import { getTodayPuzzleId } from '../../shared/gameTypes';

type ThemeSuggestionValues = {
  theme?: unknown;
  communities?: unknown;
  why?: unknown;
};

const asText = (value: unknown): string =>
  typeof value === 'string' ? value.trim().slice(0, 600) : '';

export const forms = new Hono();

forms.post('/suggest-theme-submit', async (c) => {
  const body = await c.req.json<ThemeSuggestionValues>();
  const theme = asText(body.theme);
  const communities = asText(body.communities);
  const why = asText(body.why);

  if (!theme) {
    return c.json<UiResponse>(
      { showToast: 'Add a theme before sending your suggestion.' },
      400
    );
  }

  let username: string | null = null;
  try {
    username = (await reddit.getCurrentUsername()) ?? null;
  } catch (error) {
    console.warn('Could not load username for theme suggestion:', error);
  }

  const key = `suggestions:${getTodayPuzzleId()}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  await redis.set(
    key,
    JSON.stringify({
      theme,
      communities,
      why,
      username,
      subreddit: context.subredditName,
      submittedAt: Date.now(),
    })
  );

  return c.json<UiResponse>(
    {
      showToast: `Thanks${username ? ` u/${username}` : ''} — your theme is queued for the mods.`,
    },
    200
  );
});
