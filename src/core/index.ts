// Starling core: pure, DOM-free game logic.
// Plugin hosts import this module and drive it via createGame/step/state.

export const CORE_VERSION = '0.1.0';

export interface CoreSmoke {
  version: string;
  ready: boolean;
}

export function coreSmoke(): CoreSmoke {
  return { version: CORE_VERSION, ready: true };
}

export * from './seed';

export * from './physics';

export * from './wind';

export * from './stars';

export * from './game';

export * from './share';
