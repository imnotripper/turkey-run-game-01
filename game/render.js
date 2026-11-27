// render.js — everything the player sees: the scrolling autumn world
// (farmyard, barnyard, kitchen), the HUD, the title screen and the two end
// screens. All art is drawn in code; the palette stays autumn throughout
// so the farm and the kitchen read as one journey.
import { ESCAPE_METERS, GROUND_Y, STAGES, VIEW, metersOf, stageFor } from './config.js';
import { drawFarmer } from './farmer.js';
import { drawHayFront, drawHazards } from './hazards.js';
import { drawTurkey } from './turkey.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The scrolling world behind the action, per stage. */
export function drawBackground(ctx, world) {
  const stage = stageFor(metersOf(world.distancePx));
  const scroll = world.distancePx;

  if (stage === 2) {
    drawKitchenBackground(ctx, world);
  } else {
    drawFarmBackground(ctx, world, stage);
  }

  // Ground: a dirt path outside, checkered tiles in the kitchen.
  if (stage === 2) {
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#a06a45';
    for (let x = -((scroll * 1) % 60); x < VIEW.width; x += 60) {
      ctx.fillRect(x, GROUND_Y, 58, 34);
      ctx.fillRect(x + 30, GROUND_Y + 34, 58, 36);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 4);
  } else {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#8a5f36';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    ctx.fillStyle = '#6a4526';
    for (let x = -((scroll * 1) % 90); x < VIEW.width; x += 90) {
      ctx.beginPath();
      ctx.ellipse(x + 30, GROUND_Y + 42, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFarmBackground(ctx, world, stage) {
  const scroll = world.distancePx;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2e1e4a');
  sky.addColorStop(0.55, '#b34a2e');
  sky.addColorStop(1, '#e08a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(760, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,200,140,0.5)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 340 - scroll * 0.12) % 1100 + 1100) % 1100 - 80;
    ctx.beginPath();
    ctx.ellipse(cx, 70 + i * 36, 70, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills and the barn silhouette.
  ctx.fillStyle = '#5a2e3a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 60) {
    ctx.lineTo(x, GROUND_Y - 60 - Math.sin((x + scroll * 0.3) / 160) * 26);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  const barnX = 620 - ((scroll * 0.3) % 1400);
  ctx.fillStyle = '#4a2430';
  ctx.fillRect(barnX, GROUND_Y - 150, 150, 150);
  ctx.beginPath();
  ctx.moveTo(barnX - 12, GROUND_Y - 150);
  ctx.lineTo(barnX + 75, GROUND_Y - 200);
  ctx.lineTo(barnX + 162, GROUND_Y - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(barnX + 60, GROUND_Y - 90, 30, 30);
  // Fence posts scrolling past, nearer than the hills.
  ctx.fillStyle = '#4a3220';
  for (let x = -((scroll * 0.6) % 120); x < VIEW.width; x += 120) {
    ctx.fillRect(x, GROUND_Y - 46, 8, 46);
    ctx.fillRect(x + 8, GROUND_Y - 38, 112, 5);
  }
  if (stage === 1) {
    // Barnyard: a clothes line and pumpkins by the path.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(80, GROUND_Y - 120);
    ctx.lineTo(320, GROUND_Y - 120);
    ctx.stroke();
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(140, GROUND_Y - 120, 26, 34);
    ctx.fillStyle = '#d96a2e';
    ctx.beginPath();
    ctx.ellipse(880, GROUND_Y - 12, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchenBackground(ctx, world) {
  // Warm kitchen wall, tiled wainscot and a window onto the dusk.
  const wall = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  wall.addColorStop(0, '#c98a5a');
  wall.addColorStop(1, '#a06a45');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  ctx.fillStyle = '#e8d8b8';
  for (let y = GROUND_Y - 130; y < GROUND_Y; y += 26) {
    for (let x = 0; x < VIEW.width; x += 52) {
      ctx.fillRect(x + ((y / 26) % 2) * 26, y, 50, 24);
    }
  }
  // Window with the farmyard dusk outside.
  ctx.fillStyle = '#2e1e4a';
  ctx.fillRect(90, 60, 150, 130);
  ctx.fillStyle = '#e08a3c';
  ctx.fillRect(98, 68, 134, 114);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(200, 110, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8d8b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(90, 60, 150, 130);
  ctx.beginPath();
  ctx.moveTo(165, 60);
  ctx.lineTo(165, 190);
  ctx.moveTo(90, 125);
  ctx.lineTo(240, 125);
  ctx.stroke();
  // Hanging pots and a shelf with jars.
  ctx.fillStyle = '#3a3a42';
  ctx.beginPath();
  ctx.arc(700, 120, 26, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(780, 120, 22, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(560, 210, 220, 10);
  ctx.fillStyle = '#d96a2e';
  ctx.fillRect(580, 176, 26, 34);
  ctx.fillStyle = '#4a7a2e';
  ctx.fillRect(630, 176, 26, 34);
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(680, 176, 26, 34);
}

/** The in-play frame: world, farmer, turkey, hazards, HUD. */
export function drawPlay(ctx, world) {
  drawBackground(ctx, world);
  drawHazards(ctx, world);
  drawFarmer(ctx, world.farmer, world.turkey.x, world.time);
  drawTurkey(ctx, world.turkey, world.time);
  drawHayFront(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (world.farmer.close && world.state === 'play') drawSpotted(ctx, world);
  if (world.message) drawMessage(ctx, world);
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / floater.maxLife);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const meters = metersOf(world.distancePx);
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(20,12,8,0.55)';
  roundRect(ctx, 12, 10, 936, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe8c0';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${world.score}`, 28, 36);
  ctx.fillText(`DIST ${meters} m`, 250, 36);
  ctx.fillText(`CORN ${world.corn}`, 430, 36);
  // Lives as little turkey heads.
  for (let i = 0; i < 3; i += 1) {
    const lx = 590 + i * 34;
    ctx.fillStyle = i < world.lives ? '#d63a2f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(lx, 36, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < world.lives ? '#f08a1d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(lx + 8, 34);
    ctx.lineTo(lx + 18, 37);
    ctx.lineTo(lx + 8, 40);
    ctx.closePath();
    ctx.fill();
  }
  // Stage and the escape progress bar.
  ctx.fillStyle = '#ffe8c0';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(STAGES[stageFor(meters)].name, 936, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 700, 42, 236, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7ac74f';
  roundRect(ctx, 700, 42, Math.min(236, (meters / ESCAPE_METERS) * 236), 8, 4);
  ctx.fill();
  ctx.restore();
}

function drawSpotted(ctx, world) {
  const pulse = 0.10 + 0.06 * Math.sin(world.time * 10);
  ctx.fillStyle = `rgba(214,58,47,${pulse})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPOTTED!', VIEW.width / 2, 110);
}

function drawMessage(ctx, world) {
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.message, VIEW.width / 2, 150);
}

function drawPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  roundRect(ctx, 180, 84, 600, 396, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 180, 84, 600, 396, 16);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW.width / 2, 144);
  ctx.fillStyle = '#ffe8c0';
  ctx.font = '20px sans-serif';
  lines.forEach((line, index) => {
    ctx.fillText(line, VIEW.width / 2, 204 + index * 30);
  });
}

/** Title screen: the game, the stakes and the controls. */
export function drawTitle(ctx, world) {
  drawBackground(ctx, world);
  drawTurkey(ctx, world.turkey, world.time);
  drawFarmer(ctx, world.farmer, world.turkey.x, world.time);
  ctx.fillStyle = 'rgba(20,12,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPanel(
    ctx,
    'TURKEY RUN!',
    [
      'Thanksgiving is coming — and you are the main course.',
      'Run 1200 m from the farmyard to freedom.',
      '',
      'SPACE / CLICK — jump (press twice = double jump)',
      'DOWN — duck & hide in the hay',
      'Dodge fences, leap the oven, duck the carving knives.',
      'Grab corn. Do not let the farmer reach you.',
      '',
      'Press SPACE or CLICK to start',
    ],
    '#ffb347',
  );
  if (world.best > 0) {
    ctx.fillStyle = '#ffe8c0';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Best score: ${world.best}`, VIEW.width / 2, 505);
  }
}

/** End screen: caught (dinner) or escaped (freedom), with a restart. */
export function drawEnd(ctx, world) {
  drawBackground(ctx, world);
  if (world.state === 'caught') {
    drawFarmer(ctx, world.farmer, world.turkey.x, world.time);
  } else {
    drawTurkey(ctx, world.turkey, world.time);
  }
  ctx.fillStyle = 'rgba(20,12,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (world.state === 'caught') {
    drawPanel(
      ctx,
      'CAUGHT!',
      [
        'The farmer got you. Dinner is served...',
        `You ran ${metersOf(world.distancePx)} m and scored ${world.score}.`,
        '',
        'Tip: duck behind a hay bale when he closes in —',
        'he stops to search, and you slip away.',
        '',
        'Press R or CLICK to run again',
      ],
      '#d63a2f',
    );
  } else {
    drawPanel(
      ctx,
      'ESCAPED!',
      [
        'You made it out of the kitchen and into the woods!',
      `1200 m run, ${world.corn} corn grabbed, score ${world.score}.`,
        '',
        'Thanksgiving is cancelled — at least for you.',
        '',
        'Press R or CLICK to run again',
      ],
      '#7ac74f',
    );
  }
}
