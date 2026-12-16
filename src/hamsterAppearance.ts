import Phaser from 'phaser';
import type { HamsterAccessoryId, HamsterCoatId } from './types';

export type HamsterPose = 'idle' | 'walk' | 'dig' | 'cheeks' | 'sleep';

export type CoatPatternType =
  | 'none'
  | 'pure_white'
  | 'calico'
  | 'panda'
  | 'dorsal_stripe'
  | 'cookie_spots'
  | 'ear_tips'
  | 'milk_tea_spots';

export interface HamsterCoatDef {
  id: HamsterCoatId;
  name: string;
  swatchHex: string;
  swatchAccentHex?: string;
  furRgb: [number, number, number];
  bellyRgb: [number, number, number];
  pattern: CoatPatternType;
  patternRgb1?: [number, number, number];
  patternRgb2?: [number, number, number];
  earTipRgb?: [number, number, number];
  cheekBoost?: number;
}

export interface AccessoryAnchor {
  /** Local X offset in world px when facing right (mirrored when facing left) */
  dx: number;
  /** Local Y offset in world px relative to sprite foot origin (negative = up) */
  dy: number;
  /** Extra scale multiplier for this pose */
  scaleMult?: number;
  /** Extra rotation in radians when facing right */
  rot?: number;
  /** Hide accessory in this pose if needed */
  hidden?: boolean;
}

export interface HamsterAccessoryDef {
  id: HamsterAccessoryId;
  name: string;
  textureKey: string;
  baseScale: number;
  anchors: Record<HamsterPose, AccessoryAnchor>;
}

export const HAMSTER_COAT_ORDER: HamsterCoatId[] = [
  'pure_white',
  'calico',
  'panda',
  'silver_fox',
  'caramel_pudding',
  'strawberry_cream',
  'cocoa_cookie',
  'golden_pudding',
  'snowball',
  'milk_tea',
];

export const HAMSTER_COATS: Record<HamsterCoatId, HamsterCoatDef> = {
  golden_pudding: {
    id: 'golden_pudding',
    name: '黄金布丁',
    swatchHex: '#f6c873',
    swatchAccentHex: '#fff5df',
    furRgb: [250, 206, 120],
    bellyRgb: [255, 246, 226],
    pattern: 'ear_tips',
    earTipRgb: [216, 148, 72],
  },
  calico: {
    id: 'calico',
    name: '三花团子',
    swatchHex: '#fffaf0',
    swatchAccentHex: '#e88b45',
    furRgb: [252, 247, 238],
    bellyRgb: [255, 252, 246],
    pattern: 'calico',
    patternRgb1: [238, 146, 72], // warm ginger patch
    patternRgb2: [86, 62, 52], // cozy dark cocoa patch
  },
  panda: {
    id: 'panda',
    name: '熊猫奶牛',
    swatchHex: '#faf8f5',
    swatchAccentHex: '#3f3835',
    furRgb: [251, 249, 246],
    bellyRgb: [255, 255, 253],
    pattern: 'panda',
    patternRgb1: [66, 58, 56], // soft charcoal black patches
  },
  silver_fox: {
    id: 'silver_fox',
    name: '银狐蓝灰',
    swatchHex: '#b8c7d9',
    swatchAccentHex: '#7e90a8',
    furRgb: [192, 206, 222],
    bellyRgb: [248, 251, 255],
    pattern: 'dorsal_stripe',
    patternRgb1: [122, 138, 160],
    earTipRgb: [130, 144, 166],
  },
  caramel_pudding: {
    id: 'caramel_pudding',
    name: '焦糖布丁',
    swatchHex: '#d99852',
    swatchAccentHex: '#8d5324',
    furRgb: [226, 164, 96],
    bellyRgb: [254, 240, 214],
    pattern: 'dorsal_stripe',
    patternRgb1: [142, 84, 38],
    earTipRgb: [152, 92, 44],
  },
  strawberry_cream: {
    id: 'strawberry_cream',
    name: '草莓奶油',
    swatchHex: '#f8b9c8',
    swatchAccentHex: '#fff2f5',
    furRgb: [249, 192, 206],
    bellyRgb: [255, 244, 246],
    pattern: 'ear_tips',
    earTipRgb: [235, 136, 162],
    cheekBoost: 0.25,
  },
  cocoa_cookie: {
    id: 'cocoa_cookie',
    name: '巧克力曲奇',
    swatchHex: '#9c6c4e',
    swatchAccentHex: '#593622',
    furRgb: [168, 118, 84],
    bellyRgb: [247, 232, 210],
    pattern: 'cookie_spots',
    patternRgb1: [94, 58, 38],
    earTipRgb: [110, 68, 44],
  },
  snowball: {
    id: 'snowball',
    name: '雪球团子',
    swatchHex: '#ffffff',
    swatchAccentHex: '#ffb5c8',
    furRgb: [252, 250, 249],
    bellyRgb: [255, 255, 255],
    pattern: 'none',
    cheekBoost: 0.45,
  },
  pure_white: {
    id: 'pure_white',
    name: '雪球白',
    swatchHex: '#fffdf9',
    swatchAccentHex: '#f8b4c6',
    furRgb: [252, 250, 245],
    bellyRgb: [255, 254, 251],
    pattern: 'pure_white',
    earTipRgb: [248, 190, 206],
    cheekBoost: 0.55,
  },
  milk_tea: {
    id: 'milk_tea',
    name: '奶茶麻薯',
    swatchHex: '#dcc09e',
    swatchAccentHex: '#b3885e',
    furRgb: [228, 202, 170],
    bellyRgb: [253, 246, 234],
    pattern: 'milk_tea_spots',
    patternRgb1: [184, 142, 98],
    earTipRgb: [176, 134, 92],
  },
};

