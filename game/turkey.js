// turkey.js — the player: a turkey that auto-runs, jumps, ducks and hides.
// Physics live here; the drawing is all canvas shapes, an original bird:
// brown body, fanned tail, red wattle, orange beak, two scrambling legs.
import { GRAVITY, GROUND_Y, JUMP_VELOCITY, TURKEY_DUCK_HEIGHT, TURKEY_HEIGHT, TURKEY_WIDTH, TURKEY_X } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y - TURKEY_HEIGHT,
    vy: 0,
    width: TURKEY_WIDTH,
    height: TURKEY_HEIGHT,
    grounded: true,
    ducking: false,
    // Jumps used since leaving the ground: the turkey can jump twice
    // before landing, so a tight pair of obstacles stays clearable.
    jumpsUsed: 0,
    // Seconds of stumble after a hit: the run slows and the farmer gains.
    stumble: 0,
    // Seconds of invulnerability after a hit, so one hazard cannot eat
    // two lives at once.
    invulnerable: 0,
    // Seconds spent ducked behind a hay bale; long enough and the farmer
    // loses the trail and starts searching.
    hiddenTime: 0,
    hidden: false,
    runPhase: 0,
    squash: 0,
  };
}

/** The turkey's collision box: shorter and lower while ducking. */
export function turkeyBox(turkey) {
  const height = turkey.ducking ? TURKEY_DUCK_HEIGHT : TURKEY_HEIGHT;
  return { x: turkey.x + 6, y: turkey.y + (TURKEY_HEIGHT - height), width: turkey.width - 12, height };
}

export function turkeyJump(turkey) {
  if (turkey.stumble > 0) return false;
  // One jump from the ground, one more in the air: a double jump.
  if (!turkey.grounded && turkey.jumpsUsed >= 2) return false;
  turkey.vy = JUMP_VELOCITY;
  turkey.grounded = false;
  turkey.ducking = false;
  turkey.jumpsUsed += 1;
  turkey.squash = -0.18;
  return true;
}

export function turkeyDuck(turkey, held) {
  turkey.ducking = held && turkey.grounded;
}

export function turkeyHit(turkey) {
  turkey.stumble = 0.65;
  turkey.invulnerable = 1.2;
  turkey.vy = Math.min(turkey.vy, -260);
  turkey.grounded = false;
  // The bounce counts as the first jump, so the turkey keeps one leap
  // to recover with instead of falling helpless onto the next hazard.
  turkey.jumpsUsed = 1;
}

export function updateTurkey(turkey, dt, speed) {
  if (turkey.stumble > 0) turkey.stumble -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  if (turkey.squash < 0) turkey.squash = Math.min(0, turkey.squash + dt * 1.4);
  else if (turkey.squash > 0) turkey.squash = Math.max(0, turkey.squash - dt * 1.4);

  if (!turkey.grounded) {
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY_HEIGHT) {
      turkey.y = GROUND_Y - TURKEY_HEIGHT;
      turkey.vy = 0;
      turkey.grounded = true;
      turkey.jumpsUsed = 0;
      turkey.squash = 0.16;
    }
  }
  const runRate = turkey.grounded ? speed / 34 : 0;
  turkey.runPhase += dt * runRate;
  if (turkey.hidden) turkey.hiddenTime += dt;
  else turkey.hiddenTime = 0;
}

/** Draw the turkey at its current pose. `time` drives the leg cycle. */
export function drawTurkey(ctx, turkey, time) {
  const box = turkeyBox(turkey);
  const cx = box.x + box.width / 2;
  const feetY = GROUND_Y;
  const stretch = 1 + turkey.squash;
  const squashX = 1 - turkey.squash * 0.6;
  const ducking = turkey.ducking;

  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(squashX, stretch);
  ctx.translate(-cx, -feetY);

  const bodyY = ducking ? feetY - 22 : feetY - 34;
  const bodyRx = ducking ? 34 : 26;
  const bodyRy = ducking ? 16 : 24;

  // Fanned tail feathers behind the body.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(cx - 22, bodyY + 2);
    ctx.rotate(i * 0.38);
    ctx.beginPath();
    ctx.ellipse(-8, -14, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#a06a35' : '#8a5a2b';
    ctx.restore();
  }
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.ellipse(cx - 26, bodyY - 12, 5, 12, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Legs: two scrambling sticks while running, tucked while airborne.
  ctx.strokeStyle = '#e07840';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase * 6) * 10 : 6;
  ctx.beginPath();
  ctx.moveTo(cx - 6, bodyY + bodyRy - 4);
  ctx.lineTo(cx - 6 + legSwing, feetY - 2);
  ctx.moveTo(cx + 6, bodyY + bodyRy - 4);
  ctx.lineTo(cx + 6 - legSwing, feetY - 2);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.ellipse(cx, bodyY, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#935c2e';
  ctx.beginPath();
  ctx.ellipse(cx + 4, bodyY - 4, bodyRx - 8, bodyRy - 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = '#5e3a1a';
  ctx.beginPath();
  ctx.ellipse(cx - 2, bodyY + 2, 16, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle and a worried eye.
  const headX = ducking ? cx + 30 : cx + 22;
  const headY = ducking ? bodyY - 2 : bodyY - bodyRy - 6;
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(headX, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f08a1d';
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 20, headY + 2);
  ctx.lineTo(headX + 8, headY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d63a2f';
  ctx.beginPath();
  ctx.ellipse(headX + 6, headY + 10, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 3, headY - 3, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(headX + 4, headY - 3, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Blinking invulnerability: the turkey flickers after a hit.
  if (turkey.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(box.x - 4, box.y - 4, box.width + 8, box.height + 8);
  }
}
