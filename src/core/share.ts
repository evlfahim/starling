// Shareable daily-seed text. Pure, DOM-free.

/** Build a shareable one-line summary for a run. */
export function shareText(seedCode: string, score: number, bestScore: number, collected = 0, total = 0): string {
  const stars = total > 0 ? ` · ${collected}/${total} stars` : '';
  return `Starling daily #${seedCode} — score ${score} (best ${bestScore})${stars}`;
}

/** Build a shareable URL-ish code for a date/seed. */
export function shareCode(seedCode: string): string {
  return `starling:${seedCode}`;
}
