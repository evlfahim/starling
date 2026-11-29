import { describe, it, expect } from 'vitest';
import {
  createBird, stepPhysics, terminalVelocity, DEFAULT_PHYSICS,
} from '../src/core/physics';

describe('physics', () => {
  it('falls under gravity and approaches terminal velocity', () => {
    let s = createBird(0, 0);
    for (let i = 0; i < 600; i++) s = stepPhysics(s, { flap: false }, 1 / 60);
    expect(s.vy).toBeGreaterThan(0);
    expect(Math.abs(s.vy - terminalVelocity())).toBeLessThan(terminalVelocity() * 0.05);
  });

  it('flap reduces downward velocity / lifts', () => {
    let s = createBird(0, 0);
    for (let i = 0; i < 60; i++) s = stepPhysics(s, { flap: true }, 1 / 60);
    expect(s.vy).toBeLessThan(0);
  });

  it('glide: no flap, no wind, horizontal velocity decays via drag', () => {
    let s = { ...createBird(0, 0), vx: 200, vy: 0 };
    for (let i = 0; i < 60; i++) s = stepPhysics(s, { flap: false }, 1 / 60);
    expect(Math.abs(s.vx)).toBeLessThan(200);
    expect(s.vx).toBeGreaterThan(0);
  });

  it('wind force pushes horizontally', () => {
    let s = createBird(0, 0);
    for (let i = 0; i < 60; i++) s = stepPhysics(s, { flap: false, windX: 500 }, 1 / 60);
    expect(s.vx).toBeGreaterThan(0);
  });

  it('clamps dt and stays finite', () => {
    const s = stepPhysics(createBird(0, 0), { flap: true }, 10);
    expect(Number.isFinite(s.x)).toBe(true);
    expect(Number.isFinite(s.y)).toBe(true);
  });
});
