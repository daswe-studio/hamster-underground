import { AGRI_ROOM_CONFIG, AGRI_ROOM_ORDER } from './ecologyConfig';
import type { DecorDef, DecorType, RelicDef, RoomType, SeasonType, ToolType } from './types';

export const GRID_W = 32;
export const GRID_H = 24;
export const TILE_SIZE = 56;

export const WORLD_W = GRID_W * TILE_SIZE;
export const WORLD_H = GRID_H * TILE_SIZE;

export const DAY_DURATION_SEC = 14;
export const DAYS_PER_SEASON = 3;

export const BREED_FOOD_COST = 12;
export const SNACK_FOOD_COST = 1;
export const SNACK_BOOST_SEC = 15;

export const MIN_ZOOM = 0.52;
export const MAX_ZOOM = 2.15;
export const DEFAULT_ZOOM_DESKTOP = 1.08;
export const DEFAULT_ZOOM_MOBILE = 0.88;

const BASE_ROOM_CONFIG: Record<
  Exclude<RoomType, 'none' | keyof typeof AGRI_ROOM_CONFIG>,
  {
    name: string;
    cost: number;
    desc: string;
    shortEffect: string;
    frameIndex: number;
    textureKey?: string;
    glowColor: number;
    glowRadius: number;
  }
> = {
  hall: {
    name: '仓鼠大厅',
    cost: 0,
    desc: '仓鼠文明的温暖中心，提供基础储粮与居住空间。',
    shortEffect: '聚居中心',
    frameIndex: 0,
    glowColor: 0xffb84d,
    glowRadius: 4.4,
  },
  granary: {
    name: '储粮室',
    cost: 8,
    desc: '编织谷仓，提升 +25 食物储备上限并存放搬运来的粮食。',
    shortEffect: '+25 粮仓',
    frameIndex: 1,
    glowColor: 0xf5c258,
    glowRadius: 3.6,
  },
  nest: {
    name: '温暖巢穴',
    cost: 10,
    desc: '铺满干草与拼布被的巢穴，提升 +2 仓鼠人口上限。',
    shortEffect: '+2 人口',
    frameIndex: 2,
    glowColor: 0xff9e66,
    glowRadius: 3.8,
  },
  workshop: {
    name: '仓鼠工坊',
    cost: 14,
    desc: '打造趁手小镐与齿轮，提升挖掘与遗迹探索效率 +25%。',
    shortEffect: '+25% 效率',
    frameIndex: 3,
    glowColor: 0xffd175,
    glowRadius: 3.8,
  },
  craftshop: {
    name: '手工艺品作坊',
    cost: 12,
    desc: '充满木屑与毛线香的手工作坊！小仓鼠会前来制作可爱家具与装饰品，点击可打开装扮工坊。',
    shortEffect: '制作家具',
    frameIndex: 0,
    textureKey: 'craftshop',
    glowColor: 0xffcb78,
    glowRadius: 4.1,
  },
  garden: {
    name: '嫩芽花圃',
    cost: 10,
    desc: '温暖的地下小温室！小仓鼠会前来浇水照料，培育三叶草与浆果嫩芽，定期产出粮食并提升附近仓鼠心情。',
    shortEffect: '产粮 · 心情+',
    frameIndex: 2,
    textureKey: 'sprout_garden',
    glowColor: 0x9be884,
    glowRadius: 4.0,
  },
  lantern: {
    name: '暖心提灯',
    cost: 6,
    desc: '驱散洞穴幽暗，照亮周围区域并让附近仓鼠心情愉悦、移动提速 +15%。',
    shortEffect: '照明 · 提速',
    frameIndex: 0,
    glowColor: 0xffdc73,
    glowRadius: 5.4,
  },
};

export const ROOM_CONFIG: Record<
  Exclude<RoomType, 'none'>,
  {
    name: string;
    cost: number;
    desc: string;
    shortEffect: string;
    frameIndex: number;
    textureKey?: string;
    glowColor: number;
    glowRadius: number;
  }
> = {
  ...BASE_ROOM_CONFIG,
  ...Object.fromEntries(
    AGRI_ROOM_ORDER.map((id) => {
      const a = AGRI_ROOM_CONFIG[id];
      return [
        id,
        {
          name: a.name,
          cost: a.cost,
          desc: a.desc,
          shortEffect: a.shortEffect,
          frameIndex: a.frameIndex,
          textureKey: a.textureKey,
          glowColor: a.glowColor,
          glowRadius: a.glowRadius,
        },
      ];
    })
  ),
} as Record<
  Exclude<RoomType, 'none'>,
  {
    name: string;
    cost: number;
    desc: string;
    shortEffect: string;
    frameIndex: number;
    textureKey?: string;
    glowColor: number;
    glowRadius: number;
  }
>;

export const DECOR_ORDER: DecorType[] = [
  'mushroom_lamp',
  'woven_rug',
  'acorn_table',
  'berry_plant',
  'hamster_wheel',
];

