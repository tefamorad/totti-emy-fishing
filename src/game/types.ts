export type PlayerId = 'totti' | 'emy';

export type PlayMode = 'local' | 'bot' | 'online';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export type ThemeId = 'sunset' | 'tropical' | 'moonlight' | 'coral';

export type PowerUpType = 'turbo' | 'magnet' | 'freeze';

export type HatId = 'none' | 'cap' | 'crown' | 'flower' | 'pirate' | 'shades';

export type RodId = 'wood' | 'bamboo' | 'coral' | 'captain';

export type BaitId = 'worm' | 'shrimp' | 'hearts' | 'shark';

export type FishKind =
  | 'clownfish'
  | 'sardine'
  | 'mullet'
  | 'love_koi'
  | 'starfish'
  | 'turtle'
  | 'octopus'
  | 'tuna'
  | 'chest'
  | 'jellyfish'
  | 'boot'
  | 'shark';

export interface FishSpecies {
  kind: FishKind;
  name: string;
  emoji: string;
  points: number;
  pearls: number;
  weight: number; // higher = slower reel
  radius: number;
  speedMin: number;
  speedMax: number;
  depthMin: number; // 0..1 of water height
  depthMax: number;
  primaryColor: string;
  secondaryColor: string;
  rarity: 'common' | 'rare' | 'epic' | 'hazard' | 'legendary';
  desc: string;
}

export interface RodItem {
  id: RodId;
  name: string;
  emoji: string;
  price: number;
  desc: string;
  castSpeedMult: number;
  reelSpeedMult: number;
  hookRadiusBonus: number;
  sharkPowerBonus: number;
  rodColor: string;
}

export interface BaitItem {
  id: BaitId;
  name: string;
  emoji: string;
  price: number;
  desc: string;
  rareBonus: number;
  pointsBonus: number;
  sharkChanceBonus: number;
}

export interface HatItem {
  id: HatId;
  name: string;
  emoji: string;
  price: number;
  desc: string;
}

export interface ThemeItem {
  id: ThemeId;
  name: string;
  emoji: string;
  price: number;
  desc: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  sunColor: string;
  lanternGlow: string;
}

export interface PowerUpItem {
  id: PowerUpType;
  name: string;
  emoji: string;
  price: number;
  desc: string;
}

export interface PlayerProfile {
  id: PlayerId;
  name: string;
  pearls: number;
  wins: number;
  sharksCaught: number;
  bestScore: number;
  equippedRod: RodId;
  equippedBait: BaitId;
  equippedHat: HatId;
  ownedRods: RodId[];
  ownedBaits: BaitId[];
  ownedHats: HatId[];
  powerUps: Record<PowerUpType, number>;
}

export interface QuestProgress {
  id: string;
  title: string;
  emoji: string;
  target: number;
  current: number;
  rewardPearls: number;
  claimed: boolean;
}

export interface SavedGameState {
  players: Record<PlayerId, PlayerProfile>;
  activeTheme: ThemeId;
  ownedThemes: ThemeId[];
  fishDex: Partial<Record<FishKind, { count: number; caughtByLast: PlayerId }>>;
  rewards: string[];
  quests: QuestProgress[];
  soundEnabled: boolean;
  totalMatches: number;
}

export interface RoundSummary {
  winner: PlayerId | 'draw';
  reason: 'shark' | 'score';
  scores: Record<PlayerId, number>;
  catches: Record<PlayerId, number>;
  pearlsEarned: Record<PlayerId, number>;
  sharkCatcher?: PlayerId;
  roundNumber: number;
  totalRounds: number;
}
