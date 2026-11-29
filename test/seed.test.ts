import { describe, it, expect } from 'vitest';
import { mulberry32, hashString, formatDate, dailySeed, seedCode, seedFromCode, rngForDate } from '../src/core/seed';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('produces values in [0, 1)', () => {
    const r = mulberry32(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('differs across seeds', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });
});

describe('daily seed', () => {
  it('formats dates as YYYY-MM-DD (UTC)', () => {
    expect(formatDate(new Date(Date.UTC(2026, 10, 30)))).toBe('2026-11-30');
  });
  it('is deterministic for the same date', () => {
    const d = new Date(Date.UTC(2026, 10, 30));
    expect(dailySeed(d)).toBe(dailySeed('2026-11-30'));
    expect(dailySeed(d)).toBe(dailySeed(d));
  });
  it('differs across days', () => {
    expect(dailySeed('2026-11-30')).not.toBe(dailySeed('2026-11-29'));
  });
  it('seed code round-trips', () => {
    const code = seedCode('2026-11-30');
    expect(code).toMatch(/^[0-9a-f]{8}$/);
    expect(seedFromCode(code)).toBe(dailySeed('2026-11-30'));
  });
  it('rngForDate is deterministic', () => {
    const r1 = rngForDate('2026-11-30');
    const r2 = rngForDate('2026-11-30');
    expect(r1()).toBe(r2());
  });
  it('hashString is stable', () => {
    expect(hashString('starling:2026-11-30')).toBe(hashString('starling:2026-11-30'));
  });
});
