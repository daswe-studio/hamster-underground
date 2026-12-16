import { DAY_DURATION_SEC, GRID_H, GRID_W, TILE_SIZE } from './config';
import {
  ACHIEVEMENTS,
  AGRI_ROOM_CONFIG,
  BIOME_CONFIG,
  BIOME_ORDER,
  CROP_CONFIG,
  CROP_ORDER,
  CRITTER_CONFIG,
  CRYSTAL_CONFIG,
  ECO_EVENTS,
  isPlotRoom,
  PROGRESSION_STAGES,
  SUNFLOWER_VARIETIES,
} from './ecologyConfig';
import type {
  ActiveEcoEvent,
  BiomeResourceType,
  BiomeType,
  CompendiumRecord,
  CritterEntity,
  CritterType,
  CropType,
  CrystalType,
  SeasonType,
  SunflowerVariety,
  TileCell,
  WorldEvent,
} from './types';
import type { ColonyWorld } from './world';

const DIRS4 = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export function createInitialSeedStock(): Record<CropType, number> {
  return {
    sunflower: 4,
    carrot: 6,
    strawberry: 3,
    blueberry: 2,
    wheat: 4,
    mushroom: 4,
    glow_mushroom: 2,
    pumpkin: 2,
    clover: 4,
    rare_flower: 1,
  };
}

export function createEmptyCrystals(): Record<CrystalType, number> {
  return {
    blue: 0,
    purple: 0,
    pink: 0,
    gold: 0,
  };
}

/**
 * Generates organic irregular underground biomes in dirt/rock tiles.
 * Safe to call on both fresh maps and legacy v1 saves (never overwrites floor/rooms/starter).
 */
export function generateUndergroundBiomes(world: ColonyWorld, rng: () => number): void {
  const cx = world.centerGx;
  const cy = world.centerGy;

  // Plan 7 biome centers at curated distances & angles so every biome is reachable and balanced
  const biomePlans: Array<{
    biome: Exclude<BiomeType, 'none'>;
    minDist: number;
    maxDist: number;
    targetSize: number;
    angleHint: number;
  }> = [
    // Nearby early-discovery biomes
    { biome: 'underground_spring', minDist: 5.0, maxDist: 7.2, targetSize: 10, angleHint: 0.4 },
    { biome: 'mushroom_grove', minDist: 5.2, maxDist: 7.5, targetSize: 12, angleHint: 2.5 },
    // Guaranteed reachable signature biome
    { biome: 'sunlight_fissure', minDist: 6.5, maxDist: 9.5, targetSize: 11, angleHint: -1.1 },
    // Mid-distance biomes
    { biome: 'ancient_roots', minDist: 6.2, maxDist: 9.8, targetSize: 11, angleHint: 1.5 },
    { biome: 'underground_garden', minDist: 6.5, maxDist: 10.2, targetSize: 11, angleHint: -2.4 },
    // Outer high-value biomes
    { biome: 'crystal_cavern', minDist: 8.5, maxDist: 13.0, targetSize: 10, angleHint: -0.2 },
    { biome: 'ancient_ruins', minDist: 8.0, maxDist: 12.5, targetSize: 9, angleHint: 3.1 },
  ];

  // Also tag existing ruin chambers as ancient_ruins biome so they tie into the compendium & biome system
  for (let y = 1; y < GRID_H - 1; y++) {
    for (let x = 1; x < GRID_W - 1; x++) {
      const c = world.grid[y][x];
      if (c.ruinId >= 0 && c.biome === 'none') {
        c.biome = 'ancient_ruins';
        c.biomeId = 100 + c.ruinId;
      }
    }
  }

  let nextBiomeId = 1;
  const angleOffset = rng() * Math.PI * 2;

  for (const plan of biomePlans) {
    // Skip if this biome already exists (e.g., partial migration)
    let alreadyExists = false;
    for (let y = 1; y < GRID_H - 1 && !alreadyExists; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        if (world.grid[y][x].biome === plan.biome) {
          alreadyExists = true;
          break;
        }
      }
    }
    if (alreadyExists && plan.biome !== 'ancient_ruins') continue;

    // Pick a valid seed tile in dirt/rock
    let seedX = -1;
    let seedY = -1;
    for (let attempt = 0; attempt < 60; attempt++) {
      const a = angleOffset + plan.angleHint + (rng() - 0.5) * (attempt < 25 ? 0.9 : Math.PI * 2);
      const d = plan.minDist + rng() * (plan.maxDist - plan.minDist);
      const gx = Math.round(cx + Math.cos(a) * d);
      const gy = Math.round(cy + Math.sin(a) * d * 0.78);
      if (gx <= 2 || gy <= 2 || gx >= GRID_W - 3 || gy >= GRID_H - 3) continue;
      if (Math.hypot(gx - cx, gy - cy) < 4.4) continue;
      const cell = world.grid[gy][gx];
      if ((cell.type === 'dirt' || cell.type === 'rock') && cell.biome === 'none' && cell.ruinId < 0) {
        seedX = gx;
        seedY = gy;
        break;
      }
    }

    if (seedX === -1) continue;

    // Organic irregular blob growth via randomized frontier expansion
    const biomeId = nextBiomeId++;
    const blob: TileCell[] = [];
    const frontier: TileCell[] = [world.grid[seedY][seedX]];
    const visited = new Set<string>([`${seedX},${seedY}`]);

    while (frontier.length > 0 && blob.length < plan.targetSize) {
      const idx = Math.floor(rng() * frontier.length);
      const cur = frontier.splice(idx, 1)[0];
      if (cur.gx <= 1 || cur.gy <= 1 || cur.gx >= GRID_W - 2 || cur.gy >= GRID_H - 2) continue;
      if (Math.hypot(cur.gx - cx, cur.gy - cy) < 3.8) continue;
      if ((cur.type !== 'dirt' && cur.type !== 'rock') || cur.biome !== 'none' || cur.ruinId >= 0) continue;

      cur.biome = plan.biome;
      cur.biomeId = biomeId;
      // Soften rock inside gentle biomes so digging feels rewarding
      if (
        plan.biome !== 'crystal_cavern' &&
        plan.biome !== 'ancient_ruins' &&
        cur.type === 'rock'
      ) {
        cur.type = 'dirt';
        cur.hp = 1.6;
        cur.maxHp = 1.6;
      }
      blob.push(cur);

      for (const dir of DIRS4) {
        const nx = cur.gx + dir.dx;
        const ny = cur.gy + dir.dy;
        const key = `${nx},${ny}`;
        if (!visited.has(key) && world.inBounds(nx, ny)) {
          visited.add(key);
          frontier.push(world.grid[ny][nx]);
        }
      }
    }

    // Populate natural biome resources inside the blob
    populateBiomeResources(blob, plan.biome, rng);
  }
}

