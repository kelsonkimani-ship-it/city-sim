import {
  BUILDING_CATALOG,
  type BuildingType,
  CITY_TIERS,
  type CitySaveState,
  type CityStats,
  GRID_SIZE,
  TILE_SIZE,
  HALF_BOARD,
  type TerrainType,
  type TileData,
  type TileSnapshot,
} from './types';

export const SAVE_STORAGE_KEY = 'city-sim-save-v1';

/** Deterministic pseudo-random helper for stable decorative variation */
export function hash2D(x: number, z: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Center of tile (x, z) in world coordinates */
export function tileToWorld(x: number, z: number): { wx: number; wz: number } {
  return {
    wx: x * TILE_SIZE - HALF_BOARD + TILE_SIZE * 0.5,
    wz: z * TILE_SIZE - HALF_BOARD + TILE_SIZE * 0.5,
  };
}

/** World coordinates back to grid index, or null if outside board */
export function worldToTile(wx: number, wz: number): { x: number; z: number } | null {
  const x = Math.floor((wx + HALF_BOARD) / TILE_SIZE);
  const z = Math.floor((wz + HALF_BOARD) / TILE_SIZE);
  if (x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE) return null;
  return { x, z };
}

/** Winding scenic river centerline X coordinate as a function of grid Z */
export function riverCenterGridX(z: number): number {
  return 16.6 + Math.sin(z * 0.31 + 0.6) * 1.45;
}

/** Terrain classification for a grid tile */
export function getInitialTerrain(x: number, z: number): TerrainType {
  const rx = riverCenterGridX(z);
  const dist = Math.abs(x + 0.5 - rx);
  if (dist < 1.35) return 'water';
  if (dist < 2.25 && x < rx) return 'sand';
  // South-east tiny cove
  if (z >= 17 && x >= 13 && Math.hypot(x - 16.5, z - 19.5) < 4.1) return 'water';
  return 'grass';
}

export function createEmptyGrid(): TileData[][] {
  const grid: TileData[][] = [];
  for (let z = 0; z < GRID_SIZE; z++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const terrain = getInitialTerrain(x, z);
      const r = hash2D(x, z, 42);
      const naturalTree = terrain === 'grass' && r > 0.72 ? Math.floor(r * 100) % 3 : -1;
      row.push({
        x,
        z,
        terrain,
        building: null,
        level: 1,
        variant: Math.floor(hash2D(x, z, 99) * 3),
        rotation: 0,
        hasRoad: false,
        hasPower: false,
        hasWater: false,
        happiness: 55,
        upgradeProgress: 0,
        builtAt: 0,
        naturalTree,
      });
    }
    grid.push(row);
  }
  return grid;
}

/** Creates a charming living starter hamlet so frame 1 is alive and immediately legible */
export function createStarterCity(): { grid: TileData[][]; funds: number; day: number; tierIndex: number } {
  const grid = createEmptyGrid();
  const place = (x: number, z: number, type: BuildingType, level: 1 | 2 | 3 = 1, rot = 0) => {
    const tile = grid[z]?.[x];
    if (!tile || tile.terrain === 'water') return;
    tile.building = type;
    tile.level = level;
    tile.rotation = rot;
    tile.naturalTree = -1;
    tile.builtAt = 0;
  };

  // Main cross boulevard in the heart of the sunlit valley
  for (let x = 5; x <= 12; x++) {
    place(x, 9, 'road');
  }
  for (let z = 6; z <= 13; z++) {
    place(8, z, 'road');
  }
  for (let x = 5; x <= 8; x++) {
    place(x, 12, 'road');
  }
  place(5, 10, 'road');
  place(5, 11, 'road');

  // Charming starter homes
  place(6, 8, 'residential', 1, 2);
  place(7, 8, 'residential', 2, 2);
  place(9, 8, 'residential', 1, 2);
  place(6, 10, 'residential', 1, 0);
  place(7, 10, 'residential', 1, 0);
  place(7, 11, 'residential', 1, 1);

  // Corner shops & park square
  place(9, 10, 'commercial', 1, 0);
  place(10, 10, 'commercial', 1, 0);
  place(6, 11, 'park', 1, 0);

  // Starter workshop + clean utilities
  place(11, 8, 'industrial', 1, 2);
  place(11, 10, 'industrial', 1, 0);
  place(8, 5, 'power', 1, 0);
  place(10, 6, 'water', 1, 0);

  return {
    grid,
    funds: 1650,
    day: 1,
    tierIndex: 0,
  };
}

/** 4-bit neighbor mask for auto-tiling roads (N=1, E=2, S=4, W=8) */
export function getRoadMask(grid: TileData[][], x: number, z: number): number {
  let mask = 0;
  if (z > 0 && grid[z - 1][x].building === 'road') mask |= 1;
  if (x < GRID_SIZE - 1 && grid[z][x + 1].building === 'road') mask |= 2;
  if (z < GRID_SIZE - 1 && grid[z + 1][x].building === 'road') mask |= 4;
  if (x > 0 && grid[z][x - 1].building === 'road') mask |= 8;
  return mask;
}

