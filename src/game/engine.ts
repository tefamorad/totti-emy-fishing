import { BAIT_ITEMS, ROD_ITEMS, SPECIES_BY_KIND } from './catalog';
import { sound } from './sound';
import type {
  BotDifficulty,
  FishKind,
  PlayerId,
  PlayerProfile,
  PowerUpType,
  RoundSummary,
  ThemeId,
} from './types';

// Clean balanced virtual world — rendered with uniform scale (no squishing on portrait phones!)
export const WORLD_W = 760;
export const WORLD_H = 560;
export const WATER_Y = 178;
export const BRIDGE_Y = 144;

export const TOTTI_POS = { x: 148, y: BRIDGE_Y, rodTipX: 236, rodTipY: 118 };
export const EMY_POS = { x: 612, y: BRIDGE_Y, rodTipX: 524, rodTipY: 118 };

export type HookPhase = 'swinging' | 'casting' | 'reeling' | 'shark_duel' | 'stunned';

export interface FishEntity {
  id: number;
  kind: FishKind;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  dir: 1 | -1;
  radius: number;
  wobblePhase: number;
  caughtBy: PlayerId | null;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'bubble' | 'splash' | 'heart' | 'spark' | 'confetti' | 'foam';
}

export interface AnglerRuntime {
  id: PlayerId;
  score: number;
  catches: number;
  pearlsEarned: number;
  combo: number;
  phase: HookPhase;
  angle: number;
  swingDir: 1 | -1;
  lineLength: number;
  hookX: number;
  hookY: number;
  wasUnderwater: boolean;
  caughtFishId: number | null;
  aimLockedFishId: number | null;
  sharkProgress: number; // 0..100 during shark_duel
  reelBoostTimer: number;
  castAnimTimer: number;
  stunTimer: number;
  freezeTimer: number;
  turboTimer: number;
  magnetTimer: number;
  emotion: 'idle' | 'happy' | 'shock' | 'intense';
  emotionTimer: number;
  powerUpsLeft: Record<PowerUpType, number>;
}

export interface EngineBanner {
  text: string;
  kind: 'shark' | 'fever' | 'info';
  timer: number;
}

export interface EngineCallbacks {
  onFishCaught?: (kind: FishKind, catcher: PlayerId) => void;
  onChestOpened?: (catcher: PlayerId) => void;
  onPowerUpConsumed?: (playerId: PlayerId, type: PowerUpType) => void;
  onRoundEnd?: (summary: RoundSummary) => void;
}

