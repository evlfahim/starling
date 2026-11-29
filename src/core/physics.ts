// Bird physics: gravity, lift, drag, velocity integration. Pure, DOM-free.

export interface PhysicsParams {
  /** Downward acceleration (px/s^2). */
  gravity: number;
  /** Upward acceleration applied while flapping (px/s^2). */
  lift: number;
  /** Linear drag coefficient (1/s). */
  drag: number;
  /** Horizontal drag coefficient (1/s). */
  dragX: number;
}

export const DEFAULT_PHYSICS: PhysicsParams = {
  gravity: 620,
  lift: 1500,
  drag: 0.45,
  dragX: 0.35,
};

export interface BirdState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface PhysicsInput {
  /** True while the player is flapping (holding/pressing). */
  flap: boolean;
  /** Horizontal wind force (px/s^2), e.g. from wind currents. */
  windX?: number;
  /** Vertical wind force (px/s^2). */
  windY?: number;
}

export function createBird(x = 0, y = 0): BirdState {
  return { x, y, vx: 0, vy: 0 };
}

/** Advance the bird by dt seconds. Returns a new state (immutable). */
export function stepPhysics(
  state: BirdState,
  input: PhysicsInput,
  dt: number,
  params: PhysicsParams = DEFAULT_PHYSICS,
): BirdState {
  const dtClamped = Math.min(Math.max(dt, 0), 0.1);
  let ax = (input.windX ?? 0);
  let ay = params.gravity + (input.windY ?? 0);
  if (input.flap) ay -= params.lift;

  let vx = state.vx + ax * dtClamped;
  let vy = state.vy + ay * dtClamped;

  // Linear drag (semi-implicit, stable for small dt).
  const dampX = Math.exp(-params.dragX * dtClamped);
  const dampY = Math.exp(-params.drag * dtClamped);
  vx *= dampX;
  vy *= dampY;

  return {
    x: state.x + vx * dtClamped,
    y: state.y + vy * dtClamped,
    vx,
    vy,
  };
}

/** Terminal velocity (downward) for the given params: gravity / drag. */
export function terminalVelocity(params: PhysicsParams = DEFAULT_PHYSICS): number {
  return params.gravity / params.drag;
}