function populateBiomeResources(
  blob: TileCell[],
  biome: Exclude<BiomeType, 'none'>,
  rng: () => number
): void {
  if (blob.length === 0) return;

  if (biome === 'underground_spring') {
    // Center 2-3 tiles are spring water pools, rest are mossy banks
    const waterCount = Math.min(3, Math.max(2, Math.floor(blob.length * 0.3)));
    for (let i = 0; i < blob.length; i++) {
      if (i < waterCount) {
        blob[i].biomeResource = 'water';
      } else if (rng() < 0.35) {
        blob[i].biomeResource = 'wildflower';
      }
    }
  } else if (biome === 'mushroom_grove') {
    for (let i = 0; i < blob.length; i++) {
      const r = rng();
      if (i === 0 || r < 0.28) blob[i].biomeResource = 'glow_mushroom';
      else if (r < 0.56) blob[i].biomeResource = 'mushroom';
      else if (r < 0.68) blob[i].biomeResource = 'rare_mushroom';
    }
  } else if (biome === 'ancient_roots') {
    for (let i = 0; i < blob.length; i++) {
      if (i < 2 || rng() < 0.45) {
        blob[i].biomeResource = 'roots';
      }
    }
  } else if (biome === 'underground_garden') {
    for (let i = 0; i < blob.length; i++) {
      if (i < 2 || rng() < 0.52) {
        blob[i].biomeResource = 'wildflower';
      }
    }
  } else if (biome === 'crystal_cavern') {
    for (let i = 0; i < blob.length; i++) {
      if (i === 0 || rng() < 0.52) {
        const cr = rng();
        if (cr < 0.44) blob[i].biomeResource = 'crystal_blue';
        else if (cr < 0.74) blob[i].biomeResource = 'crystal_purple';
        else if (cr < 0.92) blob[i].biomeResource = 'crystal_pink';
        else blob[i].biomeResource = 'crystal_gold';
      }
    }
  } else if (biome === 'ancient_ruins') {
    for (let i = 0; i < blob.length; i++) {
      if (i === 0 || rng() < 0.32) {
        blob[i].biomeResource = rng() < 0.55 ? 'ruin_pillar' : 'ruin_pot';
      }
    }
  } else if (biome === 'sunlight_fissure') {
    // 1-2 wild sunflowers + wildflowers on fertile sunlit ground
    blob[0].biomeResource = 'wild_sunflower';
    for (let i = 1; i < blob.length; i++) {
      if (i === 1 && rng() < 0.65) blob[i].biomeResource = 'wild_sunflower';
      else if (rng() < 0.35) blob[i].biomeResource = 'wildflower';
    }
  }
}