export interface GameWorld {
  timeLeft: number;
  duration: number;
  elapsed: number;
  roundNumber: number;
  totalRounds: number;
  themeId: ThemeId;
  finished: boolean;
  loveFeverTimer: number;
  frenzyTriggered: boolean;
  shakeTimer: number;
  shakeIntensity: number;
  banner: EngineBanner | null;
  anglers: Record<PlayerId, AnglerRuntime>;
  fishes: FishEntity[];
  ripples: WaterRipple[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  nextId: number;
  sharkSpawnedAt: number[];
  botId: PlayerId | null;
  botDifficulty: BotDifficulty;
  botCooldown: number;
  botSharkTapTimer: number;
  profiles: Record<PlayerId, PlayerProfile>;
}

export function createWorld(opts: {
  profiles: Record<PlayerId, PlayerProfile>;
  themeId: ThemeId;
  roundNumber: number;
  totalRounds: number;
  duration?: number;
  botId?: PlayerId | null;
  botDifficulty?: BotDifficulty;
}): GameWorld {
  const duration = opts.duration ?? 60;
  const makeAngler = (id: PlayerId): AnglerRuntime => {
    const pos = id === 'totti' ? TOTTI_POS : EMY_POS;
    const startAngle = id === 'totti' ? 1.18 : 1.96;
    return {
      id,
      score: 0,
      catches: 0,
      pearlsEarned: 0,
      combo: 0,
      phase: 'swinging',
      angle: startAngle,
      swingDir: id === 'totti' ? 1 : -1,
      lineLength: 46,
      hookX: pos.rodTipX + Math.cos(startAngle) * 46,
      hookY: pos.rodTipY + Math.sin(startAngle) * 46,
      wasUnderwater: false,
      caughtFishId: null,
      aimLockedFishId: null,
      sharkProgress: 0,
      reelBoostTimer: 0,
      castAnimTimer: 0,
      stunTimer: 0,
      freezeTimer: 0,
      turboTimer: 0,
      magnetTimer: 0,
      emotion: 'idle',
      emotionTimer: 0,
      powerUpsLeft: { ...opts.profiles[id].powerUps },
    };
  };

  const world: GameWorld = {
    timeLeft: duration,
    duration,
    elapsed: 0,
    roundNumber: opts.roundNumber,
    totalRounds: opts.totalRounds,
    themeId: opts.themeId,
    finished: false,
    loveFeverTimer: 0,
    frenzyTriggered: false,
    shakeTimer: 0,
    shakeIntensity: 0,
    banner: {
      text: '🎣 أطلق الصنارة واضغط أسرع للسحب! والقرش 🦈 يكسب الجولة فوراً!',
      kind: 'info',
      timer: 3.2,
    },
    anglers: {
      totti: makeAngler('totti'),
      emy: makeAngler('emy'),
    },
    fishes: [],
    ripples: [],
    particles: [],
    floatingTexts: [],
    nextId: 1,
    sharkSpawnedAt: [],
    botId: opts.botId ?? null,
    botDifficulty: opts.botDifficulty ?? 'medium',
    botCooldown: 0.65,
    botSharkTapTimer: 0,
    profiles: opts.profiles,
  };

  // Populate lively vibrant ocean right away
  for (let i = 0; i < 15; i++) {
    spawnRandomFish(world, true);
  }
  return world;
}

function getRod(world: GameWorld, id: PlayerId) {
  return ROD_ITEMS.find((r) => r.id === world.profiles[id].equippedRod) ?? ROD_ITEMS[0];
}

function getBait(world: GameWorld, id: PlayerId) {
  return BAIT_ITEMS.find((b) => b.id === world.profiles[id].equippedBait) ?? BAIT_ITEMS[0];
}

function addRipple(world: GameWorld, x: number, maxRadius = 42) {
  world.ripples.push({
    x,
    y: WATER_Y + 2,
    radius: 6,
    maxRadius,
    life: 0.75,
    maxLife: 0.75,
  });
}

function pickWeightedSpecies(world: GameWorld): FishKind {
  const rareBoost =
    getBait(world, 'totti').rareBonus +
    getBait(world, 'emy').rareBonus +
    (world.loveFeverTimer > 0 ? 0.4 : 0) +
    (world.timeLeft <= 15 ? 0.35 : 0);

  const weights: Array<[FishKind, number]> = [
    ['sardine', 20],
    ['clownfish', 19],
    ['starfish', 11],
    ['mullet', 16 + rareBoost * 12],
    ['turtle', 10 + rareBoost * 6],
    ['love_koi', 6 + rareBoost * 14],
    ['octopus', 8 + rareBoost * 9],
    ['tuna', 7 + rareBoost * 10],
    ['chest', 6.5 + rareBoost * 8],
    ['jellyfish', 6.5],
    ['boot', 4.5],
  ];

  const total = weights.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [kind, w] of weights) {
    r -= w;
    if (r <= 0) return kind;
  }
  return 'clownfish';
}

export function spawnFish(world: GameWorld, kind: FishKind, randomX = false): FishEntity {
  const sp = SPECIES_BY_KIND[kind];
  const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  const waterHeight = WORLD_H - WATER_Y - 34;
  // Bring Shark slightly higher into reachable mid-deep zone so players can genuinely catch it!
  const dMin = kind === 'shark' ? 0.45 : sp.depthMin;
  const dMax = kind === 'shark' ? 0.76 : sp.depthMax;
  const y = WATER_Y + 34 + (dMin + Math.random() * (dMax - dMin)) * waterHeight;
  const speedBoost = kind === 'shark' ? 0.92 : 1.12;
  const speed = (sp.speedMin + Math.random() * (sp.speedMax - sp.speedMin)) * speedBoost;
  const radius = kind === 'shark' ? 44 : sp.radius;
  const x = randomX
    ? 60 + Math.random() * (WORLD_W - 120)
    : dir === 1
    ? -radius - 24
    : WORLD_W + radius + 24;

  const fish: FishEntity = {
    id: world.nextId++,
    kind,
    x,
    y,
    baseY: y,
    vx: speed * dir,
    dir,
    radius,
    wobblePhase: Math.random() * Math.PI * 2,
    caughtBy: null,
  };
  world.fishes.push(fish);
  return fish;
}

function spawnRandomFish(world: GameWorld, randomX = false) {
  const kind = pickWeightedSpecies(world);
  spawnFish(world, kind, randomX);
}

export function summonShark(world: GameWorld) {
  const alreadyHasShark = world.fishes.some((f) => f.kind === 'shark' && !f.caughtBy);
  if (alreadyHasShark) return;
  const shark = spawnFish(world, 'shark', false);
  addRipple(world, Math.max(80, Math.min(WORLD_W - 80, shark.dir === 1 ? 85 : WORLD_W - 85)), 68);
  world.banner = {
    text: '⚠️ قرش أسطوري ظهر! اللي يصطاده يكسب الجولة فوراً! 🦈',
    kind: 'shark',
    timer: 3.8,
  };
  world.shakeTimer = 0.42;
  world.shakeIntensity = 6;
  sound.playSharkAlert();
}