/** Calculate level multiplier for residential/commercial/industrial output */
export function getLevelMultiplier(level: 1 | 2 | 3): number {
  return level === 1 ? 1 : level === 2 ? 1.85 : 2.9;
}

export function getManualUpgradeCost(type: BuildingType, level: 1 | 2 | 3): number {
  if (!BUILDING_CATALOG[type].canUpgrade || level >= 3) return 0;
  return Math.round(BUILDING_CATALOG[type].cost * (level === 1 ? 0.9 : 1.55));
}

export function getTileMetrics(tile: TileData): {
  income: number;
  upkeep: number;
  population: number;
  jobs: number;
} {
  if (!tile.building) {
    return { income: 0, upkeep: 0, population: 0, jobs: 0 };
  }
  const def = BUILDING_CATALOG[tile.building];
  const mult = def.canUpgrade ? getLevelMultiplier(tile.level) : 1;
  const active =
    (!def.needsRoad || tile.hasRoad) && (!def.needsUtilities || (tile.hasPower && tile.hasWater));
  const happinessFactor = 0.55 + (tile.happiness / 100) * 0.7;

  return {
    income: active ? Math.round(def.baseIncome * mult * happinessFactor) : 0,
    upkeep: Math.round(def.upkeep * (tile.level > 1 ? 1 + (tile.level - 1) * 0.4 : 1)),
    population: def.basePop > 0 ? Math.round(def.basePop * mult * (active ? 1 : 0.45)) : 0,
    jobs: def.baseJobs > 0 ? Math.round(def.baseJobs * mult * (active ? 1 : 0.4)) : 0,
  };
}

/** Recomputes road adjacency, utility supply, local happiness, and aggregate stats */
export function recalculateCity(
  grid: TileData[][],
  funds: number,
  day: number,
  currentTierIndex: number,
): { stats: CityStats; newTierIndex: number } {
  let powerProduced = 0;
  let powerUsed = 0;
  let waterProduced = 0;
  let waterUsed = 0;
  let buildingsCount = 0;
  let roadsCount = 0;
  let parksCount = 0;

  const influencers: Array<{ x: number; z: number; radius: number; effect: number }> = [];

  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const tile = grid[z][x];
      tile.hasRoad = false;
      tile.hasPower = true;
      tile.hasWater = true;

      if (!tile.building) continue;
      const def = BUILDING_CATALOG[tile.building];
      if (tile.building === 'road') {
        roadsCount++;
        continue;
      }
      buildingsCount++;
      if (tile.building === 'park') parksCount++;

      // Check 4-neighbor road access
      tile.hasRoad =
        (z > 0 && grid[z - 1][x].building === 'road') ||
        (z < GRID_SIZE - 1 && grid[z + 1][x].building === 'road') ||
        (x > 0 && grid[z][x - 1].building === 'road') ||
        (x < GRID_SIZE - 1 && grid[z][x + 1].building === 'road');

      const mult = def.canUpgrade ? 1 + (tile.level - 1) * 0.45 : 1;
      if (def.powerDelta > 0) powerProduced += def.powerDelta;
      else powerUsed += Math.round(Math.abs(def.powerDelta) * mult);

      if (def.waterDelta > 0) waterProduced += def.waterDelta;
      else waterUsed += Math.round(Math.abs(def.waterDelta) * mult);

      if (def.happinessRadius > 0 && def.happinessEffect !== 0) {
        influencers.push({ x, z, radius: def.happinessRadius, effect: def.happinessEffect });
      }
    }
  }

  const enoughPower = powerProduced >= powerUsed;
  const enoughWater = waterProduced >= waterUsed;

  let population = 0;
  let jobs = 0;
  let incomePerTick = 0;
  let upkeepPerTick = 0;
  let happinessSum = 0;
  let happinessWeight = 0;
  let issueCount = 0;

  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const tile = grid[z][x];
      if (!tile.building || tile.building === 'road') {
        tile.happiness = 55;
        continue;
      }
      const def = BUILDING_CATALOG[tile.building];

      // When overall capacity is exceeded, mark consuming buildings as short
      if (def.powerDelta < 0 && !enoughPower) tile.hasPower = false;
      if (def.waterDelta < 0 && !enoughWater) tile.hasWater = false;

      // Local happiness from base + nearby parks, civic, shops, and industrial penalty + waterfront bonus
      let h = 50;
      if (tile.terrain === 'sand') h += 6;
      for (const inf of influencers) {
        const d = Math.hypot(tile.x - inf.x, tile.z - inf.z);
        if (d <= inf.radius && d > 0.01) {
          const falloff = 1 - d / (inf.radius + 0.6);
          h += inf.effect * falloff;
        }
      }
      // Subtle scenic river bonus
      const riverDist = Math.abs(tile.x + 0.5 - riverCenterGridX(tile.z));
      if (riverDist < 3.6 && tile.building !== 'industrial') {
        h += (3.6 - riverDist) * 3.5;
      }
      if (def.needsRoad && !tile.hasRoad) h -= 28;
      if (def.needsUtilities && !tile.hasPower) h -= 26;
      if (def.needsUtilities && !tile.hasWater) h -= 24;

      tile.happiness = Math.max(8, Math.min(100, Math.round(h)));

      if ((def.needsRoad && !tile.hasRoad) || (def.needsUtilities && (!tile.hasPower || !tile.hasWater))) {
        issueCount++;
      }

      const metrics = getTileMetrics(tile);
      population += metrics.population;
      jobs += metrics.jobs;
      incomePerTick += metrics.income;
      upkeepPerTick += metrics.upkeep;

      if (tile.building === 'residential' || tile.building === 'commercial') {
        const w = tile.level;
        happinessSum += tile.happiness * w;
        happinessWeight += w;
      }
    }
  }

  const happiness = happinessWeight > 0 ? Math.round(happinessSum / happinessWeight) : 65;

  // Mild job-balance bonus/penalty for economy realism
  let jobFactor = 1;
  if (population > 0 && jobs > 0) {
    const ratio = jobs / population;
    if (ratio < 0.45) jobFactor = 0.88;
    else if (ratio > 0.7 && ratio < 1.8) jobFactor = 1.06;
  }
  const adjustedIncome = Math.round(incomePerTick * jobFactor);
  const netPerTick = adjustedIncome - upkeepPerTick;

  let newTierIndex = currentTierIndex;
  for (let i = CITY_TIERS.length - 1; i >= 0; i--) {
    if (population >= CITY_TIERS[i].minPop) {
      newTierIndex = Math.max(newTierIndex, i);
      break;
    }
  }

  const tier = CITY_TIERS[newTierIndex] ?? CITY_TIERS[0];
  const nextTier = CITY_TIERS[newTierIndex + 1];

  return {
    stats: {
      funds: Math.round(funds),
      population,
      jobs,
      powerProduced,
      powerUsed,
      waterProduced,
      waterUsed,
      happiness,
      incomePerTick: adjustedIncome,
      upkeepPerTick,
      netPerTick,
      day,
      tierIndex: newTierIndex,
      tierName: tier.name,
      nextTierPop: nextTier ? nextTier.minPop : null,
      buildingsCount,
      roadsCount,
      parksCount,
      issueCount,
    },
    newTierIndex,
  };
}

