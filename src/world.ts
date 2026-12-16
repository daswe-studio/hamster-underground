import {
  BREED_FOOD_COST,
  DAY_DURATION_SEC,
  DAYS_PER_SEASON,
  DECOR_CONFIG,
  DECOR_ORDER,
  GRID_H,
  GRID_W,
  HAMSTER_NAME_PREFIXES,
  HAMSTER_NAMES,
  HAMSTER_PERSONALITIES,
  HAMSTER_TINTS,
  RELICS,
  ROOM_CONFIG,
  SEASON_CONFIG,
  SEASON_ORDER,
  SNACK_BOOST_SEC,
  SNACK_FOOD_COST,
  TILE_SIZE,
} from './config';
import {
  AGRI_ROOM_CONFIG,
  BIOME_CONFIG,
  CROP_CONFIG,
  CROP_ORDER,
  CRYSTAL_CONFIG,
  CRYSTAL_ORDER,
  HAMSTER_ROLES,
  isAgriRoom,
  isPlotRoom,
  SUNFLOWER_VARIETIES,
} from './ecologyConfig';
import {
  applyEcoEventChoice,
  computeTileEnvironment,
  createEmptyCrystals,
  createInitialSeedStock,
  evaluateProgressionAndAchievements,
  generateUndergroundBiomes,
  rollSunflowerVariety,
  stepCritters,
  stepEcologyTick,
  tryTriggerEcoEvent,
} from './ecologyWorld';
import {
  deterministicAccessoryForId,
  deterministicCoatForId,
  HAMSTER_COATS,
  isValidAccessory,
  isValidCoat,
  pickHamsterAccessory,
  pickHamsterCoat,
} from './hamsterAppearance';
import type {
  ActiveEcoEvent,
  BiomeType,
  CompendiumRecord,
  CritterEntity,
  CropState,
  CropType,
  CrystalType,
  DecorType,
  GroundFood,
  HamsterCoatId,
  HamsterEntity,
  HamsterRole,
  KingdomSaveData,
  RoomType,
  SeasonType,
  SerializedTile,
  TileCell,
  WorldEvent,
} from './types';