function addFloatingText(
  world: GameWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
) {
  world.floatingTexts.push({
    id: world.nextId++,
    x,
    y,
    text,
    color,
    life: 1.25,
    maxLife: 1.25,
    scale,
  });
}

function spawnParticles(
  world: GameWorld,
  x: number,
  y: number,
  count: number,
  kind: Particle['kind'],
  colors: string[]
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd =
      kind === 'confetti'
        ? 100 + Math.random() * 220
        : kind === 'splash'
        ? 60 + Math.random() * 145
        : 35 + Math.random() * 80;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy:
        kind === 'splash'
          ? -90 - Math.random() * 130
          : Math.sin(angle) * spd - (kind === 'confetti' ? 95 : 25),
      size: kind === 'heart' ? 8 + Math.random() * 6 : 3 + Math.random() * 4.5,
      color: colors[i % colors.length],
      life: 0.65 + Math.random() * 0.55,
      maxLife: 1.15,
      kind,
    });
  }
}

export function triggerCastOrReel(world: GameWorld, playerId: PlayerId) {
  if (world.finished) return;
  const angler = world.anglers[playerId];
  if (angler.freezeTimer > 0 || angler.phase === 'stunned') return;

  if (angler.phase === 'swinging') {
    angler.phase = 'casting';
    angler.castAnimTimer = 0.28;
    sound.playCast();
  } else if (angler.phase === 'reeling') {
    // Active Tap-to-Reel Boost! Makes reeling fast, snappy & fun!
    angler.reelBoostTimer = 0.3;
    angler.lineLength = Math.max(46, angler.lineLength - (angler.caughtFishId ? 24 : 36));
    sound.playReelTick();
    if (angler.hookY >= WATER_Y - 12) {
      spawnParticles(world, angler.hookX, angler.hookY, 3, 'bubble', ['rgba(255,255,255,0.75)']);
    }
  } else if (angler.phase === 'shark_duel') {
    const rod = getRod(world, playerId);
    const turboBoost = angler.turboTimer > 0 ? 5 : 0;
    const gain = 13.5 + rod.sharkPowerBonus * 10 + turboBoost;
    angler.sharkProgress = Math.min(100, angler.sharkProgress + gain);
    angler.emotion = 'intense';
    angler.emotionTimer = 0.55;
    world.shakeTimer = 0.14;
    world.shakeIntensity = 4.5;
    sound.playReelTick();
    addRipple(world, angler.hookX, 46);
    spawnParticles(world, angler.hookX, Math.min(angler.hookY, WATER_Y + 20), 6, 'splash', [
      '#ffffff',
      '#bae6fd',
    ]);
  }
}

export function triggerPowerUp(
  world: GameWorld,
  playerId: PlayerId,
  type: PowerUpType,
  callbacks?: EngineCallbacks
): boolean {
  if (world.finished) return false;
  const angler = world.anglers[playerId];
  if ((angler.powerUpsLeft[type] ?? 0) <= 0) return false;

  const opponentId: PlayerId = playerId === 'totti' ? 'emy' : 'totti';
  const opponent = world.anglers[opponentId];
  const pos = playerId === 'totti' ? TOTTI_POS : EMY_POS;
  const oppPos = opponentId === 'totti' ? TOTTI_POS : EMY_POS;

  angler.powerUpsLeft[type] -= 1;
  callbacks?.onPowerUpConsumed?.(playerId, type);

  if (type === 'turbo') {
    angler.turboTimer = 8.5;
    sound.playPowerUp();
    addFloatingText(world, pos.rodTipX, WATER_Y + 26, '⚡ توربو فائق!', '#fde047', 1.2);
    spawnParticles(world, pos.x, pos.y - 25, 14, 'spark', ['#fde047', '#fb923c']);
  } else if (type === 'magnet') {
    angler.magnetTimer = 8.5;
    sound.playPowerUp();
    addFloatingText(world, pos.rodTipX, WATER_Y + 26, '🧲 مغناطيس!', '#38bdf8', 1.2);
    spawnParticles(world, pos.x, pos.y - 25, 14, 'spark', ['#38bdf8', '#a5f3fc']);
  } else if (type === 'freeze') {
    opponent.freezeTimer = 3.2;
    opponent.emotion = 'shock';
    opponent.emotionTimer = 2.0;
    sound.playFreeze();
    addFloatingText(world, oppPos.rodTipX, WATER_Y + 26, '❄️ اتجمّدت!', '#93c5fd', 1.2);
    spawnParticles(world, oppPos.x, oppPos.y - 20, 16, 'spark', ['#bae6fd', '#ffffff', '#60a5fa']);
    world.banner = {
      text: `❄️ ${world.profiles[playerId].name} رشّ مية ثلج على ${world.profiles[opponentId].name}!`,
      kind: 'info',
      timer: 2.3,
    };
  }
  return true;
}

