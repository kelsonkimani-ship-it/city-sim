export const GRID_SIZE = 20;
export const TILE_SIZE = 2;
export const HALF_BOARD = (GRID_SIZE * TILE_SIZE) / 2;

export type TerrainType = 'grass' | 'water' | 'sand';

export type BuildingType =
  | 'road'
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'power'
  | 'water'
  | 'park'
  | 'civic';

export type ToolType = 'inspect' | BuildingType | 'bulldoze';

export type LightingMood = 'morning' | 'golden' | 'dusk';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type SimSpeed = 0 | 1 | 2 | 4;

export interface TileData {
  x: number;
  z: number;
  terrain: TerrainType;
  building: BuildingType | null;
  level: 1 | 2 | 3;
  variant: number; // deterministic 0..2 aesthetic seed
  rotation: number; // 0..3 quarter turns
  hasRoad: boolean;
  hasPower: boolean;
  hasWater: boolean;
  happiness: number; // 0..100 local score
  upgradeProgress: number; // 0..1
  builtAt: number; // timestamp for squash-and-stretch
  /** Cached tree decoration index on empty grass tiles (-1 if none) */
  naturalTree: number;
}

export interface BuildingDef {
  type: BuildingType;
  label: string;
  shortLabel: string;
  hotkey: string;
  cost: number;
  upkeep: number;
  baseIncome: number;
  powerDelta: number; // positive produces, negative consumes
  waterDelta: number; // positive produces, negative consumes
  basePop: number;
  baseJobs: number;
  happinessRadius: number;
  happinessEffect: number;
  needsRoad: boolean;
  needsUtilities: boolean;
  canUpgrade: boolean;
  description: string;
  accentHex: string;
  refundRatio: number;
}

export const BUILDING_CATALOG: Record<BuildingType, BuildingDef> = {
  road: {
    type: 'road',
    label: 'Road',
    shortLabel: 'Road',
    hotkey: '2',
    cost: 15,
    upkeep: 0,
    baseIncome: 0,
    powerDelta: 0,
    waterDelta: 0,
    basePop: 0,
    baseJobs: 0,
    happinessRadius: 0,
    happinessEffect: 0,
    needsRoad: false,
    needsUtilities: false,
    canUpgrade: false,
    description: 'Connects neighborhoods and carries traffic.',
    accentHex: '#4b5563',
    refundRatio: 0.5,
  },
  residential: {
    type: 'residential',
    label: 'Residential',
    shortLabel: 'Homes',
    hotkey: '3',
    cost: 80,
    upkeep: 2,
    baseIncome: 12,
    powerDelta: -4,
    waterDelta: -4,
    basePop: 14,
    baseJobs: 0,
    happinessRadius: 0,
    happinessEffect: 0,
    needsRoad: true,
    needsUtilities: true,
    canUpgrade: true,
    description: 'Houses citizens and generates tax revenue.',
    accentHex: '#2f8a5b',
    refundRatio: 0.5,
  },
  commercial: {
    type: 'commercial',
    label: 'Commercial',
    shortLabel: 'Shops',
    hotkey: '4',
    cost: 130,
    upkeep: 4,
    baseIncome: 26,
    powerDelta: -6,
    waterDelta: -4,
    basePop: 0,
    baseJobs: 10,
    happinessRadius: 2,
    happinessEffect: 4,
    needsRoad: true,
    needsUtilities: true,
    canUpgrade: true,
    description: 'Shops and offices that boost city income.',
    accentHex: '#2c6fb8',
    refundRatio: 0.5,
  },
  industrial: {
    type: 'industrial',
    label: 'Industrial',
    shortLabel: 'Industry',
    hotkey: '5',
    cost: 150,
    upkeep: 6,
    baseIncome: 34,
    powerDelta: -10,
    waterDelta: -6,
    basePop: 0,
    baseJobs: 16,
    happinessRadius: 3,
    happinessEffect: -14,
    needsRoad: true,
    needsUtilities: true,
    canUpgrade: true,
    description: 'High tax income and jobs. Keep away from homes.',
    accentHex: '#c88021',
    refundRatio: 0.5,
  },
  power: {
    type: 'power',
    label: 'Wind Turbine',
    shortLabel: 'Power',
    hotkey: '6',
    cost: 190,
    upkeep: 8,
    baseIncome: 0,
    powerDelta: 55,
    waterDelta: 0,
    basePop: 0,
    baseJobs: 2,
    happinessRadius: 2,
    happinessEffect: 2,
    needsRoad: false,
    needsUtilities: false,
    canUpgrade: false,
    description: 'Clean renewable power for 55 units of demand.',
    accentHex: '#d99b1a',
    refundRatio: 0.5,
  },
  water: {
    type: 'water',
    label: 'Water Tower',
    shortLabel: 'Water',
    hotkey: '7',
    cost: 160,
    upkeep: 6,
    baseIncome: 0,
    powerDelta: -2,
    waterDelta: 55,
    basePop: 0,
    baseJobs: 1,
    happinessRadius: 0,
    happinessEffect: 0,
    needsRoad: false,
    needsUtilities: false,
    canUpgrade: false,
    description: 'Supplies clean water for 55 units of demand.',
    accentHex: '#1f8ab0',
    refundRatio: 0.5,
  },
  park: {
    type: 'park',
    label: 'Park Plaza',
    shortLabel: 'Park',
    hotkey: '8',
    cost: 90,
    upkeep: 3,
    baseIncome: 0,
    powerDelta: 0,
    waterDelta: -2,
    basePop: 0,
    baseJobs: 0,
    happinessRadius: 3.5,
    happinessEffect: 18,
    needsRoad: false,
    needsUtilities: false,
    canUpgrade: false,
    description: 'Raises nearby happiness and unlocks upgrades.',
    accentHex: '#439a55',
    refundRatio: 0.5,
  },
  civic: {
    type: 'civic',
    label: 'Town Hall',
    shortLabel: 'Civic',
    hotkey: '9',
    cost: 420,
    upkeep: 18,
    baseIncome: 10,
    powerDelta: -8,
    waterDelta: -6,
    basePop: 0,
    baseJobs: 12,
    happinessRadius: 5.5,
    happinessEffect: 26,
    needsRoad: true,
    needsUtilities: false,
    canUpgrade: false,
    description: 'Major civic landmark. Huge happiness radius.',
    accentHex: '#b84b36',
    refundRatio: 0.5,
  },
};

