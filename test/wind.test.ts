import { describe, it, expect } from 'vitest';
import { generateWindZones, windForceAt } from '../src/core/wind';

const bounds = { width: 800, height: 600 };

describe('wind zones', () => {
  it('generates deterministic zones for a seed', () => {
    const a = generateWindZones(1234, 5, bounds);
    const b = generateWindZones(1234, 5, bounds);
    expect(a).toEqual(b);
    expect(a).toHaveLength(5);
  });

  it('different seeds produce different zones', () => {
    const a = generateWindZones(1, 5, bounds);
    const b = generateWindZones(2, 5, bounds);
    expect(a.map(z => z.y)).not.toEqual(b.map(z => z.y));
  });

  it('zones stay within bounds', () => {
    for (const z of generateWindZones(99, 8, bounds)) {
      expect(z.y).toBeGreaterThanOrEqual(z.height / 2);
      expect(z.y).toBeLessThanOrEqual(bounds.height - z.height / 2);
      expect(z.x).toBeGreaterThanOrEqual(z.width / 2);
      expect(z.x).toBeLessThanOrEqual(bounds.width - z.width / 2);
    }
  });

  it('pushes the bird inside a zone', () => {
    const zones = generateWindZones(7, 1, bounds);
    const z = zones[0];
    const f = windForceAt(zones, z.x, z.y);
    expect(Math.hypot(f.x, f.y)).toBeGreaterThan(0);
    expect(Math.hypot(f.x, f.y)).toBeLessThanOrEqual(z.strength + 1e-6);
  });

  it('returns zero outside all zones', () => {
    const zones = [{ id: 0, x: 400, y: 300, width: 100, height: 50, strength: 500, angle: 0, dirX: 1, dirY: 0 }];
    const f = windForceAt(zones, 10, 10);
    expect(f.x).toBe(0);
    expect(f.y).toBe(0);
  });

  it('falls off near band edges', () => {
    const zones = [{ id: 0, x: 400, y: 300, width: 200, height: 100, strength: 500, angle: 0, dirX: 1, dirY: 0 }];
    const center = windForceAt(zones, 400, 300);
    const edge = windForceAt(zones, 400, 300 + 49);
    expect(Math.abs(edge.x)).toBeLessThan(Math.abs(center.x));
  });
});