function finishRound(
  world: GameWorld,
  winner: PlayerId | 'draw',
  reason: 'shark' | 'score',
  sharkCatcher: PlayerId | undefined,
  callbacks?: EngineCallbacks
) {
  if (world.finished) return;
  world.finished = true;

  world.anglers.totti.pearlsEarned += winner === 'totti' ? 50 : 25;
  world.anglers.emy.pearlsEarned += winner === 'emy' ? 50 : 25;

  if (reason === 'shark') {
    sound.playSharkWin();
  } else {
    sound.playVictory();
  }

  spawnParticles(world, WORLD_W / 2, 160, 48, 'confetti', [
    '#fb7185',
    '#38bdf8',
    '#fde047',
    '#34d399',
    '#fb923c',
  ]);

  callbacks?.onRoundEnd?.({
    winner,
    reason,
    scores: {
      totti: Math.round(world.anglers.totti.score),
      emy: Math.round(world.anglers.emy.score),
    },
    catches: {
      totti: world.anglers.totti.catches,
      emy: world.anglers.emy.catches,
    },
    pearlsEarned: {
      totti: Math.round(world.anglers.totti.pearlsEarned),
      emy: Math.round(world.anglers.emy.pearlsEarned),
    },
    sharkCatcher,
    roundNumber: world.roundNumber,
    totalRounds: world.totalRounds,
  });
}

function handleChestBonus(
  world: GameWorld,
  playerId: PlayerId,
  pos: { x: number; y: number },
  callbacks?: EngineCallbacks
) {
  callbacks?.onChestOpened?.(playerId);
  const opponentId: PlayerId = playerId === 'totti' ? 'emy' : 'totti';
  const roll = Math.random();
  if (roll < 0.34) {
    world.anglers[playerId].score += 120;
    world.anglers[playerId].pearlsEarned += 45;
    addFloatingText(world, pos.x, pos.y, '💰 كنز ذهبي +120!', '#fde047', 1.25);
    world.banner = {
      text: `🎁 ${world.profiles[playerId].name} لقى كنز ذهب (+120 نقطة و45 لؤلؤة)!`,
      kind: 'fever',
      timer: 2.5,
    };
  } else if (roll < 0.6) {
    world.anglers[playerId].magnetTimer = Math.max(world.anglers[playerId].magnetTimer, 7.0);
    addFloatingText(world, pos.x, pos.y, '🧲 مغناطيس مجاني!', '#38bdf8', 1.2);
    world.banner = {
      text: `🎁 ${world.profiles[playerId].name} كسب مغناطيس سمك مجاني!`,
      kind: 'info',
      timer: 2.3,
    };
  } else if (roll < 0.8) {
    world.anglers[opponentId].freezeTimer = 2.8;
    world.anglers[opponentId].emotion = 'shock';
    world.anglers[opponentId].emotionTimer = 1.8;
    sound.playFreeze();
    addFloatingText(world, pos.x, pos.y, '❄️ عاصفة للمنافس!', '#93c5fd', 1.2);
  } else {
    addFloatingText(world, pos.x, pos.y, '🦈 نداء القرش!!', '#f87171', 1.3);
    summonShark(world);
  }
}

function findAimTarget(world: GameWorld, pid: PlayerId, ang: AnglerRuntime): number | null {
  const pos = pid === 'totti' ? TOTTI_POS : EMY_POS;
  const dx = Math.cos(ang.angle);
  const dy = Math.sin(ang.angle);
  let bestId: number | null = null;
  let bestProj = Infinity;

  for (const fish of world.fishes) {
    if (fish.caughtBy || fish.kind === 'jellyfish' || fish.kind === 'boot') continue;
    const relX = fish.x - pos.rodTipX;
    const relY = fish.y - pos.rodTipY;
    const proj = relX * dx + relY * dy;
    if (proj < 55 || proj > 460) continue;
    const perp = Math.abs(relX * -dy + relY * dx);
    if (perp < fish.radius + 14 && proj < bestProj) {
      bestProj = proj;
      bestId = fish.id;
    }
  }
  return bestId;
}

