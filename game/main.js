// main.js — the game loop and the rules that tie the modules together.
// One world object holds everything; each step moves the run forward one
// fixed tick: the turkey runs, the farmer chases, hazards spawn and hit,
// and the score, lives and distance follow. The same step function drives
// the live game and the deterministic ?shot= scenes the screenshots use.
import { ESCAPE_METERS, GROUND_Y, STAGES, TURKEY_HEIGHT, VIEW, metersOf, runSpeed, stageFor } from './config.js';
import { createInput } from './input.js';
import { makeRng } from './rng.js';
import { createTurkey, drawTurkey, turkeyDuck, turkeyHit, turkeyJump, updateTurkey } from './turkey.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { checkHazards, spawnPattern, updateHazards } from './hazards.js';
import { drawEnd, drawPlay, drawTitle } from './render.js';
import {
  playCaught,
  playCorn,
  playEscaped,
  playHide,
  playHit,
  playJump,
  playSpotted,
  setMuted,
  isMuted,
  unlockAudio,
} from './audio.js';

const STEP = 1 / 60;
const SHOT_SEED = 7;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

if (shotName) document.body.classList.add('shot');

function createWorld(seed) {
  return {
    time: 0,
    distancePx: 0,
    score: 0,
    bonus: 0,
    lives: 3,
    corn: 0,
    best: 0,
    state: 'title',
    rng: makeRng(seed),
    turkey: createTurkey(),
    farmer: createFarmer(),
    hazards: [],
    particles: [],
    floaters: [],
    nextSpawnAt: 420,
    message: '',
    messageTime: 0,
    spottedAlarm: false,
  };
}

let world = createWorld(SHOT_SEED);

function resetWorld(seed) {
  const best = world.best;
  world = createWorld(seed);
  world.best = best;
}

function showMessage(text, seconds = 1.2) {
  world.message = text;
  world.messageTime = seconds;
}

function addDust(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: x + (world.rng.next() - 0.5) * 30,
      y: y + (world.rng.next() - 0.5) * 16,
      vx: (world.rng.next() - 0.5) * 120,
      vy: -world.rng.next() * 90,
      size: 3 + world.rng.next() * 4,
      life: 0.5,
      maxLife: 0.5,
      color,
    });
  }
}

function addFloater(x, y, text) {
  world.floaters.push({ x, y, text, life: 0.9, maxLife: 0.9 });
}

function startRun() {
  resetWorld((Math.random() * 100000) | 0);
  world.state = 'play';
  unlockAudio();
}

function endRun(escaped) {
  world.state = escaped ? 'escaped' : 'caught';
  world.best = Math.max(world.best, world.score);
  if (escaped) playEscaped();
  else playCaught();
}

/** One fixed tick of the run. `input` is { jump: bool, duck: bool }. */
function stepWorld(input) {
  world.time += STEP;
  if (world.messageTime > 0) {
    world.messageTime -= STEP;
    if (world.messageTime <= 0) world.message = '';
  }

  if (world.state !== 'play') return;

  const meters = metersOf(world.distancePx);
  const turkey = world.turkey;
  const stumbling = turkey.stumble > 0 ? 1 : 0;
  const speed = runSpeed(meters) * (stumbling ? 0.55 : 1);
  world.speed = speed;

  if (input.jump) {
    if (turkeyJump(turkey)) playJump();
  }
  turkeyDuck(turkey, input.duck);

  world.distancePx += speed * STEP;
  world.score = metersOf(world.distancePx) * 10 + world.corn * 50 + world.bonus;

  if (world.distancePx >= world.nextSpawnAt) {
    spawnPattern(world, world.rng);
    const gap = STAGES[stageFor(metersOf(world.distancePx))].spawnGap;
    // Keep patterns at least ~0.85 s of travel apart at the current
    // speed: a jump lasts 0.72 s, so tighter spacing would ask the
    // turkey to land on one obstacle while clearing the last.
    world.nextSpawnAt = world.distancePx + Math.max(gap, speed * 0.85) * world.rng.range(0.95, 1.25);
  }

  updateTurkey(turkey, STEP, speed);
  updateHazards(world, STEP, speed);

  const outcome = checkHazards(world);
  turkey.hidden = outcome.hiding;
  if (outcome.corn > 0) {
    world.corn += outcome.corn;
    playCorn();
    addFloater(turkey.x + 30, turkey.y - 20, `+${outcome.corn * 50}`);
    addDust(turkey.x + 30, turkey.y + 10, '#f7c948', 6);
  }
  if (outcome.hit && turkey.invulnerable <= 0) {
    world.lives -= 1;
    turkeyHit(turkey);
    playHit();
    addDust(turkey.x + 30, turkey.y + 20, '#d63a2f', 10);
    showMessage(world.lives > 0 ? 'OUCH!' : '');
    if (world.lives <= 0) {
      endRun(false);
      return;
    }
  }

  const farmerResult = updateFarmer(world.farmer, STEP, speed, stumbling, turkey.hidden, turkey.hiddenTime);
  if (world.farmer.justLunged) {
    playSpotted();
    showMessage('HE IS RIGHT BEHIND YOU!', 1.0);
  }
  if (world.farmer.justStartedSearching) {
    playHide();
    world.bonus += 25;
    showMessage('HIDDEN! He lost you...', 1.4);
    addFloater(turkey.x + 30, turkey.y - 20, '+25 SNEAKY');
  }
  if (farmerResult === 'caught') {
    endRun(false);
    return;
  }

  if (metersOf(world.distancePx) >= ESCAPE_METERS) {
    endRun(true);
    return;
  }

  for (const particle of world.particles) {
    particle.x += particle.vx * STEP;
    particle.y += particle.vy * STEP;
    particle.vy += 300 * STEP;
    particle.life -= STEP;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const floater of world.floaters) {
    floater.y -= 40 * STEP;
    floater.life -= STEP;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

function drawWorld() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'play') drawPlay(ctx, world);
  else drawEnd(ctx, world);
}