export function getDaylightFactor(world: ColonyWorld): number {
  const phase = (world.dayTimer / DAY_DURATION_SEC) * Math.PI * 2;
  // Gentle daylight curve: 0.65 at night/dusk to 1.0 at midday so players never get stuck in pitch dark
  const dayCurve = 0.82 + 0.18 * Math.sin(phase - Math.PI * 0.35);
  const seasonSun: Record<SeasonType, number> = {
    spring: 1.0,
    summer: 1.22,
    autumn: 0.94,
    winter: 0.54,
  };
  return Math.min(1.15, dayCurve * seasonSun[world.season]);
}

export function computeTileEnvironment(
  world: ColonyWorld,
  gx: number,
  gy: number
): { light: number; fertility: number; nearSpring: boolean; critterGrowthBonus: number } {
  const cell = world.getCell(gx, gy);
  if (!cell) return { light: 0.2, fertility: 0.4, nearSpring: false, critterGrowthBonus: 1 };

  const daylight = getDaylightFactor(world);
  let light = 0.2;
  let fertility = 0.45;
  let nearSpring = false;

  if (cell.biome === 'sunlight_fissure') {
    light = Math.max(light, Math.min(1, 0.95 * daylight));
    fertility = Math.max(fertility, 0.78);
  } else if (cell.biome === 'underground_garden') {
    light = Math.max(light, 0.42);
    fertility = Math.max(fertility, 0.72);
  } else if (cell.biome === 'mushroom_grove') {
    light = Math.max(light, 0.32);
    fertility = Math.max(fertility, 0.62);
  }

  if (cell.room === 'plot_fertile') {
    fertility = Math.max(fertility, 0.82 + (cell.roomLevel - 1) * 0.09);
  } else if (cell.room === 'plot_sunflower') {
    fertility = Math.max(fertility, 0.65 + (cell.roomLevel - 1) * 0.1);
  }

  // Scan local radius 5 for lights, springs, compost bins, clovers
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist > 5.1) continue;
      const n = world.getCell(gx + dx, gy + dy);
      if (!n) continue;

      if (n.biome === 'sunlight_fissure' && n.revealed && dist <= 3.2) {
        light = Math.max(light, Math.min(1, (0.85 - dist * 0.14) * daylight));
      }
      if (n.room === 'grow_lamp') {
        const rad = 2.5 + (n.roomLevel - 1) * 1.0;
        if (dist <= rad) {
          light = Math.max(light, Math.min(1, 0.88 + n.roomLevel * 0.06));
        }
      }
      if (n.room === 'lantern' || n.room === 'hall' || n.decor === 'mushroom_lamp') {
        if (dist <= 3.5) {
          light = Math.max(light, 0.46);
        }
      }
      if (n.crop && n.crop.planted && n.crop.cropType === 'glow_mushroom' && n.crop.stage >= 2 && dist <= 2.6) {
        light = Math.max(light, 0.5);
      }
      if (n.biomeResource === 'glow_mushroom' && n.revealed && dist <= 2.6) {
        light = Math.max(light, 0.48);
      }
      if (n.biome === 'underground_spring' && n.revealed && dist <= 3.5) {
        nearSpring = true;
      }
      if (n.room === 'compost_bin') {
        const rad = 2.5 + (n.roomLevel - 1) * 1.0;
        if (dist <= rad) {
          fertility += 0.22 + (n.roomLevel - 1) * 0.08 + (world.compost > 0 ? 0.1 : 0);
        }
      }
      if (n.crop && n.crop.planted && n.crop.cropType === 'clover' && n.crop.stage >= 2 && dist <= 2.5) {
        fertility += 0.18;
      }
    }
  }

  // Subtle ambient critter bonuses
  let critterGrowthBonus = 1.0;
  for (const cr of world.critters) {
    const d = Math.hypot(cr.gx - gx, cr.gy - gy);
    if (d <= 3.2) {
      if (cr.type === 'earthworm') fertility += 0.12;
      else if (cr.type === 'butterfly') critterGrowthBonus += 0.08;
      else if (cr.type === 'ladybug') critterGrowthBonus += 0.1;
    }
  }

  return {
    light: Math.min(1, Math.max(0.1, light)),
    fertility: Math.min(1, Math.max(0.25, fertility)),
    nearSpring,
    critterGrowthBonus: Math.min(1.28, critterGrowthBonus),
  };
}

