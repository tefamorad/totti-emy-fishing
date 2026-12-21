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

export const WORLD_W = 900;
export const WORLD_H = 560;
export const WATER_Y = 148;
export const BRIDGE_Y = 118;

export const TOTTI_POS = { x: 155, y: BRIDGE_Y, rodTipX: 222, rodTipY: 112 };
export const EMY_POS = { x: 745, y: BRIDGE_Y, rodTipX: 678, rodTipY: 112 };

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

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'bubble' | 'splash' | 'heart' | 'spark' | 'confetti';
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
  caughtFishId: number | null;
  sharkProgress: number; // 0..100 during shark_duel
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
  shakeTimer: number;
  shakeIntensity: number;
  banner: EngineBanner | null;
  anglers: Record<PlayerId, AnglerRuntime>;
  fishes: FishEntity[];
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
    const startAngle = id === 'totti' ? 1.15 : 1.95;
    return {
      id,
      score: 0,
      catches: 0,
      pearlsEarned: 0,
      combo: 0,
      phase: 'swinging',
      angle: startAngle,
      swingDir: id === 'totti' ? 1 : -1,
      lineLength: 42,
      hookX: pos.rodTipX + Math.cos(startAngle) * 42,
      hookY: pos.rodTipY + Math.sin(startAngle) * 42,
      caughtFishId: null,
      sharkProgress: 0,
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
    shakeTimer: 0,
    shakeIntensity: 0,
    banner: {
      text: '🎣 استعدوا! اللي يصطاد أكتر أو يصطاد القرش 🦈 يكسب الجولة!',
      kind: 'info',
      timer: 3.4,
    },
    anglers: {
      totti: makeAngler('totti'),
      emy: makeAngler('emy'),
    },
    fishes: [],
    particles: [],
    floatingTexts: [],
    nextId: 1,
    sharkSpawnedAt: [],
    botId: opts.botId ?? null,
    botDifficulty: opts.botDifficulty ?? 'medium',
    botCooldown: 0.9,
    botSharkTapTimer: 0,
    profiles: opts.profiles,
  };

  // Populate initial lively ocean
  for (let i = 0; i < 13; i++) {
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

function pickWeightedSpecies(world: GameWorld): FishKind {
  const rareBoost =
    getBait(world, 'totti').rareBonus +
    getBait(world, 'emy').rareBonus +
    (world.loveFeverTimer > 0 ? 0.35 : 0);

  const weights: Array<[FishKind, number]> = [
    ['sardine', 22],
    ['clownfish', 20],
    ['starfish', 12],
    ['mullet', 14 + rareBoost * 10],
    ['turtle', 9 + rareBoost * 5],
    ['love_koi', 5 + rareBoost * 12],
    ['octopus', 7 + rareBoost * 8],
    ['tuna', 6 + rareBoost * 8],
    ['chest', 5.5 + rareBoost * 7],
    ['jellyfish', 7.5],
    ['boot', 5.5],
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
  const waterHeight = WORLD_H - WATER_Y - 36;
  const y =
    WATER_Y +
    32 +
    (sp.depthMin + Math.random() * (sp.depthMax - sp.depthMin)) * waterHeight;
  const speed = sp.speedMin + Math.random() * (sp.speedMax - sp.speedMin);
  const x = randomX
    ? 80 + Math.random() * (WORLD_W - 160)
    : dir === 1
    ? -sp.radius - 20
    : WORLD_W + sp.radius + 20;

  const fish: FishEntity = {
    id: world.nextId++,
    kind,
    x,
    y,
    baseY: y,
    vx: speed * dir,
    dir,
    radius: sp.radius,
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
  spawnFish(world, 'shark', false);
  world.banner = {
    text: '⚠️ قرش أسطوري في الأعماق! اللي يصطاده يكسب الجولة فوراً! 🦈',
    kind: 'shark',
    timer: 4.0,
  };
  world.shakeTimer = 0.45;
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
    life: 1.35,
    maxLife: 1.35,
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
        ? 90 + Math.random() * 210
        : kind === 'splash'
        ? 45 + Math.random() * 120
        : 30 + Math.random() * 75;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - (kind === 'splash' || kind === 'confetti' ? 85 : 25),
      size: kind === 'heart' ? 8 + Math.random() * 6 : 3 + Math.random() * 5,
      color: colors[i % colors.length],
      life: 0.7 + Math.random() * 0.6,
      maxLife: 1.2,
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
    sound.playCast();
    spawnParticles(world, angler.hookX, Math.max(WATER_Y, angler.hookY), 6, 'splash', [
      '#e0f2fe',
      '#7dd3fc',
    ]);
  } else if (angler.phase === 'shark_duel') {
    const rod = getRod(world, playerId);
    const turboBoost = angler.turboTimer > 0 ? 4.5 : 0;
    const gain = 10.5 + rod.sharkPowerBonus * 9 + turboBoost;
    angler.sharkProgress = Math.min(100, angler.sharkProgress + gain);
    angler.emotion = 'intense';
    angler.emotionTimer = 0.5;
    world.shakeTimer = 0.14;
    world.shakeIntensity = 4;
    sound.playReelTick();
    spawnParticles(world, angler.hookX, angler.hookY, 4, 'splash', ['#ffffff', '#bae6fd']);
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
    angler.turboTimer = 8.0;
    sound.playPowerUp();
    addFloatingText(world, pos.x, pos.y - 45, '⚡ توربو!', '#fde047', 1.15);
    spawnParticles(world, pos.x, pos.y - 10, 12, 'spark', ['#fde047', '#fb923c']);
  } else if (type === 'magnet') {
    angler.magnetTimer = 8.0;
    sound.playPowerUp();
    addFloatingText(world, pos.x, pos.y - 45, '🧲 مغناطيس!', '#38bdf8', 1.15);
    spawnParticles(world, pos.x, pos.y - 10, 12, 'spark', ['#38bdf8', '#a5f3fc']);
  } else if (type === 'freeze') {
    opponent.freezeTimer = 3.5;
    opponent.emotion = 'shock';
    opponent.emotionTimer = 2.0;
    sound.playFreeze();
    addFloatingText(world, oppPos.x, oppPos.y - 50, '❄️ اتجمّدت!', '#93c5fd', 1.2);
    spawnParticles(world, oppPos.x, oppPos.y - 10, 14, 'spark', ['#bae6fd', '#ffffff', '#60a5fa']);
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

  // Award match completion pearls
  world.anglers.totti.pearlsEarned += winner === 'totti' ? 45 : 22;
  world.anglers.emy.pearlsEarned += winner === 'emy' ? 45 : 22;

  if (reason === 'shark') {
    sound.playSharkWin();
  } else {
    sound.playVictory();
  }

  spawnParticles(world, WORLD_W / 2, 160, 42, 'confetti', [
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
    world.anglers[playerId].score += 110;
    world.anglers[playerId].pearlsEarned += 40;
    addFloatingText(world, pos.x, pos.y - 68, '💰 كنز ذهبي +110!', '#fde047', 1.25);
    world.banner = {
      text: `🎁 ${world.profiles[playerId].name} لقى صندوق ذهب (+110 نقطة و40 لؤلؤة)!`,
      kind: 'fever',
      timer: 2.6,
    };
  } else if (roll < 0.6) {
    world.anglers[playerId].magnetTimer = Math.max(world.anglers[playerId].magnetTimer, 6.5);
    addFloatingText(world, pos.x, pos.y - 68, '🧲 مغناطيس مجاني!', '#38bdf8', 1.2);
    world.banner = {
      text: `🎁 ${world.profiles[playerId].name} كسب مغناطيس سمك مجاني!`,
      kind: 'info',
      timer: 2.4,
    };
  } else if (roll < 0.82) {
    world.anglers[opponentId].freezeTimer = 3.0;
    world.anglers[opponentId].emotion = 'shock';
    world.anglers[opponentId].emotionTimer = 2.0;
    sound.playFreeze();
    addFloatingText(world, pos.x, pos.y - 68, '❄️ عاصفة للمنافس!', '#93c5fd', 1.2);
  } else {
    addFloatingText(world, pos.x, pos.y - 68, '🦈 نداء القرش!!', '#f87171', 1.3);
    summonShark(world);
  }
}

function stepBotAI(world: GameWorld, dt: number, callbacks?: EngineCallbacks) {
  if (!world.botId || world.finished) return;
  const bot = world.anglers[world.botId];
  const pos = world.botId === 'totti' ? TOTTI_POS : EMY_POS;

  if (bot.freezeTimer > 0 || bot.phase === 'stunned') return;

  // During shark duel, bot taps at difficulty-tuned pace
  if (bot.phase === 'shark_duel') {
    world.botSharkTapTimer -= dt;
    const tapInterval =
      world.botDifficulty === 'hard' ? 0.145 : world.botDifficulty === 'medium' ? 0.195 : 0.255;
    if (world.botSharkTapTimer <= 0) {
      world.botSharkTapTimer = tapInterval + Math.random() * 0.05;
      triggerCastOrReel(world, world.botId);
    }
    return;
  }

  if (bot.phase !== 'swinging') return;

  world.botCooldown -= dt;
  if (world.botCooldown > 0) return;

  // Check if current ray intersects a desirable fish
  const dx = Math.cos(bot.angle);
  const dy = Math.sin(bot.angle);
  const tolerance =
    world.botDifficulty === 'hard' ? 28 : world.botDifficulty === 'medium' ? 36 : 46;

  for (const fish of world.fishes) {
    if (fish.caughtBy) continue;
    if (fish.kind === 'jellyfish' || fish.kind === 'boot') continue;

    // Predict slightly ahead
    const leadT = world.botDifficulty === 'hard' ? 0.35 : 0.2;
    const fx = fish.x + fish.vx * leadT;
    const fy = fish.y;
    const relX = fx - pos.rodTipX;
    const relY = fy - pos.rodTipY;
    const proj = relX * dx + relY * dy;
    if (proj < 50 || proj > 470) continue;
    const perp = Math.abs(relX * -dy + relY * dx);

    if (perp < fish.radius + tolerance * 0.55) {
      // Chance to use turbo/magnet on shark or high value
      if (fish.kind === 'shark' && bot.powerUpsLeft.turbo > 0 && Math.random() < 0.5) {
        triggerPowerUp(world, world.botId, 'turbo', callbacks);
      }
      triggerCastOrReel(world, world.botId);
      world.botCooldown =
        world.botDifficulty === 'hard' ? 0.3 : world.botDifficulty === 'medium' ? 0.55 : 0.85;
      return;
    }
  }
}

export function stepWorld(world: GameWorld, rawDt: number, callbacks?: EngineCallbacks) {
  const dt = Math.min(rawDt, 0.05);

  // Update particles & floating texts even after finish for victory confetti!
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'confetti' || p.kind === 'splash') {
      p.vy += 260 * dt;
    } else if (p.kind === 'bubble' || p.kind === 'heart') {
      p.vy -= 18 * dt;
    }
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= dt;
    ft.y -= 36 * dt;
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

  // Ambient ocean bubbles
  if (Math.random() < dt * 4.5) {
    world.particles.push({
      x: 40 + Math.random() * (WORLD_W - 80),
      y: WORLD_H - 12,
      vx: (Math.random() - 0.5) * 14,
      vy: -30 - Math.random() * 28,
      size: 2.5 + Math.random() * 4,
      color: 'rgba(224, 242, 254, 0.55)',
      life: 2.8,
      maxLife: 2.8,
      kind: 'bubble',
    });
  }

  // Scheduled Shark Spawns (exciting climax moments!)
  const sharkBonus =
    getBait(world, 'totti').sharkChanceBonus + getBait(world, 'emy').sharkChanceBonus;
  const sharkWindows = sharkBonus >= 0.35 ? [46, 28, 12] : [38, 16];
  for (const mark of sharkWindows) {
    if (world.timeLeft <= mark && !world.sharkSpawnedAt.includes(mark)) {
      world.sharkSpawnedAt.push(mark);
      summonShark(world);
    }
  }

  // Maintain lively sea population
  const nonSharkCount = world.fishes.filter((f) => f.kind !== 'shark').length;
  if (nonSharkCount < 13 && Math.random() < dt * 3.5) {
    spawnRandomFish(world, false);
  }

  // Move free-swimming fish
  for (let i = world.fishes.length - 1; i >= 0; i--) {
    const f = world.fishes[i];
    if (f.caughtBy) continue;
    f.wobblePhase += dt * (f.kind === 'jellyfish' ? 3.8 : 2.6);
    f.x += f.vx * dt;
    const amp = f.kind === 'octopus' ? 14 : f.kind === 'jellyfish' ? 10 : 5;
    f.y = f.baseY + Math.sin(f.wobblePhase) * amp;

    // Magnet attraction from casting hooks!
    (['totti', 'emy'] as PlayerId[]).forEach((pid) => {
      const ang = world.anglers[pid];
      if (ang.magnetTimer > 0 && ang.phase === 'casting' && f.kind !== 'jellyfish' && f.kind !== 'boot') {
        const dx = ang.hookX - f.x;
        const dy = ang.hookY - f.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 150 && dist > 6) {
          const pull = (f.kind === 'shark' ? 65 : 155) * dt;
          f.x += (dx / dist) * pull;
          f.y += (dy / dist) * pull;
          f.baseY = f.y;
        }
      }
    });

    if ((f.dir === 1 && f.x > WORLD_W + 90) || (f.dir === -1 && f.x < -90)) {
      world.fishes.splice(i, 1);
    }
  }

  // Step Bot AI if active
  stepBotAI(world, dt, callbacks);

  // Update each angler
  (['totti', 'emy'] as PlayerId[]).forEach((pid) => {
    const ang = world.anglers[pid];
    const pos = pid === 'totti' ? TOTTI_POS : EMY_POS;
    const rod = getRod(world, pid);
    const bait = getBait(world, pid);

    if (ang.turboTimer > 0) ang.turboTimer = Math.max(0, ang.turboTimer - dt);
    if (ang.magnetTimer > 0) ang.magnetTimer = Math.max(0, ang.magnetTimer - dt);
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
      const minA = pid === 'totti' ? 0.34 : 0.72;
      const maxA = pid === 'totti' ? 2.42 : 2.8;
      const swingSpeed = 1.48;
      ang.angle += ang.swingDir * swingSpeed * dt;
      if (ang.angle >= maxA) {
        ang.angle = maxA;
        ang.swingDir = -1;
      } else if (ang.angle <= minA) {
        ang.angle = minA;
        ang.swingDir = 1;
      }
      ang.lineLength = 42;
      ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
      ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;
      return;
    }

    if (ang.phase === 'casting') {
      const castSpeed = 420 * rod.castSpeedMult * (ang.turboTimer > 0 ? 1.45 : 1);
      ang.lineLength += castSpeed * dt;
      ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
      ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;

      // Bounds check
      if (
        ang.hookX < 18 ||
        ang.hookX > WORLD_W - 18 ||
        ang.hookY > WORLD_H - 16 ||
        ang.lineLength > 590
      ) {
        ang.phase = 'reeling';
        ang.combo = 0;
        return;
      }

      // Collision with sea creatures
      const hookR = 14 + rod.hookRadiusBonus;
      for (const fish of world.fishes) {
        if (fish.caughtBy) continue;
        const dist = Math.hypot(fish.x - ang.hookX, fish.y - ang.hookY);
        if (dist <= fish.radius + hookR) {
          if (fish.kind === 'jellyfish') {
            // Electric shock!
            ang.phase = 'stunned';
            ang.stunTimer = 1.45;
            ang.combo = 0;
            ang.score = Math.max(0, ang.score - 20);
            ang.emotion = 'shock';
            ang.emotionTimer = 1.5;
            sound.playZap();
            addFloatingText(world, ang.hookX, ang.hookY - 12, '⚡ -20!', '#fde047', 1.2);
            spawnParticles(world, ang.hookX, ang.hookY, 12, 'spark', ['#fde047', '#38bdf8']);
            // Remove jellyfish after shock
            const idx = world.fishes.indexOf(fish);
            if (idx >= 0) world.fishes.splice(idx, 1);
            return;
          }

          fish.caughtBy = pid;
          ang.caughtFishId = fish.id;

          if (fish.kind === 'shark') {
            ang.phase = 'shark_duel';
            ang.sharkProgress = 36;
            ang.emotion = 'intense';
            ang.emotionTimer = 4;
            world.shakeTimer = 0.35;
            world.shakeIntensity = 6;
            sound.playSharkAlert();
            world.banner = {
              text: `🦈 ${world.profiles[pid].name} مسك القرش! شدّ بسرعة قبل ما يهرب!!`,
              kind: 'shark',
              timer: 3.5,
            };
            return;
          }

          ang.phase = 'reeling';
          spawnParticles(world, fish.x, fish.y, 7, 'splash', ['#ffffff', '#bae6fd']);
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

      const drain = Math.max(10.5, 17.5 - rod.sharkPowerBonus * 6.5);
      ang.sharkProgress -= drain * dt;

      // Visually pull the shark toward the bridge proportional to sharkProgress
      const targetLen = Math.max(55, 420 * (1 - ang.sharkProgress / 105));
      ang.lineLength += (targetLen - ang.lineLength) * Math.min(1, dt * 8);
      ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
      ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;
      shark.x = ang.hookX + Math.sin(world.elapsed * 28) * 6;
      shark.y = ang.hookY + Math.cos(world.elapsed * 24) * 4;

      if (ang.sharkProgress >= 100) {
        // INSTANT ROUND WIN!!
        ang.score += 500;
        ang.catches += 1;
        ang.pearlsEarned += 85;
        ang.emotion = 'happy';
        ang.emotionTimer = 5;
        callbacks?.onFishCaught?.('shark', pid);
        addFloatingText(world, pos.x, pos.y - 60, '🦈 فوز بالقرش!! 👑', '#fde047', 1.45);
        finishRound(world, pid, 'shark', pid, callbacks);
        return;
      }

      if (ang.sharkProgress <= 0) {
        // Shark escaped!
        shark.caughtBy = null;
        shark.vx = shark.dir * 260;
        ang.caughtFishId = null;
        ang.phase = 'reeling';
        ang.emotion = 'shock';
        ang.emotionTimer = 1.4;
        addFloatingText(world, ang.hookX, ang.hookY, 'أفلت القرش! 😅', '#f87171', 1.15);
        spawnParticles(world, ang.hookX, ang.hookY, 14, 'splash', ['#ffffff', '#38bdf8']);
      }
      return;
    }

    if (ang.phase === 'reeling') {
      const fish =
        ang.caughtFishId !== null
          ? world.fishes.find((f) => f.id === ang.caughtFishId) ?? null
          : null;
      const weight = fish ? SPECIES_BY_KIND[fish.kind].weight : 0.65;
      const reelSpeed = (340 / weight) * rod.reelSpeedMult * (ang.turboTimer > 0 ? 1.65 : 1);

      ang.lineLength -= reelSpeed * dt;
      if (ang.lineLength <= 42) {
        ang.lineLength = 42;
        ang.hookX = pos.rodTipX + Math.cos(ang.angle) * 42;
        ang.hookY = pos.rodTipY + Math.sin(ang.angle) * 42;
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
            ang.emotionTimer = 1.2;
            sound.playTap();
            addFloatingText(
              world,
              pos.rodTipX + (pid === 'totti' ? 28 : -28),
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
          const pts = Math.round(sp.points * (1 + bait.pointsBonus) * comboMult * feverMult);
          ang.score += pts;
          ang.pearlsEarned += sp.pearls;
          ang.emotion = 'happy';
          ang.emotionTimer = 1.3;
          callbacks?.onFishCaught?.(fish.kind, pid);

          if (sp.rarity === 'epic' || sp.rarity === 'rare') {
            sound.playRareCatch();
          } else {
            sound.playCatch(ang.combo);
          }

          const label =
            ang.combo >= 2 ? `${sp.emoji} +${pts} (×${ang.combo} كومبو!)` : `${sp.emoji} +${pts}`;
          addFloatingText(
            world,
            pos.rodTipX + (pid === 'totti' ? 32 : -32),
            WATER_Y + 36,
            label,
            pid === 'totti' ? '#7dd3fc' : '#fda4af',
            ang.combo >= 3 ? 1.2 : 1.05
          );
          spawnParticles(world, pos.x, pos.y - 25, 10, 'heart', ['#fb7185', '#fde047', '#38bdf8']);

          if (fish.kind === 'love_koi') {
            world.loveFeverTimer = 6.5;
            world.banner = {
              text: '💖 حمّى الحب! كل السمك ×1.5 نقاط لمدة 6 ثواني! ✨',
              kind: 'fever',
              timer: 3.5,
            };
          } else if (fish.kind === 'chest') {
            handleChestBonus(
              world,
              pid,
              { x: pos.rodTipX + (pid === 'totti' ? 40 : -40), y: WATER_Y + 70 },
              callbacks
            );
          }
        }
      } else {
        ang.hookX = pos.rodTipX + Math.cos(ang.angle) * ang.lineLength;
        ang.hookY = pos.rodTipY + Math.sin(ang.angle) * ang.lineLength;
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
  world.banner = snap.banner;
  world.anglers = snap.anglers;
  world.fishes = snap.fishes;
}
