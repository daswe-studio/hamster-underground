import type { IconName } from './icons';
import type {
  AchievementDef,
  AgriRoomType,
  BiomeType,
  CompendiumEntryDef,
  CritterType,
  CropType,
  CrystalType,
  HamsterRole,
  RarityTier,
  SeasonType,
  SunflowerVariety,
} from './types';

export const AGRI_ROOM_ORDER: AgriRoomType[] = [
  'plot_basic',
  'plot_fertile',
  'plot_mushroom',
  'plot_berry',
  'plot_sunflower',
  'reservoir',
  'sprinkler',
  'grow_lamp',
  'seed_cabinet',
  'compost_bin',
];

export const PLOT_ROOM_TYPES: ReadonlySet<string> = new Set<AgriRoomType>([
  'plot_basic',
  'plot_fertile',
  'plot_mushroom',
  'plot_berry',
  'plot_sunflower',
]);

export function isAgriRoom(room: string): room is AgriRoomType {
  return (AGRI_ROOM_ORDER as string[]).includes(room);
}

export function isPlotRoom(room: string): room is
  | 'plot_basic'
  | 'plot_fertile'
  | 'plot_mushroom'
  | 'plot_berry'
  | 'plot_sunflower' {
  return PLOT_ROOM_TYPES.has(room);
}

export interface AgriRoomDef {
  id: AgriRoomType;
  name: string;
  shortName: string;
  cost: number;
  upgradeCosts: [number, number]; // Lv1->2, Lv2->3
  unlockStage: number; // 1..5
  icon: IconName;
  textureKey: 'agri_plots' | 'agri_tech' | 'agri_extra';
  frameIndex: number;
  isLargeSheet: boolean; // true = 512x512 bottom-anchored cell, false = 256x256 tight cell
  shortEffect: string;
  desc: string;
  levelBonusText: [string, string, string];
  glowColor: number;
  glowRadius: number;
  defaultCrop?: CropType;
  allowedCrops?: CropType[];
}

export const AGRI_ROOM_CONFIG: Record<AgriRoomType, AgriRoomDef> = {
  plot_basic: {
    id: 'plot_basic',
    name: '普通种植床',
    shortName: '种植床',
    cost: 6,
    upgradeCosts: [8, 14],
    unlockStage: 1,
    icon: 'plot_basic',
    textureKey: 'agri_plots',
    frameIndex: 0,
    isLargeSheet: true,
    shortEffect: '基础种植',
    desc: '质朴木框种植床，可种植胡萝卜、小麦、三叶草、南瓜等常见地下作物。',
    levelBonusText: ['Lv1 基础生长', 'Lv2 生长+20%', 'Lv3 生长+40% · 产量+1'],
    glowColor: 0xa6e887,
    glowRadius: 2.2,
    defaultCrop: 'carrot',
    allowedCrops: ['carrot', 'wheat', 'clover', 'pumpkin', 'strawberry', 'sunflower', 'rare_flower'],
  },
  plot_fertile: {
    id: 'plot_fertile',
    name: '肥沃种植床',
    shortName: '肥沃床',
    cost: 12,
    upgradeCosts: [12, 20],
    unlockStage: 2,
    icon: 'plot_fertile',
    textureKey: 'agri_plots',
    frameIndex: 1,
    isLargeSheet: true,
    shortEffect: '高肥·高产',
    desc: '深色橡木配黑沃土的高级种植床，自带高肥力，显著加速作物生长并提升收获量。',
    levelBonusText: ['Lv1 肥力85% · 产量+20%', 'Lv2 肥力95% · 生长+25%', 'Lv3 满肥 · 产量+45%'],
    glowColor: 0x8be07b,
    glowRadius: 2.6,
    defaultCrop: 'wheat',
    allowedCrops: ['carrot', 'wheat', 'strawberry', 'blueberry', 'pumpkin', 'clover', 'sunflower', 'rare_flower'],
  },
  plot_mushroom: {
    id: 'plot_mushroom',
    name: '蘑菇培育床',
    shortName: '蘑菇床',
    cost: 8,
    upgradeCosts: [10, 16],
    unlockStage: 1,
    icon: 'plot_mushroom',
    textureKey: 'agri_plots',
    frameIndex: 2,
    isLargeSheet: true,
    shortEffect: '阴湿菌类',
    desc: '苔藓枯木制成的湿润培育床，无需强光即可稳定培育普通蘑菇与发光蘑菇。',
    levelBonusText: ['Lv1 阴湿专精', 'Lv2 菌类生长+25%', 'Lv3 产量+2 · 偶生发光菇'],
    glowColor: 0x7ef2d4,
    glowRadius: 3.0,
    defaultCrop: 'mushroom',
    allowedCrops: ['mushroom', 'glow_mushroom'],
  },
  plot_berry: {
    id: 'plot_berry',
    name: '浆果种植箱',
    shortName: '浆果箱',
    cost: 10,
    upgradeCosts: [11, 18],
    unlockStage: 3,
    icon: 'plot_berry',
    textureKey: 'agri_plots',
    frameIndex: 3,
    isLargeSheet: true,
    shortEffect: '多次采摘',
    desc: '带藤架的木条种植箱，最适合培育香甜草莓与可反复采摘的蓝莓灌木。',
    levelBonusText: ['Lv1 浆果专精', 'Lv2 采摘提速+25%', 'Lv3 幸福光环+产量+2'],
    glowColor: 0xff9bb2,
    glowRadius: 2.6,
    defaultCrop: 'strawberry',
    allowedCrops: ['strawberry', 'blueberry', 'rare_flower'],
  },
  plot_sunflower: {
    id: 'plot_sunflower',
    name: '向日葵种植区',
    shortName: '向日葵区',
    cost: 14,
    upgradeCosts: [14, 22],
    unlockStage: 3,
    icon: 'plot_sunflower',
    textureKey: 'agri_extra',
    frameIndex: 0,
    isLargeSheet: false,
    shortEffect: '葵花·变异+',
    desc: '鹅卵石围边的向阳圆圃，最适宜种植向日葵！靠近阳光裂隙或生长灯时有机会培育奶油白与稀有日出向日葵。',
    levelBonusText: ['Lv1 葵花专精', 'Lv2 变异率翻倍 · 产量+2', 'Lv3 产量+4 · 珍稀日出率UP'],
    glowColor: 0xffd866,
    glowRadius: 3.2,
    defaultCrop: 'sunflower',
    allowedCrops: ['sunflower', 'rare_flower'],
  },
  reservoir: {
    id: 'reservoir',
    name: '蓄水池',
    shortName: '蓄水池',
    cost: 10,
    upgradeCosts: [10, 16],
    unlockStage: 2,
    icon: 'reservoir',
    textureKey: 'agri_tech',
    frameIndex: 0,
    isLargeSheet: true,
    shortEffect: '+40储水',
    desc: '石砌地下蓄水池，提升储水上限并持续汇集地下水，靠近地下泉眼时回水更快。',
    levelBonusText: ['Lv1 +40储水 · 自动蓄水', 'Lv2 +70储水 · 蓄水+60%', 'Lv3 +110储水 · 高效泉涌'],
    glowColor: 0x73d8ff,
    glowRadius: 2.8,
  },
  sprinkler: {
    id: 'sprinkler',
    name: '自动灌溉装置',
    shortName: '灌溉器',
    cost: 16,
    upgradeCosts: [14, 24],
    unlockStage: 3,
    icon: 'sprinkler',
    textureKey: 'agri_tech',
    frameIndex: 1,
    isLargeSheet: true,
    shortEffect: '自动浇水',
    desc: '黄铜与竹管打造的精巧喷灌装置，消耗蓄水池水源自动润泽周围种植床。',
    levelBonusText: ['Lv1 灌溉半径 2 格', 'Lv2 灌溉半径 3 格 · 节水', 'Lv3 灌溉半径 4 格 · 极速润泽'],
    glowColor: 0x8be4ff,
    glowRadius: 2.5,
  },
  grow_lamp: {
    id: 'grow_lamp',
    name: '植物生长灯',
    shortName: '生长灯',
    cost: 14,
    upgradeCosts: [14, 22],
    unlockStage: 4,
    icon: 'grow_lamp',
    textureKey: 'agri_tech',
    frameIndex: 2,
    isLargeSheet: true,
    shortEffect: '人工光照',
    desc: '拱形暖光植物灯，为周围喜光作物提供稳定光照，冬季与深层洞穴种植向日葵的必备神器。',
    levelBonusText: ['Lv1 光照半径 2.5 格', 'Lv2 光照半径 3.5 格', 'Lv3 光照半径 4.5 格 · 全季满光'],
    glowColor: 0xffe078,
    glowRadius: 4.8,
  },
  seed_cabinet: {
    id: 'seed_cabinet',
    name: '种子储藏柜',
    shortName: '种子柜',
    cost: 10,
    upgradeCosts: [10, 16],
    unlockStage: 4,
    icon: 'seed_cabinet',
    textureKey: 'agri_extra',
    frameIndex: 1,
    isLargeSheet: false,
    shortEffect: '保种·回种+',
    desc: '多格草药风种子木柜，提升各类种子上限，收获作物时额外返还种子并方便农夫就近取种。',
    levelBonusText: ['Lv1 收获+15%返种', 'Lv2 收获+30%返种', 'Lv3 收获+50%返种 · 自动备种'],
    glowColor: 0xf5cc7a,
    glowRadius: 2.4,
  },
  compost_bin: {
    id: 'compost_bin',
    name: '堆肥箱',
    shortName: '堆肥箱',
    cost: 12,
    upgradeCosts: [12, 18],
    unlockStage: 3,
    icon: 'compost_bin',
    textureKey: 'agri_tech',
    frameIndex: 3,
    isLargeSheet: true,
    shortEffect: '残叶变肥',
    desc: '将收获产生的植物残余转化为有机堆肥，持续滋养周围种植床土壤并提升产量。',
    levelBonusText: ['Lv1 肥力范围 2.5 格', 'Lv2 肥力范围 3.5 格 · 产肥+50%', 'Lv3 肥力范围 4.5 格 · 沃土光环'],
    glowColor: 0xa0d96c,
    glowRadius: 2.4,
  },
};