export function stepEcologyTick(world: ColonyWorld, dt: number): void {
  // 1. Passive water regeneration from springs & reservoirs
  let waterRegen = 0.08;
  const sprinklers: TileCell[] = [];
  const plots: TileCell[] = [];
  let compostBinCount = 0;

  for (let y = 1; y < GRID_H - 1; y++) {
    for (let x = 1; x < GRID_W - 1; x++) {
      const c = world.grid[y][x];
      if (c.biome === 'underground_spring' && c.revealed && c.biomeResource === 'water') {
        waterRegen += 0.42;
      }
      if (c.room === 'reservoir') {
        const env = computeTileEnvironment(world, x, y);
        const lvMult = 1 + (c.roomLevel - 1) * 0.55;
        waterRegen += (env.nearSpring ? 0.65 : 0.28) * lvMult;
      } else if (c.room === 'sprinkler') {
        sprinklers.push(c);
      } else if (c.room === 'compost_bin') {
        compostBinCount += c.roomLevel;
      } else if (isPlotRoom(c.room) && c.crop) {
        plots.push(c);
      }

      // Biome resource regrowth
      if (c.revealed && c.biome !== 'none' && c.biomeRegrowTimer > 0) {
        c.biomeRegrowTimer = Math.max(0, c.biomeRegrowTimer - dt);
      }
    }
  }

  world.water = Math.min(world.maxWater, world.water + waterRegen * dt);

  // 2. Compost bin converts plant residue into organic compost
  if (compostBinCount > 0 && world.plantResidue > 0) {
    const convert = Math.min(world.plantResidue, dt * 0.45 * compostBinCount);
    world.plantResidue -= convert;
    world.compost = Math.min(99, world.compost + convert * 1.25);
  }

  // 3. Automatic sprinklers water nearby plots
  for (const sp of sprinklers) {
    if (world.water < 0.2) break;
    const rad = 2 + (sp.roomLevel - 1);
    const waterCostFactor = sp.roomLevel >= 2 ? 0.72 : 1.0;
    for (const p of plots) {
      if (!p.crop || !p.crop.planted) continue;
      if (p.crop.water >= 0.88) continue;
      const dist = Math.hypot(p.gx - sp.gx, p.gy - sp.gy);
      if (dist <= rad + 0.35) {
        const add = Math.min(1 - p.crop.water, dt * (0.28 + sp.roomLevel * 0.08));
        const waterUsed = add * 0.55 * waterCostFactor;
        if (world.water >= waterUsed) {
          p.crop.water = Math.min(1, p.crop.water + add);
          world.water = Math.max(0, world.water - waterUsed);
        }
      }
    }
  }

  // 4. Update all planted crops
  const summerDryMult = world.season === 'summer' ? 1.32 : world.season === 'winter' ? 0.72 : 1.0;
  const stage5Bonus = world.unlockedStage >= 5 ? 1.15 : 1.0;

  for (const cell of plots) {
    const crop = cell.crop;
    if (!crop || !crop.planted) continue;

    const def = CROP_CONFIG[crop.cropType];
    const env = computeTileEnvironment(world, cell.gx, cell.gy);
    crop.light = env.light;
    crop.fertility = env.fertility;

    if (crop.careBuff > 0) {
      crop.careBuff = Math.max(0, crop.careBuff - dt);
    }

    // Gentle evaporation (slower near spring or snail)
    const nearSnail = world.critters.some(
      (cr) => cr.type === 'snail' && Math.hypot(cr.gx - cell.gx, cr.gy - cell.gy) <= 3.5
    );
    const evap =
      dt *
      0.011 *
      def.needWater *
      summerDryMult *
      (env.nearSpring ? 0.45 : 1.0) *
      (nearSnail ? 0.75 : 1.0);
    crop.water = Math.max(0, crop.water - evap);

    if (crop.growth >= 1) {
      crop.stage = 5;
      continue;
    }

    // Check water & light conditions — lack of water/light slows or pauses growth, NEVER kills crop!
    let condMult = 1.0;
    if (crop.water < 0.04) {
      condMult = 0.0; // paused until watered
    } else if (crop.water < def.needWater * 0.45) {
      condMult *= 0.32;
    }

    if (!def.prefersDark && crop.light < def.needLight * 0.6) {
      condMult *= crop.light < def.needLight * 0.35 ? 0.22 : 0.55;
    } else if (def.prefersDark && cell.room === 'plot_mushroom') {
      condMult *= 1.18;
    }

    const fertMult = 0.72 + crop.fertility * 0.55;
    const seasonMult = def.seasonBonus[world.season];
    const careMult = crop.careBuff > 0 ? 1.28 : 1.0;
    const levelMult = 1 + (cell.roomLevel - 1) * 0.22;
    const specMult =
      (cell.room === 'plot_sunflower' && crop.cropType === 'sunflower') ||
      (cell.room === 'plot_berry' && (crop.cropType === 'strawberry' || crop.cropType === 'blueberry')) ||
      (cell.room === 'plot_mushroom' && (crop.cropType === 'mushroom' || crop.cropType === 'glow_mushroom'))
        ? 1.18
        : 1.0;

    const rate =
      (1 / def.growSec) *
      condMult *
      fertMult *
      seasonMult *
      careMult *
      levelMult *
      specMult *
      env.critterGrowthBonus *
      stage5Bonus;

    crop.growth = Math.min(1, crop.growth + dt * rate);

    if (crop.growth >= 1) crop.stage = 5;
    else if (crop.growth >= 0.82) crop.stage = 4;
    else if (crop.growth >= 0.58) crop.stage = 3;
    else if (crop.growth >= 0.34) crop.stage = 2;
    else if (crop.growth >= 0.14) crop.stage = 1;
    else crop.stage = 0;
  }
}

