// Wind-current zones: seeded positions, strength, direction. Pure, DOM-free.

import { mulberry32 } from './seed';

export interface WindZone {
  id: number;
  /** Band center y (px). */
  y: number;
  /** Band height (px). */
  height: number;
  /** Horizontal extent (px). */
  width: number;
  /** Band center x (px). */
  x: number;
  /** Strength (px/s^2). */
  strength: number;
  /** Direction angle in radians (0 = +x, PI/2 = +y). */
  angle: number;
  /** Unit direction vector x. */
  dirX: number;
  /** Unit direction vector y. */
  dirY: number;
}

export interface WindBounds {
  width: number;
  height: number;
}

/** Generate seeded wind zones for a run. */
export function generateWindZones(
  seed: number,
  count: number,
  bounds: WindBounds,
): WindZone[] {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const zones: WindZone[] = [];
  for (let i = 0; i < count; i++) {
    const height = 60 + rng() * 90;
    const y = height / 2 + rng() * Math.max(1, bounds.height - height);
    const width = bounds.width * (0.5 + rng() * 0.5);
    const x = width / 2 + rng() * Math.max(1, bounds.width - width);
    const strength = 250 + rng() * 450;
    // Angles mostly horizontal, slight vertical tilt.
    const angle = (rng() - 0.5) * (Math.PI / 3) + (rng() < 0.5 ? 0 : Math.PI);
    zones.push({
      id: i,
      x,
      y,
      width,
      height,
      strength,
      angle,
      dirX: Math.cos(angle),
      dirY: Math.sin(angle),
    });
  }
  return zones;
}

/** Smooth falloff 0..1 across a band edge (edgeFade fraction of height). */
function edgeFalloff(dist: number, half: number, fade: number): number {
  if (dist >= half) return 0;
  if (dist <= half - fade) return 1;
  return (half - dist) / fade;
}

/** Total wind force (px/s^2) at a point, summed over zones with edge falloff. */
export function windForceAt(
  zones: WindZone[],
  x: number,
  y: number,
): { x: number; y: number } {
  let fx = 0;
  let fy = 0;
  for (const z of zones) {
    const dx = Math.abs(x - z.x);
    const dy = Math.abs(y - z.y);
    const halfW = z.width / 2;
    const halfH = z.height / 2;
    if (dx > halfW || dy > halfH) continue;
    const fadeX = Math.min(40, halfW * 0.5);
    const fadeY = Math.min(30, halfH * 0.6);
    const fxFall = edgeFalloff(dx, halfW, fadeX);
    const fyFall = edgeFalloff(dy, halfH, fadeY);
    const fall = fxFall * fyFall;
    fx += z.strength * z.dirX * fall;
    fy += z.strength * z.dirY * fall;
  }
  return { x: fx, y: fy };
}