export interface BiomeDef {
  id: BiomeType;
  name: string;
  icon: IconName;
  discoverTitle: string;
  discoverText: string;
  floorTint: number;
  ambientGlow: number;
  hintType: 'glow' | 'droplets' | 'roots' | 'flowers' | 'crystal' | 'stone' | 'sunbeam';
  moodAura: number;
  desc: string;
}

export const BIOME_ORDER: Exclude<BiomeType, 'none'>[] = [
  'mushroom_grove',
  'underground_spring',
  'ancient_roots',
  'underground_garden',
  'crystal_cavern',
  'ancient_ruins',
  'sunlight_fissure',
];

export const BIOME_CONFIG: Record<Exclude<BiomeType, 'none'>, BiomeDef> = {
  mushroom_grove: {
    id: 'mushroom_grove',
    name: '地下蘑菇林',
    icon: 'biome_mushroom',
    discoverTitle: '发现地下蘑菇林',
    discoverText: '柔和的荧光在菌伞间呼吸闪烁，空气里飘着淡淡孢子香。',
    floorTint: 0xd8f0e2,
    ambientGlow: 0x7ef2c8,
    hintType: 'glow',
    moodAura: 0.35,
    desc: '自然生长普通蘑菇、发光蘑菇与稀有彩色蘑菇，采摘后会在阴湿环境中缓慢再生。',
  },
  underground_spring: {
    id: 'underground_spring',
    name: '地下泉眼',
    icon: 'biome_spring',
    discoverTitle: '发现地下泉眼',
    discoverText: '清澈的泉水从岩石缝隙中缓缓流出，泛起温柔涟漪。',
    floorTint: 0xcbeeff,
    ambientGlow: 0x6dd6ff,
    hintType: 'droplets',
    moodAura: 0.4,
    desc: '天然地下水池，为农业灌溉提供充沛水源，附近长满翠绿苔藓并解锁蓄水灌溉设施。',
  },
  ancient_roots: {
    id: 'ancient_roots',
    name: '古树根系',
    icon: 'biome_roots',
    discoverTitle: '发现古树根系',
    discoverText: '巨大的树根交错穿过地层，挂满了饱满坚果与温暖木香。',
    floorTint: 0xf2dfc4,
    ambientGlow: 0xd9a962,
    hintType: 'roots',
    moodAura: 0.3,
    desc: '古老巨树深扎地底的根须，周期性结出坚果与枯枝资源，是可靠的自然补给地。',
  },
  underground_garden: {
    id: 'underground_garden',
    name: '地下花园',
    icon: 'biome_garden',
    discoverTitle: '发现地下花园',
    discoverText: '野花、嫩苔与野浆果铺成柔软绿毯，小仓鼠们忍不住想打滚！',
    floorTint: 0xdcf7c8,
    ambientGlow: 0x98eb7a,
    hintType: 'flowers',
    moodAura: 0.75,
    desc: '生机盎然的绿色洞穴花园，提升附近仓鼠幸福度，仓鼠常会来此赏花、小憩与采果。',
  },
  crystal_cavern: {
    id: 'crystal_cavern',
    name: '晶石洞穴',
    icon: 'biome_crystal',
    discoverTitle: '发现晶石洞穴',
    discoverText: '蓝、紫、粉与金色晶簇在岩壁间轻轻闪烁，宛如地底星河。',
    floorTint: 0xe6dcff,
    ambientGlow: 0xc49eff,
    hintType: 'crystal',
    moodAura: 0.5,
    desc: '蕴藏各色稀有晶石的洞穴，采集后可收录于自然图鉴，用于装饰与长期收藏。',
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    name: '远古遗迹',
    icon: 'biome_ruins',
    discoverTitle: '发现远古遗迹',
    discoverText: '这里似乎曾经住着另一群仓鼠……泥土下埋着石柱、陶罐与古宝箱。',
    floorTint: 0xf7e8c8,
    ambientGlow: 0xffd978,
    hintType: 'stone',
    moodAura: 0.4,
    desc: '尘封的远古仓鼠遗迹，逐步挖掘可发掘稀有种子、珍贵遗物与动人的历史碎片。',
  },
  sunlight_fissure: {
    id: 'sunlight_fissure',
    name: '阳光裂隙',
    icon: 'biome_sunlight',
    discoverTitle: '发现阳光裂隙',
    discoverText: '一束久违的阳光斜照进了地下王国，金色尘埃在暖光中轻舞！',
    floorTint: 0xfff4c7,
    ambientGlow: 0xffe478,
    hintType: 'sunbeam',
    moodAura: 0.9,
    desc: '岩顶通往地表的自然裂隙！拥有天然沃土与充足阳光，适合种植向日葵并偶生野生向日葵。',
  },
};