export function rollSunflowerVariety(
  world: ColonyWorld,
  cell: TileCell,
  rng: () => number
): SunflowerVariety {
  const isSunFissure = cell.biome === 'sunlight_fissure';
  const isSunPlot = cell.room === 'plot_sunflower';
  const stageBonus = world.unlockedStage >= 4 ? 0.04 : 0;
  const levelBonus = (cell.roomLevel - 1) * 0.04;
  const fertBonus = (cell.crop?.fertility ?? 0.5) > 0.75 ? 0.04 : 0;
  const harvestExpBonus = world.sunflowersHarvested >= 6 ? 0.05 : 0;

  const sunriseChance =
    0.04 +
    (isSunFissure ? 0.09 : 0) +
    (isSunPlot ? 0.06 : 0) +
    stageBonus +
    levelBonus +
    fertBonus +
    harvestExpBonus;
  const creamChance = 0.16 + (isSunFissure ? 0.12 : 0) + (isSunPlot ? 0.1 : 0) + levelBonus;

  const r = rng();
  if (r < sunriseChance) return 'sunrise';
  if (r < sunriseChance + creamChance) return 'cream';
  return 'golden';
}

export function stepCritters(world: ColonyWorld, dt: number, rng: () => number): void {
  // Spawn critters in discovered biomes/plots up to cap 16
  if (world.critters.length < 16 && rng() < dt * 0.35) {
    const candidates: Array<{ gx: number; gy: number; biome: BiomeType; type: CritterType }> = [];
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        const c = world.grid[y][x];
        if (!c.revealed || !world.isWalkable(x, y)) continue;
        if (c.biome === 'mushroom_grove') {
          candidates.push({ gx: x, gy: y, biome: c.biome, type: rng() < 0.7 ? 'firefly' : 'snail' });
        } else if (c.biome === 'underground_spring') {
          candidates.push({ gx: x, gy: y, biome: c.biome, type: rng() < 0.55 ? 'snail' : 'firefly' });
        } else if (c.biome === 'sunlight_fissure') {
          candidates.push({ gx: x, gy: y, biome: c.biome, type: rng() < 0.7 ? 'butterfly' : 'ladybug' });
        } else if (c.biome === 'underground_garden') {
          candidates.push({ gx: x, gy: y, biome: c.biome, type: rng() < 0.5 ? 'butterfly' : 'ladybug' });
        } else if (c.biome === 'ancient_roots') {
          candidates.push({ gx: x, gy: y, biome: c.biome, type: rng() < 0.6 ? 'beetle' : 'earthworm' });
        } else if (isPlotRoom(c.room) && c.crop && c.crop.water > 0.4) {
          candidates.push({ gx: x, gy: y, biome: 'none', type: rng() < 0.6 ? 'earthworm' : 'ladybug' });
        }
      }
    }

    if (candidates.length > 0) {
      const pick = candidates[Math.floor(rng() * candidates.length)];
      const sameTypeCount = world.critters.filter((cr) => cr.type === pick.type).length;
      if (sameTypeCount < 4) {
        const px = (pick.gx + 0.5) * TILE_SIZE;
        const py = (pick.gy + 0.5) * TILE_SIZE;
        const speedMap: Record<CritterType, number> = {
          firefly: 28,
          butterfly: 34,
          earthworm: 12,
          snail: 8,
          beetle: 18,
          ladybug: 22,
        };
        const critter: CritterEntity = {
          id: world.nextCritterId++,
          type: pick.type,
          x: px,
          y: py,
          gx: pick.gx,
          gy: pick.gy,
          homeGx: pick.gx,
          homeGy: pick.gy,
          targetX: px,
          targetY: py,
          phase: rng() * Math.PI * 2,
          speed: speedMap[pick.type],
          biome: pick.biome,
        };
        world.critters.push(critter);
        world.unlockCompendium(`critter_${pick.type}`);
      }
    }
  }

  // Gentle local movement around home tile
  for (const cr of world.critters) {
    cr.phase += dt * (cr.type === 'butterfly' || cr.type === 'firefly' ? 4.2 : 2.0);
    const dx = cr.targetX - cr.x;
    const dy = cr.targetY - cr.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      // Pick a new nearby walkable point within 2.5 tiles of home
      const ox = (rng() - 0.5) * 4;
      const oy = (rng() - 0.5) * 4;
      const ngx = Math.max(1, Math.min(GRID_W - 2, Math.round(cr.homeGx + ox)));
      const ngy = Math.max(1, Math.min(GRID_H - 2, Math.round(cr.homeGy + oy)));
      if (world.isWalkable(ngx, ngy)) {
        cr.targetX = (ngx + 0.25 + rng() * 0.5) * TILE_SIZE;
        cr.targetY = (ngy + 0.25 + rng() * 0.5) * TILE_SIZE;
      }
    } else {
      const step = Math.min(dist, cr.speed * dt);
      cr.x += (dx / dist) * step;
      cr.y += (dy / dist) * step;
      cr.gx = Math.floor(cr.x / TILE_SIZE);
      cr.gy = Math.floor(cr.y / TILE_SIZE);
    }
  }
}

