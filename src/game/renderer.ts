import { ROD_ITEMS, SPECIES_BY_KIND, THEME_ITEMS } from './catalog';
import {
  BRIDGE_Y,
  EMY_POS,
  TOTTI_POS,
  WATER_Y,
  WORLD_H,
  WORLD_W,
  type AnglerRuntime,
  type FishEntity,
  type GameWorld,
} from './engine';
import type { HatId, PlayerId } from './types';

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size, -size * 0.45, -size * 0.55, -size * 1.15, 0, -size * 0.45);
  ctx.bezierCurveTo(size * 0.55, -size * 1.15, size, -size * 0.45, 0, size * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawSkyAndScenery(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  extraTop: number
) {
  const theme = THEME_ITEMS.find((t) => t.id === world.themeId) ?? THEME_ITEMS[0];

  // Extended atmospheric sky (no black bars on tall phones!)
  const skyGrad = ctx.createLinearGradient(0, -extraTop, 0, WATER_Y);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.55, theme.skyMid);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-600, -extraTop - 40, WORLD_W + 1200, WATER_Y + extraTop + 44);

  // Twinkling stars in moonlight theme
  if (world.themeId === 'moonlight') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 34; i++) {
      const sx = (i * 89 + 17) % WORLD_W;
      const sy = ((i * 43 + 9) % (WATER_Y - 25)) - extraTop * 0.35;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(world.elapsed * 2.2 + i));
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.1 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Radiant Sun / Moon with atmospheric halo
  const sunX = WORLD_W * 0.5;
  const sunY = 76;
  const outerGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 130);
  outerGlow.addColorStop(0, theme.sunColor);
  outerGlow.addColorStop(0.35, `${theme.sunColor}88`);
  outerGlow.addColorStop(0.7, `${theme.sunColor}22`);
  outerGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fill();

  // Layered soft backlit clouds
  for (let i = 0; i < 4; i++) {
    const cx = ((world.elapsed * (7 + i * 2.5) + i * 215) % (WORLD_W + 200)) - 100;
    const cy = 26 + (i % 2) * 28;
    const cloudGrad = ctx.createLinearGradient(cx, cy - 16, cx, cy + 14);
    if (world.themeId === 'moonlight') {
      cloudGrad.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
      cloudGrad.addColorStop(1, 'rgba(30, 58, 138, 0.08)');
    } else {
      cloudGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      cloudGrad.addColorStop(1, 'rgba(254, 215, 170, 0.3)');
    }
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy - 7, 28, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 24, cy - 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated flying coastal seagulls (except moonlight)
  if (world.themeId !== 'moonlight') {
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const bx = ((world.elapsed * (22 + i * 6) + i * 270) % (WORLD_W + 120)) - 60;
      const by = 24 + i * 16 + Math.sin(world.elapsed * 3 + i) * 4;
      const flap = Math.sin(world.elapsed * 7 + i * 2) * 4.5;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 8, by + flap);
      ctx.stroke();
    }
  }

  // Two-layer distant coastal islands / mountains
  ctx.fillStyle = world.themeId === 'moonlight' ? 'rgba(7, 25, 42, 0.7)' : 'rgba(12, 56, 82, 0.24)';
  ctx.beginPath();
  ctx.moveTo(-40, WATER_Y);
  ctx.quadraticCurveTo(95, WATER_Y - 52, 235, WATER_Y - 8);
  ctx.quadraticCurveTo(380, WATER_Y - 34, 520, WATER_Y - 6);
  ctx.quadraticCurveTo(660, WATER_Y - 54, WORLD_W + 40, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawOcean(ctx: CanvasRenderingContext2D, world: GameWorld, extraBottom: number) {
  const theme = THEME_ITEMS.find((t) => t.id === world.themeId) ?? THEME_ITEMS[0];

  // Deep realistic multi-stop ocean gradient
  const waterGrad = ctx.createLinearGradient(0, WATER_Y, 0, WORLD_H + extraBottom);
  waterGrad.addColorStop(0, theme.waterTop);
  waterGrad.addColorStop(0.28, theme.waterMid);
  waterGrad.addColorStop(0.82, theme.waterDeep);
  waterGrad.addColorStop(1, '#03131f');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(-600, WATER_Y, WORLD_W + 1200, WORLD_H - WATER_Y + extraBottom + 40);

  // Shimmering vertical sun/moon reflection path on upper ocean
  ctx.save();
  for (let row = 0; row < 12; row++) {
    const ry = WATER_Y + 6 + row * 9;
    const width = Math.max(14, 96 - row * 6.5) + Math.sin(world.elapsed * 4 + row) * 10;
    const rx = WORLD_W * 0.5 + Math.sin(world.elapsed * 2.5 + row * 0.9) * 8;
    ctx.fillStyle = theme.sunColor;
    ctx.globalAlpha = Math.max(0.03, 0.28 - row * 0.02);
    ctx.beginPath();
    ctx.ellipse(rx, ry, width * 0.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Frenzy (last 15s) or Love Fever shimmering aura
  if (world.timeLeft <= 15 && !world.finished) {
    const pulse = 0.08 + 0.06 * Math.sin(world.elapsed * 9);
    ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
    ctx.fillRect(-100, WATER_Y, WORLD_W + 200, WORLD_H - WATER_Y);
  } else if (world.loveFeverTimer > 0) {
    const pulse = 0.12 + 0.07 * Math.sin(world.elapsed * 8);
    ctx.fillStyle = `rgba(251, 113, 133, ${pulse})`;
    ctx.fillRect(-100, WATER_Y, WORLD_W + 200, WORLD_H - WATER_Y);
  }

  // Diagonal underwater caustic sunbeams
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const rx = 60 + i * 135 + Math.sin(world.elapsed * 0.8 + i) * 20;
    const grad = ctx.createLinearGradient(rx, WATER_Y, rx + 55, WORLD_H - 70);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(0.6, 'rgba(186, 230, 253, 0.06)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx - 20, WATER_Y);
    ctx.lineTo(rx + 28, WATER_Y);
    ctx.lineTo(rx + 96, WORLD_H - 40);
    ctx.lineTo(rx + 14, WORLD_H - 40);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Anchor seabed, corals & swaying kelp cleanly to the bottom of any screen aspect ratio!
  const floorY = WORLD_H + extraBottom;

  ctx.fillStyle = '#072233';
  ctx.beginPath();
  ctx.moveTo(-600, floorY + 40);
  ctx.lineTo(-600, floorY - 34);
  ctx.quadraticCurveTo(160, floorY - 58, 360, floorY - 30);
  ctx.quadraticCurveTo(560, floorY - 56, WORLD_W + 600, floorY - 32);
  ctx.lineTo(WORLD_W + 600, floorY + 40);
  ctx.closePath();
  ctx.fill();

  const sandGrad = ctx.createLinearGradient(0, floorY - 32, 0, floorY + 40);
  sandGrad.addColorStop(0, '#164e63');
  sandGrad.addColorStop(0.35, '#0c2f42');
  sandGrad.addColorStop(1, '#04141f');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(-600, floorY + 40);
  ctx.lineTo(-600, floorY - 22);
  ctx.quadraticCurveTo(220, floorY - 38, 420, floorY - 18);
  ctx.quadraticCurveTo(600, floorY - 36, WORLD_W + 600, floorY - 20);
  ctx.lineTo(WORLD_W + 600, floorY + 40);
  ctx.closePath();
  ctx.fill();

  const coralSpots = [78, 220, 525, 678];
  coralSpots.forEach((cx, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(244, 63, 94, 0.36)' : 'rgba(251, 146, 60, 0.34)';
    ctx.beginPath();
    ctx.arc(cx, floorY - 20, 15, Math.PI, 0);
    ctx.arc(cx + 13, floorY - 27, 11, Math.PI, 0);
    ctx.arc(cx - 11, floorY - 25, 10, Math.PI, 0);
    ctx.fill();
  });

  for (let i = 0; i < 8; i++) {
    const kx = 42 + i * 98;
    const kh = 52 + (i % 3) * 24 + Math.min(40, extraBottom * 0.22);
    const sway = Math.sin(world.elapsed * 2.2 + i) * 10;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 185, 129, 0.48)' : 'rgba(45, 212, 191, 0.4)';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, floorY - 10);
    ctx.quadraticCurveTo(kx + sway, floorY - 10 - kh * 0.5, kx + sway * 1.35, floorY - 10 - kh);
    ctx.stroke();
  }

  // Dual translucent animated ocean waves along surface
  for (let layer = 0; layer < 2; layer++) {
    ctx.beginPath();
    for (let x = -40; x <= WORLD_W + 40; x += 14) {
      const wy =
        WATER_Y +
        layer * 4 +
        Math.sin(x * (0.028 + layer * 0.01) + world.elapsed * (3.4 - layer * 1.1)) * (4 - layer);
      if (x === -40) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.strokeStyle = layer === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(186, 230, 253, 0.42)';
    ctx.lineWidth = layer === 0 ? 3 : 2;
    ctx.stroke();
  }

  // Expanding realistic water surface ripples!
  for (const r of world.ripples) {
    const alpha = Math.max(0, r.life / r.maxLife);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.75})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBridge(ctx: CanvasRenderingContext2D, world: GameWorld) {
  const theme = THEME_ITEMS.find((t) => t.id === world.themeId) ?? THEME_ITEMS[0];

  // Sturdy weathered wooden pilings extending into water with wet dark moss lines
  const pilings = [52, 185, 315, 445, 575, 708];
  for (const px of pilings) {
    ctx.fillStyle = '#4a2b13';
    ctx.fillRect(px - 10, BRIDGE_Y + 8, 20, 74);
    const woodGrad = ctx.createLinearGradient(px - 10, 0, px + 10, 0);
    woodGrad.addColorStop(0, '#5c3718');
    woodGrad.addColorStop(0.4, '#8b5a2b');
    woodGrad.addColorStop(1, '#3f230e');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(px - 9, BRIDGE_Y + 8, 18, 72);

    // Wet dark waterline band
    ctx.fillStyle = 'rgba(8, 47, 73, 0.55)';
    ctx.fillRect(px - 10, WATER_Y - 3, 20, 38);

    // Foam ring around piling
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(px, WATER_Y + 3, 16, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Wooden bridge shadow under deck
  ctx.fillStyle = 'rgba(7, 25, 42, 0.35)';
  ctx.fillRect(-600, BRIDGE_Y + 22, WORLD_W + 1200, 9);

  // Main wooden bridge deck with warm top bevel highlight
  const deckGrad = ctx.createLinearGradient(0, BRIDGE_Y, 0, BRIDGE_Y + 26);
  deckGrad.addColorStop(0, '#d49454');
  deckGrad.addColorStop(0.18, '#b4763c');
  deckGrad.addColorStop(0.65, '#854d27');
  deckGrad.addColorStop(1, '#4a2b13');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(-600, BRIDGE_Y, WORLD_W + 1200, 26);

  // Plank seams and nail bolts
  for (let x = -560; x < WORLD_W + 560; x += 34) {
    ctx.strokeStyle = 'rgba(50, 25, 8, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, BRIDGE_Y);
    ctx.lineTo(x, BRIDGE_Y + 26);
    ctx.stroke();

    ctx.fillStyle = 'rgba(50, 25, 8, 0.55)';
    ctx.beginPath();
    ctx.arc(x + 6, BRIDGE_Y + 7, 1.5, 0, Math.PI * 2);
    ctx.arc(x + 28, BRIDGE_Y + 7, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Decorative wooden posts & warm fairy lantern garland in the middle
  const leftPostX = 258;
  const rightPostX = 502;
  [leftPostX, rightPostX].forEach((px) => {
    ctx.fillStyle = '#5c3718';
    ctx.fillRect(px - 6, BRIDGE_Y - 62, 12, 64);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(px - 4, BRIDGE_Y - 62, 5, 62);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(px, BRIDGE_Y - 64, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Gentle sagging rope + fairy lights
  ctx.strokeStyle = 'rgba(55, 32, 14, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftPostX, BRIDGE_Y - 56);
  ctx.quadraticCurveTo(WORLD_W / 2, BRIDGE_Y - 22, rightPostX, BRIDGE_Y - 56);
  ctx.stroke();

  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const lx = (1 - t) * (1 - t) * leftPostX + 2 * (1 - t) * t * (WORLD_W / 2) + t * t * rightPostX;
    const ly =
      (1 - t) * (1 - t) * (BRIDGE_Y - 56) +
      2 * (1 - t) * t * (BRIDGE_Y - 22) +
      t * t * (BRIDGE_Y - 56);
    const sway = Math.sin(world.elapsed * 2.5 + i) * 2;
    const bulbGlow = ctx.createRadialGradient(lx + sway, ly + 4, 2, lx + sway, ly + 4, 18);
    bulbGlow.addColorStop(0, theme.lanternGlow);
    bulbGlow.addColorStop(0.5, `${theme.lanternGlow}55`);
    bulbGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = bulbGlow;
    ctx.beginPath();
    ctx.arc(lx + sway, ly + 4, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(lx + sway, ly + 4, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved wooden heart plaque centered on the bridge
  ctx.fillStyle = '#5c3718';
  ctx.beginPath();
  ctx.roundRect(WORLD_W / 2 - 22, BRIDGE_Y + 3, 44, 20, 10);
  ctx.fill();
  drawHeart(ctx, WORLD_W / 2, BRIDGE_Y + 14, 8.5, '#fb7185');
}

function drawHat(ctx: CanvasRenderingContext2D, hat: HatId, headX: number, headY: number, facing: 1 | -1) {
  ctx.save();
  ctx.translate(headX, headY);
  if (hat === 'cap') {
    const capGrad = ctx.createLinearGradient(0, -24, 0, -6);
    capGrad.addColorStop(0, '#38bdf8');
    capGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, -8, 19.5, Math.PI * 1.02, -0.02);
    ctx.fill();
    ctx.fillStyle = '#075985';
    ctx.beginPath();
    ctx.roundRect(facing === 1 ? -4 : -24, -10, 28, 5.5, 3);
    ctx.fill();
  } else if (hat === 'crown') {
    const crownGrad = ctx.createLinearGradient(0, -32, 0, -14);
    crownGrad.addColorStop(0, '#fef08a');
    crownGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = crownGrad;
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-15, -14);
    ctx.lineTo(-13, -30);
    ctx.lineTo(-5, -20);
    ctx.lineTo(0, -33);
    ctx.lineTo(5, -20);
    ctx.lineTo(13, -30);
    ctx.lineTo(15, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -18, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'flower') {
    const fx = facing === 1 ? -14 : 14;
    const fy = -14;
    ctx.fillStyle = '#f43f5e';
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 6.5, fy + Math.sin(a) * 6.5, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-13 + facing * 3, -6, 10.5, 7, 2.5);
    ctx.roundRect(2 + facing * 3, -6, 10.5, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-3 + facing * 3, -4, 5, 2.2);
  } else if (hat === 'pirate') {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -12);
    ctx.quadraticCurveTo(0, -34, 22, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -19, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAngler(ctx: CanvasRenderingContext2D, world: GameWorld, id: PlayerId) {
  const ang: AnglerRuntime = world.anglers[id];
  const profile = world.profiles[id];
  const rod = ROD_ITEMS.find((r) => r.id === profile.equippedRod) ?? ROD_ITEMS[0];
  const pos = id === 'totti' ? TOTTI_POS : EMY_POS;
  const facing: 1 | -1 = id === 'totti' ? 1 : -1;

  // Dynamic expressive motion: lean back when battling a fish/shark, swing forward on cast!
  const leanAngle =
    ang.phase === 'shark_duel'
      ? -facing * (0.16 + Math.sin(world.elapsed * 26) * 0.05)
      : ang.caughtFishId !== null
      ? -facing * 0.1
      : ang.castAnimTimer > 0
      ? facing * 0.12
      : 0;

  const bounce =
    ang.emotion === 'happy'
      ? Math.abs(Math.sin(world.elapsed * 14)) * -10
      : Math.sin(world.elapsed * 2.5 + (id === 'totti' ? 0 : 1.5)) * 1.5;

  const baseX = pos.x;
  const baseY = pos.y + 4 + bounce;

  ctx.save();

  // Soft shadow on bridge planks
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 4, 24, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Buff auras
  if (ang.turboTimer > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 48, 46 + Math.sin(world.elapsed * 12) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ang.magnetTimer > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(baseX, baseY - 48, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Character body pivot at feet so leaning looks natural!
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(leanAngle);

  // Legs & Stylish Sneakers
  ctx.strokeStyle = id === 'totti' ? '#1e3a5f' : '#334155';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -24);
  ctx.lineTo(-9, -4);
  ctx.moveTo(7, -24);
  ctx.lineTo(10, -4);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = id === 'totti' ? '#f8fafc' : '#fb7185';
  ctx.beginPath();
  ctx.ellipse(-9 + facing * 2, -2, 7.5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(10 + facing * 2, -2, 7.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outfit with warm sunset shading
  if (id === 'totti') {
    // Denim shorts
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(-14, -30, 28, 12, 4);
    ctx.fill();

    // Totti's Ocean-Blue Coastal T-Shirt
    const shirtGrad = ctx.createLinearGradient(-16, -62, 18, -28);
    shirtGrad.addColorStop(0, '#38bdf8');
    shirtGrad.addColorStop(0.55, '#0284c7');
    shirtGrad.addColorStop(1, '#075985');
    ctx.fillStyle = shirtGrad;
    ctx.beginPath();
    ctx.roundRect(-16, -62, 32, 35, 10);
    ctx.fill();

    // Crisp coastal shirt stripe & collar
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.fillRect(-15, -45, 30, 5.5);
  } else {
    // Emy's Flowy Rose-Coral Summer Dress with soft shading
    const dressGrad = ctx.createLinearGradient(-16, -62, 20, -18);
    dressGrad.addColorStop(0, '#fb7185');
    dressGrad.addColorStop(0.55, '#e11d48');
    dressGrad.addColorStop(1, '#9f1239');
    ctx.fillStyle = dressGrad;
    ctx.beginPath();
    ctx.moveTo(-13, -60);
    ctx.lineTo(13, -60);
    ctx.lineTo(23, -18);
    ctx.quadraticCurveTo(0, -14, -23, -18);
    ctx.closePath();
    ctx.fill();

    // Waist ribbon
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(-13, -44, 26, 4.5);
  }

  // Neck
  ctx.fillStyle = '#f3c39b';
  ctx.fillRect(-5, -67, 10, 9);

  // Flowing back hair for Emy (animated gentle sea breeze!)
  const headY = -80;
  if (id === 'emy') {
    const hairSway = Math.sin(world.elapsed * 3.2) * 3.5;
    const hairGrad = ctx.createLinearGradient(-22, headY - 18, 22, headY + 34);
    hairGrad.addColorStop(0, '#5a2e16');
    hairGrad.addColorStop(1, '#2f1609');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-18, headY - 8);
    ctx.quadraticCurveTo(-28 + hairSway, headY + 14, -18 + hairSway, headY + 34);
    ctx.quadraticCurveTo(0, headY + 38, 18 + hairSway, headY + 34);
    ctx.quadraticCurveTo(28 + hairSway, headY + 14, 18, headY - 8);
    ctx.closePath();
    ctx.fill();
  }

  // Expressive Head with 3D spherical warm shading
  const skinGrad = ctx.createRadialGradient(-4 * facing, headY - 5, 3, 0, headY, 21);
  skinGrad.addColorStop(0, '#ffebd4');
  skinGrad.addColorStop(0.7, '#f8cfa9');
  skinGrad.addColorStop(1, '#e6ae82');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.arc(0, headY, 19, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = '#f3c39b';
  ctx.beginPath();
  ctx.arc(-18 * facing, headY + 1, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Stylized Front Hair / Bangs
  ctx.fillStyle = id === 'totti' ? '#1e293b' : '#4a2511';
  if (id === 'totti') {
    ctx.beginPath();
    ctx.arc(0, headY - 4, 19.5, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    // Side hair tufts
    ctx.beginPath();
    ctx.ellipse(-15, headY - 2, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.ellipse(15, headY - 2, 4, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, headY - 5, 19.5, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
    // Side framing strands
    ctx.beginPath();
    ctx.ellipse(-16, headY + 4, 5, 11, 0.15, 0, Math.PI * 2);
    ctx.ellipse(16, headY + 4, 5, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big bright Pixar-style expressive eyes with catchlights
  const eyeOff = facing * 4;
  [-5.5, 5.5].forEach((ex) => {
    // White sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex + eyeOff, headY - 1, 4.2, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warm brown iris
    ctx.fillStyle = '#5c3317';
    ctx.beginPath();
    ctx.arc(ex + eyeOff + facing * 1, headY - 0.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    // Pupil
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex + eyeOff + facing * 1.2, headY - 0.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Specular eye sparkle!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + eyeOff + facing * 0.3, headY - 2.2, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Eyebrows (expressive!)
  ctx.strokeStyle = id === 'totti' ? '#0f172a' : '#3b1d0d';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const browLift = ang.emotion === 'shock' ? -3 : ang.emotion === 'intense' ? 1.5 : 0;
  ctx.beginPath();
  ctx.moveTo(-9 + eyeOff, headY - 8 + browLift);
  ctx.lineTo(-2 + eyeOff, headY - 8.5 + (ang.emotion === 'intense' ? 2 : browLift));
  ctx.moveTo(2 + eyeOff, headY - 8.5 + (ang.emotion === 'intense' ? 2 : browLift));
  ctx.lineTo(9 + eyeOff, headY - 8 + browLift);
  ctx.stroke();

  // Warm rosy cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-10 + eyeOff, headY + 4.5, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(10 + eyeOff, headY + 4.5, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Mouth
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (ang.emotion === 'shock') {
    ctx.fillStyle = '#991b1b';
    ctx.arc(eyeOff, headY + 8, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (ang.emotion === 'happy') {
    ctx.fillStyle = '#ffffff';
    ctx.arc(eyeOff, headY + 5.5, 6.2, 0.1, Math.PI - 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.arc(eyeOff, headY + 5.5, 4.8, 0.18, Math.PI - 0.18);
    ctx.stroke();
  }

  // Equipped Hat / Accessory
  drawHat(ctx, profile.equippedHat, 0, headY, facing);

  // Articulated Front Arm holding the fishing rod grip!
  const handX = facing * 19;
  const handY = -40;
  ctx.strokeStyle = '#f3c39b';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(facing * 10, -52);
  ctx.quadraticCurveTo(facing * 16, -44, handX, handY);
  ctx.stroke();

  // Cork Rod Handle & Metallic Spinning Reel
  ctx.strokeStyle = '#b4763c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(handX - facing * 8, handY + 4);
  ctx.lineTo(handX + facing * 10, handY - 4);
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(handX + facing * 6, handY + 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end character body rotation

  // Dynamic Bending Fishing Rod from hand to rodTip
  const rodBend =
    ang.phase === 'shark_duel'
      ? 26 + Math.sin(world.elapsed * 30) * 7
      : ang.caughtFishId !== null
      ? 13
      : ang.castAnimTimer > 0
      ? -8
      : 0;
  const rodStartX = baseX + facing * 26;
  const rodStartY = baseY - 44;
  const tipX = pos.rodTipX;
  const tipY = pos.rodTipY + rodBend;

  ctx.strokeStyle = rod.rodColor;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rodStartX, rodStartY);
  ctx.quadraticCurveTo((rodStartX + tipX) / 2, tipY - 26 + rodBend * 0.4, tipX, tipY);
  ctx.stroke();

  // Subtle rod highlight sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rodStartX, rodStartY - 1);
  ctx.quadraticCurveTo((rodStartX + tipX) / 2, tipY - 27 + rodBend * 0.4, tipX, tipY - 1);
  ctx.stroke();

  // Frozen Ice Block overlay when pranked!
  if (ang.freezeTimer > 0) {
    ctx.fillStyle = 'rgba(147, 197, 253, 0.52)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(baseX - 32, baseY - 104, 64, 108, 14);
    ctx.fill();
    ctx.stroke();
  }

  // Crisp Nameplate Badge above angler
  const badgeY = baseY - 118;
  ctx.fillStyle = id === 'totti' ? 'rgba(2, 132, 199, 0.94)' : 'rgba(225, 29, 72, 0.94)';
  ctx.beginPath();
  ctx.roundRect(baseX - 36, badgeY - 12, 72, 24, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13.5px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(profile.name, baseX, badgeY + 0.5);

  // Realistic Curved / Taut Fishing Line
  const lineMidX = (tipX + ang.hookX) / 2;
  const lineMidY = (tipY + ang.hookY) / 2;
  const lineSag =
    ang.phase === 'casting'
      ? Math.sin(world.elapsed * 18) * 6
      : ang.phase === 'shark_duel'
      ? Math.sin(world.elapsed * 42) * 3
      : 0;

  ctx.strokeStyle =
    ang.phase === 'stunned'
      ? '#fde047'
      : ang.reelBoostTimer > 0
      ? '#fef08a'
      : 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = ang.phase === 'shark_duel' ? 2.6 : 1.9;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(lineMidX + lineSag, lineMidY, ang.hookX, ang.hookY);
  ctx.stroke();

  // Floating red-and-white cork bobber where fishing line enters the water!
  if (ang.hookY > WATER_Y + 6) {
    const tWater = (WATER_Y - tipY) / (ang.hookY - tipY);
    if (tWater > 0 && tWater < 1) {
      const bx = tipX + (ang.hookX - tipX) * tWater;
      const by = WATER_Y + Math.sin(world.elapsed * 8 + (id === 'totti' ? 0 : 2)) * 2;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(bx, by - 2, 5.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by - 2, 5.5, 0, Math.PI);
      ctx.fill();
    }
  }

  // Crisp Aiming Guide Line + Target Lock Glow while swinging
  if (ang.phase === 'swinging' && ang.freezeTimer <= 0) {
    const hasLock = ang.aimLockedFishId !== null;
    ctx.save();
    ctx.strokeStyle = hasLock
      ? '#fde047'
      : id === 'totti'
      ? 'rgba(125, 211, 252, 0.45)'
      : 'rgba(253, 164, 175, 0.45)';
    ctx.setLineDash(hasLock ? [7, 5] : [5, 7]);
    ctx.lineWidth = hasLock ? 2.6 : 2;
    ctx.beginPath();
    ctx.moveTo(ang.hookX, ang.hookY);
    ctx.lineTo(
      pos.rodTipX + Math.cos(ang.angle) * 235,
      pos.rodTipY + Math.sin(ang.angle) * 235
    );
    ctx.stroke();
    ctx.restore();
  }

  // Metallic J-Hook with glint
  ctx.save();
  ctx.translate(ang.hookX, ang.hookY);
  ctx.rotate(ang.angle - Math.PI / 2);
  ctx.strokeStyle = id === 'totti' ? '#e0f2fe' : '#ffe4e6';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 9);
  ctx.arc(-5, 9, 5, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawFish(ctx: CanvasRenderingContext2D, world: GameWorld, fish: FishEntity) {
  const sp = SPECIES_BY_KIND[fish.kind];
  const isTargeted =
    world.anglers.totti.aimLockedFishId === fish.id || world.anglers.emy.aimLockedFishId === fish.id;

  ctx.save();
  ctx.translate(fish.x, fish.y);

  // Subtle target-lock ring when aimed at!
  if (isTargeted && !fish.caughtBy) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, fish.radius + 9 + Math.sin(world.elapsed * 12) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const flip = fish.dir === -1 ? -1 : 1;
  ctx.scale(flip, 1);

  if (fish.kind === 'shark') {
    // Realistic Detailed Great White Shark!!
    const tailWag = Math.sin(world.elapsed * 14 + fish.wobblePhase) * 10;

    // Dramatic red/gold pulse aura
    const aura = ctx.createRadialGradient(0, 0, 14, 0, 0, 66);
    aura.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
    aura.addColorStop(0.6, 'rgba(251, 191, 36, 0.16)');
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 66, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping crescent caudal tail fin
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(-64, -24 + tailWag * 0.6);
    ctx.quadraticCurveTo(-52, 0, -60, 20 + tailWag * 0.6);
    ctx.closePath();
    ctx.fill();

    // Iconic tall dorsal fin
    const finGrad = ctx.createLinearGradient(0, -44, 0, -10);
    finGrad.addColorStop(0, '#1e293b');
    finGrad.addColorStop(1, '#475569');
    ctx.fillStyle = finGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.quadraticCurveTo(2, -46, 16, -15);
    ctx.closePath();
    ctx.fill();

    // Pectoral side fin
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(4, 9);
    ctx.lineTo(-14, 28);
    ctx.lineTo(14, 14);
    ctx.closePath();
    ctx.fill();

    // Sleek shaded torpedo body
    const bodyGrad = ctx.createLinearGradient(0, -22, 0, 20);
    bodyGrad.addColorStop(0, '#1e293b');
    bodyGrad.addColorStop(0.45, '#475569');
    bodyGrad.addColorStop(0.62, '#cbd5e1');
    bodyGrad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(48, 2);
    ctx.quadraticCurveTo(28, -22, -12, -18);
    ctx.quadraticCurveTo(-36, -12, -44, 0);
    ctx.quadraticCurveTo(-36, 12, -10, 17);
    ctx.quadraticCurveTo(24, 19, 48, 2);
    ctx.closePath();
    ctx.fill();

    // 5 Realistic gill slits
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let g = 0; g < 5; g++) {
      ctx.beginPath();
      ctx.moveTo(10 - g * 3.8, -5);
      ctx.lineTo(9 - g * 3.8, 6);
      ctx.stroke();
    }

    // Fierce eye + gleaming teeth
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(28, -4.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(29, -5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(20, 6);
    ctx.quadraticCurveTo(32, 13, 40, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    for (let t = 0; t < 4; t++) {
      ctx.beginPath();
      ctx.moveTo(22 + t * 4.2, 6);
      ctx.lineTo(24 + t * 4.2, 10.5);
      ctx.lineTo(26 + t * 4.2, 6);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (fish.kind === 'chest') {
    ctx.scale(flip, 1);
    const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 38);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.62)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    const woodGrad = ctx.createLinearGradient(0, -15, 0, 15);
    woodGrad.addColorStop(0, '#b45309');
    woodGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-21, -15, 42, 30, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.fillRect(-21, -2, 42, 4.5);
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fish.kind === 'jellyfish') {
    ctx.scale(flip, 1);
    const pulse = Math.sin(world.elapsed * 6.5 + fish.wobblePhase) * 3;
    const bellGrad = ctx.createRadialGradient(0, -8, 2, 0, -4, 18);
    bellGrad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
    bellGrad.addColorStop(1, 'rgba(14, 165, 233, 0.65)');
    ctx.fillStyle = bellGrad;
    ctx.beginPath();
    ctx.arc(0, -3, 16 + pulse * 0.4, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.1;
    for (let t = -10; t <= 10; t += 5) {
      ctx.beginPath();
      ctx.moveTo(t, -2);
      ctx.quadraticCurveTo(t + Math.sin(world.elapsed * 11 + t) * 5, 10, t, 22);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fish.kind === 'boot') {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -16, 16, 22, 4);
    ctx.roundRect(-10, 2, 26, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (fish.kind === 'turtle') {
    const finBeat = Math.sin(world.elapsed * 6 + fish.wobblePhase) * 0.25;
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(9, 13, 10, 4.5, 0.4 + finBeat, 0, Math.PI * 2);
    ctx.ellipse(-11, 13, 9, 4.5, -0.4 - finBeat, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(23, -2, 8.5, 0, Math.PI * 2);
    ctx.fill();

    const shellGrad = ctx.createRadialGradient(-3, -4, 3, 0, 0, 22);
    shellGrad.addColorStop(0, '#34d399');
    shellGrad.addColorStop(0.65, '#059669');
    shellGrad.addColorStop(1, '#064e3b');
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -1, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(26, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fish.kind === 'octopus') {
    ctx.scale(flip, 1);
    const octGrad = ctx.createRadialGradient(-4, -10, 3, 0, -6, 18);
    octGrad.addColorStop(0, '#fda4af');
    octGrad.addColorStop(1, '#e11d48');
    ctx.fillStyle = octGrad;
    ctx.beginPath();
    ctx.arc(0, -6, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 4);
      ctx.quadraticCurveTo(i * 9 + Math.sin(world.elapsed * 8 + i) * 5.5, 16, i * 7, 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5.5, -6, 3.8, 0, Math.PI * 2);
    ctx.arc(5.5, -6, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-5.5, -6, 2, 0, Math.PI * 2);
    ctx.arc(5.5, -6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fish.kind === 'starfish') {
    ctx.scale(flip, 1);
    ctx.rotate(Math.sin(world.elapsed * 2 + fish.wobblePhase) * 0.25);
    const starGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
    starGrad.addColorStop(0, '#fbcfe8');
    starGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 19 : 8.5;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-4, -1, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Shaded Realistic Stylized Fish (Sardine, Clownfish, Golden Mullet, Love Koi, Bluefin Tuna)
  const r = fish.radius;
  const tailWag = Math.sin(world.elapsed * 12 + fish.wobblePhase) * 4.8;

  // Translucent dorsal & pelvic fins
  ctx.fillStyle = `${sp.secondaryColor}cc`;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 0.52);
  ctx.quadraticCurveTo(0, -r * 0.95, r * 0.35, -r * 0.45);
  ctx.closePath();
  ctx.fill();

  // Animated forked tail fin
  ctx.fillStyle = sp.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, 0);
  ctx.lineTo(-r * 1.48, -r * 0.58 + tailWag);
  ctx.lineTo(-r * 1.24, tailWag * 0.4);
  ctx.lineTo(-r * 1.48, r * 0.58 + tailWag);
  ctx.closePath();
  ctx.fill();

  // Metallic/iridescent shaded body
  const fishGrad = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.65);
  fishGrad.addColorStop(0, sp.primaryColor);
  fishGrad.addColorStop(0.65, sp.primaryColor);
  fishGrad.addColorStop(1, sp.secondaryColor);
  ctx.fillStyle = fishGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Specular back sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.22, r * 0.68, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fish.kind === 'clownfish') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -r * 0.58, 5.5, r * 1.16);
    ctx.fillRect(r * 0.22, -r * 0.52, 4, r * 1.04);
  } else if (fish.kind === 'love_koi') {
    drawHeart(ctx, -2, 2, 8.5, '#ffffff');
  }

  // Gill arc
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(r * 0.25, 0, r * 0.34, -0.7, 0.7);
  ctx.stroke();

  // Eye with specular sparkle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(r * 0.48, -r * 0.14, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(r * 0.55, -r * 0.14, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(r * 0.52, -r * 0.22, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSharkDuelOverlay(ctx: CanvasRenderingContext2D, world: GameWorld) {
  (['totti', 'emy'] as PlayerId[]).forEach((pid) => {
    const ang = world.anglers[pid];
    if (ang.phase !== 'shark_duel') return;
    const gx = Math.min(Math.max(ang.hookX, 100), WORLD_W - 100);
    const gy = Math.max(WATER_Y + 46, ang.hookY - 62);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx - 88, gy - 26, 176, 46, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '800 13.5px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🦈 شدّ بسرعة يا ${world.profiles[pid].name}!!`, gx, gy - 10);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.roundRect(gx - 74, gy + 2, 148, 11, 5.5);
    ctx.fill();

    const pct = Math.max(0, Math.min(1, ang.sharkProgress / 100));
    ctx.fillStyle = pct > 0.65 ? '#22c55e' : pct > 0.35 ? '#f59e0b' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(gx - 74, gy + 2, 148 * pct, 11, 5.5);
    ctx.fill();
    ctx.restore();
  });
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  extraTop = 0,
  extraBottom = 0
) {
  ctx.save();
  if (world.shakeTimer > 0) {
    const sx = (Math.random() - 0.5) * world.shakeIntensity * 2;
    const sy = (Math.random() - 0.5) * world.shakeIntensity * 2;
    ctx.translate(sx, sy);
  }

  drawSkyAndScenery(ctx, world, extraTop);
  drawOcean(ctx, world, extraBottom);
  drawBridge(ctx, world);

  for (const fish of world.fishes) {
    drawFish(ctx, world, fish);
  }

  drawAngler(ctx, world, 'totti');
  drawAngler(ctx, world, 'emy');

  drawSharkDuelOverlay(ctx, world);

  // Particles
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'heart') {
      drawHeart(ctx, p.x, p.y, p.size, p.color);
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 8);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Crisp Floating Score Popups
  for (const ft of world.floatingTexts) {
    const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `900 ${Math.round(18 * ft.scale)}px Cairo, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(7, 32, 48, 0.88)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}