export const CROP_ORDER: CropType[] = [
  'sunflower',
  'carrot',
  'strawberry',
  'blueberry',
  'wheat',
  'mushroom',
  'glow_mushroom',
  'pumpkin',
  'clover',
  'rare_flower',
];

export const CROP_STAGE_NAMES = ['播种', '发芽', '幼苗', '成长', '成熟', '收获'] as const;

export interface CropDef {
  id: CropType;
  name: string;
  icon: IconName;
  growSec: number; // Base growth seconds at 100% conditions
  needLight: number; // 0 = dark-loving, 0.35 = moderate, 0.65 = sun-loving
  prefersDark?: boolean;
  needWater: number; // 0.3..0.85
  yieldFood: number;
  yieldKind: 'seed' | 'berry';
  seedReturn: number;
  multiHarvest?: boolean;
  moodBonus?: number;
  fertilityAura?: number;
  lightAura?: number;
  spriteSheet: 'sunflowers' | 'crops_a' | 'crops_b' | 'biome_props';
  frameIndex: number;
  isLargeSheet: boolean;
  seasonBonus: Record<SeasonType, number>;
  desc: string;
}

export const CROP_CONFIG: Record<CropType, CropDef> = {
  sunflower: {
    id: 'sunflower',
    name: '向日葵',
    icon: 'crop_sunflower',
    growSec: 34,
    needLight: 0.62,
    needWater: 0.5,
    yieldFood: 8,
    yieldKind: 'seed',
    seedReturn: 2,
    moodBonus: 8,
    spriteSheet: 'sunflowers',
    frameIndex: 0,
    isLargeSheet: false,
    seasonBonus: { spring: 1.1, summer: 1.35, autumn: 1.15, winter: 0.72 },
    desc: '地下农业的明星作物！需要充足光照，产出饱满葵花籽，有机会培育奶油白与稀有日出品种。',
  },
  carrot: {
    id: 'carrot',
    name: '胡萝卜',
    icon: 'crop_carrot',
    growSec: 20,
    needLight: 0.25,
    needWater: 0.45,
    yieldFood: 5,
    yieldKind: 'seed',
    seedReturn: 2,
    spriteSheet: 'crops_a',
    frameIndex: 0,
    isLargeSheet: true,
    seasonBonus: { spring: 1.2, summer: 1.0, autumn: 1.15, winter: 0.85 },
    desc: '生长周期短、脆甜可口的基础地下根茎作物，是新手仓鼠最可靠的口粮。',
  },
  strawberry: {
    id: 'strawberry',
    name: '草莓',
    icon: 'crop_strawberry',
    growSec: 28,
    needLight: 0.45,
    needWater: 0.55,
    yieldFood: 6,
    yieldKind: 'berry',
    seedReturn: 2,
    moodBonus: 10,
    spriteSheet: 'crops_a',
    frameIndex: 1,
    isLargeSheet: true,
    seasonBonus: { spring: 1.3, summer: 1.15, autumn: 0.95, winter: 0.7 },
    desc: '香甜多汁的优质浆果，收获时能让附近仓鼠心情大好！',
  },
  blueberry: {
    id: 'blueberry',
    name: '蓝莓',
    icon: 'crop_blueberry',
    growSec: 32,
    needLight: 0.4,
    needWater: 0.55,
    yieldFood: 5,
    yieldKind: 'berry',
    seedReturn: 1,
    multiHarvest: true,
    moodBonus: 6,
    spriteSheet: 'crops_a',
    frameIndex: 2,
    isLargeSheet: true,
    seasonBonus: { spring: 1.15, summer: 1.25, autumn: 1.1, winter: 0.72 },
    desc: '成熟后可多次采摘的蓝莓灌木，省心省种，非常适合长期稳健经营。',
  },
  wheat: {
    id: 'wheat',
    name: '小麦',
    icon: 'crop_wheat',
    growSec: 26,
    needLight: 0.42,
    needWater: 0.45,
    yieldFood: 7,
    yieldKind: 'seed',
    seedReturn: 2,
    spriteSheet: 'crops_b',
    frameIndex: 0,
    isLargeSheet: false,
    seasonBonus: { spring: 1.15, summer: 1.15, autumn: 1.35, winter: 0.78 },
    desc: '金黄饱满的高产谷物，秋季收获更丰盛，是过冬囤粮的坚实后盾。',
  },
  mushroom: {
    id: 'mushroom',
    name: '普通蘑菇',
    icon: 'crop_mushroom',
    growSec: 22,
    needLight: 0.05,
    prefersDark: true,
    needWater: 0.55,
    yieldFood: 5,
    yieldKind: 'berry',
    seedReturn: 2,
    spriteSheet: 'crops_b',
    frameIndex: 1,
    isLargeSheet: false,
    seasonBonus: { spring: 1.1, summer: 0.95, autumn: 1.25, winter: 1.05 },
    desc: '偏爱阴暗湿润的地下洞穴，即使在寒冬也能稳定生长！',
  },
  glow_mushroom: {
    id: 'glow_mushroom',
    name: '发光蘑菇',
    icon: 'crop_glow_mushroom',
    growSec: 30,
    needLight: 0.05,
    prefersDark: true,
    needWater: 0.6,
    yieldFood: 4,
    yieldKind: 'berry',
    seedReturn: 2,
    lightAura: 0.45,
    moodBonus: 7,
    spriteSheet: 'biome_props',
    frameIndex: 0,
    isLargeSheet: true,
    seasonBonus: { spring: 1.1, summer: 1.0, autumn: 1.15, winter: 1.1 },
    desc: '散发温柔青绿微光的奇异蘑菇，既可食用又能照亮周边阴暗洞穴。',
  },
  pumpkin: {
    id: 'pumpkin',
    name: '南瓜',
    icon: 'crop_pumpkin',
    growSec: 44,
    needLight: 0.45,
    needWater: 0.55,
    yieldFood: 14,
    yieldKind: 'seed',
    seedReturn: 2,
    spriteSheet: 'crops_a',
    frameIndex: 3,
    isLargeSheet: true,
    seasonBonus: { spring: 1.0, summer: 1.1, autumn: 1.4, winter: 0.68 },
    desc: '生长周期较长但单次收获量极高的圆滚滚大南瓜，秋收时节产量惊人。',
  },
  clover: {
    id: 'clover',
    name: '三叶草',
    icon: 'crop_clover',
    growSec: 18,
    needLight: 0.2,
    needWater: 0.4,
    yieldFood: 3,
    yieldKind: 'seed',
    seedReturn: 2,
    fertilityAura: 0.22,
    moodBonus: 5,
    spriteSheet: 'crops_b',
    frameIndex: 2,
    isLargeSheet: false,
    seasonBonus: { spring: 1.35, summer: 1.1, autumn: 1.0, winter: 0.85 },
    desc: '葱郁可爱的固氮三叶草，能持续改善周围种植床的土壤肥力并美化洞穴。',
  },
  rare_flower: {
    id: 'rare_flower',
    name: '星露幽兰',
    icon: 'crop_rare_flower',
    growSec: 42,
    needLight: 0.5,
    needWater: 0.6,
    yieldFood: 6,
    yieldKind: 'berry',
    seedReturn: 2,
    moodBonus: 18,
    lightAura: 0.35,
    spriteSheet: 'crops_b',
    frameIndex: 3,
    isLargeSheet: false,
    seasonBonus: { spring: 1.25, summer: 1.15, autumn: 1.15, winter: 0.8 },
    desc: '通过遗迹与生态探索获得的珍稀地下花卉，盛开时花瓣泛起梦幻紫粉色光泽。',
  },
};

