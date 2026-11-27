// farmer.js — the farmer chasing from behind. He is a pressure gauge, not
// a timer: he gains when the turkey stumbles, lunges when he gets close
// enough to smell dinner, and stops to search, baffled, when the turkey
// hides behind a hay bale. His gap to the turkey is the real health bar.
import { GROUND_Y } from './config.js';

const SEARCH_DURATION = 2.2;
// Seconds ducked behind a hay bale before the farmer loses the trail.
// A bale only covers the turkey for ~0.24 s as it scrolls past, so the
// threshold has to fit inside one pass, not a long stakeout.
const HIDE_TO_SEARCH = 0.15;
const LUNGE_GAP = 90;
const LUNGE_DURATION = 0.45;
const WINDED_DURATION = 1.4;
const LUNGE_COOLDOWN = 4;
const CATCH_GAP = 26;
const COMFORT_GAP = 175;
const MAX_GAP = 260;

export function createFarmer() {
  return {
    // Gap in px behind the turkey's x; the farmer's feet sit at
    // turkey.x - gap.
    gap: 150,
    mode: 'chase',
    modeTime: 0,
    lungeCooldown: 0,
    runPhase: 0,
    // True while the farmer is close enough to trigger the SPOTTED alarm.
    close: false,
    // Set when the farmer starts a lunge, so the game can play the alarm.
    justLunged: false,
    justStartedSearching: false,
  };
}

export function farmerX(farmer, turkeyX) {
  return turkeyX - farmer.gap;
}

/**
 * Advance the chase. `turkeySlow` is 0..1 while the turkey stumbles;
 * `hidden` is true while the turkey is ducked behind a hay bale.
 * Returns 'caught' when the farmer reaches the turkey.
 */
export function updateFarmer(farmer, dt, speed, turkeySlow, hidden, hiddenTime) {
  farmer.justLunged = false;
  farmer.justStartedSearching = false;
  farmer.modeTime += dt;
  if (farmer.lungeCooldown > 0) farmer.lungeCooldown -= dt;

  if (farmer.mode === 'search') {
    // Standing still, scratching his head: the gap grows back.
    farmer.gap = Math.min(MAX_GAP, farmer.gap + speed * 0.55 * dt);
    if (farmer.modeTime >= SEARCH_DURATION) {
      farmer.mode = 'chase';
      farmer.modeTime = 0;
    }
  } else if (farmer.mode === 'lunge') {
    // A short burst: scary, but it costs him the sprint, and a clean
    // runner is never caught by the lunge alone.
    farmer.gap -= speed * 0.3 * dt;
    if (farmer.modeTime >= LUNGE_DURATION) {
      farmer.mode = 'winded';
      farmer.modeTime = 0;
    }
  } else if (farmer.mode === 'winded') {
    // Bent over, hands on knees: the turkey pulls away again.
    farmer.gap = Math.min(MAX_GAP, farmer.gap + speed * 0.4 * dt);
    if (farmer.modeTime >= WINDED_DURATION) {
      farmer.mode = 'chase';
      farmer.modeTime = 0;
    }
  } else if (hidden && hiddenTime >= HIDE_TO_SEARCH) {
    farmer.mode = 'search';
    farmer.modeTime = 0;
    farmer.justStartedSearching = true;
  } else {
    // Chase: clean running slowly rebuilds the gap, a stumbling turkey
    // loses it, and a too-comfortable gap drifts back to the pressure
    // line — so one hit stings but never decides the run alone.
    if (turkeySlow > 0) farmer.gap -= speed * 0.3 * turkeySlow * dt;
    else if (farmer.gap < COMFORT_GAP) farmer.gap += speed * 0.12 * dt;
    if (farmer.gap > COMFORT_GAP) farmer.gap -= (farmer.gap - COMFORT_GAP) * 0.55 * dt;
    if (farmer.gap <= LUNGE_GAP && farmer.lungeCooldown <= 0) {
      farmer.mode = 'lunge';
      farmer.modeTime = 0;
      farmer.lungeCooldown = LUNGE_COOLDOWN;
      farmer.justLunged = true;
    }
  }

  farmer.close = farmer.gap < 110;
  farmer.runPhase += dt * (speed / 30);
  if (farmer.gap <= CATCH_GAP) return 'caught';
  return 'running';
}

/** Draw the farmer at his current gap, with his pitchfork and mood. */
export function drawFarmer(ctx, farmer, turkeyX, time) {
  const x = farmerX(farmer, turkeyX);
  if (x < -90) return;
  const feetY = GROUND_Y;
  const searching = farmer.mode === 'search';
  const winded = farmer.mode === 'winded';
  const lunging = farmer.mode === 'lunge';

  ctx.save();
  ctx.translate(x, feetY);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const legSwing = searching || winded ? 0 : Math.sin(farmer.runPhase * 6) * 12;
  // Legs: blue overalls.
  ctx.strokeStyle = '#2b4a7a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -42);
  ctx.lineTo(-4 + legSwing, -2);
  ctx.moveTo(6, -42);
  ctx.lineTo(6 - legSwing, -2);
  ctx.stroke();

  // Body: red plaid shirt under denim overalls.
  ctx.fillStyle = '#a83226';
  ctx.fillRect(-16, -78, 34, 38);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -66);
  ctx.lineTo(18, -66);
  ctx.moveTo(-16, -54);
  ctx.lineTo(18, -54);
  ctx.stroke();
  ctx.fillStyle = '#2b4a7a';
  ctx.fillRect(-14, -72, 30, 32);

  // Arms: one reaching forward when lunging, one holding the pitchfork.
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(12, -66);
  ctx.lineTo(lunging ? 34 : 24, -52);
  ctx.stroke();

  // Pitchfork.
  ctx.save();
  ctx.translate(26, -30);
  ctx.rotate(lunging ? -0.5 : 0.25);
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 7, -34);
    ctx.lineTo(i * 7, -48);
    ctx.stroke();
  }
  ctx.restore();

  // Head, straw hat, moustache.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(2, -88, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(2, -96, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -100, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-6, -90, 16, 3);
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(6, -90, 1.8, 0, Math.PI * 2);
  ctx.arc(12, -90, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Mood bubble: "!" on a lunge, "?" while searching.
  if (lunging || searching) {
    const bubbleX = x + 2;
    const bubbleY = feetY - 132;
    const mark = lunging ? '!' : '?';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bubbleX, bubbleY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1410';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = lunging ? '#d63a2f' : '#1c1410';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark, bubbleX, bubbleY + 1);
  }
}