export function buildTileSnapshot(tile: TileData): TileSnapshot {
  const m = getTileMetrics(tile);
  const manualUpgradeCost = tile.building ? getManualUpgradeCost(tile.building, tile.level) : 0;
  return {
    x: tile.x,
    z: tile.z,
    terrain: tile.terrain,
    building: tile.building,
    level: tile.level,
    hasRoad: tile.hasRoad,
    hasPower: tile.hasPower,
    hasWater: tile.hasWater,
    happiness: tile.happiness,
    income: m.income,
    upkeep: m.upkeep,
    population: m.population,
    jobs: m.jobs,
    upgradeProgress: tile.upgradeProgress,
    canManualUpgrade: Boolean(
      tile.building && BUILDING_CATALOG[tile.building].canUpgrade && tile.level < 3,
    ),
    manualUpgradeCost,
  };
}

export function saveCityToStorage(
  grid: TileData[][],
  funds: number,
  day: number,
  tierIndex: number,
  victoryShown: boolean,
): void {
  try {
    const tiles: CitySaveState['tiles'] = [];
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = grid[z][x];
        tiles.push({
          x: t.x,
          z: t.z,
          terrain: t.terrain,
          building: t.building,
          level: t.level,
          variant: t.variant,
          rotation: t.rotation,
          naturalTree: t.naturalTree,
          upgradeProgress: t.upgradeProgress,
        });
      }
    }
    const payload: CitySaveState = {
      version: 1,
      funds,
      day,
      tierIndex,
      victoryShown,
      tiles,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function hasSavedCity(): boolean {
  try {
    return Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadCityFromStorage(): {
  grid: TileData[][];
  funds: number;
  day: number;
  tierIndex: number;
  victoryShown: boolean;
} | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CitySaveState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tiles)) return null;
    const grid = createEmptyGrid();
    for (const st of parsed.tiles) {
      if (st.z >= 0 && st.z < GRID_SIZE && st.x >= 0 && st.x < GRID_SIZE) {
        const t = grid[st.z][st.x];
        t.terrain = st.terrain;
        t.building = st.building;
        t.level = st.level;
        t.variant = st.variant;
        t.rotation = st.rotation;
        t.naturalTree = st.naturalTree;
        t.upgradeProgress = st.upgradeProgress ?? 0;
        t.builtAt = 0;
      }
    }
    return {
      grid,
      funds: Number.isFinite(parsed.funds) ? parsed.funds : 1650,
      day: Number.isFinite(parsed.day) ? parsed.day : 1,
      tierIndex: Number.isFinite(parsed.tierIndex) ? parsed.tierIndex : 0,
      victoryShown: Boolean(parsed.victoryShown),
    };
  } catch {
    return null;
  }
}

export function clearSavedCity(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