export const SUNFLOWER_VARIETIES: Record<
  SunflowerVariety,
  { name: string; frameIndex: number; rarity: RarityTier; yieldMult: number; glowColor: number | null; desc: string }
> = {
  golden: {
    name: '普通金色向日葵',
    frameIndex: 0,
    rarity: 'common',
    yieldMult: 1.0,
    glowColor: null,
    desc: '圆润饱满的金黄色花瓣与深棕花盘，散发着温暖的阳光气息。',
  },
  cream: {
    name: '奶油白向日葵',
    frameIndex: 1,
    rarity: 'rare',
    yieldMult: 1.25,
    glowColor: 0xfff5d6,
    desc: '柔和的奶油象牙白花瓣，在阳光裂隙或肥沃种植区细心照料时偶有培育而出。',
  },
  sunrise: {
    name: '稀有日出向日葵',
    frameIndex: 2,
    rarity: 'legendary',
    yieldMult: 1.65,
    glowColor: 0xffb347,
    desc: '暖橙渐变至金黄的珍稀朝霞花瓣，自带淡淡暖光，是地下农业的至高荣耀。',
  },
};

export const HAMSTER_ROLES: Record<
  HamsterRole,
  { name: string; shortName: string; icon: IconName; desc: string }
> = {
  auto: { name: '自由分配', shortName: '自动', icon: 'hamster', desc: '根据王国需要自动协作各类工作。' },
  farmer: { name: '农夫', shortName: '农夫', icon: 'plot_basic', desc: '优先取种、播种、浇水与收获种植床作物。' },
  gatherer: { name: '采集员', shortName: '采集', icon: 'biome_mushroom', desc: '优先采集蘑菇林、古树根、晶石与野生资源。' },
  gardener: { name: '园丁', shortName: '园丁', icon: 'garden', desc: '优先照料植物、浇水、照看嫩芽花圃与花丛。' },
  hauler: { name: '搬运员', shortName: '搬运', icon: 'haul', desc: '优先搬运地面粮食与作物收获回仓。' },
  explorer: { name: '探索员', shortName: '探索', icon: 'dig', desc: '优先挖掘标记洞穴与探索远古遗迹。' },
};

export const HAMSTER_ROLE_ORDER: HamsterRole[] = [
  'auto',
  'farmer',
  'gatherer',
  'gardener',
  'hauler',
  'explorer',
];

export const CRITTER_CONFIG: Record<
  CritterType,
  { name: string; icon: IconName; biomes: BiomeType[]; color: number; accent: number; effectText: string; desc: string }
> = {
  firefly: {
    name: '萤火虫',
    icon: 'critter_firefly',
    biomes: ['mushroom_grove', 'underground_spring'],
    color: 0xe6ff7a,
    accent: 0xfff6b8,
    effectText: '柔和微光 · 提升心情',
    desc: '栖息在蘑菇林与地下泉眼旁的提灯小精灵，小仓鼠最喜欢追着它玩耍。',
  },
  butterfly: {
    name: '暖光蝴蝶',
    icon: 'critter_butterfly',
    biomes: ['sunlight_fissure', 'underground_garden'],
    color: 0xffb56b,
    accent: 0xffe699,
    effectText: '传粉 · 附近作物生长+8%',
    desc: '循着阳光裂隙飞入地底的温柔彩蝶，轻舞间为花朵与作物传粉。',
  },
  earthworm: {
    name: '胖蚯蚓',
    icon: 'critter_earthworm',
    biomes: ['underground_garden', 'ancient_roots'],
    color: 0xf29f9b,
    accent: 0xffc8c4,
    effectText: '松土 · 周围肥力+12%',
    desc: '勤劳的小小地下松土工，在湿润的种植床间钻行，让泥土越发肥沃。',
  },
  snail: {
    name: '露珠蜗牛',
    icon: 'critter_snail',
    biomes: ['underground_spring', 'mushroom_grove'],
    color: 0xd9a86c,
    accent: 0x99e0f5,
    effectText: '保湿 · 减缓水分蒸发',
    desc: '背着螺旋纹小屋慢悠悠散步的泉边蜗牛，留下的湿润痕迹有助于植物保湿。',
  },
  beetle: {
    name: '圆甲虫',
    icon: 'critter_beetle',
    biomes: ['ancient_roots', 'crystal_cavern'],
    color: 0x7a9e68,
    accent: 0xd4e89b,
    effectText: '分解落叶 · 辅助堆肥',
    desc: '在古树根系间搬运碎木与坚果壳的圆润小甲虫，温和无害。',
  },
  ladybug: {
    name: '七星瓢虫',
    icon: 'critter_ladybug',
    biomes: ['underground_garden', 'sunlight_fissure'],
    color: 0xeb5d5d,
    accent: 0x3b2216,
    effectText: '护叶 · 作物生长+10%',
    desc: '停在叶片上的红衣小卫士，默默守护地下农田健康茁壮。',
  },
};

