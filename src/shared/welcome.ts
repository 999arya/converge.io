/** Formats the signed-in Reddit user for the personalized welcome line. */
export function getWelcomeName(username: string | null | undefined): string {
  const cleaned = username?.trim().replace(/^u\//, '') ?? '';
  return cleaned || 'there';
}

/** Personalized greeting shown when a player enters Converge. */
export function getWelcomeMessage(username: string | null | undefined): string {
  return `Hey ${getWelcomeName(username)} — ready to make it spotless?`;
}