export function evaluateProgressionAndAchievements(world: ColonyWorld): void {
  // 1. Progression stages 1 -> 5
  const prevStage = world.unlockedStage;
  let nextStage = prevStage;
  if (nextStage < 2 && (world.dugTiles >= 10 || world.discoveredBiomes.length >= 1)) {
    nextStage = 2;
  }
  if (nextStage < 3 && (world.cropsHarvested >= 6 || world.hamsters.length >= 6)) {
    nextStage = 3;
  }
  if (nextStage < 4 && (world.cropsHarvested >= 16 || world.discoveredBiomes.length >= 3)) {
    nextStage = 4;
  }
  if (nextStage < 5 && world.discoveredBiomes.length >= 5 && world.achievements.length >= 5) {
    nextStage = 5;
  }

  if (nextStage > prevStage) {
    world.unlockedStage = nextStage;
    const def = PROGRESSION_STAGES[nextStage - 1];
    if (def) {
      world.events.push({
        type: 'stage_unlocked',
        icon: 'kingdom',
        text: `进入第${nextStage}阶段「${def.name}」！解锁：${def.unlocksText}`,
      });
    }
  }

  // 2. Achievements
  const checks: Array<{ id: string; ok: boolean; reward: () => void }> = [
    {
      id: 'first_sprout',
      ok: world.cropsHarvested >= 1,
      reward: () => {
        world.addFood('seed', 5);
        world.addFood('berry', 5);
        world.seedStock.carrot += 2;
        world.seedStock.sunflower += 2;
      },
    },
    {
      id: 'underground_farmer',
      ok: world.cropsHarvested >= 12,
      reward: () => {
        world.addFood('seed', 10);
        world.addFood('berry', 5);
        world.seedStock.sunflower += 3;
      },
    },
    {
      id: 'sunlight_in_cave',
      ok: world.discoveredBiomes.includes('sunlight_fissure'),
      reward: () => {
        world.seedStock.sunflower += 4;
        world.seedStock.rare_flower += 2;
      },
    },
    {
      id: 'sunflower_harvest',
      ok: world.sunflowersHarvested >= 8,
      reward: () => {
        world.addFood('seed', 20);
      },
    },
    {
      id: 'mushroom_collector',
      ok: world.mushroomsHarvested >= 10,
      reward: () => {
        world.addFood('berry', 12);
        world.seedStock.glow_mushroom += 3;
      },
    },
    {
      id: 'underground_botanist',
      ok: Object.entries(world.compendium).filter(([k, v]) => k.startsWith('plant_') && v.unlocked).length >= 6,
      reward: () => {
        world.seedStock.rare_flower += 3;
        world.addFood('berry', 15);
      },
    },
    {
      id: 'self_sufficient',
      ok: world.agriPlotCount >= 4 && world.reservoirCount >= 1,
      reward: () => {
        world.water = Math.min(world.maxWater, world.water + 20);
        world.compost = Math.min(99, world.compost + 12);
      },
    },
    {
      id: 'four_seasons_harvest',
      ok: world.seasonsHarvested.length >= 4,
      reward: () => {
        world.addFood('seed', 15);
        world.addFood('berry', 10);
        world.crystals.gold += 2;
        world.unlockCompendium('crystal_gold');
      },
    },
    {
      id: 'garden_designer',
      ok: world.decorsPlaced >= 4,
      reward: () => {
        world.addFood('berry', 15);
        for (const h of world.hamsters) h.mood = Math.min(100, h.mood + 15);
      },
    },
    {
      id: 'ancient_discoverer',
      ok: world.discoveredRelics.length >= 2,
      reward: () => {
        world.addFood('seed', 18);
        world.seedStock.rare_flower += 2;
      },
    },
    {
      id: 'sunrise_flower',
      ok: world.sunriseFound,
      reward: () => {
        world.addFood('seed', 30);
        world.crystals.gold += 3;
        world.unlockCompendium('crystal_gold');
      },
    },
    {
      id: 'prosperous_kingdom',
      ok: world.discoveredBiomes.length >= 5 && world.hamsters.length >= 8,
      reward: () => {
        world.addFood('seed', 20);
        world.addFood('berry', 20);
        for (const h of world.hamsters) h.mood = 100;
      },
    },
  ];

  for (const ch of checks) {
    if (ch.ok && !world.achievements.includes(ch.id)) {
      world.achievements.push(ch.id);
      ch.reward();
      const def = ACHIEVEMENTS.find((a) => a.id === ch.id);
      if (def) {
        world.events.push({
          type: 'achievement_unlocked',
          icon: def.icon,
          text: `达成成就「${def.name}」！奖励：${def.rewardText}`,
        });
      }
    }
  }
}

