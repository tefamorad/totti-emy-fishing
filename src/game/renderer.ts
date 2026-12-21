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

function drawSkyAndScenery(ctx: CanvasRenderingContext2D, world: GameWorld) {
  const theme = THEME_ITEMS.find((t) => t.id === world.themeId) ?? THEME_ITEMS[0];

  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.58, theme.skyMid);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, WORLD_W, WATER_Y);

  // Stars in moonlight theme
  if (world.themeId === 'moonlight') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i++) {
      const sx = (i * 97 + 23) % WORLD_W;
      const sy = (i * 41 + 11) % (WATER_Y - 35);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(world.elapsed * 2 + i));
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0 ? 2 : 1.2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Glowing Sun / Moon
  const sunX = WORLD_W * 0.5;
  const sunY = 74;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 92);
  glow.addColorStop(0, theme.sunColor);
  glow.addColorStop(0.45, `${theme.sunColor}66`);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Drifting soft clouds
  ctx.fillStyle = world.themeId === 'moonlight' ? 'rgba(186, 230, 253, 0.14)' : 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const cx = ((world.elapsed * (8 + i * 3) + i * 240) % (WORLD_W + 180)) - 90;
    const cy = 28 + (i % 2) * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 24, cy - 6, 26, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 22, cy - 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant coastal hills
  ctx.fillStyle = world.themeId === 'moonlight' ? 'rgba(7, 25, 42, 0.65)' : 'rgba(15, 65, 92, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(130, WATER_Y - 38, 290, WATER_Y);
  ctx.quadraticCurveTo(510, WATER_Y - 22, 680, WATER_Y);
  ctx.quadraticCurveTo(810, WATER_Y - 42, WORLD_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawOcean(ctx: CanvasRenderingContext2D, world: GameWorld) {
  const theme = THEME_ITEMS.find((t) => t.id === world.themeId) ?? THEME_ITEMS[0];

  // Deep ocean gradient
  const waterGrad = ctx.createLinearGradient(0, WATER_Y, 0, WORLD_H);
  waterGrad.addColorStop(0, theme.waterTop);
  waterGrad.addColorStop(0.45, theme.waterMid);
  waterGrad.addColorStop(1, theme.waterDeep);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, WATER_Y, WORLD_W, WORLD_H - WATER_Y);

  // Love Fever warm shimmer overlay!
  if (world.loveFeverTimer > 0) {
    const pulse = 0.14 + 0.08 * Math.sin(world.elapsed * 8);
    ctx.fillStyle = `rgba(251, 113, 133, ${pulse})`;
    ctx.fillRect(0, WATER_Y, WORLD_W, WORLD_H - WATER_Y);
  }

  // Diagonal caustic light rays
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const rx = 90 + i * 155 + Math.sin(world.elapsed * 0.7 + i) * 18;
    const grad = ctx.createLinearGradient(rx, WATER_Y, rx + 50, WORLD_H - 90);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx - 22, WATER_Y);
    ctx.lineTo(rx + 26, WATER_Y);
    ctx.lineTo(rx + 95, WORLD_H - 60);
    ctx.lineTo(rx + 18, WORLD_H - 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy Seabed + Corals + Seaweed
  ctx.fillStyle = '#0c2c3f';
  ctx.beginPath();
  ctx.moveTo(0, WORLD_H);
  ctx.lineTo(0, WORLD_H - 26);
  ctx.quadraticCurveTo(220, WORLD_H - 42, 450, WORLD_H - 22);
  ctx.quadraticCurveTo(680, WORLD_H - 38, WORLD_W, WORLD_H - 24);
  ctx.lineTo(WORLD_W, WORLD_H);
  ctx.closePath();
  ctx.fill();

  // Swaying kelp fronds
  for (let i = 0; i < 9; i++) {
    const kx = 45 + i * 102;
    const kh = 42 + (i % 3) * 18;
    const sway = Math.sin(world.elapsed * 2 + i) * 9;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 185, 129, 0.42)' : 'rgba(20, 184, 166, 0.36)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, WORLD_H - 12);
    ctx.quadraticCurveTo(kx + sway, WORLD_H - 12 - kh * 0.5, kx + sway * 1.3, WORLD_H - 12 - kh);
    ctx.stroke();
  }

  // Animated wave surface shimmer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_W; x += 18) {
    const wy = WATER_Y + Math.sin(x * 0.03 + world.elapsed * 3.2) * 3.5;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
}