function stepBotAI(world: GameWorld, dt: number, callbacks?: EngineCallbacks) {
  if (!world.botId || world.finished) return;
  const bot = world.anglers[world.botId];
  const pos = world.botId === 'totti' ? TOTTI_POS : EMY_POS;

  if (bot.freezeTimer > 0 || bot.phase === 'stunned') return;

  if (bot.phase === 'shark_duel') {
    world.botSharkTapTimer -= dt;
    const tapInterval =
      world.botDifficulty === 'hard' ? 0.165 : world.botDifficulty === 'medium' ? 0.22 : 0.285;
    if (world.botSharkTapTimer <= 0) {
      world.botSharkTapTimer = tapInterval + Math.random() * 0.05;
      triggerCastOrReel(world, world.botId);
    }
    return;
  }

  // Bot also taps occasionally when reeling big fish
  if (bot.phase === 'reeling' && bot.caughtFishId) {
    world.botSharkTapTimer -= dt;
    if (world.botSharkTapTimer <= 0) {
      world.botSharkTapTimer = world.botDifficulty === 'hard' ? 0.22 : 0.36;
      triggerCastOrReel(world, world.botId);
    }
    return;
  }

  if (bot.phase !== 'swinging') return;

  world.botCooldown -= dt;
  if (world.botCooldown > 0) return;

  const dx = Math.cos(bot.angle);
  const dy = Math.sin(bot.angle);
  const tolerance =
    world.botDifficulty === 'hard' ? 28 : world.botDifficulty === 'medium' ? 36 : 46;

  for (const fish of world.fishes) {
    if (fish.caughtBy || fish.kind === 'jellyfish' || fish.kind === 'boot') continue;
    const leadT = world.botDifficulty === 'hard' ? 0.25 : 0.16;
    const fx = fish.x + fish.vx * leadT;
    const fy = fish.y;
    const relX = fx - pos.rodTipX;
    const relY = fy - pos.rodTipY;
    const proj = relX * dx + relY * dy;
    if (proj < 50 || proj > 460) continue;
    const perp = Math.abs(relX * -dy + relY * dx);

    if (perp < fish.radius + tolerance * 0.52) {
      if (fish.kind === 'shark' && bot.powerUpsLeft.turbo > 0 && Math.random() < 0.45) {
        triggerPowerUp(world, world.botId, 'turbo', callbacks);
      }
      triggerCastOrReel(world, world.botId);
      world.botCooldown =
        world.botDifficulty === 'hard' ? 0.24 : world.botDifficulty === 'medium' ? 0.45 : 0.72;
      return;
    }
  }
}

