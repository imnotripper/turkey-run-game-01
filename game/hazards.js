// hazards.js — everything the turkey must dodge, jump or hide from, and
// the corn it wants: fences, the oven, the farmer's thrown and falling
// carving knives, hay bales to hide behind, and corn cobs. Spawning follows
// the stage table (farmyard, barnyard, kitchen), and every hazard is drawn
// in code — no images.
import { GROUND_Y, STAGES, VIEW, stageFor } from './config.js';
import { turkeyBox } from './turkey.js';

export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_THROWN = 'knife-thrown';
export const KIND_KNIFE_FALL = 'knife-fall';
export const KIND_KNIFE_STUCK = 'knife-stuck';
export const KIND_HAY = 'hay';
export const KIND_CORN = 'corn';

function makeHazard(kind, x, extra = {}) {
  return { kind, x, y: GROUND_Y, t: 0, scored: false, ...extra };
}

/**
 * Pick the next obstacle pattern for the current stage and append it at
 * the right edge. Patterns are spaced so the turkey always has a fair
 * jump window; the kitchen adds ovens and knives to the mix.
 */
export function spawnPattern(world, rng) {
  const meters = world.distancePx / 50;
  const stage = STAGES[stageFor(meters)];
  const x = VIEW.width + 60;
  const roll = rng.next();
  const list = world.hazards;

  if (roll < stage.ovenChance) {
    list.push(makeHazard(KIND_OVEN, x, { w: 72, h: 56 }));
    if (rng.chance(0.5)) list.push(makeHazard(KIND_CORN, x + 130, { w: 26, h: 30, y: GROUND_Y - 96 }));
    return;
  }
  if (roll < stage.ovenChance + stage.knifeChance) {
    if (rng.chance(0.55)) {
      list.push(makeHazard(KIND_KNIFE_THROWN, x, { w: 46, h: 10, y: GROUND_Y - 48 }));
    } else {
      list.push(makeHazard(KIND_KNIFE_FALL, x + 140, { w: 16, h: 54, y: -60, vy: 0 }));
    }
    if (rng.chance(0.4)) list.push(makeHazard(KIND_CORN, x + 220, { w: 26, h: 30, y: GROUND_Y - 40 }));
    return;
  }
  if (roll < 0.62) {
    // Fence, sometimes a double in the kitchen.
    list.push(makeHazard(KIND_FENCE, x, { w: 34, h: 54 }));
    if (stageFor(meters) === 2 && rng.chance(0.45)) {
      list.push(makeHazard(KIND_FENCE, x + 120, { w: 34, h: 54 }));
    }
    if (rng.chance(0.45)) list.push(makeHazard(KIND_CORN, x + 60, { w: 26, h: 30, y: GROUND_Y - 100 }));
    return;
  }
  if (roll < 0.82) {
    // Hay bale: a hiding spot when the farmer is close, a jump otherwise.
    list.push(makeHazard(KIND_HAY, x, { w: 72, h: 54 }));
    if (rng.chance(0.5)) list.push(makeHazard(KIND_CORN, x + 110, { w: 26, h: 30, y: GROUND_Y - 40 }));
    return;
  }
  // A breather: just corn, low or high.
  const high = rng.chance(0.5);
  list.push(makeHazard(KIND_CORN, x, { w: 26, h: 30, y: high ? GROUND_Y - 100 : GROUND_Y - 40 }));
  if (rng.chance(0.5)) list.push(makeHazard(KIND_CORN, x + 70, { w: 26, h: 30, y: high ? GROUND_Y - 100 : GROUND_Y - 40 }));
}

export function updateHazards(world, dt, speed) {
  for (const hazard of world.hazards) {
    hazard.t += dt;
    if (hazard.kind === KIND_KNIFE_THROWN) {
      // Only a touch faster than the world: a knife that outruns the
      // scroll would catch the obstacle ahead of it and arrive on top
      // of another hazard, which no jump or duck can answer.
      hazard.x -= (speed + 30) * dt;
    } else if (hazard.kind === KIND_KNIFE_FALL) {
      hazard.vy = (hazard.vy ?? 0) + 2400 * dt;
      hazard.y += hazard.vy * dt;
      hazard.x -= speed * dt;
      if (hazard.y >= GROUND_Y - 34) {
        hazard.kind = KIND_KNIFE_STUCK;
        hazard.y = GROUND_Y;
        hazard.w = 16;
        hazard.h = 34;
      }
    } else {
      hazard.x -= speed * dt;
    }
  }
  world.hazards = world.hazards.filter((hazard) => hazard.x > -160);
}