export const CRYSTAL_CONFIG: Record<
  CrystalType,
  { name: string; color: number; hex: string; rarity: RarityTier; desc: string }
> = {
  blue: { name: '蔚蓝晶石', color: 0x73c8ff, hex: '#73c8ff', rarity: 'common', desc: '如地下泉水般清澈的淡蓝晶石，泛着静谧冷光。' },
  purple: { name: '紫罗兰晶石', color: 0xc292ff, hex: '#c292ff', rarity: 'rare', desc: '温润梦幻的薰衣草色晶石，深受仓鼠工匠喜爱。' },
  pink: { name: '樱粉晶石', color: 0xff9ec4, hex: '#ff9ec4', rarity: 'epic', desc: '柔和甜美的玫瑰粉晶簇，能为洞穴带来浪漫气息。' },
  gold: { name: '晨曦金晶', color: 0xffd75e, hex: '#ffd75e', rarity: 'legendary', desc: '宛如凝结了阳光的罕见金色晶石，是地下王国的无价珍宝。' },
};

export const CRYSTAL_ORDER: CrystalType[] = ['blue', 'purple', 'pink', 'gold'];

export const RARITY_LABELS: Record<RarityTier, { label: string; color: string }> = {
  common: { label: '普通', color: '#c8d6be' },
  rare: { label: '稀有', color: '#8ad4ff' },
  epic: { label: '珍稀', color: '#e2a8ff' },
  legendary: { label: '传说', color: '#ffd966' },
};