export const HAMSTER_ACCESSORY_ORDER: HamsterAccessoryId[] = [
  'sprout',
  'flower_clip',
  'straw_hat',
  'scarf',
  'glasses',
  'bow',
  'explorer_hat',
  'none',
];

export const HAMSTER_ACCESSORIES: Record<HamsterAccessoryId, HamsterAccessoryDef> = {
  none: {
    id: 'none',
    name: '自然萌',
    textureKey: '',
    baseScale: 1,
    anchors: {
      idle: { dx: 0, dy: 0, hidden: true },
      walk: { dx: 0, dy: 0, hidden: true },
      dig: { dx: 0, dy: 0, hidden: true },
      cheeks: { dx: 0, dy: 0, hidden: true },
      sleep: { dx: 0, dy: 0, hidden: true },
    },
  },
  sprout: {
    id: 'sprout',
    name: '头顶小嫩芽',
    textureKey: 'acc_sprout',
    baseScale: 0.46,
    anchors: {
      idle: { dx: 5, dy: -49 },
      walk: { dx: 6, dy: -48 },
      dig: { dx: 9, dy: -41, rot: 0.14 },
      cheeks: { dx: 4, dy: -48 },
      sleep: { dx: 2, dy: -43, scaleMult: 0.94 },
    },
  },
  flower_clip: {
    id: 'flower_clip',
    name: '小花发卡',
    textureKey: 'acc_flower_clip',
    baseScale: 0.42,
    anchors: {
      idle: { dx: -2, dy: -44, rot: -0.15 },
      walk: { dx: -1, dy: -43, rot: -0.12 },
      dig: { dx: 3, dy: -37, rot: 0.08 },
      cheeks: { dx: -3, dy: -43, rot: -0.15 },
      sleep: { dx: -2, dy: -36, scaleMult: 0.92, rot: -0.1 },
    },
  },
  straw_hat: {
    id: 'straw_hat',
    name: '迷你草帽',
    textureKey: 'acc_straw_hat',
    baseScale: 0.56,
    anchors: {
      idle: { dx: 5, dy: -47, rot: 0.06 },
      walk: { dx: 6, dy: -46, rot: 0.08 },
      dig: { dx: 9, dy: -39, rot: 0.16 },
      cheeks: { dx: 4, dy: -46, rot: 0.04 },
      sleep: { dx: 2, dy: -41, scaleMult: 0.92, rot: -0.04 },
    },
  },
  scarf: {
    id: 'scarf',
    name: '暖暖小围巾',
    textureKey: 'acc_scarf',
    baseScale: 0.58,
    anchors: {
      idle: { dx: 4, dy: -22 },
      walk: { dx: 5, dy: -21 },
      dig: { dx: 7, dy: -18, rot: 0.08 },
      cheeks: { dx: 4, dy: -20, scaleMult: 1.05 },
      sleep: { dx: 4, dy: -19, scaleMult: 0.9 },
    },
  },
  glasses: {
    id: 'glasses',
    name: '圆框小眼镜',
    textureKey: 'acc_glasses',
    baseScale: 0.48,
    anchors: {
      idle: { dx: 11, dy: -32 },
      walk: { dx: 11, dy: -31 },
      dig: { dx: 13, dy: -26, rot: 0.08 },
      cheeks: { dx: 8, dy: -30 },
      sleep: { dx: 10, dy: -25, scaleMult: 0.92, rot: 0.05 },
    },
  },
  bow: {
    id: 'bow',
    name: '小蝴蝶结',
    textureKey: 'acc_bow',
    baseScale: 0.44,
    anchors: {
      idle: { dx: -2, dy: -44, rot: -0.18 },
      walk: { dx: -1, dy: -43, rot: -0.15 },
      dig: { dx: 3, dy: -37, rot: 0.06 },
      cheeks: { dx: -3, dy: -43, rot: -0.16 },
      sleep: { dx: -2, dy: -37, scaleMult: 0.92, rot: -0.12 },
    },
  },
  explorer_hat: {
    id: 'explorer_hat',
    name: '探险头灯',
    textureKey: 'acc_explorer_hat',
    baseScale: 0.54,
    anchors: {
      idle: { dx: 6, dy: -42, rot: 0.06 },
      walk: { dx: 7, dy: -41, rot: 0.08 },
      dig: { dx: 10, dy: -35, rot: 0.16 },
      cheeks: { dx: 5, dy: -41, rot: 0.04 },
      sleep: { dx: 4, dy: -36, scaleMult: 0.92, rot: 0.02 },
    },
  },
};

