// Seeded RNG and daily seed derivation. Pure, DOM-free.

/** mulberry32: small deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash a string to a 32-bit unsigned integer (FNV-1a). */
export function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Format a Date as YYYY-MM-DD (UTC). */
export function formatDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Derive a numeric seed from a date string (YYYY-MM-DD) or Date. */
export function dailySeed(date: Date | string): number {
  const s = typeof date === 'string' ? date : formatDate(date);
  return hashString(`starling:${s}`);
}

/** Shareable seed code: 8 hex chars derived from the daily seed. */
export function seedCode(date: Date | string): string {
  return dailySeed(date).toString(16).padStart(8, '0');
}

/** Parse a shareable seed code back into a numeric seed. */
export function seedFromCode(code: string): number {
  const n = parseInt(code.trim(), 16);
  if (!Number.isFinite(n) || n < 0) throw new Error('invalid seed code');
  return n >>> 0;
}

/** Create a PRNG for a date. */
export function rngForDate(date: Date | string): () => number {
  return mulberry32(dailySeed(date));
}