export function stepWorld(world: GameWorld, rawDt: number, callbacks?: EngineCallbacks) {
  const dt = Math.min(rawDt, 0.05);

  // Ripples update
  for (let i = world.ripples.length - 1; i >= 0; i--) {
    const r = world.ripples[i];
    r.life -= dt;
    const progress = 1 - r.life / r.maxLife;
    r.radius = 6 + (r.maxRadius - 6) * progress;
    if (r.life <= 0) world.ripples.splice(i, 1);
  }

  // Particles update
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'confetti' || p.kind === 'splash') {
      p.vy += 310 * dt;
    } else if (p.kind === 'bubble' || p.kind === 'heart') {
      p.vy -= 22 * dt;
    }
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  // Floating text update
  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= dt;
    ft.y -= 42 * dt;
    if (ft.life <= 0) world.floatingTexts.splice(i, 1);
  }

  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  }

  if (world.banner) {
    world.banner.timer -= dt;
    if (world.banner.timer <= 0) world.banner = null;
  }

  if (world.finished) return;

  world.elapsed += dt;
  world.timeLeft = Math.max(0, world.timeLeft - dt);

  if (world.loveFeverTimer > 0) {
    world.loveFeverTimer = Math.max(0, world.loveFeverTimer - dt);
  }

  // Final 15-Second Golden Frenzy!
  if (world.timeLeft <= 15 && !world.frenzyTriggered) {
    world.frenzyTriggered = true;
    sound.playRareCatch();
    world.banner = {
      text: '🔥 آخر 15 ثانية! جنون الصيد ×2 نقاط + سرب سمك ذهبي! ✨',
      kind: 'fever',
      timer: 3.6,
    };
    spawnFish(world, 'mullet', false);
    spawnFish(world, 'mullet', false);
    spawnFish(world, 'love_koi', false);
    spawnFish(world, 'chest', false);
  }

  // Ambient underwater bubbles
  if (Math.random() < dt * 6) {
    world.particles.push({
      x: 30 + Math.random() * (WORLD_W - 60),
      y: WORLD_H - 12,
      vx: (Math.random() - 0.5) * 16,
      vy: -36 - Math.random() * 34,
      size: 2 + Math.random() * 3.8,
      color: 'rgba(224, 242, 254, 0.52)',
      life: 2.6,
      maxLife: 2.6,
      kind: 'bubble',
    });
  }

  // Scheduled Shark Spawns (3 exciting windows so players actually battle Sharks!)
  const sharkBonus =
    getBait(world, 'totti').sharkChanceBonus + getBait(world, 'emy').sharkChanceBonus;
  const sharkWindows = sharkBonus >= 0.3 ? [49, 32, 16, 7] : [44, 26, 11];
  for (const mark of sharkWindows) {
    if (world.timeLeft <= mark && !world.sharkSpawnedAt.includes(mark)) {
      world.sharkSpawnedAt.push(mark);
      summonShark(world);
    }
  }

  // Maintain lively sea population (16 creatures!)
  const nonSharkCount = world.fishes.filter((f) => f.kind !== 'shark').length;
  if (nonSharkCount < 16 && Math.random() < dt * 5.2) {
    spawnRandomFish(world, false);
  }

  // Move free-swimming fish
  for (let i = world.fishes.length - 1; i >= 0; i--) {
    const f = world.fishes[i];
    if (f.caughtBy) continue;
    f.wobblePhase += dt * (f.kind === 'jellyfish' ? 4.2 : 3.1);
    f.x += f.vx * dt;
    const amp = f.kind === 'octopus' ? 14 : f.kind === 'jellyfish' ? 10 : 5.5;
    f.y = f.baseY + Math.sin(f.wobblePhase) * amp;

    // Shark creates wake bubbles
    if (f.kind === 'shark' && Math.random() < dt * 14) {
      world.particles.push({
        x: f.x - f.dir * 42,
        y: f.y + (Math.random() - 0.5) * 10,
        vx: -f.dir * 25,
        vy: -12,
        size: 3 + Math.random() * 3,
        color: 'rgba(224, 242, 254, 0.55)',
        life: 0.7,
        maxLife: 0.7,
        kind: 'bubble',
      });
    }

    // Magnet attraction
    (['totti', 'emy'] as PlayerId[]).forEach((pid) => {
      const ang = world.anglers[pid];
      if (ang.magnetTimer > 0 && ang.phase === 'casting' && f.kind !== 'jellyfish' && f.kind !== 'boot') {
        const dx = ang.hookX - f.x;
        const dy = ang.hookY - f.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 165 && dist > 6) {
          const pull = (f.kind === 'shark' ? 95 : 210) * dt;
          f.x += (dx / dist) * pull;
          f.y += (dy / dist) * pull;
          f.baseY = f.y;
        }
      }
    });

    if ((f.dir === 1 && f.x > WORLD_W + 95) || (f.dir === -1 && f.x < -95)) {
      world.fishes.splice(i, 1);
    }
  }

  stepBotAI(world, dt, callbacks);

  // Update each angler
  (['totti', 'emy'] as PlayerId[]).forEach((pid) => {
    const ang = world.anglers[pid];
    const pos = pid === 'totti' ? TOTTI_POS : EMY_POS;
    const rod = getRod(world, pid);
    const bait = getBait(world, pid);

    if (ang.turboTimer > 0) ang.turboTimer = Math.max(0, ang.turboTimer - dt);
    if (ang.magnetTimer > 0) ang.magnetTimer = Math.max(0, ang.magnetTimer - dt);
    if (ang.reelBoostTimer > 0) ang.reelBoostTimer = Math.max(0, ang.reelBoostTimer - dt);
    if (ang.castAnimTimer > 0) ang.castAnimTimer = Math.max(0, ang.castAnimTimer - dt);
    if (ang.emotionTimer > 0) {
      ang.emotionTimer -= dt;
      if (ang.emotionTimer <= 0) ang.emotion = 'idle';
    }
    if (ang.freezeTimer > 0) {
      ang.freezeTimer = Math.max(0, ang.freezeTimer - dt);
      return;
    }

    if (ang.phase === 'stunned') {
      ang.stunTimer -= dt;
      if (ang.stunTimer <= 0) {
        ang.phase = 'reeling';
      }
      return;
    }

    if (ang.phase === 'swinging') {
      const minA = pid === 'totti' ? 0.32 : 0.68;
      const maxA = pid === 'totti' ? 2.46 : 2.82;
      const swingSpeed = 1.92;
      ang.angle += ang.swingDir * swingSpeed * dt;
      if (ang.angle >= maxA) {
        ang.angle = maxA;
        ang.swingDir = -1;
      } else if (ang.angle <= minA) {
        ang.angle = minA;
        ang.swingDir = 1;
      }
      ang.lineLength = 46;
      ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
      ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;
      ang.wasUnderwater = false;
      ang.aimLockedFishId = findAimTarget(world, pid, ang);
      return;
    }

    ang.aimLockedFishId = null;

    if (ang.phase === 'casting') {
      const castSpeed = 620 * rod.castSpeedMult * (ang.turboTimer > 0 ? 1.45 : 1);
      ang.lineLength += castSpeed * dt;
      ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
      ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;

      // Water surface splash on entry!
      if (!ang.wasUnderwater && ang.hookY >= WATER_Y) {
        ang.wasUnderwater = true;
        addRipple(world, ang.hookX, 40);
        spawnParticles(world, ang.hookX, WATER_Y, 9, 'splash', ['#ffffff', '#bae6fd', '#38bdf8']);
      }

      if (
        ang.hookX < 14 ||
        ang.hookX > WORLD_W - 14 ||
        ang.hookY > WORLD_H - 14 ||
        ang.lineLength > 540
      ) {
        ang.phase = 'reeling';
        ang.combo = 0;
        return;
      }

      const hookR = 16 + rod.hookRadiusBonus;
      for (const fish of world.fishes) {
        if (fish.caughtBy) continue;
        const dist = Math.hypot(fish.x - ang.hookX, fish.y - ang.hookY);
        if (dist <= fish.radius + hookR) {
          if (fish.kind === 'jellyfish') {
            ang.phase = 'stunned';
            ang.stunTimer = 1.15;
            ang.combo = 0;
            ang.score = Math.max(0, ang.score - 20);
            ang.emotion = 'shock';
            ang.emotionTimer = 1.3;
            sound.playZap();
            addFloatingText(world, ang.hookX, ang.hookY - 12, '⚡ -20!', '#fde047', 1.2);
            spawnParticles(world, ang.hookX, ang.hookY, 14, 'spark', ['#fde047', '#38bdf8']);
            const idx = world.fishes.indexOf(fish);
            if (idx >= 0) world.fishes.splice(idx, 1);
            return;
          }

          fish.caughtBy = pid;
          ang.caughtFishId = fish.id;

          if (fish.kind === 'shark') {
            ang.phase = 'shark_duel';
            ang.sharkProgress = 42;
            ang.emotion = 'intense';
            ang.emotionTimer = 4.5;
            world.shakeTimer = 0.35;
            world.shakeIntensity = 6.5;
            sound.playSharkAlert();
            addRipple(world, fish.x, 65);
            world.banner = {
              text: `🦈 ${world.profiles[pid].name} مسك القرش! اضغط بسرعة لشدّه!!`,
              kind: 'shark',
              timer: 3.5,
            };
            return;
          }

          ang.phase = 'reeling';
          spawnParticles(world, fish.x, fish.y, 8, 'bubble', ['#ffffff', '#bae6fd']);
          return;
        }
      }
      return;
    }

    if (ang.phase === 'shark_duel') {
      const shark = world.fishes.find((f) => f.id === ang.caughtFishId);
      if (!shark) {
        ang.phase = 'reeling';
        ang.caughtFishId = null;
        return;
      }

      const drain = Math.max(8.5, 13.5 - rod.sharkPowerBonus * 5.5);
      ang.sharkProgress -= drain * dt;

      const targetLen = Math.max(58, 390 * (1 - ang.sharkProgress / 104));
      ang.lineLength += (targetLen - ang.lineLength) * Math.min(1, dt * 10);
      ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
      ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;
      shark.x = ang.hookX + Math.sin(world.elapsed * 32) * 7;
      shark.y = ang.hookY + Math.cos(world.elapsed * 26) * 5;

      if (ang.sharkProgress >= 100) {
        ang.score += 500;
        ang.catches += 1;
        ang.pearlsEarned += 90;
        ang.emotion = 'happy';
        ang.emotionTimer = 5;
        callbacks?.onFishCaught?.('shark', pid);
        addFloatingText(world, pos.rodTipX, WATER_Y + 28, '🦈 فوز بالقرش!! 👑', '#fde047', 1.45);
        finishRound(world, pid, 'shark', pid, callbacks);
        return;
      }

      if (ang.sharkProgress <= 0) {
        shark.caughtBy = null;
        shark.vx = shark.dir * 270;
        ang.caughtFishId = null;
        ang.phase = 'reeling';
        ang.emotion = 'shock';
        ang.emotionTimer = 1.3;
        addFloatingText(world, ang.hookX, ang.hookY, 'أفلت القرش! 😅', '#f87171', 1.15);
        spawnParticles(world, ang.hookX, Math.min(ang.hookY, WATER_Y + 12), 16, 'splash', [
          '#ffffff',
          '#38bdf8',
        ]);
      }
      return;
    }

    if (ang.phase === 'reeling') {
      const fish =
        ang.caughtFishId !== null
          ? world.fishes.find((f) => f.id === ang.caughtFishId) ?? null
          : null;
      const weight = fish ? SPECIES_BY_KIND[fish.kind].weight : 0.62;
      const baseSpeed = fish ? 520 / weight : 760;
      const boostMult = ang.reelBoostTimer > 0 ? 1.55 : 1.0;
      const reelSpeed =
        baseSpeed * rod.reelSpeedMult * (ang.turboTimer > 0 ? 1.65 : 1) * boostMult;

      ang.lineLength -= reelSpeed * dt;
      const nextY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;

      // Water surface splash on exit with a fish!
      if (ang.wasUnderwater && nextY < WATER_Y) {
        ang.wasUnderwater = false;
        addRipple(world, ang.hookX, fish ? 50 : 28);
        spawnParticles(world, ang.hookX, WATER_Y, fish ? 12 : 5, 'splash', [
          '#ffffff',
          '#e0f2fe',
          '#38bdf8',
        ]);
      }

      if (ang.lineLength <= 46) {
        ang.lineLength = 46;
        ang.hookX = pos.rodTipX + Math.cos(ang.angle) * 46;
        ang.hookY = pos.rodTipY + Math.sin(ang.angle) * 46;
        ang.phase = 'swinging';

        if (fish) {
          const sp = SPECIES_BY_KIND[fish.kind];
          const idx = world.fishes.indexOf(fish);
          if (idx >= 0) world.fishes.splice(idx, 1);
          ang.caughtFishId = null;

          if (fish.kind === 'boot') {
            ang.score += sp.points;
            ang.pearlsEarned += sp.pearls;
            ang.combo = 0;
            ang.emotion = 'shock';
            ang.emotionTimer = 1.1;
            sound.playTap();
            addFloatingText(
              world,
              pos.rodTipX + (pid === 'totti' ? 24 : -24),
              WATER_Y + 34,
              '👢 جزمة! +5',
              '#fcd34d',
              1.0
            );
            callbacks?.onFishCaught?.('boot', pid);
            return;
          }

          ang.combo += 1;
          ang.catches += 1;
          const comboMult =
            ang.combo >= 4 ? 1.6 : ang.combo === 3 ? 1.35 : ang.combo === 2 ? 1.15 : 1.0;
          const feverMult = world.loveFeverTimer > 0 ? 1.5 : 1.0;
          const frenzyMult = world.timeLeft <= 15 ? 2.0 : 1.0;
          const pts = Math.round(
            sp.points * (1 + bait.pointsBonus) * comboMult * feverMult * frenzyMult
          );
          ang.score += pts;
          ang.pearlsEarned += sp.pearls;
          ang.emotion = 'happy';
          ang.emotionTimer = 1.25;
          callbacks?.onFishCaught?.(fish.kind, pid);

          if (sp.rarity === 'epic' || sp.rarity === 'rare') {
            sound.playRareCatch();
          } else {
            sound.playCatch(ang.combo);
          }

          const label =
            ang.combo >= 2 ? `${sp.emoji} +${pts} (×${ang.combo}!)` : `${sp.emoji} +${pts}`;
          addFloatingText(
            world,
            pos.rodTipX + (pid === 'totti' ? 26 : -26),
            WATER_Y + 36,
            label,
            pid === 'totti' ? '#7dd3fc' : '#fda4af',
            ang.combo >= 3 || frenzyMult > 1 ? 1.22 : 1.05
          );
          spawnParticles(world, pos.x, pos.y - 32, 10, 'heart', ['#fb7185', '#fde047', '#38bdf8']);

          if (fish.kind === 'love_koi') {
            world.loveFeverTimer = 6.5;
            world.banner = {
              text: '💖 حمّى الحب! كل السمك ×1.5 نقاط لمدة 6 ثواني! ✨',
              kind: 'fever',
              timer: 3.4,
            };
          } else if (fish.kind === 'chest') {
            handleChestBonus(
              world,
              pid,
              { x: pos.rodTipX + (pid === 'totti' ? 32 : -32), y: WATER_Y + 68 },
              callbacks
            );
          }
        }
      } else {
        ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
        ang.hookY = nextY;
        if (fish) {
          fish.x = ang.hookX;
          fish.y = ang.hookY;
        }
      }
    }
  });

  // Check timer end
  if (world.timeLeft <= 0 && !world.finished) {
    const tScore = Math.round(world.anglers.totti.score);
    const eScore = Math.round(world.anglers.emy.score);
    const winner: PlayerId | 'draw' =
      tScore > eScore ? 'totti' : eScore > tScore ? 'emy' : 'draw';
    finishRound(world, winner, 'score', undefined, callbacks);
  }
}

export interface SerializedSnapshot {
  timeLeft: number;
  elapsed: number;
  finished: boolean;
  loveFeverTimer: number;
  frenzyTriggered: boolean;
  banner: EngineBanner | null;
  anglers: Record<PlayerId, AnglerRuntime>;
  fishes: FishEntity[];
}

export function serializeSnapshot(world: GameWorld): SerializedSnapshot {
  return {
    timeLeft: world.timeLeft,
    elapsed: world.elapsed,
    finished: world.finished,
    loveFeverTimer: world.loveFeverTimer,
    frenzyTriggered: world.frenzyTriggered,
    banner: world.banner,
    anglers: world.anglers,
    fishes: world.fishes,
  };
}

export function applySnapshot(world: GameWorld, snap: SerializedSnapshot) {
  world.timeLeft = snap.timeLeft;
  world.elapsed = snap.elapsed;
  world.finished = snap.finished;
  world.loveFeverTimer = snap.loveFeverTimer;
  world.frenzyTriggered = snap.frenzyTriggered;
  world.banner = snap.banner;
  world.anglers = snap.anglers;
  world.fishes = snap.fishes;
}