// --- The autopilot: steers the deterministic screenshot scenes. ---------
// It looks at the hazards ahead and jumps fences, ovens and stuck knives,
// ducks under thrown knives and behind hay bales when the farmer is close,
// and hops for high corn. A horizon of 0 means it never reacts (the
// turkey gets caught, as a panicked player would).
function autopilot(horizon) {
  // A horizon of 0 means no reaction at all: the turkey gets caught.
  if (horizon <= 0) return { jump: false, duck: false };
  const turkey = world.turkey;
  const ahead = turkey.x + turkey.width;
  // When to leave the ground: the jump stays above an obstacle for a
  // window that scales with speed, so time the leap to the obstacle's
  // arrival instead of a fixed distance.
  const jumpAt = Math.max(20, world.speed * 0.34 - 55);
  let jump = false;
  let duck = false;
  for (const hazard of world.hazards) {
    const distance = hazard.x - ahead;
    // A thrown knife is 46 px wide: keep ducking until it has fully
    // passed the turkey, not just until its tip reaches the turkey.
    const behind = hazard.kind === 'knife-thrown' ? -110 : -40;
    if (distance < behind || distance > horizon) continue;
    if (hazard.kind === 'fence' || hazard.kind === 'oven' || hazard.kind === 'knife-stuck') {
      if (distance < jumpAt) {
        // On the ground, leap; in the air, spend the double jump only
        // when falling low onto the next obstacle — high above one that
        // is already passing under, a second leap is wasted air.
        if (turkey.grounded) jump = true;
        else if (
          turkey.jumpsUsed < 2 &&
          turkey.vy > -350 &&
          turkey.y > GROUND_Y - TURKEY_HEIGHT - 80 &&
          distance > -20
        ) {
          jump = true;
        }
      }
    } else if (hazard.kind === 'knife-thrown') {
      if (distance < 210) duck = true;
      // Airborne and low as a thrown knife arrives: leap over it — the
      // knife flies at head height, so a turkey above it is safe. The
      // window stays open while the knife still overlaps the turkey,
      // since the leap lifts the turkey clear at once.
      if (
        !turkey.grounded &&
        turkey.jumpsUsed < 2 &&
        turkey.vy > -350 &&
        turkey.y > GROUND_Y - TURKEY_HEIGHT - 70 &&
        distance > -60 &&
        distance < 250
      ) {
        jump = true;
      }
    } else if (hazard.kind === 'hay') {
      // Hide only when the bale is right on the turkey: ducking from
      // far off just runs the turkey, still standing tall in its box,
      // into the bale's front face. Any earlier and the bale is jumped.
      if (world.farmer.gap < 160 && distance < 25) duck = true;
      else if (distance < jumpAt) {
        if (turkey.grounded) jump = true;
        else if (
          turkey.jumpsUsed < 2 &&
          turkey.vy > -350 &&
          turkey.y > GROUND_Y - TURKEY_HEIGHT - 80 &&
          distance > -20
        ) {
          jump = true;
        }
      }
    } else if (hazard.kind === 'corn' && hazard.y < GROUND_Y - 80) {
      if (turkey.grounded && distance < 90) jump = true;
    }
  }
  return { jump, duck };
}

function simulate(seconds, horizon) {
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state !== 'play') break;
    stepWorld(autopilot(horizon));
  }
}

/**
 * Stage one of the four screenshot scenes from a fresh seeded world, so
 * the same URL always renders the same frame: title (fresh world), play
 * (16 seconds of good running), caught (a panicked turkey that never
 * reacts), escaped (a full good run to 1200 m).
 */
function stageShot(name) {
  resetWorld(SHOT_SEED);
  if (name === 'play') {
    world.state = 'play';
    simulate(16, 300);
    if (world.state !== 'play') {
      resetWorld(SHOT_SEED);
      world.state = 'play';
      simulate(10, 300);
    }
  } else if (name === 'caught') {
    world.state = 'play';
    simulate(120, 0);
    if (world.state !== 'caught') {
      world.lives = 0;
      endRun(false);
    }
  } else if (name === 'escaped') {
    world.state = 'play';
    simulate(400, 300);
    if (world.state !== 'escaped') {
      world.distancePx = ESCAPE_METERS * 50;
      endRun(true);
    }
  }
  // Any other name (including 'title') stays on the title screen.
  drawWorld();
  window.__shotReady = true;
}

// --- Live game wiring ----------------------------------------------------
const input = createInput({
  onJump() {
    unlockAudio();
    if (world.state === 'title') startRun();
    else if (world.state === 'play') {
      if (turkeyJump(world.turkey)) playJump();
    } else {
      startRun();
    }
  },
  onDuckStart() {
    unlockAudio();
  },
  onRestart() {
    if (world.state !== 'play') startRun();
  },
  onConfirm() {
    if (world.state !== 'play') startRun();
  },
  onMute() {
    setMuted(!isMuted());
  },
});

let lastTime = 0;
let accumulator = 0;
function frame(timestamp) {
  if (lastTime === 0) lastTime = timestamp;
  const dt = Math.min(0.1, (timestamp - lastTime) / 1000);
  lastTime = timestamp;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    stepWorld({ jump: input.takeJump(), duck: input.duckHeld });
    accumulator -= STEP;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;
  drawWorld();
  window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shotName) {
  stageShot(shotName);
} else {
  requestAnimationFrame(frame);
}
