import { DEFAULT_QUESTS, DEFAULT_REWARDS } from './catalog';
import type {
  BaitId,
  FishKind,
  HatId,
  PlayerId,
  PlayerProfile,
  PowerUpType,
  RodId,
  SavedGameState,
  ThemeId,
} from './types';

const STORAGE_KEY = 'totti_emy_fishing_v1';

function createDefaultPlayer(id: PlayerId, name: string): PlayerProfile {
  return {
    id,
    name,
    pearls: 140,
    wins: 0,
    sharksCaught: 0,
    bestScore: 0,
    equippedRod: 'wood',
    equippedBait: 'worm',
    equippedHat: id === 'totti' ? 'cap' : 'flower',
    ownedRods: ['wood'],
    ownedBaits: ['worm'],
    ownedHats: id === 'totti' ? ['none', 'cap'] : ['none', 'flower'],
    powerUps: {
      turbo: 2,
      magnet: 2,
      freeze: 2,
    },
  };
}

export function createInitialState(): SavedGameState {
  return {
    players: {
      totti: createDefaultPlayer('totti', 'توتي'),
      emy: createDefaultPlayer('emy', 'إيمي'),
    },
    activeTheme: 'sunset',
    ownedThemes: ['sunset'],
    fishDex: {},
    rewards: [...DEFAULT_REWARDS],
    quests: DEFAULT_QUESTS.map((q) => ({ ...q })),
    soundEnabled: true,
    totalMatches: 0,
  };
}

export function loadGameState(): SavedGameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<SavedGameState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      players: {
        totti: {
          ...base.players.totti,
          ...(parsed.players?.totti ?? {}),
          powerUps: {
            ...base.players.totti.powerUps,
            ...(parsed.players?.totti?.powerUps ?? {}),
          },
        },
        emy: {
          ...base.players.emy,
          ...(parsed.players?.emy ?? {}),
          powerUps: {
            ...base.players.emy.powerUps,
            ...(parsed.players?.emy?.powerUps ?? {}),
          },
        },
      },
      quests: parsed.quests?.length ? parsed.quests : base.quests,
      rewards: parsed.rewards?.length ? parsed.rewards : base.rewards,
    };
  } catch {
    return createInitialState();
  }
}

export function saveGameState(state: SavedGameState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function updateQuestProgress(
  state: SavedGameState,
  delta: { fish?: number; sharks?: number; matches?: number; chests?: number }
): SavedGameState {
  const quests = state.quests.map((q) => {
    let inc = 0;
    if (q.id === 'catch_15' && delta.fish) inc = delta.fish;
    if (q.id === 'catch_shark' && delta.sharks) inc = delta.sharks;
    if (q.id === 'play_3_matches' && delta.matches) inc = delta.matches;
    if (q.id === 'open_3_chests' && delta.chests) inc = delta.chests;
    if (!inc) return q;
    return { ...q, current: Math.min(q.target, q.current + inc) };
  });
  return { ...state, quests };
}

export function buyOrEquipRod(state: SavedGameState, playerId: PlayerId, rodId: RodId, price: number): SavedGameState {
  const p = state.players[playerId];
  if (p.ownedRods.includes(rodId)) {
    return {
      ...state,
      players: { ...state.players, [playerId]: { ...p, equippedRod: rodId } },
    };
  }
  if (p.pearls < price) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...p,
        pearls: p.pearls - price,
        ownedRods: [...p.ownedRods, rodId],
        equippedRod: rodId,
      },
    },
  };
}

export function buyOrEquipBait(state: SavedGameState, playerId: PlayerId, baitId: BaitId, price: number): SavedGameState {
  const p = state.players[playerId];
  if (p.ownedBaits.includes(baitId)) {
    return {
      ...state,
      players: { ...state.players, [playerId]: { ...p, equippedBait: baitId } },
    };
  }
  if (p.pearls < price) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...p,
        pearls: p.pearls - price,
        ownedBaits: [...p.ownedBaits, baitId],
        equippedBait: baitId,
      },
    },
  };
}

export function buyOrEquipHat(state: SavedGameState, playerId: PlayerId, hatId: HatId, price: number): SavedGameState {
  const p = state.players[playerId];
  if (p.ownedHats.includes(hatId)) {
    return {
      ...state,
      players: { ...state.players, [playerId]: { ...p, equippedHat: hatId } },
    };
  }
  if (p.pearls < price) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...p,
        pearls: p.pearls - price,
        ownedHats: [...p.ownedHats, hatId],
        equippedHat: hatId,
      },
    },
  };
}

export function buyPowerUp(
  state: SavedGameState,
  playerId: PlayerId,
  powerUp: PowerUpType,
  price: number
): SavedGameState {
  const p = state.players[playerId];
  if (p.pearls < price) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...p,
        pearls: p.pearls - price,
        powerUps: {
          ...p.powerUps,
          [powerUp]: (p.powerUps[powerUp] ?? 0) + 1,
        },
      },
    },
  };
}

export function buyOrSelectTheme(
  state: SavedGameState,
  payerId: PlayerId,
  themeId: ThemeId,
  price: number
): SavedGameState {
  if (state.ownedThemes.includes(themeId)) {
    return { ...state, activeTheme: themeId };
  }
  const p = state.players[payerId];
  if (p.pearls < price) return state;
  return {
    ...state,
    activeTheme: themeId,
    ownedThemes: [...state.ownedThemes, themeId],
    players: {
      ...state.players,
      [payerId]: { ...p, pearls: p.pearls - price },
    },
  };
}

export function recordFishCatch(state: SavedGameState, kind: FishKind, catcher: PlayerId): SavedGameState {
  const existing = state.fishDex[kind];
  return {
    ...state,
    fishDex: {
      ...state.fishDex,
      [kind]: {
        count: (existing?.count ?? 0) + 1,
        caughtByLast: catcher,
      },
    },
  };
}
