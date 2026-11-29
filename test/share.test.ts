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

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('share helpers exercised by UI', () => {
  it('main.ts imports and uses shareText/shareCode', () => {
    const src = readFileSync(join(__dirname, '..', 'src', 'main.ts'), 'utf8');
    expect(src).toMatch(/import\s*\{[^}]*shareText[^}]*\}\s*from/);
    expect(src).toMatch(/import\s*\{[^}]*shareCode[^}]*\}\s*from/);
    expect(src).toContain('shareText(');
    expect(src).toContain('shareCode(');
  });
});
