import type { IconName } from './icons';

export type TileType =
  | 'dirt'
  | 'rock'
  | 'floor'
  | 'ruin_floor'
  | 'ruin_pedestal'
  | 'ruin_chest';

export type BiomeType =
  | 'none'
  | 'mushroom_grove'
  | 'underground_spring'
  | 'ancient_roots'
  | 'underground_garden'
  | 'crystal_cavern'
  | 'ancient_ruins'
  | 'sunlight_fissure';

export type BiomeResourceType =
  | 'mushroom'
  | 'glow_mushroom'
  | 'rare_mushroom'
  | 'water'
  | 'roots'
  | 'wildflower'
  | 'crystal_blue'
  | 'crystal_purple'
  | 'crystal_pink'
  | 'crystal_gold'
  | 'ruin_pillar'
  | 'ruin_pot'
  | 'wild_sunflower';

export type AgriRoomType =
  | 'plot_basic'
  | 'plot_fertile'
  | 'plot_mushroom'
  | 'plot_berry'
  | 'plot_sunflower'
  | 'reservoir'
  | 'sprinkler'
  | 'grow_lamp'
  | 'seed_cabinet'
  | 'compost_bin';

export type BaseRoomType =
  | 'none'
  | 'hall'
  | 'granary'
  | 'nest'
  | 'workshop'
  | 'craftshop'
  | 'garden'
  | 'lantern';

export type RoomType = BaseRoomType | AgriRoomType;

export type DecorType =
  | 'mushroom_lamp'
  | 'woven_rug'
  | 'acorn_table'
  | 'berry_plant'
  | 'hamster_wheel';

export type ToolType =
  | 'select'
  | 'dig'
  | 'cancel'
  | 'decor'
  | Exclude<RoomType, 'none' | 'hall'>;

export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';

export type CropType =
  | 'sunflower'
  | 'carrot'
  | 'strawberry'
  | 'blueberry'
  | 'wheat'
  | 'mushroom'
  | 'glow_mushroom'
  | 'pumpkin'
  | 'clover'
  | 'rare_flower';

export type SunflowerVariety = 'golden' | 'cream' | 'sunrise';

export type CrystalType = 'blue' | 'purple' | 'pink' | 'gold';

export type HamsterRole =
  | 'auto'
  | 'farmer'
  | 'gatherer'
  | 'gardener'
  | 'hauler'
  | 'explorer';

export type CritterType =
  | 'firefly'
  | 'butterfly'
  | 'earthworm'
  | 'snail'
  | 'beetle'
  | 'ladybug';

export type HamsterTaskType =
  | 'idle'
  | 'dig'
  | 'haul'
  | 'explore'
  | 'craft'
  | 'tend_garden'
  | 'play_wheel'
  | 'wander'
  | 'fetch_seed'
  | 'sow_crop'
  | 'water_crop'
  | 'tend_crop'
  | 'harvest_crop'
  | 'gather_biome'
  | 'sniff_plant'
  | 'rest_flower'
  | 'eat_mushroom'
  | 'chase_firefly'
  | 'nap_sun';

export interface CropState {
  cropType: CropType;
  variety?: SunflowerVariety;
  /** 0..1 overall growth progress; 1 = ready to harvest (stage 5) */
  growth: number;
  /** 0:播种 1:发芽 2:幼苗 3:成长 4:成熟 5:收获 */
  stage: number;
  /** 0..1 current moisture */
  water: number;
  /** 0..1 effective light level (cached from environment) */
  light: number;
  /** 0..1 soil fertility (cached from plot + compost + clover + earthworms) */
  fertility: number;
  /** Remaining seconds of hamster care buff */
  careBuff: number;
  /** Number of times harvested (for multi-harvest crops like blueberry) */
  harvestCount: number;
  /** Whether a hamster has already sown the seed (false = awaiting seed delivery) */
  planted: boolean;
  /** Desired crop to replant automatically */
  desiredCrop: CropType;
  /** Hamster currently assigned to work on this plot */
  assignedHamsterId: number | null;
}

export interface TileCell {
  gx: number;
  gy: number;
  type: TileType;
  room: RoomType;
  /** Upgrade level for agriculture & expandable facilities (1..3) */
  roomLevel: number;
  /** Optional crafted decoration placed on an empty floor tile */
  decor: DecorType | null;
  hp: number;
  maxHp: number;
  markedForDig: boolean;
  /** Whether a ruin/biome tile has been revealed by digging */
  revealed: boolean;
  /** Whether a ruin pedestal/chest has already been explored */
  explored: boolean;
  /** Optional hidden food inside dirt/rock */
  hiddenFood: 'seed' | 'berry' | null;
  /** Optional ruin chamber id */
  ruinId: number;
  /** Exploration progress 0..1 */
  exploreProgress: number;
  /** Active crafting item & progress 0..1 on a craftshop tile */
  craftDecor: DecorType | null;
  craftProgress: number;
  crafterId: number | null;
  /** Sprout Garden growth progress 0..1 and assigned tending hamster id */
  gardenGrowth: number;
  gardenTenderId: number | null;
  /** Underground biome identity */
  biome: BiomeType;
  biomeId: number;
  biomeResource: BiomeResourceType | null;
  /** Regrowth timer in seconds when biomeResource was harvested (0 = ready) */
  biomeRegrowTimer: number;
  /** Hamster currently assigned to gather this biome resource */
  biomeGathererId: number | null;
  /** Crop state when this tile is an agriculture plot */
  crop: CropState | null;
}

