// config.js — the one place for the numbers every module shares: the
// canvas size, the ground line, the turkey's physics, the farmer's chase
// and the stages from farmyard to kitchen. Nothing here touches the DOM.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 470;
export const GRAVITY = 2100;
export const JUMP_VELOCITY = -760;
export const TURKEY_X = 190;
export const TURKEY_WIDTH = 64;
export const TURKEY_HEIGHT = 58;
export const TURKEY_DUCK_HEIGHT = 34;
export const START_LIVES = 3;
export const ESCAPE_METERS = 1200;
export const PX_PER_METER = 50;
export const MAX_LIVES = 3;

// Speed in px/s at the start of each stage; the run also quickens with
// distance, so the kitchen is genuinely faster than the farmyard.
export const STAGES = [
  { name: 'FARMYARD', untilMeters: 400, baseSpeed: 280, spawnGap: 330, knifeChance: 0.0, ovenChance: 0.05 },
  { name: 'BARNYARD', untilMeters: 800, baseSpeed: 330, spawnGap: 320, knifeChance: 0.22, ovenChance: 0.18 },
  { name: 'KITCHEN', untilMeters: Infinity, baseSpeed: 390, spawnGap: 300, knifeChance: 0.34, ovenChance: 0.30 },
];

export function stageFor(meters) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (meters < STAGES[i].untilMeters) return i;
  }
  return STAGES.length - 1;
}

export function runSpeed(meters) {
  const stage = STAGES[stageFor(meters)];
  return Math.min(540, stage.baseSpeed + meters * 0.12);
}

export function metersOf(distancePx) {
  return Math.floor(distancePx / PX_PER_METER);
}