function hazardBox(hazard) {
  switch (hazard.kind) {
    case KIND_FENCE:
      return { x: hazard.x, y: GROUND_Y - 54, width: 34, height: 54 };
    case KIND_OVEN:
      // Generous hitbox: the drawn oven is 64 tall, the box 56, so a
      // jump that clears the door frame by a feather still counts.
      return { x: hazard.x, y: GROUND_Y - 56, width: 72, height: 56 };
    case KIND_KNIFE_THROWN:
      // Generous hitbox: the drawn blade spans 36..46 px up, the box
      // only 40..46, so a turkey a feather above the blade still counts
      // as clear. Standing turkeys are still hit; ducking ones pass.
      return { x: hazard.x, y: hazard.y + 2, width: 46, height: 6 };
    case KIND_KNIFE_FALL:
      return { x: hazard.x, y: hazard.y, width: 16, height: 54 };
    case KIND_KNIFE_STUCK:
      return { x: hazard.x, y: GROUND_Y - 34, width: 16, height: 34 };
    case KIND_HAY:
      return { x: hazard.x, y: GROUND_Y - 54, width: 72, height: 54 };
    case KIND_CORN:
      return { x: hazard.x, y: hazard.y, width: 26, height: 30 };
    default:
      return { x: hazard.x, y: GROUND_Y, width: 0, height: 0 };
  }
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * Check the turkey against every hazard. Returns what happened this step:
 * hit (a damaging hazard touched the turkey), corn (cobs collected) and
 * hiding (the turkey is ducked behind a hay bale). Hazards already counted
 * are marked so one obstacle cannot hit twice.
 */
export function checkHazards(world) {
  const box = turkeyBox(world.turkey);
  const result = { hit: false, hitKind: '', corn: 0, hiding: false };
  for (const hazard of world.hazards) {
    const hazardBoxValue = hazardBox(hazard);
    if (hazard.kind === KIND_CORN) {
      if (!hazard.scored && boxesOverlap(box, hazardBoxValue)) {
        hazard.scored = true;
        result.corn += 1;
      }
      continue;
    }
    if (hazard.kind === KIND_HAY) {
      if (boxesOverlap(box, hazardBoxValue)) {
        if (world.turkey.ducking) result.hiding = true;
        else if (!hazard.scored && world.turkey.invulnerable <= 0) {
          hazard.scored = true;
          result.hit = true;
          result.hitKind = hazard.kind;
        }
      }
      continue;
    }
    if (!hazard.scored && boxesOverlap(box, hazardBoxValue)) {
      hazard.scored = true;
      result.hit = true;
      result.hitKind = hazard.kind;
    }
  }
  return result;
}

/** Draw every hazard except hay bales the turkey hides behind (see below). */
export function drawHazards(ctx, world) {
  for (const hazard of world.hazards) {
    if (hazard.kind === KIND_HAY) continue;
    drawOneHazard(ctx, hazard);
  }
}

/** Draw hay bales that overlap the turkey AFTER the turkey, so it hides. */
export function drawHayFront(ctx, world) {
  const box = turkeyBox(world.turkey);
  for (const hazard of world.hazards) {
    if (hazard.kind !== KIND_HAY) continue;
    if (boxesOverlap(box, hazardBox(hazard))) drawOneHazard(ctx, hazard);
    else drawOneHazard(ctx, hazard);
  }
}

function drawOneHazard(ctx, hazard) {
  switch (hazard.kind) {
    case KIND_FENCE:
      drawFence(ctx, hazard);
      break;
    case KIND_OVEN:
      drawOven(ctx, hazard);
      break;
    case KIND_KNIFE_THROWN:
      drawThrownKnife(ctx, hazard);
      break;
    case KIND_KNIFE_FALL:
      drawFallingKnife(ctx, hazard);
      break;
    case KIND_KNIFE_STUCK:
      drawStuckKnife(ctx, hazard);
      break;
    case KIND_HAY:
      drawHay(ctx, hazard);
      break;
    case KIND_CORN:
      drawCorn(ctx, hazard);
      break;
    default:
      break;
  }
}

function drawFence(ctx, hazard) {
  const x = hazard.x;
  const top = GROUND_Y - 54;
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x, top, 6, 54);
  ctx.fillRect(x + 28, top, 6, 54);
  ctx.fillStyle = '#96683e';
  ctx.fillRect(x - 4, top + 8, 42, 8);
  ctx.fillRect(x - 4, top + 30, 42, 8);
  ctx.fillStyle = '#5e3a1a';
  ctx.fillRect(x - 4, top, 42, 4);
}