export const BUILD_ORDER: BuildingType[] = [
  'road',
  'residential',
  'commercial',
  'industrial',
  'power',
  'water',
  'park',
  'civic',
];

export interface CityTier {
  name: string;
  minPop: number;
  reward: number;
}

export const CITY_TIERS: CityTier[] = [
  { name: 'Hamlet', minPop: 0, reward: 0 },
  { name: 'Village', minPop: 60, reward: 250 },
  { name: 'Town', minPop: 150, reward: 500 },
  { name: 'City', minPop: 300, reward: 900 },
  { name: 'Metropolis', minPop: 500, reward: 1500 },
];

export const VICTORY_POPULATION = 500;
export const BANKRUPTCY_LIMIT = -500;

export interface CityStats {
  funds: number;
  population: number;
  jobs: number;
  powerProduced: number;
  powerUsed: number;
  waterProduced: number;
  waterUsed: number;
  happiness: number;
  incomePerTick: number;
  upkeepPerTick: number;
  netPerTick: number;
  day: number;
  tierIndex: number;
  tierName: string;
  nextTierPop: number | null;
  buildingsCount: number;
  roadsCount: number;
  parksCount: number;
  issueCount: number;
}

export interface CitySaveState {
  version: 1;
  funds: number;
  day: number;
  tierIndex: number;
  victoryShown: boolean;
  tiles: Array<{
    x: number;
    z: number;
    terrain: TerrainType;
    building: BuildingType | null;
    level: 1 | 2 | 3;
    variant: number;
    rotation: number;
    naturalTree: number;
    upgradeProgress: number;
  }>;
}

export interface TileSnapshot {
  x: number;
  z: number;
  terrain: TerrainType;
  building: BuildingType | null;
  level: 1 | 2 | 3;
  hasRoad: boolean;
  hasPower: boolean;
  hasWater: boolean;
  happiness: number;
  income: number;
  upkeep: number;
  population: number;
  jobs: number;
  upgradeProgress: number;
  canManualUpgrade: boolean;
  manualUpgradeCost: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  stats: CityStats;
  activeTool: ToolType;
  speed: SimSpeed;
  mood: LightingMood;
  muted: boolean;
  selectedTile: TileSnapshot | null;
  hoverInfo: {
    x: number;
    z: number;
    valid: boolean;
    cost: number;
    label: string;
  } | null;
  toast: { id: number; message: string; tone: 'neutral' | 'positive' | 'warning' } | null;
  hasSave: boolean;
}
