import { describe, it, expect } from 'vitest';
import { shareText, shareCode } from '../src/core/share';

describe('share', () => {
  it('builds share text with score and best', () => {
    const t = shareText('a1b2c3d4', 120, 300, 5, 14);
    expect(t).toContain('a1b2c3d4');
    expect(t).toContain('120');
    expect(t).toContain('300');
    expect(t).toContain('5/14');
  });
  it('omits stars when total is 0', () => {
    expect(shareText('a1b2c3d4', 10, 10)).not.toContain('stars');
  });
  it('builds share code', () => {
    expect(shareCode('a1b2c3d4')).toBe('starling:a1b2c3d4');
  });
});