function drawOven(ctx, hazard) {
  const x = hazard.x;
  const top = GROUND_Y - 64;
  // Heat glow behind the oven mouth.
  const glow = ctx.createRadialGradient(x + 36, top + 40, 6, x + 36, top + 40, 60);
  glow.addColorStop(0, 'rgba(255,140,40,0.45)');
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 24, top - 16, 120, 96);
  ctx.fillStyle = '#3a3a42';
  ctx.fillRect(x, top, 72, 64);
  ctx.fillStyle = '#23232a';
  ctx.fillRect(x + 5, top + 5, 62, 54);
  // Oven door with a glowing window and a dial.
  ctx.fillStyle = '#181820';
  ctx.fillRect(x + 11, top + 20, 50, 34);
  ctx.fillStyle = '#ff8c28';
  ctx.fillRect(x + 17, top + 26, 38, 14);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(x + 17, top + 26, 38, 5);
  ctx.fillStyle = '#c8c8d0';
  ctx.beginPath();
  ctx.arc(x + 62, top + 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c8c8d0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 62, top + 10);
  ctx.lineTo(x + 65, top + 7);
  ctx.stroke();
  // Chimney with a wisp of smoke.
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x + 48, top - 18, 15, 20);
  ctx.fillStyle = 'rgba(220,220,220,0.5)';
  ctx.beginPath();
  ctx.arc(x + 55, top - 24, 5, 0, Math.PI * 2);
  ctx.arc(x + 61, top - 32, 7, 0, Math.PI * 2);
  ctx.fill();
  // "HOT" warning.
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', x + 36, top + 52);
}

function drawThrownKnife(ctx, hazard) {
  const x = hazard.x;
  const y = hazard.y;
  ctx.save();
  ctx.translate(x + 23, y + 5);
  ctx.rotate(0.12);
  // Blade.
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-23, -4);
  ctx.lineTo(10, -5);
  ctx.lineTo(23, 0);
  ctx.lineTo(10, 5);
  ctx.lineTo(-23, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Handle.
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-23, -5, 14, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-8, -3, 14, 2);
  ctx.restore();
  // Motion streaks.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 52, y + 2);
  ctx.lineTo(x + 78, y + 2);
  ctx.moveTo(x + 56, y + 8);
  ctx.lineTo(x + 74, y + 8);
  ctx.stroke();
}

function drawFallingKnife(ctx, hazard) {
  // Telegraph: a red shadow ellipse where it will land.
  ctx.fillStyle = 'rgba(214,58,47,0.35)';
  ctx.beginPath();
  ctx.ellipse(hazard.x + 8, GROUND_Y + 4, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(hazard.x + 8, hazard.y + 27);
  ctx.rotate(0.06);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-6, -27);
  ctx.lineTo(6, -27);
  ctx.lineTo(8, 10);
  ctx.lineTo(0, 27);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-8, -27, 16, 12);
  ctx.restore();
}

function drawStuckKnife(ctx, hazard) {
  const x = hazard.x;
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(x, GROUND_Y - 34);
  ctx.lineTo(x + 16, GROUND_Y - 34);
  ctx.lineTo(x + 12, GROUND_Y - 8);
  ctx.lineTo(x + 8, GROUND_Y);
  ctx.lineTo(x + 4, GROUND_Y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x - 2, GROUND_Y - 46, 20, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 8, GROUND_Y + 3, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHay(ctx, hazard) {
  const x = hazard.x;
  const top = GROUND_Y - 54;
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath();
  ctx.ellipse(x + 36, top + 27, 36, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8892a';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + 36, top + 27, 30 - Math.abs(i) * 4, 20 - Math.abs(i) * 3, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10, top + 12);
  ctx.lineTo(x + 62, top + 12);
  ctx.moveTo(x + 6, top + 40);
  ctx.lineTo(x + 66, top + 40);
  ctx.stroke();
}

function drawCorn(ctx, hazard) {
  const x = hazard.x;
  const y = hazard.y;
  const bob = Math.sin(hazard.t * 4) * 3;
  ctx.save();
  ctx.translate(x + 13, y + 15 + bob);
  ctx.rotate(0.35);
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a83c';
  for (let i = -1; i <= 1; i += 1) {
    ctx.fillRect(i * 5 - 1, -11, 2, 22);
  }
  ctx.fillStyle = '#4a7a2e';
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.lineTo(0, 16);
  ctx.lineTo(8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
