import { describe, it, expect } from 'vitest';
import { coreSmoke, CORE_VERSION } from '../src/core';

describe('core smoke', () => {
  it('exports a ready core module', () => {
    const s = coreSmoke();
    expect(s.ready).toBe(true);
    expect(s.version).toBe(CORE_VERSION);
  });
});