export interface GroundFood {
  id: number;
  gx: number;
  gy: number;
  kind: 'seed' | 'berry';
  amount: number;
  claimedBy: number | null;
  label?: string;
}

export type HamsterCoatId =
  | 'golden_pudding'
  | 'calico'
  | 'panda'
  | 'silver_fox'
  | 'caramel_pudding'
  | 'strawberry_cream'
  | 'cocoa_cookie'
  | 'snowball'
  | 'pure_white'
  | 'milk_tea';

export type HamsterAccessoryId =
  | 'none'
  | 'sprout'
  | 'flower_clip'
  | 'straw_hat'
  | 'scarf'
  | 'glasses'
  | 'bow'
  | 'explorer_hat';

export interface HamsterEntity {
  id: number;
  name: string;
  personality: string;
  coat: HamsterCoatId;
  accessory: HamsterAccessoryId;
  role: HamsterRole;
  x: number;
  y: number;
  gx: number;
  gy: number;
  facingRight: boolean;
  task: HamsterTaskType;
  targetGx: number;
  targetGy: number;
  path: Array<{ gx: number; gy: number }>;
  carryingFood: number;
  carryingKind: 'seed' | 'berry' | null;
  carryingSeedCrop: CropType | null;
  carryingWater: boolean;
  carryingLabel: string | null;
  /** Secondary target plot when fetching seed before sowing */
  pendingPlotGx: number;
  pendingPlotGy: number;
  foodItemId: number | null;
  /** Satiety 0 (hungry) .. 100 (full) */
  satiety: number;
  /** Mood 0 (gloomy) .. 100 (joyful) */
  mood: number;
  /** Remaining seconds of snack speed boost */
  boostTimer: number;
  /** Remaining seconds of cute click/pet/feed animation */
  reactionTimer: number;
  reactionType: 'happy' | 'spin' | 'eat' | null;
  hunger: number;
  idleTimer: number;
  digTickTimer: number;
  playTimer: number;
  furTint: number;
  isSleeping: boolean;
  /** Anti-stuck watchdog */
  stuckTimer: number;
  lastGx: number;
  lastGy: number;
}

export interface CritterEntity {
  id: number;
  type: CritterType;
  x: number;
  y: number;
  gx: number;
  gy: number;
  homeGx: number;
  homeGy: number;
  targetX: number;
  targetY: number;
  phase: number;
  speed: number;
  biome: BiomeType;
}

export interface RelicDef {
  id: string;
  name: string;
  icon: IconName;
  description: string;
  bonusText: string;
}

export interface DecorDef {
  id: DecorType;
  name: string;
  shortName: string;
  icon: IconName;
  textureKey: string;
  craftCost: number;
  craftTime: number;
  moodAura: number;
  shortEffect: string;
  desc: string;
  isFloorFlat: boolean;
  hasGlow: boolean;
  glowColor?: number;
  glowRadius?: number;
  playable?: boolean;
}

export type CompendiumCategory =
  | 'plants'
  | 'critters'
  | 'crystals'
  | 'biomes'
  | 'relics';

export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary';

export interface CompendiumEntryDef {
  id: string;
  category: CompendiumCategory;
  name: string;
  icon: IconName;
  rarity: RarityTier;
  desc: string;
  uses: string;
  hint: string;
}

export interface CompendiumRecord {
  unlocked: boolean;
  firstDay: number;
  count: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  icon: IconName;
  desc: string;
  rewardText: string;
  target: number;
}

export interface EcoEventChoice {
  label: string;
  resultHint: string;
}

export interface ActiveEcoEvent {
  id: string;
  title: string;
  desc: string;
  icon: IconName;
  choices: EcoEventChoice[];
}