function drawBridge(ctx: CanvasRenderingContext2D, world: GameWorld) {
  const theme = THEME_ITEMS.find((t) => t.id === world.themeId) ?? THEME_ITEMS[0];

  // Wooden support pilings extending into water
  const pilings = [65, 210, 365, 535, 690, 835];
  for (const px of pilings) {
    ctx.fillStyle = '#5c3a1a';
    ctx.fillRect(px - 8, BRIDGE_Y + 8, 16, 68);
    ctx.fillStyle = '#7c4d25';
    ctx.fillRect(px - 5, BRIDGE_Y + 8, 6, 68);
    // Water reflection ripple around piling
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, WATER_Y + 4, 14, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Main wooden bridge deck
  const deckGrad = ctx.createLinearGradient(0, BRIDGE_Y, 0, BRIDGE_Y + 26);
  deckGrad.addColorStop(0, '#b4763c');
  deckGrad.addColorStop(0.5, '#8b5a2b');
  deckGrad.addColorStop(1, '#5c3a1a');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, BRIDGE_Y, WORLD_W, 24);

  // Individual wood plank dividers
  ctx.strokeStyle = 'rgba(55, 30, 10, 0.45)';
  ctx.lineWidth = 2;
  for (let x = 0; x < WORLD_W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, BRIDGE_Y);
    ctx.lineTo(x, BRIDGE_Y + 24);
    ctx.stroke();
  }

  // Decorative wooden posts & romantic fairy light string across the middle of the bridge!
  const leftPostX = 278;
  const rightPostX = 622;
  [leftPostX, rightPostX].forEach((px) => {
    ctx.fillStyle = '#6b4220';
    ctx.fillRect(px - 5, BRIDGE_Y - 56, 10, 58);
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.arc(px, BRIDGE_Y - 58, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Fairy light cord sagging gently between Totti's and Emy's posts
  ctx.strokeStyle = 'rgba(60, 35, 18, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftPostX, BRIDGE_Y - 50);
  ctx.quadraticCurveTo(WORLD_W / 2, BRIDGE_Y - 18, rightPostX, BRIDGE_Y - 50);
  ctx.stroke();

  // Glowing fairy bulbs
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const lx = (1 - t) * (1 - t) * leftPostX + 2 * (1 - t) * t * (WORLD_W / 2) + t * t * rightPostX;
    const ly =
      (1 - t) * (1 - t) * (BRIDGE_Y - 50) +
      2 * (1 - t) * t * (BRIDGE_Y - 18) +
      t * t * (BRIDGE_Y - 50);
    const bulbGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 14);
    bulbGlow.addColorStop(0, theme.lanternGlow);
    bulbGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = bulbGlow;
    ctx.beginPath();
    ctx.arc(lx, ly, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute wooden heart plaque in the center of the bridge
  drawHeart(ctx, WORLD_W / 2, BRIDGE_Y + 13, 10, '#f43f5e');
}

function drawHat(ctx: CanvasRenderingContext2D, hat: HatId, headX: number, headY: number, facing: 1 | -1) {
  ctx.save();
  ctx.translate(headX, headY);
  if (hat === 'cap') {
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(0, -6, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(facing === 1 ? -4 : -18, -8, 22, 4.5);
  } else if (hat === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -11);
    ctx.lineTo(-10, -24);
    ctx.lineTo(-4, -16);
    ctx.lineTo(0, -26);
    ctx.lineTo(4, -16);
    ctx.lineTo(10, -24);
    ctx.lineTo(12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'flower') {
    const fx = facing === 1 ? -11 : 11;
    const fy = -12;
    ctx.fillStyle = '#fb7185';
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5.5, fy + Math.sin(a) * 5.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -4, 8, 5.5);
    ctx.fillRect(2, -4, 8, 5.5);
    ctx.fillRect(-2, -2.5, 4, 2);
  } else if (hat === 'pirate') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-18, -10);
    ctx.quadraticCurveTo(0, -28, 18, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -15, 3.5, 0, Math.PI * 2);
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

  const bounce =
    ang.emotion === 'happy'
      ? Math.abs(Math.sin(world.elapsed * 14)) * -9
      : ang.phase === 'shark_duel'
      ? Math.sin(world.elapsed * 30) * 2.5
      : Math.sin(world.elapsed * 2.4 + (id === 'totti' ? 0 : 1.5)) * 1.5;

  const baseX = pos.x;
  const baseY = pos.y + bounce;

  ctx.save();

  // Buff glow halo behind character
  if (ang.turboTimer > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 36, 36 + Math.sin(world.elapsed * 10) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ang.magnetTimer > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(baseX, baseY - 36, 41, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Legs standing on bridge
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX - 6, baseY - 16);
  ctx.lineTo(baseX - 8, baseY + 1);
  ctx.moveTo(baseX + 6, baseY - 16);
  ctx.lineTo(baseX + 8, baseY + 1);
  ctx.stroke();

  // Outfit / Body
  if (id === 'totti') {
    // Totti: coastal sky-blue shirt with white stripe
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(baseX - 14, baseY - 46, 28, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(baseX - 12, baseY - 31, 24, 5);
  } else {
    // Emy: warm rose-coral flared sundress
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(baseX - 11, baseY - 45);
    ctx.lineTo(baseX + 11, baseY - 45);
    ctx.lineTo(baseX + 19, baseY - 13);
    ctx.lineTo(baseX - 19, baseY - 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(baseX - 11, baseY - 32, 22, 4);
  }

  // Hair back for Emy
  const headX = baseX;
  const headY = baseY - 60;
  if (id === 'emy') {
    ctx.fillStyle = '#4a2511';
    ctx.beginPath();
    ctx.ellipse(headX, headY + 4, 19, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#fde2c4';
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();

  // Hair front
  ctx.fillStyle = id === 'totti' ? '#1e293b' : '#4a2511';
  if (id === 'totti') {
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 15.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(headX, headY - 4, 15.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
  }

  // Eyes & rosy cheeks
  ctx.fillStyle = '#0f172a';
  const eyeOff = facing * 3;
  ctx.beginPath();
  ctx.arc(headX - 4 + eyeOff, headY - 1, 2.2, 0, Math.PI * 2);
  ctx.arc(headX + 4 + eyeOff, headY - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Blush cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
  ctx.beginPath();
  ctx.arc(headX - 8 + eyeOff, headY + 3, 3.2, 0, Math.PI * 2);
  ctx.arc(headX + 8 + eyeOff, headY + 3, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Expression mouth
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ang.emotion === 'shock') {
    ctx.arc(headX + eyeOff, headY + 6, 3.2, 0, Math.PI * 2);
  } else if (ang.emotion === 'happy') {
    ctx.arc(headX + eyeOff, headY + 4, 5.2, 0.1, Math.PI - 0.1);
  } else {
    ctx.arc(headX + eyeOff, headY + 4, 3.8, 0.2, Math.PI - 0.2);
  }
  ctx.stroke();

  // Equipped Hat/Accessory
  drawHat(ctx, profile.equippedHat, headX, headY, facing);

  // Fishing Rod (bends dynamically when catching heavy fish or shark!)
  const rodBend =
    ang.phase === 'shark_duel'
      ? 22 + Math.sin(world.elapsed * 25) * 6
      : ang.caughtFishId !== null
      ? 10
      : 0;
  const handX = baseX + facing * 13;
  const handY = baseY - 30;
  ctx.strokeStyle = rod.rodColor;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(
    (handX + pos.rodTipX) / 2,
    pos.rodTipY - 22 + rodBend * 0.5,
    pos.rodTipX,
    pos.rodTipY + rodBend
  );
  ctx.stroke();

  // Frozen Ice Block overlay when pranked!
  if (ang.freezeTimer > 0) {
    ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(baseX - 28, baseY - 82, 56, 86, 12);
    ctx.fill();
    ctx.stroke();
  }

  // Crisp Nameplate Badge above angler
  const badgeY = baseY - 94;
  ctx.fillStyle = id === 'totti' ? 'rgba(2, 132, 199, 0.92)' : 'rgba(225, 29, 72, 0.92)';
  ctx.beginPath();
  ctx.roundRect(baseX - 34, badgeY - 12, 68, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(profile.name, baseX, badgeY);

  // Fishing Line & Hook
  const tipY = pos.rodTipY + rodBend;
  ctx.strokeStyle = ang.phase === 'stunned' ? '#fde047' : 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = ang.phase === 'shark_duel' ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(pos.rodTipX, tipY);
  ctx.lineTo(ang.hookX, ang.hookY);
  ctx.stroke();

  // Subtle aim guide line while swinging
  if (ang.phase === 'swinging' && ang.freezeTimer <= 0) {
    ctx.save();
    ctx.strokeStyle = id === 'totti' ? 'rgba(125, 211, 252, 0.35)' : 'rgba(253, 164, 175, 0.35)';
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ang.hookX, ang.hookY);
    ctx.lineTo(
      pos.rodTipX + Math.cos(ang.angle) * 195,
      pos.rodTipY + Math.sin(ang.angle) * 195
    );
    ctx.stroke();
    ctx.restore();
  }

  // Stylized J-Hook
  ctx.save();
  ctx.translate(ang.hookX, ang.hookY);
  ctx.rotate(ang.angle - Math.PI / 2);
  ctx.strokeStyle = id === 'totti' ? '#e0f2fe' : '#ffe4e6';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 8);
  ctx.arc(-5, 8, 5, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawFish(ctx: CanvasRenderingContext2D, world: GameWorld, fish: FishEntity) {
  const sp = SPECIES_BY_KIND[fish.kind];
  ctx.save();
  ctx.translate(fish.x, fish.y);

  const flip = fish.dir === -1 ? -1 : 1;
  ctx.scale(flip, 1);

  if (fish.kind === 'shark') {
    // Dramatic Mega Shark!!
    const tailWag = Math.sin(world.elapsed * 12 + fish.wobblePhase) * 9;

    // Glowing danger aura
    const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 56);
    aura.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping tail fin
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-56, -20 + tailWag * 0.5);
    ctx.lineTo(-47, 0);
    ctx.lineTo(-54, 17 + tailWag * 0.5);
    ctx.closePath();
    ctx.fill();

    // Iconic dorsal fin
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(4, -40, 14, -14);
    ctx.closePath();
    ctx.fill();

    // Sleek torpedo body
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // White belly
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(4, 7, 30, 10, 0, 0, Math.PI);
    ctx.fill();

    // Sharp grin & fierce eye
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(24, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(25, -4.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Teeth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(18, 6);
    ctx.lineTo(22, 11);
    ctx.lineTo(25, 6);
    ctx.lineTo(29, 11);
    ctx.lineTo(32, 6);
    ctx.fill();

    // Gills
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(8 - g * 4, -4);
      ctx.lineTo(7 - g * 4, 6);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (fish.kind === 'chest') {
    ctx.scale(flip, 1); // keep chest upright
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-20, -14, 40, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-20, -2, 40, 4);
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fish.kind === 'jellyfish') {
    ctx.scale(flip, 1);
    const pulse = Math.sin(world.elapsed * 6 + fish.wobblePhase) * 2.5;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.beginPath();
    ctx.arc(0, -4, 16 + pulse * 0.4, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    for (let t = -10; t <= 10; t += 5) {
      ctx.beginPath();
      ctx.moveTo(t, -2);
      ctx.quadraticCurveTo(t + Math.sin(world.elapsed * 10 + t) * 4, 10, t, 20);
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
    // Flippers
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(8, 12, 9, 4, 0.5, 0, Math.PI * 2);
    ctx.ellipse(-10, 12, 8, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(22, -2, 8, 0, Math.PI * 2);
    ctx.fill();
    // Shell
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(0, -1, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(25, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fish.kind === 'octopus') {
    ctx.scale(flip, 1);
    ctx.fillStyle = sp.primaryColor;
    ctx.beginPath();
    ctx.arc(0, -6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = sp.primaryColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 4);
      ctx.quadraticCurveTo(
        i * 9 + Math.sin(world.elapsed * 7 + i) * 5,
        15,
        i * 7,
        22
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-5, -6, 3.5, 0, Math.PI * 2);
    ctx.arc(5, -6, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-5, -6, 1.8, 0, Math.PI * 2);
    ctx.arc(5, -6, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fish.kind === 'starfish') {
    ctx.scale(flip, 1);
    ctx.rotate(Math.sin(world.elapsed * 2 + fish.wobblePhase) * 0.25);
    ctx.fillStyle = sp.primaryColor;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 18 : 8;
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

  // Standard Stylized Fish (Sardine, Clownfish, Mullet, Love Koi, Giant Tuna)
  const r = fish.radius;
  const tailWag = Math.sin(world.elapsed * 10 + fish.wobblePhase) * 4;

  // Tail
  ctx.fillStyle = sp.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, 0);
  ctx.lineTo(-r * 1.45, -r * 0.55 + tailWag);
  ctx.lineTo(-r * 1.45, r * 0.55 + tailWag);
  ctx.closePath();
  ctx.fill();

  // Body
  ctx.fillStyle = sp.primaryColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clownfish white stripe or Love Koi heart marking
  if (fish.kind === 'clownfish') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -r * 0.58, 6, r * 1.16);
  } else if (fish.kind === 'love_koi') {
    drawHeart(ctx, -2, 2, 8, '#ffffff');
  } else {
    ctx.fillStyle = sp.secondaryColor;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(-2, r * 0.16, r * 0.65, r * 0.25, 0, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(r * 0.48, -r * 0.14, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(r * 0.54, -r * 0.14, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSharkDuelOverlay(ctx: CanvasRenderingContext2D, world: GameWorld) {
  (['totti', 'emy'] as PlayerId[]).forEach((pid) => {
    const ang = world.anglers[pid];
    if (ang.phase !== 'shark_duel') return;
    const gx = Math.min(Math.max(ang.hookX, 110), WORLD_W - 110);
    const gy = Math.max(WATER_Y + 42, ang.hookY - 58);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(gx - 84, gy - 26, 168, 44, 14);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.font = '800 13px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🦈 شدّ يا ${world.profiles[pid].name}!!`, gx, gy - 11);

    // Tension progress bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.roundRect(gx - 70, gy + 1, 140, 10, 5);
    ctx.fill();

    const pct = Math.max(0, Math.min(1, ang.sharkProgress / 100));
    ctx.fillStyle = pct > 0.65 ? '#22c55e' : pct > 0.35 ? '#f59e0b' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(gx - 70, gy + 1, 140 * pct, 10, 5);
    ctx.fill();
    ctx.restore();
  });
}

export function renderWorld(ctx: CanvasRenderingContext2D, world: GameWorld) {
  ctx.save();
  if (world.shakeTimer > 0) {
    const sx = (Math.random() - 0.5) * world.shakeIntensity * 2;
    const sy = (Math.random() - 0.5) * world.shakeIntensity * 2;
    ctx.translate(sx, sy);
  }

  drawSkyAndScenery(ctx, world);
  drawOcean(ctx, world);
  drawBridge(ctx, world);

  // Draw all swimming & hooked sea creatures
  for (const fish of world.fishes) {
    drawFish(ctx, world, fish);
  }

  // Draw Totti (left of bridge) & Emy (right of bridge)
  drawAngler(ctx, world, 'totti');
  drawAngler(ctx, world, 'emy');

  // Shark Tug-of-War meter if active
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

  // Floating score popups
  for (const ft of world.floatingTexts) {
    const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `900 ${Math.round(18 * ft.scale)}px Cairo, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(7, 32, 48, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}