export const DECOR_CONFIG: Record<DecorType, DecorDef> = {
  mushroom_lamp: {
    id: 'mushroom_lamp',
    name: '蘑菇小夜灯',
    shortName: '蘑菇夜灯',
    icon: 'decor_mushroom_lamp',
    textureKey: 'decor_mushroom_lamp',
    craftCost: 3,
    craftTime: 5.0,
    moodAura: 0.55,
    shortEffect: '暖光·心情+',
    desc: '散发柔和暖光的蘑菇小灯，照亮洞穴并持续提升附近仓鼠心情。',
    isFloorFlat: false,
    hasGlow: true,
    glowColor: 0xffd87a,
    glowRadius: 3.9,
  },
  woven_rug: {
    id: 'woven_rug',
    name: '编织小地毯',
    shortName: '编织地毯',
    icon: 'decor_woven_rug',
    textureKey: 'decor_woven_rug',
    craftCost: 3,
    craftTime: 4.5,
    moodAura: 0.45,
    shortEffect: '地毯·心情+',
    desc: '手工编织的温暖拼色地毯，铺在地面软乎乎的，让洞穴更温馨。',
    isFloorFlat: true,
    hasGlow: false,
  },
  acorn_table: {
    id: 'acorn_table',
    name: '橡果茶几',
    shortName: '橡果茶几',
    icon: 'decor_acorn_table',
    textureKey: 'decor_acorn_table',
    craftCost: 4,
    craftTime: 5.5,
    moodAura: 0.55,
    shortEffect: '茶歇·心情+',
    desc: '橡果帽造型的精致迷你茶几，摆着陶瓷小茶具，提升附近仓鼠心情。',
    isFloorFlat: false,
    hasGlow: false,
  },
  berry_plant: {
    id: 'berry_plant',
    name: '浆果盆栽',
    shortName: '浆果盆栽',
    icon: 'decor_berry_plant',
    textureKey: 'decor_berry_plant',
    craftCost: 4,
    craftTime: 5.0,
    moodAura: 0.5,
    shortEffect: '绿意·心情+',
    desc: '挂满红艳浆果的小盆栽，为地下洞穴增添清新自然的生机。',
    isFloorFlat: false,
    hasGlow: false,
  },
  hamster_wheel: {
    id: 'hamster_wheel',
    name: '小型跑轮玩具',
    shortName: '小型跑轮',
    icon: 'decor_hamster_wheel',
    textureKey: 'decor_hamster_wheel',
    craftCost: 5,
    craftTime: 6.5,
    moodAura: 0.65,
    shortEffect: '玩耍·心情++',
    desc: '手工木制小跑轮！闲暇的小仓鼠会主动上去欢快奔跑，大幅提升心情！',
    isFloorFlat: false,
    hasGlow: false,
    playable: true,
  },
};

export const TOOL_HINTS: Record<ToolType, { desktop: string; touch: string }> = {
  select: {
    desktop: '查看 · 点击仓鼠/农田/建筑 · 拖拽移动镜头 · 滚轮缩放',
    touch: '查看 · 点选仓鼠/农田/建筑 · 拖动镜头 · 双指缩放',
  },
  dig: {
    desktop: '挖掘 · 拖过泥土标记 · 空格/右键拖镜头 · 再点取消',
    touch: '挖掘 · 单指拖过泥土标记 · 双指拖动/缩放',
  },
  granary: {
    desktop: '储粮室 (8食 · +25仓) · 点击空地建造 · 拖拽移镜头',
    touch: '储粮室 (8食) · 点选空地建造 · 拖动移镜头',
  },
  nest: {
    desktop: '温暖巢穴 (10食 · +2人口) · 点击空地建造 · 拖拽移镜头',
    touch: '温暖巢穴 (10食) · 点选空地建造 · 拖动移镜头',
  },
  workshop: {
    desktop: '仓鼠工坊 (14食 · +25%速) · 点击空地建造 · 拖拽移镜头',
    touch: '仓鼠工坊 (14食) · 点选空地建造 · 拖动移镜头',
  },
  craftshop: {
    desktop: '手工艺坊 (12食 · 制家具) · 点击空地建造 · 拖拽移镜头',
    touch: '手工艺坊 (12食) · 点选空地建造 · 拖动移镜头',
  },
  garden: {
    desktop: '嫩芽花圃 (10食 · 产粮心情) · 点击空地建造 · 拖拽移镜头',
    touch: '嫩芽花圃 (10食) · 点选空地建造 · 拖动移镜头',
  },
  lantern: {
    desktop: '暖心提灯 (6食 · 照明提速) · 点击空地建造 · 拖拽移镜头',
    touch: '暖心提灯 (6食) · 点选空地建造 · 拖动移镜头',
  },
  ...Object.fromEntries(
    AGRI_ROOM_ORDER.map((id) => {
      const a = AGRI_ROOM_CONFIG[id];
      return [
        id,
        {
          desktop: `${a.name} (${a.cost}食 · ${a.shortEffect}) · 点击空地建造 · 拖拽移镜头`,
          touch: `${a.shortName} (${a.cost}食) · 点选空地建造 · 拖动移镜头`,
        },
      ];
    })
  ),
  decor: {
    desktop: '装扮 · 点击空地摆放 · 拖拽移镜头 · 右键/Esc 退出',
    touch: '装扮 · 点选空地摆放 · 拖动移镜头',
  },
  cancel: {
    desktop: '取消/回收 · 拖过标记清除或点击家具回收 · 右键退出',
    touch: '取消/回收 · 拖过标记清除或点选家具回收',
  },
} as Record<ToolType, { desktop: string; touch: string }>;