export interface WorldEvent {
  type:
    | 'dig_hit'
    | 'tile_dug'
    | 'pickup'
    | 'deposit'
    | 'room_built'
    | 'room_upgraded'
    | 'craft_tick'
    | 'craft_done'
    | 'decor_placed'
    | 'decor_removed'
    | 'garden_tend'
    | 'garden_harvest'
    | 'crop_sow'
    | 'crop_water'
    | 'crop_harvest'
    | 'biome_discovered'
    | 'biome_gathered'
    | 'achievement_unlocked'
    | 'stage_unlocked'
    | 'eco_event'
    | 'breed'
    | 'season_change'
    | 'ruin_revealed'
    | 'relic_found'
    | 'pet'
    | 'feed'
    | 'toast';
  gx?: number;
  gy?: number;
  x?: number;
  y?: number;
  hamsterId?: number;
  decor?: DecorType;
  biome?: BiomeType;
  crop?: CropType;
  variety?: SunflowerVariety;
  ecoEvent?: ActiveEcoEvent;
  text?: string;
  subText?: string;
  icon?: IconName;
  amount?: number;
  color?: string;
  isRuin?: boolean;
}

export interface AudioSettings {
  muted: boolean;
  volume: number;
  ambienceEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled?: boolean;
  bgmVolume?: number;
  ambienceVolume?: number;
  sfxVolume?: number;
  uiSfxEnabled?: boolean;
  uiSfxVolume?: number;
  titleDynamicBg?: boolean;
  animationsEnabled?: boolean;
}

export interface SerializedCrop {
  ct: CropType;
  v?: SunflowerVariety;
  g: number;
  st: number;
  w: number;
  f: number;
  hc?: number;
  pl?: 1;
  dc?: CropType;
}

export interface SerializedTile {
  t: TileType;
  r: RoomType;
  rl?: number;
  dec?: DecorType;
  hp: number;
  mhp: number;
  mk?: 1;
  rev?: 1;
  exp?: 1;
  hf?: 'seed' | 'berry';
  rid?: number;
  ep?: number;
  gg?: number;
  bm?: BiomeType;
  bid?: number;
  br?: BiomeResourceType;
  brt?: number;
  cr?: SerializedCrop;
}

export interface SerializedHamster {
  id: number;
  name: string;
  personality: string;
  coat?: HamsterCoatId;
  accessory?: HamsterAccessoryId;
  role?: HamsterRole;
  gx: number;
  gy: number;
  satiety: number;
  mood: number;
  boostTimer: number;
  furTint: number;
}

export interface KingdomSaveData {
  schemaVersion: number;
  savedAt: number;
  seeds: number;
  berries: number;
  day: number;
  seasonIndex: number;
  dayTimer: number;
  dugTiles: number;
  roomsBuilt: number;
  discoveredRelics: string[];
  tiles: SerializedTile[];
  hamsters: SerializedHamster[];
  groundFoods: Array<{ gx: number; gy: number; kind: 'seed' | 'berry'; amount: number }>;
  decorInventory?: Partial<Record<DecorType, number>>;
  craftQueue?: DecorType[];
  decorCraftedCount?: number;
  decorsPlaced?: number;
  // v2 Ecology & Agriculture expansion fields
  water?: number;
  compost?: number;
  plantResidue?: number;
  crystals?: Partial<Record<CrystalType, number>>;
  seedStock?: Partial<Record<CropType, number>>;
  discoveredBiomes?: BiomeType[];
  compendium?: Record<string, CompendiumRecord>;
  achievements?: string[];
  cropsHarvested?: number;
  sunflowersHarvested?: number;
  sunriseFound?: boolean;
  mushroomsHarvested?: number;
  seasonsHarvested?: SeasonType[];
  unlockedStage?: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    food: number;
    seeds: number;
    berries: number;
    maxFood: number;
    water: number;
    maxWater: number;
    compost: number;
    hamsters: number;
    maxHamsters: number;
    season: SeasonType;
    day: number;
    relicsFound: number;
    totalRelics: number;
    activeTool: ToolType;
    selectedDecor: DecorType | null;
    dugTiles: number;
    roomsBuilt: number;
    craftshops: number;
    gardens: number;
    agriPlots: number;
    cropsHarvested: number;
    discoveredBiomes: BiomeType[];
    compendiumUnlocked: number;
    achievementsUnlocked: number;
    progressionStage: number;
    speedMultiplier: number;
    paused: boolean;
    decorCrafted: number;
    decorsPlaced: number;
    decorInventory: Record<DecorType, number>;
    zoom: number;
    selectedHamsterId: number | null;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectTool(tool: ToolType): void;
  triggerBreed(): boolean;
  markDig(gx: number, gy: number): boolean;
  buildRoom(gx: number, gy: number, room: RoomType): boolean;
  upgradeRoom?(gx: number, gy: number): boolean;
  setPlotCrop?(gx: number, gy: number, crop: CropType): boolean;
  setHamsterRole?(id: number, role: HamsterRole): boolean;
  setSpeed?(mult: 1 | 2 | 4): void;
  queueCraft?(decor: DecorType): boolean;
  placeDecor?(gx: number, gy: number, decor: DecorType): boolean;
  setZoom?(zoom: number): void;
  petHamster?(id: number): boolean;
  feedHamster?(id: number): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