export function tryTriggerEcoEvent(world: ColonyWorld, rng: () => number): ActiveEcoEvent | null {
  if (world.activeEcoEvent) return null;
  const eligible = ECO_EVENTS.filter((ev) => {
    if (ev.season && ev.season !== world.season) return false;
    if (ev.requiresBiome && !world.discoveredBiomes.includes(ev.requiresBiome)) return false;
    if (ev.minHamsters && world.hamsters.length < ev.minHamsters) return false;
    return true;
  });
  if (eligible.length === 0) return null;
  const pick = eligible[Math.floor(rng() * eligible.length)];
  const active: ActiveEcoEvent = {
    id: pick.id,
    title: pick.title,
    desc: pick.desc,
    icon: pick.icon,
    choices: pick.choices.map((c) => ({ label: c.label, resultHint: c.resultHint })),
  };
  world.activeEcoEvent = active;
  world.events.push({
    type: 'eco_event',
    icon: active.icon,
    ecoEvent: active,
    text: active.title,
  });
  return active;
}

export function applyEcoEventChoice(world: ColonyWorld, choiceIdx: number): string {
  const active = world.activeEcoEvent;
  if (!active) return '';
  const tpl = ECO_EVENTS.find((e) => e.id === active.id);
  world.activeEcoEvent = null;
  if (!tpl) return '';
  const choice = tpl.choices[choiceIdx] ?? tpl.choices[0];
  if (!choice) return '';

  switch (choice.effect) {
    case 'gain_rare_seeds':
      world.seedStock.rare_flower += 2;
      world.seedStock.sunflower += 3;
      return '获得 +2 星露幽兰种、+3 向日葵籽！';
    case 'mood_and_food':
      world.addFood('berry', 8);
      for (const h of world.hamsters) h.mood = Math.min(100, h.mood + 10);
      return '大家开心享用点心，+8 食物、心情+10！';
    case 'refill_water_all':
      world.water = world.maxWater;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const cr = world.grid[y][x].crop;
          if (cr && cr.planted) cr.water = 1;
        }
      }
      return '储水池已蓄满，所有农田都被清泉温柔润泽！';
    case 'mushroom_bounty':
      world.addFood('berry', 12);
      world.seedStock.glow_mushroom += 3;
      world.mushroomsHarvested += 3;
      world.unlockCompendium('plant_mushroom');
      return '收获 +12 菌菇食物与 +3 发光蘑菇孢子！';
    case 'compost_boost':
      world.compost = Math.min(99, world.compost + 18);
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const cr = world.grid[y][x].crop;
          if (cr && cr.planted) cr.fertility = 1;
        }
      }
      return '+18 有机堆肥，所有农田肥力充沛！';
    case 'spawn_fireflies':
      for (const h of world.hamsters) h.mood = Math.min(100, h.mood + 15);
      world.unlockCompendium('critter_firefly');
      return '萤火虫点亮了洞穴，全体仓鼠心情+15！';
    case 'sunrise_blessing':
      world.sunriseFound = true;
      world.seedStock.sunflower += 4;
      world.unlockCompendium('plant_sunflower_sunrise');
      return '解锁图鉴「稀有日出向日葵」，并获得 +4 向日葵籽！';
    case 'berry_party':
      world.addFood('berry', 10);
      for (const h of world.hamsters) {
        h.mood = Math.min(100, h.mood + 12);
        h.satiety = Math.min(100, h.satiety + 12);
      }
      return '浆果茶会大成功！+10 浆果，全体饱食与心情+12！';
    case 'stash_collect':
      world.addFood('seed', 10);
      world.seedStock.sunflower += 3;
      return '归入公仓 +10 葵花籽、+3 向日葵籽！';
    case 'stash_keep':
      for (const h of world.hamsters) {
        h.boostTimer = Math.max(h.boostTimer, 15);
        h.mood = Math.min(100, h.mood + 12);
      }
      return '小仓鼠们干劲满满，全体加速 15 秒！';
    case 'welcome_hamster':
      if (world.hamsters.length < world.maxHamsters) {
        world.spawnVisitorHamster();
        return '新伙伴正式加入仓鼠地下王国！';
      }
      world.addFood('seed', 12);
      return '巢穴已满，流浪仓鼠留下 +12 食物作谢礼后踏上旅途。';
    case 'gift_traveler':
      world.seedStock.rare_flower += 2;
      for (const h of world.hamsters) h.mood = Math.min(100, h.mood + 10);
      return '旅人赠予 +2 星露幽兰种子，全体心情+10！';
    case 'ancient_pot_reward':
      world.decorInventory.berry_plant = (world.decorInventory.berry_plant ?? 0) + 1;
      world.seedStock.rare_flower += 2;
      return '获得「浆果盆栽」×1 与 +2 星露幽兰种子！';
    case 'rainbow_boost':
      for (const h of world.hamsters) h.mood = 100;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const cr = world.grid[y][x].crop;
          if (cr && cr.planted) cr.growth = Math.min(1, cr.growth + 0.25);
        }
      }
      return '彩虹奇观令全体心情满值，全部作物进度+25%！';
    case 'crystal_find':
      world.crystals.purple += 1;
      world.crystals.gold += 1;
      world.unlockCompendium('crystal_purple');
      world.unlockCompendium('crystal_gold');
      return '获得紫罗兰晶石×1、晨曦金晶×1！';
    case 'growth_surge':
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const cr = world.grid[y][x].crop;
          if (cr && cr.planted) cr.growth = Math.min(1, cr.growth + 0.25);
        }
      }
      return '暖阳滋养，所有在种作物进度 +25%！';
    case 'autumn_nuts':
      world.addFood('seed', 16);
      world.seedStock.wheat += 2;
      world.seedStock.pumpkin += 2;
      return '满载而归！+16 葵花籽、+2 小麦种、+2 南瓜种！';
    case 'winter_tea':
      for (const h of world.hamsters) {
        h.satiety = Math.min(100, h.satiety + 20);
        h.mood = Math.min(100, h.mood + 15);
      }
      return '一杯热茶驱散寒意，全体饱食+20、心情+15！';
    case 'luck_reward':
      world.addFood('seed', 5);
      world.addFood('berry', 5);
      world.seedStock.clover += 2;
      world.seedStock.strawberry += 1;
      return '幸运降临！+10 食物、+3 种子！';
    case 'ladybug_gift':
      world.seedStock.blueberry += 2;
      world.seedStock.carrot += 2;
      world.unlockCompendium('critter_ladybug');
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const cr = world.grid[y][x].crop;
          if (cr && cr.planted) cr.careBuff = Math.max(cr.careBuff, 25);
        }
      }
      return '瓢虫巡逻队守护农田！全部作物获得加速照料，+4 种子！';
    case 'pumpkin_feast':
      world.addFood('seed', 10);
      world.addFood('berry', 8);
      for (const h of world.hamsters) h.mood = Math.min(100, h.mood + 12);
      return '香甜南瓜派大丰收！+18 食物、心情+12！';
    case 'craft_gift':
      world.decorInventory.mushroom_lamp = (world.decorInventory.mushroom_lamp ?? 0) + 1;
      world.addFood('seed', 6);
      return '获得「蘑菇小夜灯」×1 与 +6 食物！';
    case 'stone_diary_unlock':
      world.unlockCompendium('relic_stone_diary');
      world.seedStock.sunflower += 2;
      world.seedStock.strawberry += 2;
      return '解锁历史碎片「先民农耕石板」，获得 +4 种子！';
    default:
      return '';
  }
}

export function getCompendiumProgress(compendium: Record<string, CompendiumRecord>): {
  unlocked: number;
  total: number;
} {
  let unlocked = 0;
  for (const rec of Object.values(compendium)) {
    if (rec?.unlocked) unlocked++;
  }
  return { unlocked, total: 36 };
}

export { BIOME_CONFIG, BIOME_ORDER, CROP_CONFIG, CROP_ORDER, CRITTER_CONFIG, CRYSTAL_CONFIG, AGRI_ROOM_CONFIG, SUNFLOWER_VARIETIES };