export const SEASON_ORDER: SeasonType[] = ['spring', 'summer', 'autumn', 'winter'];

import type { IconName } from './icons';

export const SEASON_CONFIG: Record<
  SeasonType,
  {
    name: string;
    icon: IconName;
    consumeMult: number;
    speedMult: number;
    yieldMult: number;
    sproutChance: number;
    ambientColor: number;
    ambientAlpha: number;
    banner: string;
  }
> = {
  spring: {
    name: '春季',
    icon: 'spring',
    consumeMult: 1.0,
    speedMult: 1.0,
    yieldMult: 1.0,
    sproutChance: 0.45,
    ambientColor: 0x6abf69,
    ambientAlpha: 0.04,
    banner: '春暖花开！新掘的洞壁旁开始长出嫩根与浆果。',
  },
  summer: {
    name: '夏季',
    icon: 'summer',
    consumeMult: 1.0,
    speedMult: 1.15,
    yieldMult: 1.1,
    sproutChance: 0.35,
    ambientColor: 0xffc857,
    ambientAlpha: 0.06,
    banner: '盛夏来临！仓鼠们干劲十足，移动速度提升。',
  },
  autumn: {
    name: '秋季',
    icon: 'autumn',
    consumeMult: 1.0,
    speedMult: 1.0,
    yieldMult: 1.5,
    sproutChance: 0.25,
    ambientColor: 0xe68a3c,
    ambientAlpha: 0.08,
    banner: '丰收之秋！挖掘与搬运获得的粮食额外增加 50%！',
  },
  winter: {
    name: '冬季',
    icon: 'winter',
    consumeMult: 1.4,
    speedMult: 0.92,
    yieldMult: 1.0,
    sproutChance: 0.0,
    ambientColor: 0x4b87c4,
    ambientAlpha: 0.16,
    banner: '寒冬降临！野外不再萌芽且食量增加，考验粮仓储备！',
  },
};

export const RELICS: RelicDef[] = [
  {
    id: 'golden_seed',
    name: '黄金葵花籽',
    icon: 'relic_golden_seed',
    description: '散发温润金光的远古巨型葵花籽，被奉为仓鼠圣物。',
    bonusText: '所有粮食收获 +25%',
  },
  {
    id: 'ancient_hearth',
    name: '远古暖炉',
    icon: 'relic_ancient_hearth',
    description: '永不熄灭的青铜小炭炉，让整个地下城四季如春。',
    bonusText: '冬季额外耗粮减半',
  },
  {
    id: 'swift_gears',
    name: '加速齿轮',
    icon: 'relic_swift_gears',
    description: '失落工匠打造的精密黄铜齿轮组。',
    bonusText: '全体挖掘速度 +35%',
  },
  {
    id: 'abundant_jar',
    name: '丰饶陶罐',
    icon: 'relic_abundant_jar',
    description: '刻有储粮符文的古陶罐，仿佛永远装不满。',
    bonusText: '食物上限永久 +40',
  },
  {
    id: 'starlight_lantern',
    name: '星光提灯',
    icon: 'relic_starlight_lantern',
    description: '照亮幽深地脉的古老提灯，令仓鼠脚步轻快。',
    bonusText: '全体移动速度 +20%',
  },
  {
    id: 'hamster_crown',
    name: '仓鼠王冠',
    icon: 'relic_hamster_crown',
    description: '第一代地底仓鼠王佩戴过的迷你金冠。',
    bonusText: '人口上限永久 +4',
  },
];

export const HAMSTER_NAMES = [
  '团子', '芝麻', '布丁', '麻薯', '栗子', '奶酪',
  '豆沙', '泡芙', '年糕', '瓜子', '花生', '核桃',
  '松果', '焦糖', '汤圆', '蛋挞', '饼干', '杏仁',
  '蜂蜜', '松饼', '奶糖', '毛球', '糯米', '芋圆',
  '曲奇', '可可', '抹茶', '蛋卷', '奶盖', '脆脆',
  '豆花', '红豆', '奶茶', '蜜桃', '糖霜', '小丸子',
  '板栗', '雪球', '果冻', '麦芽',
];

export const HAMSTER_NAME_PREFIXES = ['小', '阿', '胖', '甜', '软', '暖'];

export const HAMSTER_PERSONALITIES = [
  '干饭小能手',
  '挖洞达人',
  '午睡爱好者',
  '好奇宝宝',
  '囤粮管家',
  '软萌开心果',
  '勤劳小工匠',
  '寻宝小队长',
];

export const HAMSTER_TINTS = [
  0xffffff, // 奶油金
  0xfff2dc, // 暖蜜杏仁
  0xffdfd0, // 肉桂蜜桃
  0xf2e3d4, // 奶茶布丁
  0xffe6ee, // 草莓麻薯
  0xe9d6c2, // 焦糖核桃
];