export function isValidCoat(v: unknown): v is HamsterCoatId {
  return typeof v === 'string' && v in HAMSTER_COATS;
}

export function isValidAccessory(v: unknown): v is HamsterAccessoryId {
  return typeof v === 'string' && v in HAMSTER_ACCESSORIES;
}

export function deterministicCoatForId(id: number): HamsterCoatId {
  const idx = Math.abs(id * 5 + 1) % HAMSTER_COAT_ORDER.length;
  return HAMSTER_COAT_ORDER[idx];
}

export function deterministicAccessoryForId(id: number): HamsterAccessoryId {
  // ~75% of legacy hamsters get a cute accessory
  if (id % 4 === 0) return 'none';
  const wearables = HAMSTER_ACCESSORY_ORDER.filter((a) => a !== 'none');
  return wearables[Math.abs(id * 3 + 2) % wearables.length];
}

/**
 * Picks a fresh coat that maximizes colony variety while keeping starter hamsters charming & distinct.
 */
export function pickHamsterCoat(
  existingCoats: HamsterCoatId[],
  rng: () => number
): HamsterCoatId {
  const counts = new Map<HamsterCoatId, number>();
  for (const c of HAMSTER_COAT_ORDER) counts.set(c, 0);
  for (const c of existingCoats) counts.set(c, (counts.get(c) ?? 0) + 1);

  let minCount = Infinity;
  for (const v of counts.values()) {
    if (v < minCount) minCount = v;
  }
  const leastUsed = HAMSTER_COAT_ORDER.filter((c) => (counts.get(c) ?? 0) === minCount);
  return leastUsed[Math.floor(rng() * leastUsed.length)];
}

/**
 * Picks a charming accessory (~80% wear a cute accessory, ~20% natural) preferring underrepresented items.
 */
export function pickHamsterAccessory(
  existingAccessories: HamsterAccessoryId[],
  rng: () => number
): HamsterAccessoryId {
  const wearables = HAMSTER_ACCESSORY_ORDER.filter((a) => a !== 'none');
  // First 3 hamsters always wear distinct accessories so players immediately see variety
  if (existingAccessories.length >= 3 && rng() < 0.2) {
    return 'none';
  }
  const counts = new Map<HamsterAccessoryId, number>();
  for (const a of wearables) counts.set(a, 0);
  for (const a of existingAccessories) {
    if (a !== 'none') counts.set(a, (counts.get(a) ?? 0) + 1);
  }
  let minCount = Infinity;
  for (const v of counts.values()) {
    if (v < minCount) minCount = v;
  }
  const leastUsed = wearables.filter((a) => (counts.get(a) ?? 0) === minCount);
  return leastUsed[Math.floor(rng() * leastUsed.length)];
}

// ============================================================
// COAT TEXTURE BAKING (Preserves crisp outlines, eyes, cheeks)
// Strict Power-of-Two textures (256x256 & 1024x1024) for WebGL mipmaps
// ============================================================

export const SHEET_FRAME_SIZE = 256;
export const SHEET_CROP_SRC_SIZE = 288;
export const SHEET_WORLD_SCALE_MULT = SHEET_CROP_SRC_SIZE / SHEET_FRAME_SIZE; // 1.125
const CROP_SRC_X = 104;
const CROP_SRC_Y = 224;

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Soft elliptical spot/patch weight in [0..1] */
function ellipseMask(
  nx: number,
  ny: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  feather = 0.22
): number {
  const dx = (nx - cx) / rx;
  const dy = (ny - cy) / ry;
  const d = Math.sqrt(dx * dx + dy * dy);
  return 1 - smoothstep(1 - feather, 1 + feather * 0.5, d);
}

/**
 * Recolors a single hamster frame in-place on `ctx`, mapping the original golden fur & cream belly
 * into any coat palette + anatomical pattern while keeping dark brown outlines, sparkling eyes,
 * and rosy pink cheeks/paws intact.
 */
function recolorHamsterFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  coat: HamsterCoatDef,
  pose: HamsterPose
): void {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Find opaque bounding box for pose-adaptive normalized coordinates (nx, ny in 0..1)
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] > 40) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);

  const [furR, furG, furB] = coat.furRgb;
  const [belR, belG, belB] = coat.bellyRgb;
  const p1 = coat.patternRgb1;
  const p2 = coat.patternRgb2;
  const earRgb = coat.earTipRgb;
  const cheekBoost = coat.cheekBoost ?? 0;

  for (let y = minY; y <= maxY; y++) {
    const ny = (y - minY) / spanY;
    const rowOff = y * w * 4;
    for (let x = minX; x <= maxX; x++) {
      const idx = rowOff + x * 4;
      const a = data[idx + 3];
      if (a < 16) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Perceptual luminance
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Preserve dark storybook outlines and dark sparkling eyes.
      // For pure_white, preserve a slightly wider outline rim so the silhouette stays crisp on pale sand.
      const isPureWhite = coat.pattern === 'pure_white';
      const outlineKeep = isPureWhite
        ? 1 - smoothstep(136, 174, lum)
        : 1 - smoothstep(134, 158, lum);
      if (outlineKeep >= 0.99) continue;

      // Smoothly detect rosy pink cheeks, pink nose, pink paws, and pink inner ears
      const rg = r - g;
      const gb = g - b;
      const pinkWeight =
        smoothstep(16, 30, rg) * (1 - smoothstep(18, 34, gb)) * smoothstep(190, 215, r);
      if (pinkWeight >= 0.95) {
        if (cheekBoost > 0) {
          data[idx] = clampByte(r + 4 * cheekBoost);
          data[idx + 1] = clampByte(g - 18 * cheekBoost);
          data[idx + 2] = clampByte(b - 10 * cheekBoost);
        }
        continue;
      }

      // Preserve pure white eye specular highlights inside eye region
      const nx = (x - minX) / spanX;
      if (lum > 246 && r - b < 12 && nx > 0.48 && nx < 0.92 && ny > 0.22 && ny < 0.55) {
        continue;
      }

      // Continuous blend between cream belly (0) and golden fur (1)
      const warmth = smoothstep(14, 38, gb);
      const darkFur = smoothstep(245, 224, lum);
      const furWeight = Math.min(1, warmth * 0.85 + darkFur * 0.35);

      let targetFurR = furR;
      let targetFurG = furG;
      let targetFurB = furB;

      if (furWeight > 0.08) {
        // Ear tip / inner-ear tinting
        if (earRgb) {
          const earMask =
            pose === 'sleep'
              ? Math.max(
                  ellipseMask(nx, ny, 0.36, 0.22, 0.12, 0.1, 0.3),
                  ellipseMask(nx, ny, 0.78, 0.22, 0.11, 0.1, 0.3)
                )
              : isPureWhite
              ? Math.max(
                  ellipseMask(nx, ny, 0.41, 0.16, 0.11, 0.1, 0.34),
                  ellipseMask(nx, ny, 0.75, 0.13, 0.1, 0.095, 0.34)
                )
              : Math.max(
                  ellipseMask(nx, ny, 0.4, 0.14, 0.13, 0.13, 0.32),
                  ellipseMask(nx, ny, 0.76, 0.11, 0.12, 0.12, 0.32)
                );
          if (earMask > 0) {
            const earBlend = isPureWhite ? 0.78 : 0.85;
            targetFurR += (earRgb[0] - targetFurR) * earMask * earBlend;
            targetFurG += (earRgb[1] - targetFurG) * earMask * earBlend;
            targetFurB += (earRgb[2] - targetFurB) * earMask * earBlend;
          }
        }

        if (coat.pattern === 'calico' && p1 && p2) {
          const m1 =
            pose === 'sleep'
              ? Math.max(
                  ellipseMask(nx, ny, 0.28, 0.38, 0.26, 0.24, 0.24),
                  ellipseMask(nx, ny, 0.72, 0.24, 0.18, 0.16, 0.26)
                )
              : Math.max(
                  ellipseMask(nx, ny, 0.34, 0.24, 0.24, 0.22, 0.24),
                  ellipseMask(nx, ny, 0.22, 0.54, 0.22, 0.22, 0.24)
                );
          const m2 =
            pose === 'sleep'
              ? Math.max(
                  ellipseMask(nx, ny, 0.36, 0.72, 0.22, 0.2, 0.24),
                  ellipseMask(nx, ny, 0.44, 0.18, 0.16, 0.14, 0.24)
                )
              : Math.max(
                  ellipseMask(nx, ny, 0.76, 0.14, 0.18, 0.16, 0.24),
                  ellipseMask(nx, ny, 0.28, 0.76, 0.22, 0.18, 0.24)
                );
          if (m1 > 0) {
            targetFurR += (p1[0] - targetFurR) * m1;
            targetFurG += (p1[1] - targetFurG) * m1;
            targetFurB += (p1[2] - targetFurB) * m1;
          }
          if (m2 > 0) {
            targetFurR += (p2[0] - targetFurR) * m2;
            targetFurG += (p2[1] - targetFurG) * m2;
            targetFurB += (p2[2] - targetFurB) * m2;
          }
        } else if (coat.pattern === 'panda' && p1) {
          const m =
            pose === 'sleep'
              ? Math.max(
                  ellipseMask(nx, ny, 0.35, 0.22, 0.15, 0.13, 0.2),
                  ellipseMask(nx, ny, 0.78, 0.22, 0.14, 0.13, 0.2),
                  ellipseMask(nx, ny, 0.25, 0.52, 0.21, 0.23, 0.22),
                  ellipseMask(nx, ny, 0.46, 0.82, 0.16, 0.14, 0.22)
                )
              : Math.max(
                  ellipseMask(nx, ny, 0.4, 0.15, 0.15, 0.15, 0.2),
                  ellipseMask(nx, ny, 0.76, 0.11, 0.14, 0.14, 0.2),
                  ellipseMask(nx, ny, 0.24, 0.48, 0.2, 0.22, 0.22),
                  ellipseMask(nx, ny, 0.34, 0.78, 0.17, 0.14, 0.22)
                );
          if (m > 0) {
            targetFurR += (p1[0] - targetFurR) * m;
            targetFurG += (p1[1] - targetFurG) * m;
            targetFurB += (p1[2] - targetFurB) * m;
          }
        } else if (coat.pattern === 'dorsal_stripe' && p1) {
          const m =
            pose === 'sleep'
              ? Math.max(
                  ellipseMask(nx, ny, 0.56, 0.18, 0.24, 0.1, 0.32),
                  ellipseMask(nx, ny, 0.26, 0.42, 0.14, 0.24, 0.32)
                )
              : Math.max(
                  ellipseMask(nx, ny, 0.58, 0.14, 0.18, 0.09, 0.34),
                  ellipseMask(nx, ny, 0.28, 0.36, 0.12, 0.22, 0.32),
                  ellipseMask(nx, ny, 0.18, 0.62, 0.1, 0.18, 0.32)
                );
          if (m > 0) {
            targetFurR += (p1[0] - targetFurR) * m * 0.92;
            targetFurG += (p1[1] - targetFurG) * m * 0.92;
            targetFurB += (p1[2] - targetFurB) * m * 0.92;
          }
        } else if (coat.pattern === 'cookie_spots' && p1) {
          const m = Math.max(
            ellipseMask(nx, ny, 0.26, 0.44, 0.09, 0.09, 0.24),
            ellipseMask(nx, ny, 0.19, 0.64, 0.08, 0.08, 0.24),
            ellipseMask(nx, ny, 0.34, 0.68, 0.075, 0.075, 0.24),
            ellipseMask(nx, ny, 0.56, 0.17, 0.08, 0.06, 0.26)
          );
          if (m > 0) {
            targetFurR += (p1[0] - targetFurR) * m * 0.9;
            targetFurG += (p1[1] - targetFurG) * m * 0.9;
            targetFurB += (p1[2] - targetFurB) * m * 0.9;
          }
        } else if (coat.pattern === 'milk_tea_spots' && p1) {
          const m = Math.max(
            ellipseMask(nx, ny, 0.26, 0.52, 0.15, 0.15, 0.32),
            ellipseMask(nx, ny, 0.58, 0.15, 0.12, 0.08, 0.34),
            ellipseMask(nx, ny, 0.36, 0.76, 0.12, 0.1, 0.32)
          );
          if (m > 0) {
            targetFurR += (p1[0] - targetFurR) * m * 0.85;
            targetFurG += (p1[1] - targetFurG) * m * 0.85;
            targetFurB += (p1[2] - targetFurB) * m * 0.85;
          }
        }
      }

      const baseR = belR + (targetFurR - belR) * furWeight;
      const baseG = belG + (targetFurG - belG) * furWeight;
      const baseB = belB + (targetFurB - belB) * furWeight;

      const refLum = 226 + (1 - furWeight) * 20;
      const shade = isPureWhite
        ? Math.max(0.76, Math.min(1.03, lum / refLum))
        : Math.max(0.68, Math.min(1.12, lum / refLum));

      let recoloredR = baseR * shade;
      let recoloredG = baseG * shade;
      let recoloredB = baseB * shade;

      // Soft warm-beige / light-gray shadow contour for pure_white so volume reads cleanly on light sand
      if (isPureWhite && shade < 0.97) {
        const contourDepth = Math.min(1, (0.97 - shade) / 0.2);
        recoloredR += (220 - recoloredR) * contourDepth * 0.38;
        recoloredG += (214 - recoloredG) * contourDepth * 0.42;
        recoloredB += (210 - recoloredB) * contourDepth * 0.38;
      }

      // Blend smoothly with preserved outline & pink regions
      const keepOrig = Math.max(outlineKeep, pinkWeight);
      const apply = 1 - keepOrig;

      data[idx] = clampByte(r * keepOrig + recoloredR * apply);
      data[idx + 1] = clampByte(g * keepOrig + recoloredG * apply);
      data[idx + 2] = clampByte(b * keepOrig + recoloredB * apply);
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export function coatTextureKey(coat: HamsterCoatId, pose: HamsterPose): string {
  return `hamster_${coat}_${pose}`;
}

export function coatAnimKey(coat: HamsterCoatId, anim: 'walk' | 'dig'): string {
  return `hamster_${coat}_${anim}_loop`;
}

/**
 * Lazily generates & caches all 5 Power-of-Two pose textures + walk/dig animations for a given coat.
 * Safe to call repeatedly; no-ops if already baked.
 */
export function ensureCoatTextures(scene: Phaser.Scene, coatId: HamsterCoatId): void {
  const baseKey = coatTextureKey(coatId, 'idle');
  if (scene.textures.exists(baseKey)) return;

  const coat = HAMSTER_COATS[coatId] ?? HAMSTER_COATS.golden_pudding;

  // 1. Idle (256x256 POT)
  const baseImg = scene.textures.get('hamster_base').getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (baseImg) {
    const tex = scene.textures.createCanvas(baseKey, 256, 256);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(baseImg, 0, 0, 256, 256);
      recolorHamsterFrame(ctx, 256, 256, coat, 'idle');
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  // 2. Cheeks (bottom 256x256 POT)
  const cheeksKey = coatTextureKey(coatId, 'cheeks');
  const cheeksImg = scene.textures.get('hamster_cheeks').getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (cheeksImg && !scene.textures.exists(cheeksKey)) {
    const tex = scene.textures.createCanvas(cheeksKey, 256, 256);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cheeksImg, 0, 256, 256, 256, 0, 0, 256, 256);
      recolorHamsterFrame(ctx, 256, 256, coat, 'cheeks');
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  // 3. Sleep (256x256 POT scaled from bottom-center 288x288)
  const sleepKey = coatTextureKey(coatId, 'sleep');
  const sleepImg = scene.textures.get('hamster_sleep').getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (sleepImg && !scene.textures.exists(sleepKey)) {
    const tex = scene.textures.createCanvas(sleepKey, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        sleepImg,
        CROP_SRC_X,
        CROP_SRC_Y,
        SHEET_CROP_SRC_SIZE,
        SHEET_CROP_SRC_SIZE,
        0,
        0,
        SHEET_FRAME_SIZE,
        SHEET_FRAME_SIZE
      );
      recolorHamsterFrame(ctx, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE, coat, 'sleep');
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  // 4. Walk spritesheet (1024x1024 POT = 4x4 grid of 256x256, using frames 0..11)
  const walkKey = coatTextureKey(coatId, 'walk');
  const walkImg = scene.textures.get('hamster_walk').getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (walkImg && !scene.textures.exists(walkKey)) {
    const tex = scene.textures.createCanvas(walkKey, 1024, 1024);
    if (tex) {
      const sheetCtx = tex.getContext();
      sheetCtx.imageSmoothingEnabled = true;
      sheetCtx.imageSmoothingQuality = 'high';
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = SHEET_FRAME_SIZE;
      frameCanvas.height = SHEET_FRAME_SIZE;
      const frameCtx = frameCanvas.getContext('2d', { willReadFrequently: true })!;
      frameCtx.imageSmoothingEnabled = true;
      frameCtx.imageSmoothingQuality = 'high';

      for (let i = 0; i < 12; i++) {
        const srcIdx = 4 + i;
        const srcCol = srcIdx % 8;
        const srcRow = Math.floor(srcIdx / 8);
        frameCtx.clearRect(0, 0, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
        frameCtx.drawImage(
          walkImg,
          srcCol * 512 + CROP_SRC_X,
          srcRow * 512 + CROP_SRC_Y,
          SHEET_CROP_SRC_SIZE,
          SHEET_CROP_SRC_SIZE,
          0,
          0,
          SHEET_FRAME_SIZE,
          SHEET_FRAME_SIZE
        );
        recolorHamsterFrame(frameCtx, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE, coat, 'walk');
        const dstCol = i % 4;
        const dstRow = Math.floor(i / 4);
        const dx = dstCol * SHEET_FRAME_SIZE;
        const dy = dstRow * SHEET_FRAME_SIZE;
        sheetCtx.drawImage(frameCanvas, dx, dy);
        tex.add(i, 0, dx, dy, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
      }
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  const walkAnim = coatAnimKey(coatId, 'walk');
  if (!scene.anims.exists(walkAnim)) {
    scene.anims.create({
      key: walkAnim,
      frames: Array.from({ length: 12 }, (_, i) => ({ key: walkKey, frame: i })),
      frameRate: 12,
      repeat: -1,
    });
  }

  // 5. Dig spritesheet (1024x1024 POT = 4x4 grid of 256x256, using frames 0..15)
  const digKey = coatTextureKey(coatId, 'dig');
  const digImg = scene.textures.get('hamster_dig').getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  if (digImg && !scene.textures.exists(digKey)) {
    const tex = scene.textures.createCanvas(digKey, 1024, 1024);
    if (tex) {
      const sheetCtx = tex.getContext();
      sheetCtx.imageSmoothingEnabled = true;
      sheetCtx.imageSmoothingQuality = 'high';
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = SHEET_FRAME_SIZE;
      frameCanvas.height = SHEET_FRAME_SIZE;
      const frameCtx = frameCanvas.getContext('2d', { willReadFrequently: true })!;
      frameCtx.imageSmoothingEnabled = true;
      frameCtx.imageSmoothingQuality = 'high';

      for (let i = 0; i < 16; i++) {
        const srcIdx = 4 + i;
        const srcCol = srcIdx % 8;
        const srcRow = Math.floor(srcIdx / 8);
        frameCtx.clearRect(0, 0, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
        frameCtx.drawImage(
          digImg,
          srcCol * 512 + CROP_SRC_X,
          srcRow * 512 + CROP_SRC_Y,
          SHEET_CROP_SRC_SIZE,
          SHEET_CROP_SRC_SIZE,
          0,
          0,
          SHEET_FRAME_SIZE,
          SHEET_FRAME_SIZE
        );
        recolorHamsterFrame(frameCtx, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE, coat, 'dig');
        const dstCol = i % 4;
        const dstRow = Math.floor(i / 4);
        const dx = dstCol * SHEET_FRAME_SIZE;
        const dy = dstRow * SHEET_FRAME_SIZE;
        sheetCtx.drawImage(frameCanvas, dx, dy);
        tex.add(i, 0, dx, dy, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
      }
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  const digAnim = coatAnimKey(coatId, 'dig');
  if (!scene.anims.exists(digAnim)) {
    scene.anims.create({
      key: digAnim,
      frames: Array.from({ length: 16 }, (_, i) => ({ key: digKey, frame: i })),
      frameRate: 14,
      repeat: -1,
    });
  }
}

// ============================================================
// STORYBOOK CHIBI ACCESSORY TEXTURES (64x64 Canvas2D)
// ============================================================

const OUTLINE = '#4a2614';

function drawAccessoryOnContext(ctx: CanvasRenderingContext2D, id: HamsterAccessoryId): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (id === 'sprout') {
    // Stem
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(32, 54);
    ctx.quadraticCurveTo(31, 38, 33, 27);
    ctx.stroke();

    ctx.strokeStyle = '#6db84b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(32, 54);
    ctx.quadraticCurveTo(31, 38, 33, 27);
    ctx.stroke();

    // Left leaf
    ctx.fillStyle = '#8be063';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(32, 31);
    ctx.bezierCurveTo(18, 28, 10, 18, 16, 12);
    ctx.bezierCurveTo(23, 8, 31, 18, 32, 31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right leaf
    ctx.fillStyle = '#79cf54';
    ctx.beginPath();
    ctx.moveTo(33, 29);
    ctx.bezierCurveTo(45, 25, 54, 15, 48, 10);
    ctx.bezierCurveTo(41, 6, 33, 17, 33, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Leaf highlights
    ctx.fillStyle = '#c8fa9e';
    ctx.beginPath();
    ctx.ellipse(22, 18, 4, 2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(42, 16, 3.8, 1.8, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'flower_clip') {
    // Tiny green side leaf
    ctx.fillStyle = '#7fd45d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(46, 40, 10, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 5 soft pastel blossom petals
    const cx = 31;
    const cy = 32;
    const petalColors = ['#fff5f8', '#ffd2e0', '#ffe3ec', '#ffd2e0', '#fff5f8'];
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(ang) * 12;
      const py = cy + Math.sin(ang) * 12;
      ctx.fillStyle = petalColors[i];
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Sunny yellow center
    ctx.fillStyle = '#ffd954';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5be';
    ctx.beginPath();
    ctx.arc(cx - 2.2, cy - 2.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'straw_hat') {
    // Wide oval straw brim
    ctx.fillStyle = '#f2cc74';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(32, 42, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dome crown
    ctx.fillStyle = '#f7d888';
    ctx.beginPath();
    ctx.moveTo(15, 40);
    ctx.bezierCurveTo(15, 16, 49, 16, 49, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm berry-red ribbon band
    ctx.fillStyle = '#e05a5a';
    ctx.beginPath();
    ctx.ellipse(32, 37, 17, 5, 0, 0, Math.PI);
    ctx.lineTo(15, 34);
    ctx.ellipse(32, 34, 17, 4.5, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute woven highlight & tiny side bow dot
    ctx.strokeStyle = '#fff0bc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(28, 25, 6, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();

    ctx.fillStyle = '#ff7d7d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(46, 37, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'scarf') {
    // Fluttering side tail
    ctx.fillStyle = '#d94c4c';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 34);
    ctx.quadraticCurveTo(54, 40, 50, 55);
    ctx.lineTo(39, 53);
    ctx.quadraticCurveTo(42, 42, 34, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream stripe on tail
    ctx.fillStyle = '#fff0cf';
    ctx.fillRect(42, 46, 7, 3.5);

    // Cozy neck wrap
    ctx.fillStyle = '#e85a5a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(10, 26);
    ctx.quadraticCurveTo(32, 36, 52, 26);
    ctx.quadraticCurveTo(55, 33, 50, 38);
    ctx.quadraticCurveTo(32, 47, 12, 38);
    ctx.quadraticCurveTo(7, 32, 10, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cozy knit stripes
    ctx.strokeStyle = '#fff0cf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(21, 31);
    ctx.lineTo(19, 39);
    ctx.moveTo(33, 33);
    ctx.lineTo(32, 42);
    ctx.moveTo(44, 31);
    ctx.lineTo(44, 38);
    ctx.stroke();
  } else if (id === 'glasses') {
    // Soft translucent sky lens tint
    ctx.fillStyle = 'rgba(210, 242, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(20, 32, 11.5, 0, Math.PI * 2);
    ctx.arc(46, 32, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Outer dark-brown comic outline for crisp readability
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(20, 32, 11.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 32, 10.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(31, 31);
    ctx.quadraticCurveTo(33.5, 28, 36, 31);
    ctx.stroke();

    // Antique gold frames
    ctx.strokeStyle = '#f2c15a';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(20, 32, 11.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 32, 10.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(31, 31);
    ctx.quadraticCurveTo(33.5, 28, 36, 31);
    ctx.stroke();

    // Lens sparkles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(20, 32, 6.5, Math.PI * 1.15, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 32, 6, Math.PI * 1.15, Math.PI * 1.5);
    ctx.stroke();
  } else if (id === 'bow') {
    // Left loop
    ctx.fillStyle = '#ff85a8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.bezierCurveTo(18, 16, 7, 22, 11, 34);
    ctx.bezierCurveTo(14, 44, 24, 42, 32, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right loop
    ctx.fillStyle = '#ff729a';
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.bezierCurveTo(46, 16, 57, 22, 53, 34);
    ctx.bezierCurveTo(50, 44, 40, 42, 32, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center knot
    ctx.fillStyle = '#ffa8c2';
    ctx.beginPath();
    ctx.arc(32, 33, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute polka dot highlights
    ctx.fillStyle = '#ffe3ec';
    ctx.beginPath();
    ctx.arc(19, 30, 2.2, 0, Math.PI * 2);
    ctx.arc(45, 30, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'explorer_hat') {
    // Leather headband strap
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(10, 36);
    ctx.quadraticCurveTo(32, 24, 54, 36);
    ctx.stroke();

    ctx.strokeStyle = '#9e6234';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(10, 36);
    ctx.quadraticCurveTo(32, 24, 54, 36);
    ctx.stroke();

    // Brass headlamp housing
    ctx.fillStyle = '#d99a38';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(36, 28, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm glowing lamp glass
    const grad = ctx.createRadialGradient(35, 27, 1, 36, 28, 8);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#fff099');
    grad.addColorStop(1, '#f5ba42');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(36, 28, 7.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export const ACCESSORY_TEX_SIZE = 128;
export const ACCESSORY_TEX_SCALE = 64 / ACCESSORY_TEX_SIZE; // 0.5

export function createAccessoryTextures(scene: Phaser.Scene): void {
  for (const id of HAMSTER_ACCESSORY_ORDER) {
    if (id === 'none') continue;
    const def = HAMSTER_ACCESSORIES[id];
    if (scene.textures.exists(def.textureKey)) continue;
    const tex = scene.textures.createCanvas(def.textureKey, ACCESSORY_TEX_SIZE, ACCESSORY_TEX_SIZE);
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const scale = ACCESSORY_TEX_SIZE / 64;
    ctx.scale(scale, scale);
    drawAccessoryOnContext(ctx, id);
    ctx.restore();
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
}

// ============================================================
// LIVE PORTRAIT GENERATOR FOR HAMSTER INSPECTION CARD
// ============================================================

const portraitCache = new Map<string, string>();

/**
 * Generates & caches a 144x144 (3x Retina for 36-48px CSS avatar) transparent PNG data URL
 * showing the hamster's exact coat & accessory.
 */
export function getHamsterPortraitDataUrl(
  scene: Phaser.Scene,
  coatId: HamsterCoatId,
  accessoryId: HamsterAccessoryId
): string {
  const key = `${coatId}__${accessoryId}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  ensureCoatTextures(scene, coatId);

  const portraitPx = 144;
  const logicalPx = 96;
  const scale = portraitPx / logicalPx;

  const canvas = document.createElement('canvas');
  canvas.width = portraitPx;
  canvas.height = portraitPx;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(scale, scale);

  const baseTex = scene.textures.get(coatTextureKey(coatId, 'idle'));
  const src = baseTex?.getSourceImage() as HTMLCanvasElement | HTMLImageElement | undefined;
  if (src) {
    // Draw hamster slightly lower so tall head accessories (sprout, straw hat) never clip!
    ctx.drawImage(src, 10, 16, 76, 76);
  }

  if (accessoryId !== 'none') {
    const accDef = HAMSTER_ACCESSORIES[accessoryId];
    const anc = accDef.anchors.idle;
    // Map world-space offset (base height ~53.8px -> portrait hamster height 76px => factor ~1.41)
    const factor = 76 / 53.8;
    const px = 48 + anc.dx * factor;
    const py = 89 + anc.dy * factor;
    const accSize = 64 * accDef.baseScale * factor * 0.92;

    const accCanvas = document.createElement('canvas');
    accCanvas.width = ACCESSORY_TEX_SIZE;
    accCanvas.height = ACCESSORY_TEX_SIZE;
    const accCtx = accCanvas.getContext('2d')!;
    accCtx.imageSmoothingEnabled = true;
    accCtx.imageSmoothingQuality = 'high';
    accCtx.scale(ACCESSORY_TEX_SIZE / 64, ACCESSORY_TEX_SIZE / 64);
    drawAccessoryOnContext(accCtx, accessoryId);

    ctx.save();
    ctx.translate(px, py);
    if (anc.rot) ctx.rotate(anc.rot);
    ctx.drawImage(accCanvas, -accSize * 0.5, -accSize * 0.5, accSize, accSize);
    ctx.restore();
  }

  const url = canvas.toDataURL('image/png');
  portraitCache.set(key, url);
  return url;
}