function createEmptyDecorInventory(): Record<DecorType, number> {
  return {
    mushroom_lamp: 0,
    woven_rug: 0,
    acorn_table: 0,
    berry_plant: 0,
    hamster_wheel: 0,
  };
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export class ColonyWorld {
  public grid: TileCell[][] = [];
  public hamsters: HamsterEntity[] = [];
  public groundFoods: GroundFood[] = [];
  public critters: CritterEntity[] = [];
  public discoveredRelics: string[] = [];
  public events: WorldEvent[] = [];

  public seeds = 12;
  public berries = 10;
  public day = 1;
  public seasonIndex = 0;
  public dayTimer = 0;
  public dugTiles = 0;
  public roomsBuilt = 0;
  public speedMultiplier = 1;

  public decorInventory: Record<DecorType, number> = createEmptyDecorInventory();
  public craftQueue: DecorType[] = [];
  public decorCraftedCount = 0;
  public decorsPlaced = 0;

  // Ecology & Agriculture state
  public water = 24;
  public compost = 6;
  public plantResidue = 0;
  public crystals: Record<CrystalType, number> = createEmptyCrystals();
  public seedStock: Record<CropType, number> = createInitialSeedStock();
  public discoveredBiomes: BiomeType[] = [];
  public compendium: Record<string, CompendiumRecord> = {};
  public achievements: string[] = [];
  public cropsHarvested = 0;
  public sunflowersHarvested = 0;
  public sunriseFound = false;
  public mushroomsHarvested = 0;
  public seasonsHarvested: SeasonType[] = [];
  public unlockedStage = 1;
  public activeEcoEvent: ActiveEcoEvent | null = null;
  public nextCritterId = 1;

  public readonly centerGx = Math.floor(GRID_W / 2);
  public readonly centerGy = Math.floor(GRID_H / 2);

  private nextHamsterId = 1;
  private nextFoodId = 1;
  private foodConsumeTimer = 0;
  private autoBreedTimer = 0;
  private sproutTimer = 0;
  private ecologyTickTimer = 0;
  private ecoEventTimer = 32;
  private achievementTimer = 0;
  private lowFoodWarnCooldown = 0;
  private rng = createRng(20261215);
  private shuffledNames: string[] = [];
  private usedNames = new Set<string>();

  constructor() {
    this.reset();
  }

  public get food(): number {
    return this.seeds + this.berries;
  }

  public get maxWater(): number {
    let cap = 30;
    if (this.discoveredBiomes.includes('underground_spring')) cap += 25;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const c = this.grid[y][x];
        if (c.room === 'reservoir') {
          cap += c.roomLevel === 3 ? 110 : c.roomLevel === 2 ? 70 : 40;
        }
      }
    }
    return cap;
  }

  public get agriPlotCount(): number {
    let count = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (isPlotRoom(this.grid[y][x].room)) count++;
      }
    }
    return count;
  }

  public get reservoirCount(): number {
    let count = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'reservoir') count++;
      }
    }
    return count;
  }

  public get seedCabinetLevelSum(): number {
    let sum = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'seed_cabinet') sum += this.grid[y][x].roomLevel;
      }
    }
    return sum;
  }

  public get estimatedDailyFoodConsume(): number {
    const sc = SEASON_CONFIG[this.season];
    let mult = sc.consumeMult;
    if (this.season === 'winter' && this.hasRelic('ancient_hearth')) {
      mult = 1 + (mult - 1) * 0.5;
    }
    // Every 6s consumes hamsters * 0.35 * mult; 1 day = DAY_DURATION_SEC (14s)
    return Math.round(((DAY_DURATION_SEC / 6.0) * this.hamsters.length * 0.35 * mult) * 10) / 10;
  }

  public get estimatedDailyFoodYield(): number {
    let yieldPerDay = 0;
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        const c = this.grid[y][x];
        if (c.room === 'garden') {
          yieldPerDay += 2.2 * this.yieldMultiplier;
        } else if (isPlotRoom(c.room) && c.crop && c.crop.planted) {
          const def = CROP_CONFIG[c.crop.cropType];
          const seasonM = def.seasonBonus[this.season];
          const avgCyclesPerDay = (DAY_DURATION_SEC / def.growSec) * seasonM * (0.75 + c.crop.fertility * 0.45);
          yieldPerDay += avgCyclesPerDay * def.yieldFood * this.yieldMultiplier;
        }
      }
    }
    return Math.round(yieldPerDay * 10) / 10;
  }

  public get selfSufficiencyPct(): number {
    const consume = Math.max(0.5, this.estimatedDailyFoodConsume);
    return Math.min(200, Math.round((this.estimatedDailyFoodYield / consume) * 100));
  }

  private initNamePool(): void {
    this.usedNames.clear();
    const pool = [...HAMSTER_NAMES];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.shuffledNames = pool;
  }

  private pickUniqueHamsterName(): string {
    while (this.shuffledNames.length > 0) {
      const candidate = this.shuffledNames.pop()!;
      if (!this.usedNames.has(candidate)) {
        this.usedNames.add(candidate);
        return candidate;
      }
    }
    for (let attempt = 0; attempt < 80; attempt++) {
      const pre = HAMSTER_NAME_PREFIXES[Math.floor(Math.random() * HAMSTER_NAME_PREFIXES.length)];
      const base = HAMSTER_NAMES[Math.floor(Math.random() * HAMSTER_NAMES.length)];
      const combo = `${pre}${base}`;
      if (!this.usedNames.has(combo)) {
        this.usedNames.add(combo);
        return combo;
      }
    }
    const fallback = `小仓鼠${this.nextHamsterId}`;
    this.usedNames.add(fallback);
    return fallback;
  }

  public unlockCompendium(id: string): boolean {
    const existing = this.compendium[id];
    if (existing && existing.unlocked) {
      existing.count += 1;
      return false;
    }
    this.compendium[id] = {
      unlocked: true,
      firstDay: this.day,
      count: 1,
    };
    return true;
  }

  public addFood(kind: 'seed' | 'berry', amount: number): number {
    const roomLeft = Math.max(0, this.maxFood - this.food);
    const actual = Math.min(roomLeft, amount);
    if (actual <= 0) return 0;
    if (kind === 'berry') {
      this.berries += actual;
    } else {
      this.seeds += actual;
    }
    return actual;
  }

  public spendFood(amount: number): boolean {
    if (this.food + 0.0001 < amount) return false;
    let remaining = amount;
    const half = remaining * 0.5;
    if (this.seeds >= half && this.berries >= half) {
      this.seeds -= half;
      this.berries -= half;
    } else if (this.seeds >= this.berries) {
      const takeB = Math.min(this.berries, remaining * 0.35);
      this.berries -= takeB;
      remaining -= takeB;
      this.seeds = Math.max(0, this.seeds - remaining);
    } else {
      const takeS = Math.min(this.seeds, remaining * 0.35);
      this.seeds -= takeS;
      remaining -= takeS;
      this.berries = Math.max(0, this.berries - remaining);
    }
    if (this.seeds < 0.001) this.seeds = 0;
    if (this.berries < 0.001) this.berries = 0;
    return true;
  }

  /** Safe recovery action if food runs critically low, avoiding softlock */
  public emergencyForage(): boolean {
    if (this.food >= 10) return false;
    this.addFood('seed', 4);
    this.addFood('berry', 4);
    this.seedStock.carrot = Math.max(2, this.seedStock.carrot + 2);
    this.events.push({
      type: 'toast',
      icon: 'basket',
      text: '仓鼠们翻出应急干粮与胡萝卜种子（+8食物，+2胡萝卜种）！',
    });
    return true;
  }

  public reset(): void {
    this.rng = createRng(20261215 + Math.floor(Math.random() * 10000));
    this.initNamePool();
    this.grid = [];
    this.hamsters = [];
    this.groundFoods = [];
    this.critters = [];
    this.discoveredRelics = [];
    this.events = [];
    this.seeds = 14;
    this.berries = 12;
    this.day = 1;
    this.seasonIndex = 0;
    this.dayTimer = 0;
    this.dugTiles = 0;
    this.roomsBuilt = 0;
    this.decorInventory = createEmptyDecorInventory();
    this.craftQueue = [];
    this.decorCraftedCount = 0;
    this.decorsPlaced = 0;

    this.water = 24;
    this.compost = 6;
    this.plantResidue = 0;
    this.crystals = createEmptyCrystals();
    this.seedStock = createInitialSeedStock();
    this.discoveredBiomes = [];
    this.compendium = {};
    this.achievements = [];
    this.cropsHarvested = 0;
    this.sunflowersHarvested = 0;
    this.sunriseFound = false;
    this.mushroomsHarvested = 0;
    this.seasonsHarvested = [];
    this.unlockedStage = 1;
    this.activeEcoEvent = null;
    this.nextCritterId = 1;

    this.nextHamsterId = 1;
    this.nextFoodId = 1;
    this.foodConsumeTimer = 0;
    this.autoBreedTimer = 0;
    this.sproutTimer = 0;
    this.ecologyTickTimer = 0;
    this.ecoEventTimer = 34;
    this.achievementTimer = 0;
    this.lowFoodWarnCooldown = 0;

    // 1. Initialize dirt & rock grid
    for (let y = 0; y < GRID_H; y++) {
      const row: TileCell[] = [];
      for (let x = 0; x < GRID_W; x++) {
        const dist = Math.hypot(x - this.centerGx, y - this.centerGy);
        const isBorder = x === 0 || y === 0 || x === GRID_W - 1 || y === GRID_H - 1;
        const isRock = !isBorder && dist > 4.8 && this.rng() < (dist > 9 ? 0.22 : 0.11);
        const hiddenRoll = this.rng();
        let hiddenFood: 'seed' | 'berry' | null = null;
        if (!isBorder && hiddenRoll < 0.19) {
          hiddenFood = this.rng() < 0.54 ? 'seed' : 'berry';
        }
        row.push({
          gx: x,
          gy: y,
          type: isRock ? 'rock' : 'dirt',
          room: 'none',
          roomLevel: 1,
          decor: null,
          hp: isRock ? 4.2 : 1.6,
          maxHp: isRock ? 4.2 : 1.6,
          markedForDig: false,
          revealed: false,
          explored: false,
          hiddenFood,
          ruinId: -1,
          exploreProgress: 0,
          craftDecor: null,
          craftProgress: 0,
          crafterId: null,
          gardenGrowth: 0,
          gardenTenderId: null,
          biome: 'none',
          biomeId: -1,
          biomeResource: null,
          biomeRegrowTimer: 0,
          biomeGathererId: null,
          crop: null,
        });
      }
      this.grid.push(row);
    }

    // 2. Carve starting central burrow (5x4)
    const cx = this.centerGx;
    const cy = this.centerGy;
    for (let dy = -2; dy <= 1; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cell = this.grid[cy + dy][cx + dx];
        cell.type = 'floor';
        cell.hp = 0;
        cell.hiddenFood = null;
        cell.revealed = true;
      }
    }

    // Starter rooms: Hall, Granary, Nest
    this.grid[cy][cx].room = 'hall';
    this.grid[cy][cx - 2].room = 'granary';
    this.grid[cy][cx + 2].room = 'nest';

    // 3. Place 6 Underground Ruin Chambers around the map
    const ruinCoords = [
      { x: cx + 6, y: cy - 2, kind: 'ruin_pedestal' as const },
      { x: cx - 7, y: cy + 3, kind: 'ruin_chest' as const },
      { x: cx + 2, y: cy - 7, kind: 'ruin_pedestal' as const },
      { x: cx - 3, y: cy + 7, kind: 'ruin_chest' as const },
      { x: cx + 10, y: cy + 6, kind: 'ruin_pedestal' as const },
      { x: cx - 10, y: cy - 6, kind: 'ruin_chest' as const },
    ];

    ruinCoords.forEach((rc, idx) => {
      const rx = Math.max(3, Math.min(GRID_W - 4, rc.x));
      const ry = Math.max(3, Math.min(GRID_H - 4, rc.y));
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cell = this.grid[ry + dy][rx + dx];
          cell.type = dx === 0 && dy === 0 ? rc.kind : 'ruin_floor';
          cell.hp = 0;
          cell.maxHp = 0;
          cell.ruinId = idx;
          cell.revealed = false;
          cell.explored = false;
          cell.hiddenFood = null;
        }
      }
    });

    // 4. Generate 7 Organic Natural Biomes hidden under dirt/rock
    generateUndergroundBiomes(this, this.rng);

    // 5. Spawn 4 starter hamsters (include one 雪球白 white hamster + 3 varied coats)
    const starterOffsets = [
      { dx: -1, dy: -1 },
      { dx: 1, dy: -1 },
      { dx: -1, dy: 1 },
      { dx: 1, dy: 1 },
    ];
    starterOffsets.forEach((off, idx) => {
      this.spawnHamster(cx + off.dx, cy + off.dy, idx === 1 ? 'pure_white' : undefined);
    });

    // 6. Place 2 starter ground food piles
    this.spawnGroundFood(cx - 2, cy - 2, 'seed', 3);
    this.spawnGroundFood(cx + 2, cy - 2, 'berry', 4);

    // Pre-mark 2 adjacent dirt tiles so colony starts lively immediately
    this.markDig(cx + 3, cy);
    this.markDig(cx + 3, cy - 1);
  }

  public get season(): SeasonType {
    return SEASON_ORDER[this.seasonIndex % SEASON_ORDER.length];
  }

  public get maxFood(): number {
    let cap = 20;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'granary') cap += 25;
      }
    }
    if (this.hasRelic('abundant_jar')) cap += 40;
    return cap;
  }

  public get maxHamsters(): number {
    let cap = 4;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'nest') cap += 2;
      }
    }
    if (this.hasRelic('hamster_crown')) cap += 4;
    return cap;
  }

  public get workshopCount(): number {
    let count = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'workshop') count++;
      }
    }
    return count;
  }

  public get craftshopCount(): number {
    let count = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'craftshop') count++;
      }
    }
    return count;
  }

  public get gardenCount(): number {
    let count = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'garden') count++;
      }
    }
    return count;
  }

  public get totalDecorInventory(): number {
    let sum = 0;
    for (const k of DECOR_ORDER) {
      sum += this.decorInventory[k] ?? 0;
    }
    return sum;
  }

  public get activeCraftingCount(): number {
    let count = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'craftshop' && this.grid[y][x].craftDecor !== null) {
          count++;
        }
      }
    }
    return count;
  }

  public hasRelic(id: string): boolean {
    return this.discoveredRelics.includes(id);
  }

  public get digSpeedMultiplier(): number {
    let mult = 1 + this.workshopCount * 0.25;
    if (this.hasRelic('swift_gears')) mult += 0.35;
    return mult;
  }

  public get moveSpeedMultiplier(): number {
    let mult = SEASON_CONFIG[this.season].speedMult;
    if (this.hasRelic('starlight_lantern')) mult += 0.2;
    if (this.food <= 0) mult *= 0.65;
    return mult;
  }

  public get yieldMultiplier(): number {
    let mult = SEASON_CONFIG[this.season].yieldMult;
    if (this.hasRelic('golden_seed')) mult += 0.25;
    return mult;
  }

  public get score(): number {
    const compUnlocked = Object.values(this.compendium).filter((r) => r.unlocked).length;
    return (
      this.dugTiles * 5 +
      this.roomsBuilt * 30 +
      this.hamsters.length * 40 +
      this.discoveredRelics.length * 150 +
      this.cropsHarvested * 20 +
      this.discoveredBiomes.length * 100 +
      compUnlocked * 35 +
      this.achievements.length * 80 +
      this.decorCraftedCount * 15 +
      this.decorsPlaced * 25 +
      Math.floor(this.food)
    );
  }

  public inBounds(gx: number, gy: number): boolean {
    return gx >= 0 && gy >= 0 && gx < GRID_W && gy < GRID_H;
  }

  public getCell(gx: number, gy: number): TileCell | null {
    if (!this.inBounds(gx, gy)) return null;
    return this.grid[gy][gx];
  }

  public isWalkable(gx: number, gy: number): boolean {
    const cell = this.getCell(gx, gy);
    if (!cell) return false;
    if (cell.type === 'floor') {
      // Spring water pool tiles are wading/decorative; hamsters walk around them unless no choice
      if (cell.biome === 'underground_spring' && cell.biomeResource === 'water') {
        return false;
      }
      return true;
    }
    if (
      (cell.type === 'ruin_floor' ||
        cell.type === 'ruin_pedestal' ||
        cell.type === 'ruin_chest') &&
      cell.revealed
    ) {
      return true;
    }
    return false;
  }

  public isNearLantern(gx: number, gy: number): boolean {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const c = this.getCell(gx + dx, gy + dy);
        if (
          c &&
          (c.room === 'lantern' ||
            c.room === 'hall' ||
            c.room === 'grow_lamp' ||
            c.decor === 'mushroom_lamp' ||
            (c.biome === 'sunlight_fissure' && c.revealed))
        ) {
          if (dx * dx + dy * dy <= 10) return true;
        }
      }
    }
    return false;
  }

  public getNearbyDecorMoodRate(gx: number, gy: number): number {
    let rate = 0;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy > 10) continue;
        const c = this.getCell(gx + dx, gy + dy);
        if (!c) continue;
        if (c.decor) {
          rate += DECOR_CONFIG[c.decor].moodAura;
        }
        if (c.room === 'garden' || c.room === 'plot_sunflower' || c.room === 'plot_berry') {
          rate += 0.55;
        }
        if (c.revealed && c.biome !== 'none') {
          rate += BIOME_CONFIG[c.biome].moodAura * 0.45;
        }
      }
    }
    return Math.min(2.6, rate);
  }

  public markDig(gx: number, gy: number): boolean {
    if (gx <= 0 || gy <= 0 || gx >= GRID_W - 1 || gy >= GRID_H - 1) return false;
    const cell = this.getCell(gx, gy);
    if (!cell) return false;
    if (cell.type !== 'dirt' && cell.type !== 'rock') return false;
    if (cell.markedForDig) return false;
    cell.markedForDig = true;
    return true;
  }

  public cancelMark(gx: number, gy: number): boolean {
    const cell = this.getCell(gx, gy);
    if (!cell) return false;
    if (cell.markedForDig) {
      cell.markedForDig = false;
      return true;
    }
    if (cell.decor !== null) {
      return this.removeDecor(gx, gy);
    }
    return false;
  }

  public checkBuildPlacement(
    gx: number,
    gy: number,
    room: Exclude<RoomType, 'none' | 'hall'>
  ): { ok: boolean; reason: string } {
    const cell = this.getCell(gx, gy);
    if (!cell) return { ok: false, reason: '超出边界' };
    if (cell.type === 'dirt' || cell.type === 'rock') {
      return { ok: false, reason: '需先挖掘' };
    }
    if (cell.type !== 'floor') {
      return { ok: false, reason: '遗迹不可建' };
    }
    if (cell.biome === 'underground_spring' && cell.biomeResource === 'water') {
      return { ok: false, reason: '泉眼水面' };
    }
    if (cell.room !== 'none') {
      return { ok: false, reason: '已有建筑' };
    }
    if (cell.decor !== null) {
      return { ok: false, reason: '已有家具' };
    }
    if (isAgriRoom(room)) {
      const acfg = AGRI_ROOM_CONFIG[room];
      if (this.unlockedStage < acfg.unlockStage) {
        return { ok: false, reason: `需第${acfg.unlockStage}阶段解锁` };
      }
    }
    const cfg = ROOM_CONFIG[room];
    if (this.food < cfg.cost) {
      return { ok: false, reason: `食物不足(${cfg.cost}食)` };
    }
    return { ok: true, reason: `${cfg.cost}食` };
  }

  public buildRoom(gx: number, gy: number, room: RoomType): boolean {
    if (room === 'none' || room === 'hall') return false;
    const check = this.checkBuildPlacement(gx, gy, room);
    const cfg = ROOM_CONFIG[room];
    if (!check.ok) {
      this.events.push({
        type: 'toast',
        text: `无法建造${cfg.name}：${check.reason}`,
      });
      return false;
    }
    const cell = this.getCell(gx, gy)!;
    const isFirstCraftshop = room === 'craftshop' && this.craftshopCount === 0;
    const isFirstGarden = room === 'garden' && this.gardenCount === 0;
    this.spendFood(cfg.cost);
    cell.room = room;
    cell.roomLevel = 1;
    // Clear gatherable wild prop on tile when building over it
    if (cell.biomeResource && cell.biomeResource !== 'water') {
      cell.biomeResource = null;
    }
    if (room === 'garden') {
      cell.gardenGrowth = 0.25;
      cell.gardenTenderId = null;
    } else if (isPlotRoom(room)) {
      const acfg = AGRI_ROOM_CONFIG[room];
      const defCrop = acfg.defaultCrop ?? 'carrot';
      const env = computeTileEnvironment(this, gx, gy);
      cell.crop = {
        cropType: defCrop,
        variety: defCrop === 'sunflower' ? 'golden' : undefined,
        growth: 0,
        stage: 0,
        water: 0.72,
        light: env.light,
        fertility: env.fertility,
        careBuff: 0,
        harvestCount: 0,
        planted: false, // Hamster will fetch seed & sow!
        desiredCrop: defCrop,
        assignedHamsterId: null,
      };
    }

    this.roomsBuilt++;
    this.events.push({
      type: 'room_built',
      gx,
      gy,
      text: `建成${cfg.name}！`,
    });
    if (isFirstCraftshop && this.craftQueue.length === 0 && this.totalDecorInventory === 0) {
      this.craftQueue.push('mushroom_lamp');
      this.events.push({
        type: 'toast',
        icon: 'craftshop',
        text: '手工艺品作坊落成！小仓鼠正赶去制作第一盏「蘑菇小夜灯」~',
      });
    } else if (isFirstGarden) {
      this.events.push({
        type: 'toast',
        icon: 'garden',
        text: '嫩芽花圃落成！小仓鼠会前来浇水照料，持续收获新鲜粮食并提升心情~',
      });
    } else if (isPlotRoom(room)) {
      this.events.push({
        type: 'toast',
        icon: AGRI_ROOM_CONFIG[room].icon,
        text: `${cfg.name}落成！农夫仓鼠正准备取种播种，点击可切换作物或升级。`,
      });
    }
    return true;
  }

  public upgradeRoom(gx: number, gy: number): boolean {
    const cell = this.getCell(gx, gy);
    if (!cell || !isAgriRoom(cell.room)) return false;
    if (cell.roomLevel >= 3) {
      this.events.push({ type: 'toast', icon: 'upgrade', text: '该设施已升至最高 Lv3！' });
      return false;
    }
    const acfg = AGRI_ROOM_CONFIG[cell.room];
    const cost = acfg.upgradeCosts[cell.roomLevel - 1];
    if (this.food < cost) {
      this.events.push({
        type: 'toast',
        icon: 'basket',
        text: `升级「${acfg.name}」至 Lv${cell.roomLevel + 1} 需要 ${cost} 食物。`,
      });
      return false;
    }
    this.spendFood(cost);
    cell.roomLevel += 1;
    this.events.push({
      type: 'room_upgraded',
      gx,
      gy,
      icon: 'upgrade',
      text: `${acfg.name}升至 Lv${cell.roomLevel}！`,
    });
    return true;
  }

  public setPlotCrop(gx: number, gy: number, cropType: CropType): boolean {
    const cell = this.getCell(gx, gy);
    if (!cell || !isPlotRoom(cell.room) || !cell.crop) return false;
    const acfg = AGRI_ROOM_CONFIG[cell.room];
    if (acfg.allowedCrops && !acfg.allowedCrops.includes(cropType)) {
      this.events.push({
        type: 'toast',
        icon: acfg.icon,
        text: `${acfg.name}暂不适合种植「${CROP_CONFIG[cropType].name}」哦~`,
      });
      return false;
    }
    if (cell.crop.desiredCrop === cropType && cell.crop.cropType === cropType) return true;
    cell.crop.desiredCrop = cropType;
    if (!cell.crop.planted || cell.crop.growth < 0.25) {
      cell.crop.cropType = cropType;
      cell.crop.variety = cropType === 'sunflower' ? 'golden' : undefined;
      cell.crop.planted = false;
      cell.crop.growth = 0;
      cell.crop.stage = 0;
      cell.crop.assignedHamsterId = null;
    }
    this.events.push({
      type: 'toast',
      icon: CROP_CONFIG[cropType].icon,
      text: `已将种植床目标设为「${CROP_CONFIG[cropType].name}」，仓鼠农夫将前往播种！`,
    });
    return true;
  }

  public setHamsterRole(id: number, role: HamsterRole): boolean {
    const h = this.getHamsterById(id);
    if (!h) return false;
    h.role = role;
    const rdef = HAMSTER_ROLES[role];
    this.events.push({
      type: 'toast',
      icon: rdef.icon,
      text: `已安排「${h.name}」担任${rdef.name}！`,
    });
    return true;
  }

  public resolveEcoEvent(choiceIdx: number): string {
    const msg = applyEcoEventChoice(this, choiceIdx);
    if (msg) {
      this.events.push({ type: 'toast', icon: 'sparkle_star', text: msg });
    }
    evaluateProgressionAndAchievements(this);
    return msg;
  }

  public queueCraft(decor: DecorType): boolean {
    const cfg = DECOR_CONFIG[decor];
    if (this.craftshopCount <= 0) {
      this.events.push({
        type: 'toast',
        icon: 'craftshop',
        text: '请先在建造菜单中修建「手工艺品作坊」！',
      });
      return false;
    }
    if (this.craftQueue.length >= 10) {
      this.events.push({
        type: 'toast',
        icon: 'craftshop',
        text: '制作队列已满（最多 10 件），请稍候小仓鼠完成当前手工艺品。',
      });
      return false;
    }
    if (this.food < cfg.craftCost) {
      this.events.push({
        type: 'toast',
        icon: 'basket',
        text: `食物不足！制作「${cfg.name}」需要 ${cfg.craftCost} 食物。`,
      });
      return false;
    }
    this.spendFood(cfg.craftCost);
    this.craftQueue.push(decor);
    this.events.push({
      type: 'toast',
      icon: cfg.icon,
      text: `已加入制作队列：「${cfg.name}」，小仓鼠马上开工！`,
    });
    return true;
  }

  public checkDecorPlacement(
    gx: number,
    gy: number,
    decor: DecorType
  ): { ok: boolean; reason: string } {
    const cell = this.getCell(gx, gy);
    if (!cell) return { ok: false, reason: '超出边界' };
    if (cell.type === 'dirt' || cell.type === 'rock') {
      return { ok: false, reason: '需先挖掘' };
    }
    if (cell.type !== 'floor') {
      return { ok: false, reason: '遗迹不可摆' };
    }
    if (cell.biome === 'underground_spring' && cell.biomeResource === 'water') {
      return { ok: false, reason: '泉眼水面' };
    }
    if (cell.room !== 'none') {
      return { ok: false, reason: '已有建筑' };
    }
    if (cell.decor !== null) {
      return { ok: false, reason: '已有家具' };
    }
    const stock = this.decorInventory[decor] ?? 0;
    if (stock <= 0) {
      return { ok: false, reason: '库存不足' };
    }
    return { ok: true, reason: `剩${stock}件` };
  }

  public placeDecor(gx: number, gy: number, decor: DecorType): boolean {
    const check = this.checkDecorPlacement(gx, gy, decor);
    const cfg = DECOR_CONFIG[decor];
    if (!check.ok) {
      this.events.push({
        type: 'toast',
        icon: cfg.icon,
        text: `无法摆放${cfg.name}：${check.reason}`,
      });
      return false;
    }
    const cell = this.getCell(gx, gy)!;
    this.decorInventory[decor] = Math.max(0, (this.decorInventory[decor] ?? 0) - 1);
    cell.decor = decor;
    this.decorsPlaced++;

    for (const h of this.hamsters) {
      const dist = Math.hypot(h.gx - gx, h.gy - gy);
      if (dist <= 4.2) {
        h.mood = Math.min(100, h.mood + 8);
        if (h.reactionTimer <= 0) {
          h.reactionType = 'happy';
          h.reactionTimer = 0.72;
        }
      }
    }

    this.events.push({
      type: 'decor_placed',
      gx,
      gy,
      decor,
      icon: cfg.icon,
      text: `布置了${cfg.name}！`,
    });
    return true;
  }

  public removeDecor(gx: number, gy: number): boolean {
    const cell = this.getCell(gx, gy);
    if (!cell || cell.decor === null) return false;
    const decor = cell.decor;
    const cfg = DECOR_CONFIG[decor];
    cell.decor = null;
    this.decorInventory[decor] = (this.decorInventory[decor] ?? 0) + 1;
    this.decorsPlaced = Math.max(0, this.decorsPlaced - 1);
    for (const h of this.hamsters) {
      if (h.task === 'play_wheel' && h.targetGx === gx && h.targetGy === gy) {
        h.task = 'idle';
        h.path = [];
        h.playTimer = 0;
      }
    }
    this.events.push({
      type: 'decor_removed',
      gx,
      gy,
      decor,
      icon: cfg.icon,
      text: `已回收「${cfg.name}」至装扮库存`,
    });
    return true;
  }

  public canBreed(): boolean {
    return this.food >= BREED_FOOD_COST && this.hamsters.length < this.maxHamsters;
  }

  public spawnVisitorHamster(): HamsterEntity {
    const h = this.spawnHamster(this.centerGx, this.centerGy);
    const coatName = HAMSTER_COATS[h.coat]?.name ?? '';
    this.events.push({
      type: 'breed',
      gx: this.centerGx,
      gy: this.centerGy,
      icon: 'breed',
      text: `流浪仓鼠「${h.name}」(${coatName})加入地下王国！`,
    });
    return h;
  }

  public triggerBreed(manual = true): boolean {
    if (this.hamsters.length >= this.maxHamsters) {
      if (manual) {
        this.events.push({
          type: 'toast',
          text: '巢穴已满！请先建造更多「温暖巢穴」。',
        });
      }
      return false;
    }
    if (this.food < BREED_FOOD_COST) {
      if (manual) {
        this.events.push({
          type: 'toast',
          text: `食物不足！繁衍新仓鼠需要 ${BREED_FOOD_COST} 食物。`,
        });
      }
      return false;
    }
    this.spendFood(BREED_FOOD_COST);
    let sx = this.centerGx;
    let sy = this.centerGy;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (this.grid[y][x].room === 'nest') {
          sx = x;
          sy = y;
        }
      }
    }
    const h = this.spawnHamster(sx, sy);
    const coatName = HAMSTER_COATS[h.coat]?.name ?? '';
    this.events.push({
      type: 'breed',
      gx: sx,
      gy: sy,
      icon: 'breed',
      text: `新仓鼠「${h.name}」(${coatName})加入地下城！`,
    });
    return true;
  }

  public getHamsterById(id: number): HamsterEntity | null {
    return this.hamsters.find((h) => h.id === id) ?? null;
  }

  public petHamster(id: number): boolean {
    const h = this.getHamsterById(id);
    if (!h) return false;
    h.mood = Math.min(100, h.mood + 15);
    h.reactionType = Math.random() < 0.5 ? 'happy' : 'spin';
    h.reactionTimer = 0.85;
    h.isSleeping = false;
    this.events.push({
      type: 'pet',
      hamsterId: h.id,
      x: h.x,
      y: h.y,
      icon: 'pet',
      text: `${h.name}好开心！`,
    });
    return true;
  }

  public feedHamster(id: number): { ok: boolean; reason?: string } {
    const h = this.getHamsterById(id);
    if (!h) return { ok: false, reason: '未找到仓鼠' };
    if (this.food < SNACK_FOOD_COST) {
      this.events.push({
        type: 'toast',
        icon: 'basket',
        text: `食物不足！投喂小零食需要 ${SNACK_FOOD_COST} 食物。`,
      });
      return { ok: false, reason: '食物不足' };
    }
    this.spendFood(SNACK_FOOD_COST);
    h.satiety = Math.min(100, h.satiety + 26);
    h.hunger = Math.max(0, 100 - h.satiety);
    h.mood = Math.min(100, h.mood + 12);
    h.boostTimer = SNACK_BOOST_SEC;
    h.reactionType = 'eat';
    h.reactionTimer = 0.9;
    h.isSleeping = false;
    this.events.push({
      type: 'feed',
      hamsterId: h.id,
      x: h.x,
      y: h.y,
      icon: 'boost',
      text: `${h.name}干劲满满！`,
    });
    return { ok: true };
  }

  private spawnHamster(gx: number, gy: number, forcedCoat?: HamsterCoatId): HamsterEntity {
    const id = this.nextHamsterId++;
    const name = this.pickUniqueHamsterName();
    const personality =
      HAMSTER_PERSONALITIES[Math.floor(Math.random() * HAMSTER_PERSONALITIES.length)];
    const coat =
      forcedCoat ??
      pickHamsterCoat(
        this.hamsters.map((existing) => existing.coat),
        this.rng
      );
    const accessory = pickHamsterAccessory(
      this.hamsters.map((existing) => existing.accessory),
      this.rng
    );
    const satiety = 82 + Math.floor(this.rng() * 14);
    const mood = 78 + Math.floor(this.rng() * 16);
    const h: HamsterEntity = {
      id,
      name,
      personality,
      coat,
      accessory,
      role: 'auto',
      x: (gx + 0.5) * TILE_SIZE,
      y: (gy + 0.5) * TILE_SIZE,
      gx,
      gy,
      facingRight: true,
      task: 'idle',
      targetGx: gx,
      targetGy: gy,
      path: [],
      carryingFood: 0,
      carryingKind: null,
      carryingSeedCrop: null,
      carryingWater: false,
      carryingLabel: null,
      pendingPlotGx: -1,
      pendingPlotGy: -1,
      foodItemId: null,
      satiety,
      mood,
      boostTimer: 0,
      reactionTimer: 0,
      reactionType: null,
      hunger: 100 - satiety,
      idleTimer: 0.2 + this.rng() * 0.4,
      digTickTimer: 0,
      playTimer: 0,
      furTint: HAMSTER_TINTS[(id - 1) % HAMSTER_TINTS.length],
      isSleeping: false,
      stuckTimer: 0,
      lastGx: gx,
      lastGy: gy,
    };
    this.hamsters.push(h);
    return h;
  }

  private spawnGroundFood(gx: number, gy: number, kind: 'seed' | 'berry', amount: number, label?: string): void {
    this.groundFoods.push({
      id: this.nextFoodId++,
      gx,
      gy,
      kind,
      amount,
      claimedBy: null,
      label,
    });
  }

  public step(rawDt: number): void {
    // Clamp rawDt so background tab switch never causes runaway ticks
    const dt = Math.min(rawDt, 0.1) * this.speedMultiplier;
    if (dt <= 0) return;

    // 1. Day & Season progression
    this.dayTimer += dt;
    if (this.dayTimer >= DAY_DURATION_SEC) {
      this.dayTimer -= DAY_DURATION_SEC;
      this.day++;
      const newSeasonIdx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
      if (newSeasonIdx !== this.seasonIndex) {
        this.seasonIndex = newSeasonIdx;
        const sc = SEASON_CONFIG[this.season];
        this.events.push({
          type: 'season_change',
          icon: sc.icon,
          text: sc.banner,
        });
      }
    }

    // 2. Colony food consumption (every 6 seconds)
    this.foodConsumeTimer += dt;
    if (this.foodConsumeTimer >= 6.0) {
      this.foodConsumeTimer -= 6.0;
      const sc = SEASON_CONFIG[this.season];
      let mult = sc.consumeMult;
      if (this.season === 'winter' && this.hasRelic('ancient_hearth')) {
        mult = 1 + (mult - 1) * 0.5;
      }
      const consumed = this.hamsters.length * 0.35 * mult;
      const hadFood = this.food >= consumed;
      this.spendFood(Math.min(this.food, consumed));
      for (const h of this.hamsters) {
        if (hadFood) {
          h.satiety = Math.min(100, h.satiety + 3.5);
        } else {
          h.satiety = Math.max(12, h.satiety - 7);
          h.mood = Math.max(20, h.mood - 4);
        }
        h.hunger = Math.max(0, 100 - h.satiety);
      }

      if (this.lowFoodWarnCooldown > 0) this.lowFoodWarnCooldown -= 6;
      if (this.food < 5 && this.lowFoodWarnCooldown <= 0) {
        this.lowFoodWarnCooldown = 40;
        this.events.push({
          type: 'toast',
          icon: 'basket',
          text: '粮食储备告急！请收获农作物、挖掘泥土或在「王国-农业」中进行应急觅食。',
        });
      }
    }

    // 3. Seasonal wild food sprouting
    this.sproutTimer += dt;
    if (this.sproutTimer >= 7.5) {
      this.sproutTimer -= 7.5;
      const sc = SEASON_CONFIG[this.season];
      if (sc.sproutChance > 0 && this.groundFoods.length < 14 && this.rng() < sc.sproutChance) {
        const candidates: Array<{ gx: number; gy: number }> = [];
        for (let y = 1; y < GRID_H - 1; y++) {
          for (let x = 1; x < GRID_W - 1; x++) {
            const c = this.grid[y][x];
            if (c.type === 'floor' && c.room === 'none' && c.decor === null && c.biomeResource !== 'water') {
              const adjDirt = DIRS.some((d) => {
                const n = this.getCell(x + d.dx, y + d.dy);
                return n && n.type === 'dirt';
              });
              if (adjDirt) candidates.push({ gx: x, gy: y });
            }
          }
        }
        if (candidates.length > 0) {
          const pick = candidates[Math.floor(this.rng() * candidates.length)];
          const kind = this.rng() < 0.5 ? 'berry' : 'seed';
          this.spawnGroundFood(pick.gx, pick.gy, kind, kind === 'berry' ? 4 : 3);
        }
      }
    }

    // 4. Gentle automatic breeding
    this.autoBreedTimer += dt;
    if (this.autoBreedTimer >= 22.0) {
      this.autoBreedTimer -= 22.0;
      if (
        this.season !== 'winter' &&
        this.hamsters.length < this.maxHamsters &&
        this.food >= Math.max(BREED_FOOD_COST + 6, this.maxFood * 0.65)
      ) {
        this.triggerBreed(false);
      }
    }

    // 4.5. Underground Sprout Garden passive growth
    const passiveGardenRate = this.season === 'winter' ? 0.018 : 0.026;
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        const c = this.grid[y][x];
        if (c.room === 'garden') {
          c.gardenGrowth += dt * passiveGardenRate;
          if (c.gardenGrowth >= 1) {
            this.harvestGarden(c, null);
          }
        }
      }
    }

    // 4.6. Batched Ecology & Agriculture Tick (every 0.65s game time to avoid per-frame grid scan)
    this.ecologyTickTimer += dt;
    if (this.ecologyTickTimer >= 0.65) {
      const ecoDt = this.ecologyTickTimer;
      this.ecologyTickTimer = 0;
      stepEcologyTick(this, ecoDt);
      stepCritters(this, ecoDt, this.rng);
    }

    // 4.7. Achievement & Progression check (every 1.8s game time)
    this.achievementTimer += dt;
    if (this.achievementTimer >= 1.8) {
      this.achievementTimer = 0;
      evaluateProgressionAndAchievements(this);
    }

    // 4.8. Random Ecological Events (paced ~52s game time so never spammy)
    if (!this.activeEcoEvent) {
      this.ecoEventTimer -= dt;
      if (this.ecoEventTimer <= 0) {
        this.ecoEventTimer = 50 + this.rng() * 24;
        if (this.day >= 2 || this.dugTiles >= 4) {
          tryTriggerEcoEvent(this, this.rng);
        }
      }
    }

    // 5. Update every hamster AI & timers
    for (const h of this.hamsters) {
      if (h.boostTimer > 0) {
        h.boostTimer = Math.max(0, h.boostTimer - rawDt);
      }
      if (h.reactionTimer > 0) {
        h.reactionTimer = Math.max(0, h.reactionTimer - rawDt);
        if (h.reactionTimer <= 0) {
          h.reactionType = null;
        }
      }
      h.satiety = Math.max(15, h.satiety - dt * 0.22);
      h.hunger = Math.max(0, 100 - h.satiety);
      const decorRate = this.getNearbyDecorMoodRate(h.gx, h.gy);
      const nearLight = this.isNearLantern(h.gx, h.gy);
      if (nearLight || decorRate > 0) {
        h.mood = Math.min(100, h.mood + dt * ((nearLight ? 0.45 : 0) + decorRate));
      } else {
        h.mood = Math.max(45, h.mood - dt * 0.12);
      }
      this.updateHamster(h, dt);
    }
  }

  private releaseHamsterClaims(h: HamsterEntity): void {
    if (h.foodItemId !== null) {
      const gf = this.groundFoods.find((f) => f.id === h.foodItemId);
      if (gf && gf.claimedBy === h.id) gf.claimedBy = null;
      h.foodItemId = null;
    }
    const tCell = this.getCell(h.targetGx, h.targetGy);
    if (tCell) {
      if (tCell.crafterId === h.id) tCell.crafterId = null;
      if (tCell.gardenTenderId === h.id) tCell.gardenTenderId = null;
      if (tCell.biomeGathererId === h.id) tCell.biomeGathererId = null;
      if (tCell.crop && tCell.crop.assignedHamsterId === h.id) {
        tCell.crop.assignedHamsterId = null;
      }
    }
    if (h.pendingPlotGx >= 0 && h.pendingPlotGy >= 0) {
      const pCell = this.getCell(h.pendingPlotGx, h.pendingPlotGy);
      if (pCell?.crop && pCell.crop.assignedHamsterId === h.id) {
        pCell.crop.assignedHamsterId = null;
      }
      h.pendingPlotGx = -1;
      h.pendingPlotGy = -1;
    }
    h.carryingWater = false;
    h.carryingSeedCrop = null;
  }

  private harvestGarden(cell: TileCell, tender: HamsterEntity | null): void {
    cell.gardenGrowth = 0.12;
    const kind: 'seed' | 'berry' = this.rng() < 0.56 ? 'berry' : 'seed';
    const amount = Math.max(2, Math.round(3 * this.yieldMultiplier));
    this.addFood(kind, amount);

    for (const h of this.hamsters) {
      if (Math.hypot(h.gx - cell.gx, h.gy - cell.gy) <= 3.6) {
        h.mood = Math.min(100, h.mood + 5);
      }
    }
    if (tender) {
      tender.mood = Math.min(100, tender.mood + 6);
    }

    this.events.push({
      type: 'garden_harvest',
      gx: cell.gx,
      gy: cell.gy,
      amount,
      icon: 'garden',
      text: `+${amount} ${kind === 'berry' ? '嫩芽浆果' : '三叶草籽'}`,
      color: '#b4f596',
    });
  }

  private updateHamster(h: HamsterEntity, dt: number): void {
    const lanternBonus = this.isNearLantern(h.gx, h.gy) ? 1.15 : 1.0;
    const boostBonus = h.boostTimer > 0 ? 1.65 : 1.0;
    const moodBonus = h.mood >= 80 ? 1.08 : 1.0;
    const moveSpeed = 108 * this.moveSpeedMultiplier * lanternBonus * boostBonus * moodBonus;
    const personalDigSpeed = this.digSpeedMultiplier * boostBonus * moodBonus;

    // Move along path if any
    if (h.path.length > 0) {
      const next = h.path[0];
      // Guard against walking through newly unwalkable tiles
      if (!this.isWalkable(next.gx, next.gy)) {
        this.releaseHamsterClaims(h);
        h.path = [];
        h.task = 'idle';
        h.idleTimer = 0.25;
        return;
      }
      const tx = (next.gx + 0.5) * TILE_SIZE;
      const ty = (next.gy + 0.5) * TILE_SIZE;
      const dx = tx - h.x;
      const dy = ty - h.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > 1) {
        h.facingRight = dx > 0;
      }
      if (dist <= moveSpeed * dt) {
        h.x = tx;
        h.y = ty;
        h.gx = next.gx;
        h.gy = next.gy;
        h.path.shift();
        h.stuckTimer = 0;
      } else {
        h.x += (dx / dist) * moveSpeed * dt;
        h.y += (dy / dist) * moveSpeed * dt;
      }
      return;
    }

    // Anti-stuck watchdog for active tasks
    if (h.task !== 'idle' && h.task !== 'wander') {
      if (h.gx === h.lastGx && h.gy === h.lastGy) {
        h.stuckTimer += dt;
        if (h.stuckTimer > 14) {
          this.releaseHamsterClaims(h);
          h.task = 'idle';
          h.idleTimer = 0.2;
          h.stuckTimer = 0;
          return;
        }
      } else {
        h.lastGx = h.gx;
        h.lastGy = h.gy;
        h.stuckTimer = 0;
      }
    }

    // --- Real Farming Workflow: Fetch Seed -> Sow Crop ---
    if (h.task === 'fetch_seed') {
      const pCell = this.getCell(h.pendingPlotGx, h.pendingPlotGy);
      if (!pCell || !pCell.crop || pCell.crop.planted) {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
        return;
      }
      const cropType = pCell.crop.desiredCrop;
      if ((this.seedStock[cropType] ?? 0) > 0) {
        this.seedStock[cropType] -= 1;
      }
      h.carryingSeedCrop = cropType;
      h.carryingLabel = `${CROP_CONFIG[cropType].name}种`;
      const path = this.findPath(h.gx, h.gy, pCell.gx, pCell.gy, false);
      if (path) {
        h.task = 'sow_crop';
        h.targetGx = pCell.gx;
        h.targetGy = pCell.gy;
        h.path = path;
      } else {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
      }
      return;
    }

    if (h.task === 'sow_crop') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || !target.crop || target.crop.planted) {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
        return;
      }
      const cropType = h.carryingSeedCrop ?? target.crop.desiredCrop;
      target.crop.cropType = cropType;
      target.crop.variety =
        cropType === 'sunflower' ? rollSunflowerVariety(this, target, this.rng) : undefined;
      target.crop.planted = true;
      target.crop.growth = 0.02;
      target.crop.stage = 0;
      target.crop.assignedHamsterId = null;
      h.carryingSeedCrop = null;
      h.carryingLabel = null;
      h.pendingPlotGx = -1;
      h.pendingPlotGy = -1;
      h.mood = Math.min(100, h.mood + 3);
      this.events.push({
        type: 'crop_sow',
        gx: target.gx,
        gy: target.gy,
        crop: cropType,
        text: `播下${CROP_CONFIG[cropType].name}`,
      });
      h.task = 'idle';
      h.idleTimer = 0.25;
      return;
    }

    if (h.task === 'water_crop') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || !target.crop || !target.crop.planted) {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
        return;
      }
      h.playTimer -= dt;
      h.digTickTimer += dt;
      if (h.digTickTimer >= 0.45) {
        h.digTickTimer = 0;
        this.events.push({ type: 'crop_water', gx: target.gx, gy: target.gy, hamsterId: h.id });
      }
      if (h.playTimer <= 0) {
        target.crop.water = 1.0;
        this.water = Math.max(0, this.water - 1.2);
        target.crop.assignedHamsterId = null;
        h.carryingWater = false;
        h.mood = Math.min(100, h.mood + 3);
        h.task = 'idle';
        h.idleTimer = 0.25;
      }
      return;
    }

    if (h.task === 'tend_crop') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || !target.crop || !target.crop.planted) {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
        return;
      }
      h.playTimer -= dt;
      target.crop.growth = Math.min(1, target.crop.growth + dt * 0.02);
      if (h.playTimer <= 0) {
        target.crop.careBuff = 26;
        target.crop.assignedHamsterId = null;
        h.mood = Math.min(100, h.mood + 5);
        h.reactionType = 'happy';
        h.reactionTimer = 0.55;
        h.task = 'idle';
        h.idleTimer = 0.3;
      }
      return;
    }

    if (h.task === 'harvest_crop') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || !target.crop || target.crop.stage < 5) {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
        return;
      }
      const crop = target.crop;
      const def = CROP_CONFIG[crop.cropType];
      const varMult =
        crop.cropType === 'sunflower' && crop.variety
          ? SUNFLOWER_VARIETIES[crop.variety].yieldMult
          : 1.0;
      const lvlBonus = target.roomLevel >= 3 ? 2 : target.roomLevel === 2 ? 1 : 0;
      const fertileBonus = target.room === 'plot_fertile' ? 1.2 : 1.0;
      const yieldAmt = Math.max(
        2,
        Math.round((def.yieldFood * varMult * fertileBonus + lvlBonus) * this.yieldMultiplier)
      );

      // Update counters & compendium
      this.cropsHarvested += 1;
      if (!this.seasonsHarvested.includes(this.season)) {
        this.seasonsHarvested.push(this.season);
      }
      if (crop.cropType === 'sunflower') {
        this.sunflowersHarvested += 1;
        const v = crop.variety ?? 'golden';
        this.unlockCompendium(`plant_sunflower_${v}`);
        if (v === 'sunrise') {
          this.sunriseFound = true;
          this.events.push({
            type: 'toast',
            icon: 'crop_sunflower',
            text: `哇！${h.name}收获了一株珍稀的「稀有日出向日葵」！`,
          });
        }
      } else {
        this.unlockCompendium(`plant_${crop.cropType}`);
        if (crop.cropType === 'mushroom' || crop.cropType === 'glow_mushroom') {
          this.mushroomsHarvested += 1;
        }
      }

      // Return seeds (+ seed cabinet bonus) & plant residue for compost!
      const cabBonus = this.seedCabinetLevelSum > 0 && this.rng() < 0.25 * this.seedCabinetLevelSum ? 1 : 0;
      this.seedStock[crop.cropType] = (this.seedStock[crop.cropType] ?? 0) + def.seedReturn + cabBonus;
      this.plantResidue = Math.min(60, this.plantResidue + 2);

      // Mood boost from strawberries / sunflowers / rare flowers
      if (def.moodBonus) {
        for (const other of this.hamsters) {
          if (Math.hypot(other.gx - target.gx, other.gy - target.gy) <= 4.5) {
            other.mood = Math.min(100, other.mood + def.moodBonus * 0.5);
          }
        }
        h.mood = Math.min(100, h.mood + def.moodBonus);
      }

      // Reset or multi-harvest (blueberry)
      crop.harvestCount += 1;
      crop.assignedHamsterId = null;
      if (def.multiHarvest) {
        crop.growth = 0.62;
        crop.stage = 3;
      } else {
        crop.planted = false;
        crop.growth = 0;
        crop.stage = 0;
      }

      const label =
        crop.cropType === 'sunflower' && crop.variety
          ? SUNFLOWER_VARIETIES[crop.variety].name
          : def.name;
      this.events.push({
        type: 'crop_harvest',
        gx: target.gx,
        gy: target.gy,
        crop: crop.cropType,
        variety: crop.variety,
        amount: yieldAmt,
        text: `收获${label}!`,
        color: '#ffe588',
      });

      // Now hamster physically carries the harvested crop back to storage!
      h.carryingFood = yieldAmt;
      h.carryingKind = def.yieldKind;
      h.carryingLabel = label;
      const drop = this.findNearestStorage(h.gx, h.gy);
      const path = this.findPath(h.gx, h.gy, drop.gx, drop.gy, false);
      if (path) {
        h.task = 'haul';
        h.targetGx = drop.gx;
        h.targetGy = drop.gy;
        h.path = path;
      } else {
        this.addFood(def.yieldKind, yieldAmt);
        h.carryingFood = 0;
        h.carryingKind = null;
        h.carryingLabel = null;
        h.task = 'idle';
      }
      return;
    }

    // --- Biome Gathering ---
    if (h.task === 'gather_biome') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || !target.biomeResource || target.biomeRegrowTimer > 0) {
        this.releaseHamsterClaims(h);
        h.task = 'idle';
        return;
      }
      h.playTimer -= dt;
      if (h.playTimer > 0) return;

      const res = target.biomeResource;
      target.biomeGathererId = null;

      let foodAmt = 0;
      let foodKind: 'seed' | 'berry' = 'berry';
      let label = '自然物产';

      if (res === 'mushroom' || res === 'glow_mushroom' || res === 'rare_mushroom') {
        foodAmt = res === 'rare_mushroom' ? 6 : 4;
        foodKind = 'berry';
        label = res === 'glow_mushroom' ? '发光蘑菇' : res === 'rare_mushroom' ? '彩色珍菇' : '野生蘑菇';
        target.biomeRegrowTimer = 38;
        this.mushroomsHarvested += 1;
        this.seedStock[res === 'glow_mushroom' ? 'glow_mushroom' : 'mushroom'] += 1;
        this.unlockCompendium(res === 'glow_mushroom' ? 'plant_glow_mushroom' : 'plant_mushroom');
      } else if (res === 'roots') {
        foodAmt = 5;
        foodKind = 'seed';
        label = '古树坚果';
        target.biomeRegrowTimer = 42;
        this.plantResidue = Math.min(60, this.plantResidue + 3);
      } else if (res === 'wildflower') {
        foodAmt = 4;
        foodKind = 'berry';
        label = '花园野果';
        target.biomeRegrowTimer = 36;
        if (this.rng() < 0.22) this.seedStock.rare_flower += 1;
        else this.seedStock.strawberry += 1;
      } else if (res === 'wild_sunflower') {
        foodAmt = 7;
        foodKind = 'seed';
        label = '野生向日葵';
        target.biomeRegrowTimer = 46;
        this.seedStock.sunflower += 2;
        this.sunflowersHarvested += 1;
        this.unlockCompendium('plant_sunflower_golden');
      } else if (res.startsWith('crystal_')) {
        const cType = res.replace('crystal_', '') as CrystalType;
        this.crystals[cType] = (this.crystals[cType] ?? 0) + 1;
        this.unlockCompendium(res);
        target.biomeResource = null;
        this.events.push({
          type: 'biome_gathered',
          gx: target.gx,
          gy: target.gy,
          icon: 'biome_crystal',
          text: `采集${CRYSTAL_CONFIG[cType].name}！`,
          color: CRYSTAL_CONFIG[cType].hex,
        });
        h.mood = Math.min(100, h.mood + 8);
        h.task = 'idle';
        h.idleTimer = 0.3;
        return;
      } else if (res === 'ruin_pillar' || res === 'ruin_pot') {
        target.biomeResource = null;
        this.seedStock.rare_flower += 1;
        this.seedStock.sunflower += 2;
        this.addFood('seed', 5);
        this.unlockCompendium('relic_stone_diary');
        this.events.push({
          type: 'biome_gathered',
          gx: target.gx,
          gy: target.gy,
          icon: 'biome_ruins',
          text: '发掘远古陶罐！+稀有种子',
          color: '#ffe599',
        });
        h.task = 'idle';
        h.idleTimer = 0.35;
        return;
      }

      if (foodAmt > 0) {
        h.carryingFood = foodAmt;
        h.carryingKind = foodKind;
        h.carryingLabel = label;
        const drop = this.findNearestStorage(h.gx, h.gy);
        const path = this.findPath(h.gx, h.gy, drop.gx, drop.gy, false);
        if (path) {
          h.task = 'haul';
          h.targetGx = drop.gx;
          h.targetGy = drop.gy;
          h.path = path;
        } else {
          this.addFood(foodKind, foodAmt);
          h.carryingFood = 0;
          h.carryingKind = null;
          h.carryingLabel = null;
          h.task = 'idle';
        }
      } else {
        h.task = 'idle';
      }
      return;
    }

    // --- Cozy Life Behaviors ---
    if (
      h.task === 'sniff_plant' ||
      h.task === 'rest_flower' ||
      h.task === 'eat_mushroom' ||
      h.task === 'chase_firefly' ||
      h.task === 'nap_sun'
    ) {
      if (h.task === 'nap_sun') h.isSleeping = true;
      h.playTimer -= dt;
      h.mood = Math.min(100, h.mood + dt * 3.8);
      if (h.task === 'eat_mushroom') h.satiety = Math.min(100, h.satiety + dt * 4);
      if (h.playTimer <= 0 || this.hasUrgentWork()) {
        h.isSleeping = false;
        h.playTimer = 0;
        h.task = 'idle';
        h.idleTimer = 0.35;
      }
      return;
    }

    // --- Existing Core Tasks (haul, dig, explore, craft, tend_garden, play_wheel, wander) ---
    if (h.task === 'haul') {
      if (h.carryingFood > 0) {
        const kind = h.carryingKind ?? 'seed';
        const added = Math.max(1, Math.round(h.carryingFood * this.yieldMultiplier));
        this.addFood(kind, added);
        const lbl = h.carryingLabel ?? (kind === 'berry' ? '浆果' : '葵花籽');
        this.events.push({
          type: 'deposit',
          gx: h.gx,
          gy: h.gy,
          amount: added,
          text: `+${added} ${lbl}`,
          color: kind === 'berry' ? '#ff9d8f' : '#ffe28a',
        });
        h.carryingFood = 0;
        h.carryingKind = null;
        h.carryingLabel = null;
        h.task = 'idle';
        h.idleTimer = 0.25;
        return;
      }

      const idx = this.groundFoods.findIndex((f) => f.id === h.foodItemId);
      if (idx === -1) {
        h.foodItemId = null;
        h.task = 'idle';
        return;
      }
      const item = this.groundFoods[idx];
      this.groundFoods.splice(idx, 1);
      h.carryingFood = item.amount;
      h.carryingKind = item.kind;
      h.carryingLabel = item.label ?? null;
      h.foodItemId = null;
      this.events.push({ type: 'pickup', gx: h.gx, gy: h.gy });

      const drop = this.findNearestStorage(h.gx, h.gy);
      const path = this.findPath(h.gx, h.gy, drop.gx, drop.gy, false);
      if (path) {
        h.targetGx = drop.gx;
        h.targetGy = drop.gy;
        h.path = path;
      } else {
        this.addFood(h.carryingKind ?? 'seed', h.carryingFood);
        h.carryingFood = 0;
        h.carryingKind = null;
        h.carryingLabel = null;
        h.task = 'idle';
      }
      return;
    }

    if (h.task === 'dig') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || !target.markedForDig || (target.type !== 'dirt' && target.type !== 'rock')) {
        h.task = 'idle';
        return;
      }
      if (target.gx !== h.gx) {
        h.facingRight = target.gx > h.gx;
      }
      target.hp -= dt * personalDigSpeed;
      h.digTickTimer += dt;
      if (h.digTickTimer >= 0.35) {
        h.digTickTimer = 0;
        this.events.push({ type: 'dig_hit', gx: target.gx, gy: target.gy });
      }
      if (target.hp <= 0) {
        this.completeDig(target);
        h.task = 'idle';
        h.idleTimer = 0.12;
      }
      return;
    }

    if (h.task === 'explore') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || target.explored || (target.type !== 'ruin_pedestal' && target.type !== 'ruin_chest')) {
        h.task = 'idle';
        return;
      }
      target.exploreProgress += dt * 0.42 * personalDigSpeed;
      if (target.exploreProgress >= 1) {
        target.exploreProgress = 1;
        target.explored = true;
        this.grantNextRelic(target.gx, target.gy);
        h.task = 'idle';
        h.idleTimer = 0.35;
      }
      return;
    }

    if (h.task === 'craft') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || target.room !== 'craftshop' || !target.craftDecor) {
        h.task = 'idle';
        return;
      }
      const decor = target.craftDecor;
      const cfg = DECOR_CONFIG[decor];
      const craftSpeed = (1 / cfg.craftTime) * boostBonus * moodBonus * (1 + this.workshopCount * 0.12);
      target.craftProgress += dt * craftSpeed;
      h.digTickTimer += dt;
      if (h.digTickTimer >= 0.55) {
        h.digTickTimer = 0;
        this.events.push({ type: 'craft_tick', gx: target.gx, gy: target.gy, decor });
      }
      if (target.craftProgress >= 1) {
        target.craftProgress = 0;
        target.craftDecor = null;
        target.crafterId = null;
        this.decorInventory[decor] = (this.decorInventory[decor] ?? 0) + 1;
        this.decorCraftedCount++;
        h.mood = Math.min(100, h.mood + 8);
        h.reactionType = 'happy';
        h.reactionTimer = 0.7;
        this.events.push({
          type: 'craft_done',
          gx: target.gx,
          gy: target.gy,
          decor,
          icon: cfg.icon,
          text: `${h.name}制成了「${cfg.name}」！打开底部「装扮」即可摆放。`,
        });
        h.task = 'idle';
        h.idleTimer = 0.3;
      }
      return;
    }

    if (h.task === 'tend_garden') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || target.room !== 'garden') {
        h.task = 'idle';
        h.playTimer = 0;
        return;
      }
      target.gardenGrowth += dt * 0.15 * boostBonus * moodBonus;
      h.mood = Math.min(100, h.mood + dt * 2.8);
      h.playTimer -= dt;
      h.digTickTimer += dt;
      if (h.digTickTimer >= 0.62) {
        h.digTickTimer = 0;
        this.events.push({ type: 'garden_tend', gx: target.gx, gy: target.gy, hamsterId: h.id });
      }
      if (target.gardenGrowth >= 1) {
        this.harvestGarden(target, h);
        target.gardenTenderId = null;
        h.playTimer = 0;
        h.reactionType = 'happy';
        h.reactionTimer = 0.7;
        h.task = 'idle';
        h.idleTimer = 0.35;
      } else if (h.playTimer <= 0) {
        target.gardenTenderId = null;
        h.playTimer = 0;
        h.task = 'idle';
        h.idleTimer = 0.4;
      }
      return;
    }

    if (h.task === 'play_wheel') {
      const target = this.getCell(h.targetGx, h.targetGy);
      if (!target || target.decor !== 'hamster_wheel') {
        h.task = 'idle';
        h.playTimer = 0;
        return;
      }
      h.playTimer -= dt;
      h.mood = Math.min(100, h.mood + dt * 5.8);
      if (h.playTimer <= 0) {
        h.playTimer = 0;
        h.reactionType = 'happy';
        h.reactionTimer = 0.65;
        h.task = 'idle';
        h.idleTimer = 0.45;
      }
      return;
    }

    if (h.task === 'wander') {
      h.task = 'idle';
      if (this.rng() < 0.4) {
        h.isSleeping = true;
        h.idleTimer = 2.2 + this.rng() * 2.0;
      } else {
        h.isSleeping = false;
        h.idleTimer = 0.6 + this.rng() * 0.9;
      }
      return;
    }

    h.idleTimer -= dt;
    if (h.isSleeping && h.idleTimer > 0.4) {
      if (this.hasUrgentWork()) {
        h.isSleeping = false;
        h.idleTimer = 0;
      }
    }
    if (h.idleTimer > 0) return;

    h.isSleeping = false;
    this.assignTask(h);
  }

  private hasUrgentWork(): boolean {
    if (this.groundFoods.some((f) => f.claimedBy === null)) return true;
    if (this.craftQueue.length > 0 && this.hasFreeCraftshop()) return true;
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        const c = this.grid[y][x];
        if (c.markedForDig && (c.type === 'dirt' || c.type === 'rock')) return true;
        if (c.revealed && !c.explored && (c.type === 'ruin_pedestal' || c.type === 'ruin_chest')) {
          return true;
        }
        if (c.room === 'craftshop' && c.craftDecor !== null && c.crafterId === null) {
          return true;
        }
        if (
          c.crop &&
          c.crop.assignedHamsterId === null &&
          (!c.crop.planted || c.crop.stage >= 5 || (c.crop.water < 0.45 && this.water >= 1.2))
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private hasFreeCraftshop(): boolean {
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        const c = this.grid[y][x];
        if (c.room === 'craftshop' && c.crafterId === null) return true;
      }
    }
    return false;
  }

  private completeDig(cell: TileCell): void {
    const wasRock = cell.type === 'rock';
    cell.type = 'floor';
    cell.hp = 0;
    cell.markedForDig = false;
    cell.revealed = true;
    this.dugTiles++;

    this.events.push({ type: 'tile_dug', gx: cell.gx, gy: cell.gy });

    if (cell.hiddenFood) {
      const amt = wasRock ? 6 : cell.hiddenFood === 'berry' ? 4 : 3;
      this.spawnGroundFood(cell.gx, cell.gy, cell.hiddenFood, amt);
      cell.hiddenFood = null;
    }

    // Check biome discovery on this tile or adjacent tiles
    if (cell.biome !== 'none') {
      this.onBiomeTileRevealed(cell);
    }

    for (const d of DIRS) {
      const n = this.getCell(cell.gx + d.dx, cell.gy + d.dy);
      if (n && n.ruinId >= 0 && !n.revealed) {
        this.revealRuinChamber(n.ruinId);
      }
    }
  }

  private onBiomeTileRevealed(cell: TileCell): void {
    const biome = cell.biome;
    if (biome === 'none') return;
    if (!this.discoveredBiomes.includes(biome)) {
      this.discoveredBiomes.push(biome);
      this.unlockCompendium(`biome_${biome}`);
      const bcfg = BIOME_CONFIG[biome];
      this.events.push({
        type: 'biome_discovered',
        gx: cell.gx,
        gy: cell.gy,
        biome,
        icon: bcfg.icon,
        text: `「${bcfg.discoverTitle}」${bcfg.discoverText}`,
        isRuin: biome === 'sunlight_fissure' || biome === 'ancient_ruins' || biome === 'crystal_cavern',
      });

      // Gently open 2 adjacent tiles of the same biome so springs/sunlight fissures feel immediately magical!
      let opened = 0;
      for (const d of DIRS) {
        if (opened >= 2) break;
        const n = this.getCell(cell.gx + d.dx, cell.gy + d.dy);
        if (n && n.biome === biome && (n.type === 'dirt' || n.type === 'rock')) {
          n.type = 'floor';
          n.hp = 0;
          n.markedForDig = false;
          n.revealed = true;
          opened++;
        }
      }
    }
  }

  private revealRuinChamber(ruinId: number): void {
    let centerGx = this.centerGx;
    let centerGy = this.centerGy;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const c = this.grid[y][x];
        if (c.ruinId === ruinId) {
          c.revealed = true;
          if (c.type === 'ruin_pedestal' || c.type === 'ruin_chest') {
            centerGx = x;
            centerGy = y;
          }
        }
      }
    }
    if (!this.discoveredBiomes.includes('ancient_ruins')) {
      this.discoveredBiomes.push('ancient_ruins');
      this.unlockCompendium('biome_ancient_ruins');
    }
    this.events.push({
      type: 'ruin_revealed',
      gx: centerGx,
      gy: centerGy,
      icon: 'relic',
      text: '「发现远古遗迹」这里似乎曾经住着另一群仓鼠……',
      isRuin: true,
    });
  }

  private grantNextRelic(gx: number, gy: number): void {
    const nextRelic = RELICS.find((r) => !this.discoveredRelics.includes(r.id));
    if (nextRelic) {
      this.discoveredRelics.push(nextRelic.id);
      this.unlockCompendium(`relic_${nextRelic.id}`);
      const bonusFood = 10;
      this.addFood('seed', 5);
      this.addFood('berry', 5);
      this.seedStock.rare_flower += 1;
      this.events.push({
        type: 'relic_found',
        gx,
        gy,
        icon: nextRelic.icon,
        text: `发掘遗物「${nextRelic.name}」：${nextRelic.bonusText}！（+${bonusFood}食 · +1星露幽兰种）`,
        isRuin: true,
      });
    } else {
      const bonusFood = 18;
      this.addFood('seed', 9);
      this.addFood('berry', 9);
      this.seedStock.rare_flower += 1;
      this.events.push({
        type: 'relic_found',
        gx,
        gy,
        icon: 'relic',
        text: `发现远古储粮秘宝！获得 +${bonusFood} 食物与稀有花种！`,
        isRuin: true,
      });
    }
  }

  private assignTask(h: HamsterEntity): void {
    h.isSleeping = false;

    // Order task categories based on hamster role!
    const roleOrder: Record<
      HamsterRole,
      Array<'explore' | 'farm_harvest' | 'farm_sow' | 'farm_water' | 'haul' | 'dig' | 'gather' | 'farm_tend' | 'craft' | 'garden'>
    > = {
      auto: ['explore', 'farm_harvest', 'haul', 'dig', 'farm_sow', 'farm_water', 'gather', 'craft', 'farm_tend', 'garden'],
      farmer: ['farm_harvest', 'farm_sow', 'farm_water', 'farm_tend', 'haul', 'garden', 'gather', 'dig', 'explore', 'craft'],
      gatherer: ['gather', 'haul', 'farm_harvest', 'dig', 'explore', 'farm_sow', 'farm_water', 'garden', 'craft', 'farm_tend'],
      gardener: ['farm_water', 'farm_tend', 'garden', 'farm_harvest', 'farm_sow', 'gather', 'haul', 'craft', 'dig', 'explore'],
      hauler: ['haul', 'farm_harvest', 'gather', 'farm_sow', 'dig', 'farm_water', 'craft', 'garden', 'explore', 'farm_tend'],
      explorer: ['explore', 'dig', 'gather', 'haul', 'farm_harvest', 'farm_sow', 'farm_water', 'craft', 'garden', 'farm_tend'],
    };

    const categories = roleOrder[h.role] ?? roleOrder.auto;
    for (const cat of categories) {
      if (this.tryAssignCategory(h, cat)) return;
    }

    // Play on Mini Hamster Wheel
    if (this.rng() < 0.32) {
      const wheels: TileCell[] = [];
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.decor === 'hamster_wheel') {
            const occupied = this.hamsters.some(
              (other) => other.task === 'play_wheel' && other.targetGx === x && other.targetGy === y
            );
            if (!occupied) wheels.push(c);
          }
        }
      }
      if (wheels.length > 0) {
        const pick = wheels[Math.floor(this.rng() * wheels.length)];
        const path = this.findPath(h.gx, h.gy, pick.gx, pick.gy, false);
        if (path) {
          h.task = 'play_wheel';
          h.targetGx = pick.gx;
          h.targetGy = pick.gy;
          h.playTimer = 4.6 + this.rng() * 2.4;
          h.path = path;
          return;
        }
      }
    }

    // Cozy ecological life behaviors (nap in sunlight, rest in flowers, sniff plants, eat by mushrooms, chase fireflies)
    if (this.rng() < 0.45 && this.tryAssignCozyLifeBehavior(h)) {
      return;
    }

    // Spontaneous crafting when idle
    if (this.craftshopCount > 0 && this.totalDecorInventory < 2 && this.rng() < 0.28) {
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.room === 'craftshop' && c.crafterId === null && c.craftDecor === null) {
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path) {
              const autoDecor = DECOR_ORDER[Math.floor(this.rng() * DECOR_ORDER.length)];
              c.craftDecor = autoDecor;
              c.craftProgress = 0;
              c.crafterId = h.id;
              h.task = 'craft';
              h.targetGx = x;
              h.targetGy = y;
              h.path = path;
              return;
            }
          }
        }
      }
    }

    // Gentle wander
    const openTiles: Array<{ gx: number; gy: number }> = [];
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        if (this.isWalkable(x, y)) {
          openTiles.push({ gx: x, gy: y });
        }
      }
    }
    if (openTiles.length > 0) {
      const pick = openTiles[Math.floor(this.rng() * openTiles.length)];
      const path = this.findPath(h.gx, h.gy, pick.gx, pick.gy, false);
      if (path && path.length > 0) {
        h.task = 'wander';
        h.targetGx = pick.gx;
        h.targetGy = pick.gy;
        h.path = path;
        return;
      }
    }

    h.isSleeping = true;
    h.idleTimer = 2.0;
  }

  private tryAssignCozyLifeBehavior(h: HamsterEntity): boolean {
    const options: Array<{ gx: number; gy: number; task: HamsterEntity['task'] }> = [];
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        const c = this.grid[y][x];
        if (!c.revealed || !this.isWalkable(x, y)) continue;
        if (c.biome === 'sunlight_fissure') options.push({ gx: x, gy: y, task: 'nap_sun' });
        else if (c.biome === 'underground_garden') options.push({ gx: x, gy: y, task: 'rest_flower' });
        else if (c.biome === 'mushroom_grove') options.push({ gx: x, gy: y, task: 'eat_mushroom' });
        else if (c.crop && c.crop.planted && c.crop.stage >= 2) options.push({ gx: x, gy: y, task: 'sniff_plant' });
      }
    }
    for (const cr of this.critters) {
      if (cr.type === 'firefly' && this.isWalkable(cr.gx, cr.gy)) {
        options.push({ gx: cr.gx, gy: cr.gy, task: 'chase_firefly' });
      }
    }
    if (options.length === 0) return false;
    const pick = options[Math.floor(this.rng() * options.length)];
    const path = this.findPath(h.gx, h.gy, pick.gx, pick.gy, false);
    if (!path) return false;
    h.task = pick.task;
    h.targetGx = pick.gx;
    h.targetGy = pick.gy;
    h.playTimer = 3.2 + this.rng() * 2.2;
    h.path = path;
    return true;
  }

  private tryAssignCategory(
    h: HamsterEntity,
    cat:
      | 'explore'
      | 'farm_harvest'
      | 'farm_sow'
      | 'farm_water'
      | 'haul'
      | 'dig'
      | 'gather'
      | 'farm_tend'
      | 'craft'
      | 'garden'
  ): boolean {
    if (cat === 'explore') {
      let best: { gx: number; gy: number; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.grid[y][x];
          if (c.revealed && !c.explored && (c.type === 'ruin_pedestal' || c.type === 'ruin_chest')) {
            const claimed = this.hamsters.some(
              (o) => o.id !== h.id && o.task === 'explore' && o.targetGx === x && o.targetGy === y
            );
            if (claimed) continue;
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { gx: x, gy: y, path };
            }
          }
        }
      }
      if (best) {
        h.task = 'explore';
        h.targetGx = best.gx;
        h.targetGy = best.gy;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'farm_harvest') {
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.crop && c.crop.planted && c.crop.stage >= 5 && c.crop.assignedHamsterId === null) {
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { cell: c, path };
            }
          }
        }
      }
      if (best) {
        best.cell.crop!.assignedHamsterId = h.id;
        h.task = 'harvest_crop';
        h.targetGx = best.cell.gx;
        h.targetGy = best.cell.gy;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'farm_sow') {
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.crop && !c.crop.planted && c.crop.assignedHamsterId === null) {
            // Ensure we have seed or fallback for basic crops
            const desired = c.crop.desiredCrop;
            if (
              (this.seedStock[desired] ?? 0) <= 0 &&
              desired === 'rare_flower'
            ) {
              continue;
            }
            const seedSrc = this.findNearestSeedSource(h.gx, h.gy);
            const path = this.findPath(h.gx, h.gy, seedSrc.gx, seedSrc.gy, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { cell: c, path };
            }
          }
        }
      }
      if (best) {
        best.cell.crop!.assignedHamsterId = h.id;
        const seedSrc = this.findNearestSeedSource(h.gx, h.gy);
        h.task = 'fetch_seed';
        h.targetGx = seedSrc.gx;
        h.targetGy = seedSrc.gy;
        h.pendingPlotGx = best.cell.gx;
        h.pendingPlotGy = best.cell.gy;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'farm_water') {
      if (this.water < 1.2) return false;
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.crop && c.crop.planted && c.crop.water < 0.55 && c.crop.assignedHamsterId === null) {
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { cell: c, path };
            }
          }
        }
      }
      if (best) {
        best.cell.crop!.assignedHamsterId = h.id;
        h.task = 'water_crop';
        h.carryingWater = true;
        h.targetGx = best.cell.gx;
        h.targetGy = best.cell.gy;
        h.playTimer = 1.6;
        h.digTickTimer = 0.2;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'farm_tend') {
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (
            c.crop &&
            c.crop.planted &&
            c.crop.stage >= 1 &&
            c.crop.stage < 5 &&
            c.crop.careBuff <= 0 &&
            c.crop.assignedHamsterId === null
          ) {
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { cell: c, path };
            }
          }
        }
      }
      if (best) {
        best.cell.crop!.assignedHamsterId = h.id;
        h.task = 'tend_crop';
        h.targetGx = best.cell.gx;
        h.targetGy = best.cell.gy;
        h.playTimer = 2.4;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'haul') {
      let best: { item: GroundFood; path: Array<{ gx: number; gy: number }> } | null = null;
      for (const item of this.groundFoods) {
        if (item.claimedBy !== null) continue;
        const path = this.findPath(h.gx, h.gy, item.gx, item.gy, false);
        if (path && (!best || path.length < best.path.length)) {
          best = { item, path };
        }
      }
      if (best) {
        best.item.claimedBy = h.id;
        h.foodItemId = best.item.id;
        h.task = 'haul';
        h.targetGx = best.item.gx;
        h.targetGy = best.item.gy;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'dig') {
      let best: { gx: number; gy: number; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.markedForDig && (c.type === 'dirt' || c.type === 'rock')) {
            // Avoid piling more than 2 hamsters on the exact same dig tile
            const diggersHere = this.hamsters.filter(
              (o) => o.id !== h.id && o.task === 'dig' && o.targetGx === x && o.targetGy === y
            ).length;
            if (diggersHere >= 2) continue;
            const path = this.findPath(h.gx, h.gy, x, y, true);
            if (path && (!best || path.length < best.path.length)) {
              best = { gx: x, gy: y, path };
            }
          }
        }
      }
      if (best) {
        h.task = 'dig';
        h.targetGx = best.gx;
        h.targetGy = best.gy;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'gather') {
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (
            c.revealed &&
            c.type === 'floor' &&
            c.biomeResource &&
            c.biomeResource !== 'water' &&
            c.biomeRegrowTimer <= 0 &&
            c.biomeGathererId === null
          ) {
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { cell: c, path };
            }
          }
        }
      }
      if (best) {
        best.cell.biomeGathererId = h.id;
        h.task = 'gather_biome';
        h.targetGx = best.cell.gx;
        h.targetGy = best.cell.gy;
        h.playTimer = 1.6;
        h.path = best.path;
        return true;
      }
      return false;
    }

    if (cat === 'craft') {
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.room === 'craftshop' && c.crafterId === null) {
            if (c.craftDecor !== null || this.craftQueue.length > 0) {
              const path = this.findPath(h.gx, h.gy, x, y, false);
              if (path && (!best || path.length < best.path.length)) {
                best = { cell: c, path };
              }
            }
          }
        }
      }
      if (best) {
        const targetCell = best.cell;
        if (targetCell.craftDecor === null && this.craftQueue.length > 0) {
          targetCell.craftDecor = this.craftQueue.shift()!;
          targetCell.craftProgress = 0;
        }
        if (targetCell.craftDecor !== null) {
          targetCell.crafterId = h.id;
          h.task = 'craft';
          h.targetGx = targetCell.gx;
          h.targetGy = targetCell.gy;
          h.path = best.path;
          return true;
        }
      }
      return false;
    }

    if (cat === 'garden') {
      let best: { cell: TileCell; path: Array<{ gx: number; gy: number }> } | null = null;
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          const c = this.grid[y][x];
          if (c.room === 'garden' && c.gardenTenderId === null && c.gardenGrowth < 0.94) {
            const path = this.findPath(h.gx, h.gy, x, y, false);
            if (path && (!best || path.length < best.path.length)) {
              best = { cell: c, path };
            }
          }
        }
      }
      if (best) {
        best.cell.gardenTenderId = h.id;
        h.task = 'tend_garden';
        h.targetGx = best.cell.gx;
        h.targetGy = best.cell.gy;
        h.playTimer = 3.8 + this.rng() * 1.4;
        h.digTickTimer = 0.25;
        h.path = best.path;
        return true;
      }
      return false;
    }

    return false;
  }

  private findNearestSeedSource(gx: number, gy: number): { gx: number; gy: number } {
    let best = { gx: this.centerGx, gy: this.centerGy };
    let bestDist = Infinity;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const r = this.grid[y][x].room;
        if (r === 'seed_cabinet' || r === 'hall') {
          const d = Math.abs(x - gx) + Math.abs(y - gy);
          if (d < bestDist) {
            bestDist = d;
            best = { gx: x, gy: y };
          }
        }
      }
    }
    return best;
  }

  private findNearestStorage(gx: number, gy: number): { gx: number; gy: number } {
    let best = { gx: this.centerGx, gy: this.centerGy };
    let bestDist = Infinity;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const r = this.grid[y][x].room;
        if (r === 'granary' || r === 'hall') {
          const d = Math.abs(x - gx) + Math.abs(y - gy);
          if (d < bestDist) {
            bestDist = d;
            best = { gx: x, gy: y };
          }
        }
      }
    }
    return best;
  }

  public findPath(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    adjacentOnly: boolean
  ): Array<{ gx: number; gy: number }> | null {
    if (adjacentOnly) {
      if (Math.abs(sx - tx) + Math.abs(sy - ty) === 1) return [];
    } else if (sx === tx && sy === ty) {
      return [];
    }

    const total = GRID_W * GRID_H;
    const visited = new Uint8Array(total);
    const parent = new Int32Array(total).fill(-1);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const startIdx = sy * GRID_W + sx;
    visited[startIdx] = 1;
    queue[tail++] = startIdx;

    let goalIdx = -1;

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % GRID_W;
      const cy = (cur - cx) / GRID_W;

      for (const d of DIRS) {
        const nx = cx + d.dx;
        const ny = cy + d.dy;
        if (!this.inBounds(nx, ny)) continue;

        if (adjacentOnly && nx === tx && ny === ty) {
          goalIdx = cur;
          break;
        }
        const nIdx = ny * GRID_W + nx;
        if (visited[nIdx]) continue;
        if (!this.isWalkable(nx, ny)) continue;

        visited[nIdx] = 1;
        parent[nIdx] = cur;
        if (!adjacentOnly && nx === tx && ny === ty) {
          goalIdx = nIdx;
          break;
        }
        queue[tail++] = nIdx;
      }
      if (goalIdx !== -1) break;
    }

    if (goalIdx === -1) return null;

    const path: Array<{ gx: number; gy: number }> = [];
    let cur = goalIdx;
    while (cur !== startIdx && cur !== -1) {
      const cx = cur % GRID_W;
      const cy = (cur - cx) / GRID_W;
      path.push({ gx: cx, gy: cy });
      cur = parent[cur];
    }
    path.reverse();
    return path;
  }

  public serialize(): KingdomSaveData {
    const tiles: SerializedTile[] = [];
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const c = this.grid[y][x];
        const st: SerializedTile = {
          t: c.type,
          r: c.room,
          hp: Math.round(c.hp * 100) / 100,
          mhp: Math.round(c.maxHp * 100) / 100,
        };
        if (c.roomLevel > 1) st.rl = c.roomLevel;
        if (c.decor) st.dec = c.decor;
        if (c.markedForDig) st.mk = 1;
        if (c.revealed) st.rev = 1;
        if (c.explored) st.exp = 1;
        if (c.hiddenFood) st.hf = c.hiddenFood;
        if (c.ruinId >= 0) st.rid = c.ruinId;
        if (c.exploreProgress > 0) st.ep = Math.round(c.exploreProgress * 100) / 100;
        if (c.room === 'garden') st.gg = Math.round(c.gardenGrowth * 100) / 100;
        if (c.biome !== 'none') st.bm = c.biome;
        if (c.biomeId >= 0) st.bid = c.biomeId;
        if (c.biomeResource) st.br = c.biomeResource;
        if (c.biomeRegrowTimer > 0) st.brt = Math.round(c.biomeRegrowTimer);
        if (c.crop) {
          st.cr = {
            ct: c.crop.cropType,
            v: c.crop.variety,
            g: Math.round(c.crop.growth * 1000) / 1000,
            st: c.crop.stage,
            w: Math.round(c.crop.water * 100) / 100,
            f: Math.round(c.crop.fertility * 100) / 100,
            hc: c.crop.harvestCount || undefined,
            pl: c.crop.planted ? 1 : undefined,
            dc: c.crop.desiredCrop,
          };
        }
        tiles.push(st);
      }
    }

    return {
      schemaVersion: 2,
      savedAt: Date.now(),
      seeds: Math.round(this.seeds * 100) / 100,
      berries: Math.round(this.berries * 100) / 100,
      day: this.day,
      seasonIndex: this.seasonIndex,
      dayTimer: Math.round(this.dayTimer * 100) / 100,
      dugTiles: this.dugTiles,
      roomsBuilt: this.roomsBuilt,
      discoveredRelics: [...this.discoveredRelics],
      tiles,
      hamsters: this.hamsters.map((h) => ({
        id: h.id,
        name: h.name,
        personality: h.personality,
        coat: h.coat,
        accessory: h.accessory,
        role: h.role,
        gx: h.gx,
        gy: h.gy,
        satiety: Math.round(h.satiety),
        mood: Math.round(h.mood),
        boostTimer: Math.round(h.boostTimer * 10) / 10,
        furTint: h.furTint,
      })),
      groundFoods: this.groundFoods.map((f) => ({
        gx: f.gx,
        gy: f.gy,
        kind: f.kind,
        amount: f.amount,
      })),
      decorInventory: { ...this.decorInventory },
      craftQueue: [...this.craftQueue],
      decorCraftedCount: this.decorCraftedCount,
      decorsPlaced: this.decorsPlaced,
      water: Math.round(this.water * 10) / 10,
      compost: Math.round(this.compost * 10) / 10,
      plantResidue: Math.round(this.plantResidue * 10) / 10,
      crystals: { ...this.crystals },
      seedStock: { ...this.seedStock },
      discoveredBiomes: [...this.discoveredBiomes],
      compendium: { ...this.compendium },
      achievements: [...this.achievements],
      cropsHarvested: this.cropsHarvested,
      sunflowersHarvested: this.sunflowersHarvested,
      sunriseFound: this.sunriseFound,
      mushroomsHarvested: this.mushroomsHarvested,
      seasonsHarvested: [...this.seasonsHarvested],
      unlockedStage: this.unlockedStage,
    };
  }

  public hydrate(data: KingdomSaveData): boolean {
    if (
      !data ||
      (data.schemaVersion !== 1 && data.schemaVersion !== 2) ||
      !Array.isArray(data.tiles) ||
      data.tiles.length !== GRID_W * GRID_H
    ) {
      return false;
    }

    const isLegacyV1 = data.schemaVersion === 1;
    this.initNamePool();
    this.events = [];
    this.critters = [];
    this.activeEcoEvent = null;

    this.seeds = Number.isFinite(data.seeds) ? Math.max(0, data.seeds) : 12;
    this.berries = Number.isFinite(data.berries) ? Math.max(0, data.berries) : 10;
    this.day = Number.isFinite(data.day) && data.day >= 1 ? Math.floor(data.day) : 1;
    this.seasonIndex = Number.isFinite(data.seasonIndex) ? Math.max(0, Math.floor(data.seasonIndex)) : 0;
    this.dayTimer = Number.isFinite(data.dayTimer) ? Math.max(0, data.dayTimer) : 0;
    this.dugTiles = Number.isFinite(data.dugTiles) ? Math.max(0, Math.floor(data.dugTiles)) : 0;
    this.roomsBuilt = Number.isFinite(data.roomsBuilt) ? Math.max(0, Math.floor(data.roomsBuilt)) : 0;
    this.discoveredRelics = Array.isArray(data.discoveredRelics) ? [...data.discoveredRelics] : [];

    this.decorInventory = createEmptyDecorInventory();
    if (data.decorInventory && typeof data.decorInventory === 'object') {
      for (const k of DECOR_ORDER) {
        const val = data.decorInventory[k];
        if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
          this.decorInventory[k] = Math.floor(val);
        }
      }
    }
    this.craftQueue = Array.isArray(data.craftQueue)
      ? data.craftQueue.filter((k): k is DecorType => (DECOR_ORDER as string[]).includes(k))
      : [];
    this.decorCraftedCount = Number.isFinite(data.decorCraftedCount)
      ? Math.max(0, Math.floor(data.decorCraftedCount!))
      : 0;

    // v2 Ecology fields with safe defaults for v1 migration
    this.water = Number.isFinite(data.water) ? Math.max(0, data.water!) : 24;
    this.compost = Number.isFinite(data.compost) ? Math.max(0, data.compost!) : 6;
    this.plantResidue = Number.isFinite(data.plantResidue) ? Math.max(0, data.plantResidue!) : 0;
    this.crystals = createEmptyCrystals();
    if (data.crystals && typeof data.crystals === 'object') {
      for (const ck of CRYSTAL_ORDER) {
        const v = data.crystals[ck];
        if (typeof v === 'number' && Number.isFinite(v)) this.crystals[ck] = Math.max(0, Math.floor(v));
      }
    }
    this.seedStock = createInitialSeedStock();
    if (data.seedStock && typeof data.seedStock === 'object') {
      for (const ck of CROP_ORDER) {
        const v = data.seedStock[ck];
        if (typeof v === 'number' && Number.isFinite(v)) this.seedStock[ck] = Math.max(0, Math.floor(v));
      }
    }
    this.discoveredBiomes = Array.isArray(data.discoveredBiomes) ? [...data.discoveredBiomes] : [];
    this.compendium = data.compendium && typeof data.compendium === 'object' ? { ...data.compendium } : {};
    // Sync already-found relics into compendium
    for (const rid of this.discoveredRelics) {
      if (!this.compendium[`relic_${rid}`]?.unlocked) {
        this.compendium[`relic_${rid}`] = { unlocked: true, firstDay: this.day, count: 1 };
      }
    }
    this.achievements = Array.isArray(data.achievements) ? [...data.achievements] : [];
    this.cropsHarvested = Number.isFinite(data.cropsHarvested) ? Math.max(0, Math.floor(data.cropsHarvested!)) : 0;
    this.sunflowersHarvested = Number.isFinite(data.sunflowersHarvested)
      ? Math.max(0, Math.floor(data.sunflowersHarvested!))
      : 0;
    this.sunriseFound = Boolean(data.sunriseFound);
    this.mushroomsHarvested = Number.isFinite(data.mushroomsHarvested)
      ? Math.max(0, Math.floor(data.mushroomsHarvested!))
      : 0;
    this.seasonsHarvested = Array.isArray(data.seasonsHarvested) ? [...data.seasonsHarvested] : [];
    this.unlockedStage = Number.isFinite(data.unlockedStage)
      ? Math.max(1, Math.min(5, Math.floor(data.unlockedStage!)))
      : 1;

    let placedCount = 0;
    this.grid = [];
    for (let y = 0; y < GRID_H; y++) {
      const row: TileCell[] = [];
      for (let x = 0; x < GRID_W; x++) {
        const st = data.tiles[y * GRID_W + x];
        const dec = st.dec && (DECOR_ORDER as string[]).includes(st.dec) ? st.dec : null;
        if (dec) placedCount++;
        let crop: CropState | null = null;
        if (st.cr && isPlotRoom(st.r ?? 'none')) {
          crop = {
            cropType: st.cr.ct,
            variety: st.cr.v,
            growth: Number.isFinite(st.cr.g) ? Math.max(0, Math.min(1, st.cr.g)) : 0,
            stage: Number.isFinite(st.cr.st) ? Math.max(0, Math.min(5, st.cr.st)) : 0,
            water: Number.isFinite(st.cr.w) ? Math.max(0, Math.min(1, st.cr.w)) : 0.6,
            light: 0.4,
            fertility: Number.isFinite(st.cr.f) ? Math.max(0.25, Math.min(1, st.cr.f)) : 0.5,
            careBuff: 0,
            harvestCount: st.cr.hc ?? 0,
            planted: Boolean(st.cr.pl),
            desiredCrop: st.cr.dc ?? st.cr.ct,
            assignedHamsterId: null,
          };
        }
        row.push({
          gx: x,
          gy: y,
          type: st.t,
          room: st.r ?? 'none',
          roomLevel: Number.isFinite(st.rl) ? Math.max(1, Math.min(3, st.rl!)) : 1,
          decor: dec,
          hp: Number.isFinite(st.hp) ? st.hp : 0,
          maxHp: Number.isFinite(st.mhp) ? st.mhp : 1.6,
          markedForDig: Boolean(st.mk),
          revealed: Boolean(st.rev),
          explored: Boolean(st.exp),
          hiddenFood: st.hf ?? null,
          ruinId: typeof st.rid === 'number' ? st.rid : -1,
          exploreProgress: Number.isFinite(st.ep) ? st.ep! : 0,
          craftDecor: null,
          craftProgress: 0,
          crafterId: null,
          gardenGrowth: Number.isFinite(st.gg) ? st.gg! : st.r === 'garden' ? 0.35 : 0,
          gardenTenderId: null,
          biome: st.bm ?? 'none',
          biomeId: typeof st.bid === 'number' ? st.bid : -1,
          biomeResource: st.br ?? null,
          biomeRegrowTimer: Number.isFinite(st.brt) ? Math.max(0, st.brt!) : 0,
          biomeGathererId: null,
          crop,
        });
      }
      this.grid.push(row);
    }
    this.decorsPlaced = placedCount;

    // Legacy v1 Save Migration: safely inject new biomes ONLY into un-dug dirt/rock without touching existing base!
    if (isLegacyV1) {
      generateUndergroundBiomes(this, this.rng);
      evaluateProgressionAndAchievements(this);
    }

    this.hamsters = [];
    let maxId = 0;
    if (Array.isArray(data.hamsters) && data.hamsters.length > 0) {
      for (const sh of data.hamsters) {
        const id = Number.isFinite(sh.id) ? sh.id : ++maxId;
        if (id > maxId) maxId = id;
        const gx = Math.max(1, Math.min(GRID_W - 2, Number.isFinite(sh.gx) ? sh.gx : this.centerGx));
        const gy = Math.max(1, Math.min(GRID_H - 2, Number.isFinite(sh.gy) ? sh.gy : this.centerGy));
        const name = typeof sh.name === 'string' && sh.name.trim() ? sh.name : this.pickUniqueHamsterName();
        this.usedNames.add(name);
        const satiety = Number.isFinite(sh.satiety) ? Math.max(10, Math.min(100, sh.satiety)) : 80;
        const mood = Number.isFinite(sh.mood) ? Math.max(10, Math.min(100, sh.mood)) : 80;
        const role: HamsterRole =
          sh.role && sh.role in HAMSTER_ROLES ? sh.role : 'auto';
        this.hamsters.push({
          id,
          name,
          personality:
            typeof sh.personality === 'string' && sh.personality
              ? sh.personality
              : HAMSTER_PERSONALITIES[id % HAMSTER_PERSONALITIES.length],
          coat: isValidCoat(sh.coat) ? sh.coat : deterministicCoatForId(id),
          accessory: isValidAccessory(sh.accessory)
            ? sh.accessory
            : deterministicAccessoryForId(id),
          role,
          x: (gx + 0.5) * TILE_SIZE,
          y: (gy + 0.5) * TILE_SIZE,
          gx,
          gy,
          facingRight: true,
          task: 'idle',
          targetGx: gx,
          targetGy: gy,
          path: [],
          carryingFood: 0,
          carryingKind: null,
          carryingSeedCrop: null,
          carryingWater: false,
          carryingLabel: null,
          pendingPlotGx: -1,
          pendingPlotGy: -1,
          foodItemId: null,
          satiety,
          mood,
          boostTimer: Number.isFinite(sh.boostTimer) ? Math.max(0, sh.boostTimer) : 0,
          reactionTimer: 0,
          reactionType: null,
          hunger: 100 - satiety,
          idleTimer: 0.25 + Math.random() * 0.4,
          digTickTimer: 0,
          playTimer: 0,
          furTint: Number.isFinite(sh.furTint) ? sh.furTint : HAMSTER_TINTS[(id - 1) % HAMSTER_TINTS.length],
          isSleeping: false,
          stuckTimer: 0,
          lastGx: gx,
          lastGy: gy,
        });
      }
    } else {
      this.spawnHamster(this.centerGx, this.centerGy);
      maxId = 1;
    }
    this.nextHamsterId = maxId + 1;

    this.groundFoods = [];
    this.nextFoodId = 1;
    if (Array.isArray(data.groundFoods)) {
      for (const gf of data.groundFoods) {
        this.spawnGroundFood(gf.gx, gf.gy, gf.kind === 'berry' ? 'berry' : 'seed', gf.amount || 3);
      }
    }

    return true;
  }

  public drainEvents(): WorldEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }
}