export const COMPENDIUM_ITEMS: CompendiumEntryDef[] = [
  // Plants (12: 3 sunflowers + 9 other crops)
  { id: 'plant_sunflower_golden', category: 'plants', name: '普通金色向日葵', icon: 'crop_sunflower', rarity: 'common', desc: SUNFLOWER_VARIETIES.golden.desc, uses: '产出大量葵花籽，喜阳光裂隙与生长灯。', hint: '在种植床或阳光裂隙种植向日葵并收获。' },
  { id: 'plant_sunflower_cream', category: 'plants', name: '奶油白向日葵', icon: 'crop_sunflower', rarity: 'rare', desc: SUNFLOWER_VARIETIES.cream.desc, uses: '产出优质葵花籽(+25%)，提升幸福度。', hint: '在向日葵种植区或肥沃土壤中培育向日葵时有几率变异。' },
  { id: 'plant_sunflower_sunrise', category: 'plants', name: '稀有日出向日葵', icon: 'crop_sunflower', rarity: 'legendary', desc: SUNFLOWER_VARIETIES.sunrise.desc, uses: '超高产葵花籽(+65%)，散发柔和暖光。', hint: '在阳光裂隙或满级向日葵种植区长期种植向日葵，或在生态事件中偶遇。' },
  { id: 'plant_carrot', category: 'plants', name: '胡萝卜', icon: 'crop_carrot', rarity: 'common', desc: CROP_CONFIG.carrot.desc, uses: '生长快速，稳定提供基础口粮。', hint: '在普通种植床种植并收获胡萝卜。' },
  { id: 'plant_strawberry', category: 'plants', name: '草莓', icon: 'crop_strawberry', rarity: 'common', desc: CROP_CONFIG.strawberry.desc, uses: '优质浆果，收获时提升仓鼠幸福度。', hint: '种植并收获草莓。' },
  { id: 'plant_blueberry', category: 'plants', name: '蓝莓', icon: 'crop_blueberry', rarity: 'rare', desc: CROP_CONFIG.blueberry.desc, uses: '可多次采摘，适合长期经营。', hint: '在浆果种植箱中培育蓝莓并采摘。' },
  { id: 'plant_wheat', category: 'plants', name: '小麦', icon: 'crop_wheat', rarity: 'common', desc: CROP_CONFIG.wheat.desc, uses: '秋季高产，适合大规模囤粮。', hint: '种植并收获小麦。' },
  { id: 'plant_mushroom', category: 'plants', name: '普通蘑菇', icon: 'crop_mushroom', rarity: 'common', desc: CROP_CONFIG.mushroom.desc, uses: '阴暗洞穴与冬季亦可稳定产粮。', hint: '发现地下蘑菇林或在蘑菇培育床种植。' },
  { id: 'plant_glow_mushroom', category: 'plants', name: '发光蘑菇', icon: 'crop_glow_mushroom', rarity: 'rare', desc: CROP_CONFIG.glow_mushroom.desc, uses: '提供柔和自然照明并产出菌类食物。', hint: '在蘑菇林采集或在蘑菇培育床培育。' },
  { id: 'plant_pumpkin', category: 'plants', name: '南瓜', icon: 'crop_pumpkin', rarity: 'rare', desc: CROP_CONFIG.pumpkin.desc, uses: '单次收获量极高的重磅作物。', hint: '在种植床培育并收获南瓜。' },
  { id: 'plant_clover', category: 'plants', name: '三叶草', icon: 'crop_clover', rarity: 'common', desc: CROP_CONFIG.clover.desc, uses: '改善周边土壤肥力并美化洞穴。', hint: '种植并收获三叶草。' },
  { id: 'plant_rare_flower', category: 'plants', name: '星露幽兰', icon: 'crop_rare_flower', rarity: 'epic', desc: CROP_CONFIG.rare_flower.desc, uses: '极大提升仓鼠幸福度并散发微光。', hint: '探索远古遗迹、地下花园或随机事件获取稀有种子。' },

  // Critters (6)
  { id: 'critter_firefly', category: 'critters', name: '萤火虫', icon: 'critter_firefly', rarity: 'common', desc: CRITTER_CONFIG.firefly.desc, uses: CRITTER_CONFIG.firefly.effectText, hint: '发掘地下蘑菇林或地下泉眼。' },
  { id: 'critter_butterfly', category: 'critters', name: '暖光蝴蝶', icon: 'critter_butterfly', rarity: 'rare', desc: CRITTER_CONFIG.butterfly.desc, uses: CRITTER_CONFIG.butterfly.effectText, hint: '发现阳光裂隙或地下花园。' },
  { id: 'critter_earthworm', category: 'critters', name: '胖蚯蚓', icon: 'critter_earthworm', rarity: 'common', desc: CRITTER_CONFIG.earthworm.desc, uses: CRITTER_CONFIG.earthworm.effectText, hint: '在湿润的种植床或古树根系附近出现。' },
  { id: 'critter_snail', category: 'critters', name: '露珠蜗牛', icon: 'critter_snail', rarity: 'common', desc: CRITTER_CONFIG.snail.desc, uses: CRITTER_CONFIG.snail.effectText, hint: '在地下泉眼或蘑菇林边缘寻找。' },
  { id: 'critter_beetle', category: 'critters', name: '圆甲虫', icon: 'critter_beetle', rarity: 'rare', desc: CRITTER_CONFIG.beetle.desc, uses: CRITTER_CONFIG.beetle.effectText, hint: '探索古树根系或晶石洞穴。' },
  { id: 'critter_ladybug', category: 'critters', name: '七星瓢虫', icon: 'critter_ladybug', rarity: 'rare', desc: CRITTER_CONFIG.ladybug.desc, uses: CRITTER_CONFIG.ladybug.effectText, hint: '在地下花园或繁荣农田周围出现。' },

  // Crystals (4)
  { id: 'crystal_blue', category: 'crystals', name: '蔚蓝晶石', icon: 'biome_crystal', rarity: 'common', desc: CRYSTAL_CONFIG.blue.desc, uses: '珍稀矿藏收藏，可用于成就与王国繁荣度。', hint: '挖掘晶石洞穴中的蓝色晶簇。' },
  { id: 'crystal_purple', category: 'crystals', name: '紫罗兰晶石', icon: 'biome_crystal', rarity: 'rare', desc: CRYSTAL_CONFIG.purple.desc, uses: '稀有晶石收藏，提升王国评分。', hint: '挖掘晶石洞穴中的紫色晶簇。' },
  { id: 'crystal_pink', category: 'crystals', name: '樱粉晶石', icon: 'biome_crystal', rarity: 'epic', desc: CRYSTAL_CONFIG.pink.desc, uses: '珍稀晶石收藏，偶见于深层晶洞。', hint: '探索晶石洞穴深处。' },
  { id: 'crystal_gold', category: 'crystals', name: '晨曦金晶', icon: 'biome_crystal', rarity: 'legendary', desc: CRYSTAL_CONFIG.gold.desc, uses: '传说级地底晶石，象征王国极盛。', hint: '在晶石洞穴或泉眼奇遇中发掘。' },

  // Biomes (7)
  ...BIOME_ORDER.map((b) => ({
    id: `biome_${b}`,
    category: 'biomes' as const,
    name: BIOME_CONFIG[b].name,
    icon: BIOME_CONFIG[b].icon,
    rarity: (b === 'sunlight_fissure' || b === 'crystal_cavern' ? 'epic' : b === 'ancient_ruins' ? 'rare' : 'common') as RarityTier,
    desc: BIOME_CONFIG[b].desc,
    uses: `附近仓鼠幸福度加成，蕴含独特自然生态资源。`,
    hint: `向洞穴四周挖掘，留意泥土边缘的微光、水滴、根须或金色尘埃暗示。`,
  })),

  // Relics & Story Fragments (6 classic relics + 3 ancient ecology fragments)
  { id: 'relic_golden_seed', category: 'relics', name: '黄金葵花籽', icon: 'relic_golden_seed', rarity: 'epic', desc: '散发温润金光的远古巨型葵花籽，被奉为仓鼠圣物。', uses: '所有粮食收获 +25%', hint: '探索地下远古遗迹石碑或宝箱。' },
  { id: 'relic_ancient_hearth', category: 'relics', name: '远古暖炉', icon: 'relic_ancient_hearth', rarity: 'epic', desc: '永不熄灭的青铜小炭炉，让整个地下城四季如春。', uses: '冬季额外耗粮减半', hint: '探索地下远古遗迹石碑或宝箱。' },
  { id: 'relic_swift_gears', category: 'relics', name: '加速齿轮', icon: 'relic_swift_gears', rarity: 'rare', desc: '失落工匠打造的精密黄铜齿轮组。', uses: '全体挖掘速度 +35%', hint: '探索地下远古遗迹。' },
  { id: 'relic_abundant_jar', category: 'relics', name: '丰饶陶罐', icon: 'relic_abundant_jar', rarity: 'rare', desc: '刻有储粮符文的古陶罐，仿佛永远装不满。', uses: '食物上限永久 +40', hint: '探索地下远古遗迹。' },
  { id: 'relic_starlight_lantern', category: 'relics', name: '星光提灯', icon: 'relic_starlight_lantern', rarity: 'epic', desc: '照亮幽深地脉的古老提灯，令仓鼠脚步轻快。', uses: '全体移动速度 +20%', hint: '探索地下远古遗迹。' },
  { id: 'relic_hamster_crown', category: 'relics', name: '仓鼠王冠', icon: 'relic_hamster_crown', rarity: 'legendary', desc: '第一代地底仓鼠王佩戴过的迷你金冠。', uses: '人口上限永久 +4', hint: '发掘多处远古遗迹。' },
  { id: 'relic_stone_diary', category: 'relics', name: '先民农耕石板', icon: 'biome_ruins', rarity: 'rare', desc: '刻着古老仓鼠引泉种葵图案的石碑残片：“有光之处，便有希望。”', uses: '珍贵历史碎片 · 永久记录先民故事。', hint: '在远古遗迹区域挖掘石柱或陶罐。' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_sprout', name: '第一株嫩芽', icon: 'crop_clover', desc: '首次在农业种植床播下种子并完成收获。', rewardText: '+10 食物 · +4 各类种子', target: 1 },
  { id: 'underground_farmer', name: '地下农夫', icon: 'plot_basic', desc: '累计收获 12 次地下农作物。', rewardText: '+15 食物 · +3 向日葵籽', target: 12 },
  { id: 'sunlight_in_cave', name: '阳光照进洞穴', icon: 'biome_sunlight', desc: '发现隐藏在地下的「阳光裂隙」。', rewardText: '+4 向日葵籽 · +2 星露幽兰种', target: 1 },
  { id: 'sunflower_harvest', name: '葵花籽大丰收', icon: 'crop_sunflower', desc: '累计收获 8 株向日葵。', rewardText: '+20 葵花籽 · 奶油白变异率UP', target: 8 },
  { id: 'mushroom_collector', name: '蘑菇收藏家', icon: 'crop_glow_mushroom', desc: '累计采集或收获 10 份蘑菇。', rewardText: '+12 食物 · +3 发光蘑菇孢子', target: 10 },
  { id: 'underground_botanist', name: '地下植物学家', icon: 'compendium', desc: '在植物图鉴中解锁至少 6 种植物。', rewardText: '+3 星露幽兰种 · +15 食物', target: 6 },
  { id: 'self_sufficient', name: '自给自足', icon: 'reservoir', desc: '同时拥有至少 4 块种植床与 1 座蓄水池。', rewardText: '+20 储水 · +12 堆肥', target: 1 },
  { id: 'four_seasons_harvest', name: '四季丰收', icon: 'spring', desc: '在春、夏、秋、冬四个季节均完成过作物收获。', rewardText: '+25 食物 · +2 晨曦金晶', target: 4 },
  { id: 'garden_designer', name: '地下花园设计师', icon: 'decor', desc: '在洞穴中摆放至少 4 件手工艺装饰品。', rewardText: '+15 食物 · 全体仓鼠心情+15', target: 4 },
  { id: 'ancient_discoverer', name: '远古文明发现者', icon: 'relic', desc: '发现至少 2 件远古遗物。', rewardText: '+18 食物 · +2 星露幽兰种', target: 2 },
  { id: 'sunrise_flower', name: '日出之花', icon: 'crop_sunflower', desc: '成功培育并收获珍稀的「稀有日出向日葵」。', rewardText: '+30 葵花籽 · +3 晨曦金晶', target: 1 },
  { id: 'prosperous_kingdom', name: '繁荣的地下王国', icon: 'hamster', desc: '发现至少 5 种地下生态并拥有 8 只以上仓鼠。', rewardText: '+40 食物 · 全体幸福满满', target: 1 },
];

export interface ProgressionStageDef {
  stage: number;
  name: string;
  desc: string;
  unlockHint: string;
  unlocksText: string;
}

export const PROGRESSION_STAGES: ProgressionStageDef[] = [
  {
    stage: 1,
    name: '温暖的小窝',
    desc: '探索初始洞穴，体验基础挖掘、自然采集与蘑菇/基础种植。',
    unlockHint: '初始阶段',
    unlocksText: '普通种植床 · 蘑菇培育床',
  },
  {
    stage: 2,
    name: '地下村落',
    desc: '引泉蓄水、开垦沃土，并为小仓鼠们安排专属工作职责。',
    unlockHint: '挖掘 10 格洞穴 或 发现任意生态区域',
    unlocksText: '肥沃种植床 · 蓄水池 · 仓鼠工作分工',
  },
  {
    stage: 3,
    name: '丰收家园',
    desc: '引入向日葵、浆果、自动灌溉与有机堆肥，建立资源循环！',
    unlockHint: '收获 6 次作物 或 拥有 6 只仓鼠',
    unlocksText: '向日葵种植区 · 浆果种植箱 · 自动灌溉 · 堆肥箱',
  },
  {
    stage: 4,
    name: '繁荣王国',
    desc: '点亮人工生长灯与种子储藏柜，寒冬也能四季丰收！',
    unlockHint: '收获 16 次作物 或 发现 3 种生态区域',
    unlocksText: '植物生长灯 · 种子储藏柜 · 珍稀变异提升',
  },
  {
    stage: 5,
    name: '地下生态乐园',
    desc: '全生态融会贯通，向着全图鉴与日出向日葵的终极收藏进发！',
    unlockHint: '发现 5 种生态区域 且 解锁 5 项成就',
    unlocksText: '全作物生长+15% · 生态乐园荣耀',
  },
];

export interface EcoEventTemplate {
  id: string;
  title: string;
  desc: string;
  icon: IconName;
  season?: SeasonType;
  requiresBiome?: BiomeType;
  minHamsters?: number;
  choices: Array<{
    label: string;
    resultHint: string;
    effect: string;
  }>;
}

export const ECO_EVENTS: EcoEventTemplate[] = [
  {
    id: 'mystery_seeds',
    title: '仓鼠发现神秘种子',
    desc: '一只圆滚滚的小仓鼠在泥土缝里刨出了一小包闪着微光的奇特种子！',
    icon: 'crop_rare_flower',
    choices: [
      { label: '收入种子库', resultHint: '+2 星露幽兰种 · +3 向日葵籽', effect: 'gain_rare_seeds' },
      { label: '分享给大家品尝', resultHint: '+8 食物 · 全体心情+10', effect: 'mood_and_food' },
    ],
  },
  {
    id: 'spring_surge',
    title: '地下泉眼水量增加',
    desc: '丰沛的地脉水流汇入泉眼，清澈的泉水叮咚作响，蓄水量大幅提升！',
    icon: 'biome_spring',
    requiresBiome: 'underground_spring',
    choices: [
      { label: '立刻引水蓄满', resultHint: '储水回满 · 全部农田浇透', effect: 'refill_water_all' },
    ],
  },
  {
    id: 'mushroom_bloom',
    title: '蘑菇林突然大量繁殖',
    desc: '湿润的微风拂过地下洞穴，蘑菇林里一夜冒出了成片胖乎乎的新鲜菌子！',
    icon: 'biome_mushroom',
    choices: [
      { label: '收获新鲜菌菇', resultHint: '+12 浆果 · +3 发光蘑菇孢子', effect: 'mushroom_bounty' },
      { label: '留作自然堆肥', resultHint: '+18 堆肥 · 土壤肥力提升', effect: 'compost_boost' },
    ],
  },
  {
    id: 'firefly_migration',
    title: '萤火虫群迁入',
    desc: '一群提着淡绿色小灯笼的萤火虫飞进了地下王国，洞穴顿时如梦似幻。',
    icon: 'critter_firefly',
    choices: [
      { label: '欢迎小客人', resultHint: '全体心情+15 · 新增萤火虫', effect: 'spawn_fireflies' },
    ],
  },
  {
    id: 'sunflower_mutation',
    title: '向日葵发生稀有变异',
    desc: '一株沐浴在暖光下的向日葵绽放出了罕见的朝霞暖橙花瓣！',
    icon: 'crop_sunflower',
    choices: [
      { label: '悉心培育珍稀花种', resultHint: '解锁日出向日葵 · +4 葵花籽', effect: 'sunrise_blessing' },
    ],
  },
  {
    id: 'berry_feast',
    title: '浆果迎来大丰收',
    desc: '洞穴里的野浆果与草莓灌木枝头挂满了红彤彤的甜蜜果实。',
    icon: 'crop_strawberry',
    season: 'spring',
    choices: [
      { label: '举办浆果茶会', resultHint: '+10 浆果 · 全体饱食与心情+12', effect: 'berry_party' },
    ],
  },
  {
    id: 'secret_stash',
    title: '仓鼠偷偷藏了葵花籽',
    desc: '你在巢穴软垫底下发现了某只小仓鼠私藏的一小堆饱满葵花籽，它正不好意思地揉脸。',
    icon: 'seed',
    choices: [
      { label: '夸夸它并归入公仓', resultHint: '+10 葵花籽 · +3 向日葵籽', effect: 'stash_collect' },
      { label: '留给它当小零食', resultHint: '全体仓鼠加速 15 秒 · 心情+12', effect: 'stash_keep' },
    ],
  },
  {
    id: 'wandering_hamster',
    title: '流浪仓鼠被花园吸引',
    desc: '一只背着小包袱的流浪仓鼠循着花香来到了地下王国门口，满眼期待地望着大家。',
    icon: 'hamster',
    choices: [
      { label: '热情欢迎加入', resultHint: '若有空位则新增仓鼠，否则赠+12食', effect: 'welcome_hamster' },
      { label: '赠送干粮祝福旅途', resultHint: '+2 稀珍种子 · 全体心情+10', effect: 'gift_traveler' },
    ],
  },
  {
    id: 'ancient_pot',
    title: '挖掘发现古老花盆',
    desc: '泥土中露出一只雕着向日葵纹样的古老陶土花盆，里面还留着沉睡的种子。',
    icon: 'biome_ruins',
    choices: [
      { label: '小心清理收藏', resultHint: '+1 浆果盆栽装饰 · +2 稀有种子', effect: 'ancient_pot_reward' },
    ],
  },
  {
    id: 'sunbeam_rainbow',
    title: '阳光裂隙出现彩虹',
    desc: '细密的水雾飘过阳光裂隙，一道迷你彩虹温柔地架在了嫩草与花丛之上！',
    icon: 'biome_sunlight',
    requiresBiome: 'sunlight_fissure',
    choices: [
      { label: '全员合影留念', resultHint: '全体心情满值 · 作物生长+25%', effect: 'rainbow_boost' },
    ],
  },
  {
    id: 'spring_crystal',
    title: '泉眼旁发现稀有晶石',
    desc: '清澈的泉水冲刷出了一块熠熠生辉的彩色晶石，被早起的小仓鼠捡个正着！',
    icon: 'biome_crystal',
    choices: [
      { label: '收录进晶石收藏', resultHint: '+2 紫/金晶石 · 解锁图鉴', effect: 'crystal_find' },
    ],
  },
  {
    id: 'summer_sunburst',
    title: '盛夏暖阳格外明媚',
    desc: '正午的阳光笔直洒入地底，每一片绿叶都舒展开来吸收着温暖能量。',
    icon: 'summer',
    season: 'summer',
    choices: [
      { label: '趁暖阳照料农田', resultHint: '所有种植床进度 +25%', effect: 'growth_surge' },
    ],
  },
  {
    id: 'autumn_acorns',
    title: '古树根系落下坚果雨',
    desc: '秋风拂过地表巨树，大量圆滚滚的松果与橡果顺着树根缝隙滚落洞穴！',
    icon: 'biome_roots',
    season: 'autumn',
    choices: [
      { label: '组织仓鼠快去捡！', resultHint: '+16 葵花籽 · +4 小麦/南瓜种', effect: 'autumn_nuts' },
    ],
  },
  {
    id: 'winter_cozy_tea',
    title: '冬日暖茶时光',
    desc: '虽然洞外寒风凛冽，地底的提灯与暖茶让仓鼠小镇格外温馨。',
    icon: 'winter',
    season: 'winter',
    choices: [
      { label: '煮一壶热浆果茶', resultHint: '全体饱食+20 · 心情+15', effect: 'winter_tea' },
    ],
  },
  {
    id: 'earthworm_party',
    title: '胖蚯蚓们集体松土',
    desc: '潮湿的泥土里钻出几条热心的胖蚯蚓，把种植床翻得又松软又肥沃！',
    icon: 'critter_earthworm',
    choices: [
      { label: '感谢大自然帮手', resultHint: '+15 堆肥 · 农田肥力回满', effect: 'compost_boost' },
    ],
  },
  {
    id: 'clover_luck',
    title: '发现四叶幸运草',
    desc: '小仓鼠在三叶草丛里找到了一株四叶草，大家相信今天会有好运降临。',
    icon: 'crop_clover',
    choices: [
      { label: '夹进图鉴做书签', resultHint: '+10 食物 · +3 三叶草/草莓种', effect: 'luck_reward' },
    ],
  },
  {
    id: 'butterfly_waltz',
    title: '彩蝶在花丛起舞',
    desc: '成双成对的暖光蝴蝶飞过种植床，为刚开放的花朵轻盈授粉。',
    icon: 'critter_butterfly',
    choices: [
      { label: '静静欣赏这一刻', resultHint: '作物进度+20% · 全体心情+10', effect: 'growth_surge' },
    ],
  },
  {
    id: 'snail_dew',
    title: '清晨露珠满苔藓',
    desc: '湿润的地下水汽在岩壁凝结成晶莹露珠，露珠蜗牛慢悠悠爬过石阶。',
    icon: 'critter_snail',
    choices: [
      { label: '收集清甜岩露', resultHint: '+28 储水 · 农田湿润+40%', effect: 'refill_water_all' },
    ],
  },
  {
    id: 'ladybug_patrol',
    title: '七星瓢虫巡逻队',
    desc: '一队可爱的红壳小瓢虫落在了作物的嫩叶上，悉心守护着整片农田。',
    icon: 'critter_ladybug',
    choices: [
      { label: '欢迎小小护卫', resultHint: '作物生长加速 · +3 蓝莓/胡萝卜种', effect: 'ladybug_gift' },
    ],
  },
  {
    id: 'pumpkin_giant',
    title: '超级大南瓜诞生',
    desc: '泥土里结出了一颗比小仓鼠还大三倍的圆润金黄大南瓜！',
    icon: 'crop_pumpkin',
    choices: [
      { label: '切片做成南瓜派', resultHint: '+18 食物 · 全体心情+12', effect: 'pumpkin_feast' },
    ],
  },
  {
    id: 'artisan_spark',
    title: '小工匠灵感迸发',
    desc: '仓鼠们观察着晶石与花瓣，突然想到了全新的洞穴布置妙招！',
    icon: 'craftshop',
    choices: [
      { label: '立刻记下设计图', resultHint: '+1 蘑菇小夜灯库存 · +6 食物', effect: 'craft_gift' },
    ],
  },
  {
    id: 'ancient_echo',
    title: '遗迹石碑的温暖回响',
    desc: '石碑上的苔藓轻轻滑落，露出一行先民仓鼠留下的诗句：“一粒种子，一片光明。”',
    icon: 'relic',
    choices: [
      { label: '拓印收入自然图鉴', resultHint: '解锁历史碎片 · +4 各类种子', effect: 'stone_diary_unlock' },
    ],
  },
];
