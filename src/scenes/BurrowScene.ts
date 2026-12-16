import Phaser from 'phaser';
import {
  DECOR_CONFIG,
  DEFAULT_ZOOM_DESKTOP,
  DEFAULT_ZOOM_MOBILE,
  GRID_H,
  GRID_W,
  MAX_ZOOM,
  MIN_ZOOM,
  ROOM_CONFIG,
  SEASON_CONFIG,
  TILE_SIZE,
  WORLD_H,
  WORLD_W,
} from '../config';
import {
  ACCESSORY_TEX_SCALE,
  coatAnimKey,
  coatTextureKey,
  createAccessoryTextures,
  ensureCoatTextures,
  HAMSTER_ACCESSORIES,
  SHEET_WORLD_SCALE_MULT,
  type HamsterPose,
} from '../hamsterAppearance';
import type { IconName } from '../icons';
import { registerAutoSave, saveKingdomData, sound } from '../platform';
import {
  AGRI_ROOM_CONFIG,
  BIOME_CONFIG,
  CROP_CONFIG,
  CROP_STAGE_NAMES,
  CRITTER_CONFIG,
  isAgriRoom,
  isPlotRoom,
  SUNFLOWER_VARIETIES,
} from '../ecologyConfig';
import { getDaylightFactor } from '../ecologyWorld';
import type {
  ActiveEcoEvent,
  CropType,
  DecorType,
  HamsterCoatId,
  HamsterEntity,
  HamsterRole,
  KingdomSaveData,
  RoomType,
  TileCell,
  ToolType,
} from '../types';
import { ColonyWorld } from '../world';

interface HamsterVisual {
  sprite: Phaser.GameObjects.Sprite;
  accessorySprite: Phaser.GameObjects.Image;
  coat: HamsterCoatId;
  shadow: Phaser.GameObjects.Ellipse;
  boostAura: Phaser.GameObjects.Image;
  selectRing: Phaser.GameObjects.Arc;
  nameTag: Phaser.GameObjects.Text;
  carryBg: Phaser.GameObjects.Arc;
  carryIcon: Phaser.GameObjects.Image;
  lastAnim: string;
  zzzTimer: number;
}

interface FoodVisual {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  glow: Phaser.GameObjects.Image;
  baseY: number;
}

interface FloatingSpore {
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  phase: number;
  speedX: number;
  speedY: number;
  ampX: number;
  ampY: number;
  baseAlpha: number;
}

interface HangingVine {
  x: number;
  y: number;
  length: number;
  phase: number;
  speed: number;
  swayAmp: number;
  leafCount: number;
  hasBud: boolean;
  tintLeaf: number;
}

interface FloraGlow {
  sprite: Phaser.GameObjects.Image;
  phase: number;
  baseAlpha: number;
}

export interface SceneHooks {
  onHudSync: (world: ColonyWorld, tool: ToolType, screen: 'title' | 'playing') => void;
  onToast: (text: string, isRuin?: boolean, icon?: IconName) => void;
  onInspect: (title: string, body: string, icon?: IconName) => void;
  onInspectPlot?: (cell: TileCell) => void;
  onEcoEvent?: (ev: ActiveEcoEvent) => void;
  onClearInspect: () => void;
  onSelectHamster: (hamster: HamsterEntity | null) => void;
  onZoomChange: (zoomPercent: number) => void;
  onOpenDecorDrawer?: () => void;
  onCancelRequested?: () => boolean;
}

function hash2D(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export class BurrowScene extends Phaser.Scene {
  public world!: ColonyWorld;
  public activeTool: ToolType = 'dig';
  public selectedDecor: DecorType | null = null;
  public screen: 'title' | 'playing' = 'title';
  public paused = false;
  public selectedHamsterId: number | null = null;

  private hooks?: SceneHooks;
  private tileImages: Phaser.GameObjects.Image[][] = [];
  private roomSprites = new Map<string, Phaser.GameObjects.Image>();
  private roomShadows = new Map<string, Phaser.GameObjects.Ellipse>();
  private glowSprites = new Map<string, Phaser.GameObjects.Image>();
  private cropSprites = new Map<string, Phaser.GameObjects.Image>();
  private biomePropSprites = new Map<string, Phaser.GameObjects.Image>();
  private placedDecorSprites = new Map<string, { decor: DecorType; sprite: Phaser.GameObjects.Image }>();
  private placedDecorShadows = new Map<string, Phaser.GameObjects.Ellipse>();
  private placedDecorGlows = new Map<string, Phaser.GameObjects.Image>();
  private craftBubbles = new Map<string, { bg: Phaser.GameObjects.Arc; icon: Phaser.GameObjects.Image }>();
  private ruinSprites = new Map<string, Phaser.GameObjects.Image>();
  private foodVisuals = new Map<number, FoodVisual>();
  private hamsterVisuals = new Map<number, HamsterVisual>();
  private decorSprites: Phaser.GameObjects.Image[] = [];
  private floraGlows: FloraGlow[] = [];
  private hangingVines: HangingVine[] = [];
  private spores: FloatingSpore[] = [];

  private caveShadowGfx!: Phaser.GameObjects.Graphics;
  private caveWallGfx!: Phaser.GameObjects.Graphics;
  private vineGfx!: Phaser.GameObjects.Graphics;
  private biomeFxGfx!: Phaser.GameObjects.Graphics;
  private critterGfx!: Phaser.GameObjects.Graphics;
  private sunbeamGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private hoverGfx!: Phaser.GameObjects.Graphics;
  private buildPreviewSprite!: Phaser.GameObjects.Image;
  private buildHintBg!: Phaser.GameObjects.Graphics;
  private buildHintText!: Phaser.GameObjects.Text;
  private vignetteImg!: Phaser.GameObjects.Image;
  private seasonOverlay!: Phaser.GameObjects.Rectangle;

  private terrainDirty = true;
  private hoverGx = -1;
  private hoverGy = -1;
  private hoverActive = false;
  private isPointerDown = false;
  private isPanning = false;
  private pointerButton = 0;
  private dragStartX = 0;
  private dragStartY = 0;
  private panLastX = 0;
  private panLastY = 0;
  private hasDragged = false;
  private strokeStarted = false;
  private lastStrokeGx = -1;
  private lastStrokeGy = -1;
  private inputGuardUntil = 0;
  private pinchCooldownUntil = 0;
  private tapFeedback: { gx: number; gy: number; ok: boolean; label: string; until: number } | null = null;
  private hudSyncTimer = 0;

  // Smooth zoom & pinch state
  private targetZoom = DEFAULT_ZOOM_DESKTOP;
  private zoomAnchorScreenX: number | null = null;
  private zoomAnchorScreenY: number | null = null;
  private zoomAnchorWorldX = 0;
  private zoomAnchorWorldY = 0;
  private isPinching = false;
  private pinchPrevDist = 0;
  private pinchPrevMidX = 0;
  private pinchPrevMidY = 0;
  private camTargetScrollX: number | null = null;
  private camTargetScrollY: number | null = null;
  private unsubscribeAutoSave?: () => void;

  private keys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    UP: Phaser.Input.Keyboard.Key;
    DOWN: Phaser.Input.Keyboard.Key;
    LEFT: Phaser.Input.Keyboard.Key;
    RIGHT: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
  };

  private readonly baseHamsterScale = (TILE_SIZE * 0.96) / 248;
  private readonly sleepHamsterScale = ((TILE_SIZE * 0.96) / 248) * 0.92;

  constructor() {
    super({ key: 'BurrowScene' });
  }

  public bindHooks(hooks: SceneHooks): void {
    this.hooks = hooks;
  }

  public preload(): void {
    this.load.spritesheet('dirt_wall', 'assets/tiles/dirt_wall.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('burrow_floor', 'assets/tiles/burrow_floor.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('hard_rock', 'assets/tiles/hard_rock.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('ruin_floor', 'assets/tiles/ruin_floor.png', {
      frameWidth: 256,
      frameHeight: 256,
    });

    this.load.image('hamster_base', 'assets/sprites/hamster_base.png');
    this.load.image('hamster_cheeks', 'assets/sprites/hamster_cheeks.png');
    this.load.image('hamster_sleep', 'assets/sprites/hamster_sleep.png');
    this.load.image('ruin_pedestal', 'assets/sprites/ruin_pedestal.png');

    // Handicraft Workshop & Craftable Furniture / Decorations
    this.load.image('craftshop', 'assets/sprites/craftshop.png');
    this.load.image('decor_mushroom_lamp', 'assets/sprites/decor_mushroom_lamp.png');
    this.load.image('decor_woven_rug', 'assets/sprites/decor_woven_rug.png');
    this.load.image('decor_acorn_table', 'assets/sprites/decor_acorn_table.png');
    this.load.image('decor_berry_plant', 'assets/sprites/decor_berry_plant.png');
    this.load.image('decor_hamster_wheel', 'assets/sprites/decor_hamster_wheel.png');

    // Underground Sprout Garden (3 growth stages) & Natural Cave Floor Flora
    this.load.spritesheet('sprout_garden', 'assets/sprites/sprout_garden_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('cave_flora', 'assets/sprites/cave_flora_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });

    this.load.spritesheet('hamster_walk', 'assets/sprites/hamster_walk_8x4.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('hamster_dig', 'assets/sprites/hamster_dig_8x4.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('items_sheet', 'assets/sprites/items_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('rooms_sheet', 'assets/sprites/rooms_sheet_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });

    // Ecology & Agriculture Expansion Spritesheets
    this.load.spritesheet('agri_plots', 'assets/sprites/agri_plots_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('agri_tech', 'assets/sprites/agri_tech_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('agri_extra', 'assets/sprites/agri_extra_2x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('sunflowers', 'assets/sprites/sunflowers_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('biome_props', 'assets/sprites/biome_props_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('crops_a', 'assets/sprites/crops_a_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('crops_b', 'assets/sprites/crops_b_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  public create(): void {
    this.world = new ColonyWorld();
    this.activeTool = 'dig';
    this.selectedDecor = null;
    this.screen = 'title';
    this.paused = false;
    this.selectedHamsterId = null;
    this.terrainDirty = true;
    this.hoverGx = -1;
    this.hoverGy = -1;
    this.hoverActive = false;
    this.isPointerDown = false;
    this.isPanning = false;
    this.isPinching = false;
    this.hasDragged = false;
    this.strokeStarted = false;
    this.lastStrokeGx = -1;
    this.lastStrokeGy = -1;
    this.inputGuardUntil = 0;
    this.pinchCooldownUntil = 0;
    this.tapFeedback = null;
    this.pointerButton = 0;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.panLastX = 0;
    this.panLastY = 0;
    this.hudSyncTimer = 0;
    this.tileImages = [];
    this.roomSprites.clear();
    this.roomShadows.clear();
    this.glowSprites.clear();
    this.cropSprites.clear();
    this.biomePropSprites.clear();
    this.placedDecorSprites.clear();
    this.placedDecorShadows.clear();
    this.placedDecorGlows.clear();
    this.craftBubbles.clear();
    this.ruinSprites.clear();
    this.foodVisuals.clear();
    this.hamsterVisuals.clear();
    this.decorSprites = [];
    this.floraGlows = [];
    this.hangingVines = [];
    this.spores = [];

    // Enable 2nd touch pointer for pinch-to-zoom
    this.input.addPointer(1);

    this.createHelperTextures();
    this.createAnimations();
    this.buildTileGrid();
    this.createFloatingSpores();

    this.caveShadowGfx = this.add.graphics().setDepth(8);
    this.caveWallGfx = this.add.graphics().setDepth(11);
    this.vineGfx = this.add.graphics().setDepth(12.4);
    this.biomeFxGfx = this.add.graphics().setDepth(12.6);
    this.critterGfx = this.add.graphics().setDepth(33);
    this.overlayGfx = this.add.graphics().setDepth(35);
    this.hoverGfx = this.add.graphics().setDepth(45);
    this.sunbeamGfx = this.add.graphics().setDepth(62);

    this.buildPreviewSprite = this.add
      .image(0, 0, 'rooms_sheet', 1)
      .setDisplaySize(TILE_SIZE * 1.05, TILE_SIZE * 1.05)
      .setAlpha(0.55)
      .setDepth(44)
      .setVisible(false);

    this.buildHintBg = this.add.graphics().setDepth(75).setVisible(false);
    this.buildHintText = this.add
      .text(0, 0, '', {
        fontFamily: '"Varela Round", "PingFang SC", "Microsoft YaHei", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff6e5',
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(76)
      .setVisible(false);

    this.vignetteImg = this.add
      .image(this.scale.width * 0.5, this.scale.height * 0.5, 'cozy_vignette')
      .setOrigin(0.5, 0.5)
      .setDisplaySize(this.scale.width, this.scale.height)
      .setScrollFactor(0)
      .setDepth(88)
      .setAlpha(0.48);

    this.seasonOverlay = this.add
      .rectangle(this.scale.width * 0.5, this.scale.height * 0.5, 128, 128, 0x000000, 0)
      .setOrigin(0.5, 0.5)
      .setDisplaySize(this.scale.width, this.scale.height)
      .setScrollFactor(0)
      .setDepth(90);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    this.targetZoom = this.getDefaultZoom();
    cam.setZoom(this.getEffectiveZoom(this.targetZoom * 1.06));
    this.centerCameraOnHall(true);

    this.setupInput();
    this.handleResize(this.scale.gameSize);
    this.scale.on('resize', this.handleResize, this);

    this.unsubscribeAutoSave = registerAutoSave(() => {
      if (this.screen === 'playing' && this.world) {
        return this.world.serialize();
      }
      return null;
    });

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.unsubscribeAutoSave?.();
      this.unsubscribeAutoSave = undefined;
    });

    this.syncVisuals(0);
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    this.hooks?.onZoomChange(this.getZoomPercent());
  }

  private getDpr(): number {
    return Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
  }

  private getCssWidth(): number {
    return this.scale.width / this.getDpr();
  }

  private getCssHeight(): number {
    return this.scale.height / this.getDpr();
  }

  private getEffectiveZoom(logicalZoom: number): number {
    return logicalZoom * this.getDpr();
  }

  private getLogicalZoom(): number {
    const dpr = this.getDpr();
    return (this.cameras?.main?.zoom ?? this.targetZoom * dpr) / dpr;
  }

  private getTextResolution(): number {
    return Math.min(4, Math.max(2, Math.ceil(this.getDpr() * 1.5)));
  }

  private getDefaultZoom(): number {
    return this.getCssWidth() < 700 || this.getCssHeight() < 440
      ? DEFAULT_ZOOM_MOBILE
      : DEFAULT_ZOOM_DESKTOP;
  }

  private createHelperTextures(): void {
    if (!this.textures.exists('lantern_glow')) {
      const canvasTex = this.textures.createCanvas('lantern_glow', 128, 128);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
        grad.addColorStop(0, 'rgba(255, 234, 170, 0.56)');
        grad.addColorStop(0.45, 'rgba(255, 194, 96, 0.24)');
        grad.addColorStop(1, 'rgba(255, 150, 50, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('cozy_vignette')) {
      const canvasTex = this.textures.createCanvas('cozy_vignette', 256, 256);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 72, 128, 128, 158);
        grad.addColorStop(0, 'rgba(28, 14, 6, 0)');
        grad.addColorStop(0.68, 'rgba(28, 14, 6, 0.14)');
        grad.addColorStop(1, 'rgba(20, 9, 4, 0.68)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('dirt_puff')) {
      const canvasTex = this.textures.createCanvas('dirt_puff', 32, 32);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.save();
        ctx.scale(32 / 20, 32 / 20);
        const grad = ctx.createRadialGradient(10, 10, 2, 10, 10, 9);
        grad.addColorStop(0, 'rgba(255, 235, 205, 0.95)');
        grad.addColorStop(0.6, 'rgba(214, 154, 98, 0.85)');
        grad.addColorStop(1, 'rgba(180, 118, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(10, 10, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('spore_dot')) {
      const canvasTex = this.textures.createCanvas('spore_dot', 32, 32);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.save();
        ctx.scale(2, 2);
        const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 7.5);
        grad.addColorStop(0, 'rgba(255, 248, 214, 1)');
        grad.addColorStop(0.5, 'rgba(255, 224, 142, 0.55)');
        grad.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(8, 8, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('heart_particle')) {
      const canvasTex = this.textures.createCanvas('heart_particle', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.save();
        ctx.scale(64 / 24, 64 / 24);
        ctx.fillStyle = '#ff8fb8';
        ctx.strokeStyle = '#442412';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, 20);
        ctx.bezierCurveTo(4, 15, 3, 9, 7, 6.5);
        ctx.bezierCurveTo(9.5, 5, 11.2, 6.8, 12, 8.2);
        ctx.bezierCurveTo(12.8, 6.8, 14.5, 5, 17, 6.5);
        ctx.bezierCurveTo(21, 9, 20, 15, 12, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('star_particle')) {
      const canvasTex = this.textures.createCanvas('star_particle', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.save();
        ctx.scale(64 / 24, 64 / 24);
        ctx.fillStyle = '#ffe378';
        ctx.strokeStyle = '#442412';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12, 3);
        ctx.lineTo(14.6, 9.4);
        ctx.lineTo(21, 12);
        ctx.lineTo(14.6, 14.6);
        ctx.lineTo(12, 21);
        ctx.lineTo(9.4, 14.6);
        ctx.lineTo(3, 12);
        ctx.lineTo(9.4, 9.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('water_drop')) {
      const canvasTex = this.textures.createCanvas('water_drop', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.save();
        ctx.scale(64 / 20, 64 / 20);
        ctx.fillStyle = '#8ee4ff';
        ctx.strokeStyle = '#3a6f8c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(10, 3);
        ctx.bezierCurveTo(14.5, 9, 16, 13, 13.5, 16);
        ctx.bezierCurveTo(11.6, 18, 8.4, 18, 6.5, 16);
        ctx.bezierCurveTo(4, 13, 5.5, 9, 10, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(8.2, 11.2, 1.4, 2.5, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    if (!this.textures.exists('leaf_particle')) {
      const canvasTex = this.textures.createCanvas('leaf_particle', 64, 64);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.save();
        ctx.scale(64 / 20, 64 / 20);
        ctx.fillStyle = '#92db76';
        ctx.strokeStyle = '#3f632e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(4, 15);
        ctx.quadraticCurveTo(4, 5, 16, 4);
        ctx.quadraticCurveTo(15, 15, 4, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#d4f7b5';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(6, 13.5);
        ctx.lineTo(13, 7);
        ctx.stroke();
        ctx.restore();
        canvasTex.refresh();
      }
    }

    createAccessoryTextures(this);
  }

  private createFloatingSpores(): void {
    const cx = (this.world.centerGx + 0.5) * TILE_SIZE;
    const cy = (this.world.centerGy + 0.5) * TILE_SIZE;
    const count = 42;
    const sporePalette = [
      0xa6f29b, // soft glowing moss green
      0xd8f288, // warm chartreuse-gold
      0xffe8a3, // cozy lantern honey-gold
      0x9ee8a6, // pale sage-mint
      0xfff3c4, // warm cream-gold
    ];
    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * WORLD_W * 0.72;
      const spreadY = (Math.random() - 0.5) * WORLD_H * 0.72;
      // Bias half the spores near the central burrow so title screen & starting chambers feel alive
      const nearHall = i < 20;
      const bx = cx + (nearHall ? (Math.random() - 0.5) * TILE_SIZE * 9 : spreadX);
      const by = cy + (nearHall ? (Math.random() - 0.5) * TILE_SIZE * 7 : spreadY);
      const tint = sporePalette[i % sporePalette.length];
      const scale = (0.34 + Math.random() * 0.58) * 0.5;
      const sprite = this.add
        .image(bx, by, 'spore_dot')
        .setTint(tint)
        .setScale(scale)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(64)
        .setAlpha(0.5);

      this.spores.push({
        sprite,
        baseX: bx,
        baseY: by,
        phase: Math.random() * Math.PI * 2,
        speedX: 0.35 + Math.random() * 0.55,
        speedY: 0.3 + Math.random() * 0.5,
        ampX: 18 + Math.random() * 30,
        ampY: 14 + Math.random() * 26,
        baseAlpha: 0.34 + Math.random() * 0.42,
      });
    }
  }

  private createAnimations(): void {
    if (!this.anims.exists('hamster_walk_loop')) {
      this.anims.create({
        key: 'hamster_walk_loop',
        frames: this.anims.generateFrameNumbers('hamster_walk', { start: 4, end: 15 }),
        frameRate: 12,
        repeat: -1,
      });
    }
    if (!this.anims.exists('hamster_dig_loop')) {
      this.anims.create({
        key: 'hamster_dig_loop',
        frames: this.anims.generateFrameNumbers('hamster_dig', { start: 4, end: 19 }),
        frameRate: 14,
        repeat: -1,
      });
    }
  }

  private buildTileGrid(): void {
    for (let y = 0; y < GRID_H; y++) {
      const row: Phaser.GameObjects.Image[] = [];
      for (let x = 0; x < GRID_W; x++) {
        const frameIdx = (y % 4) * 4 + (x % 4);
        const img = this.add
          .image((x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE, 'dirt_wall', frameIdx)
          .setDisplaySize(TILE_SIZE + 0.8, TILE_SIZE + 0.8)
          .setDepth(5);
        row.push(img);
      }
      this.tileImages.push(row);
    }
  }

  private clearDynamicVisuals(): void {
    for (const s of this.roomSprites.values()) s.destroy();
    this.roomSprites.clear();
    for (const s of this.roomShadows.values()) s.destroy();
    this.roomShadows.clear();
    for (const s of this.glowSprites.values()) s.destroy();
    this.glowSprites.clear();
    for (const d of this.placedDecorSprites.values()) d.sprite.destroy();
    this.placedDecorSprites.clear();
    for (const s of this.placedDecorShadows.values()) s.destroy();
    this.placedDecorShadows.clear();
    for (const g of this.placedDecorGlows.values()) g.destroy();
    this.placedDecorGlows.clear();
    for (const b of this.craftBubbles.values()) {
      b.bg.destroy();
      b.icon.destroy();
    }
    this.craftBubbles.clear();
    for (const s of this.ruinSprites.values()) s.destroy();
    this.ruinSprites.clear();
    for (const fv of this.foodVisuals.values()) {
      fv.sprite.destroy();
      fv.shadow.destroy();
      fv.glow.destroy();
    }
    this.foodVisuals.clear();
    for (const vis of this.hamsterVisuals.values()) {
      vis.sprite.destroy();
      vis.accessorySprite.destroy();
      vis.shadow.destroy();
      vis.boostAura.destroy();
      vis.selectRing.destroy();
      vis.nameTag.destroy();
      vis.carryBg.destroy();
      vis.carryIcon.destroy();
    }
    this.hamsterVisuals.clear();
    this.terrainDirty = true;
  }

  private isSolidVisual(gx: number, gy: number): boolean {
    const c = this.world.getCell(gx, gy);
    if (!c) return true;
    if (c.type === 'dirt' || c.type === 'rock') return true;
    if (
      (c.type === 'ruin_floor' || c.type === 'ruin_pedestal' || c.type === 'ruin_chest') &&
      !c.revealed
    ) {
      return true;
    }
    return false;
  }

  private rebuildCaveEdges(): void {
    this.caveShadowGfx.clear();
    this.caveWallGfx.clear();
    this.vineGfx.clear();

    for (const s of this.decorSprites) {
      s.destroy();
    }
    this.decorSprites = [];
    this.floraGlows = [];
    this.hangingVines = [];

    const T = TILE_SIZE;
    const cornerR = 22;

    // Warm storybook moss palette harmonizing with cozy brown dirt & lantern light
    const mossDark = 0x456634;
    const mossMid = 0x668f4e;
    const mossSage = 0x82ad64;
    const mossOlive = 0x77944a;
    const mossHi = 0xa2c97c;

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const x0 = x * T;
        const y0 = y * T;
        const solid = this.isSolidVisual(x, y);

        if (!solid) {
          const cell = this.world.grid[y][x];
          const nSolid = this.isSolidVisual(x, y - 1);
          const sSolid = this.isSolidVisual(x, y + 1);
          const wSolid = this.isSolidVisual(x - 1, y);
          const eSolid = this.isSolidVisual(x + 1, y);

          if (nSolid) {
            this.caveShadowGfx.fillStyle(0x2a1409, 0.28);
            this.caveShadowGfx.fillRect(x0, y0, T, 8);
            this.caveShadowGfx.fillStyle(0x2a1409, 0.14);
            this.caveShadowGfx.fillRect(x0, y0 + 8, T, 8);
            this.caveShadowGfx.fillStyle(0x2a1409, 0.05);
            this.caveShadowGfx.fillRect(x0, y0 + 16, T, 7);
          }
          if (sSolid) {
            this.caveShadowGfx.fillStyle(0x2a1409, 0.18);
            this.caveShadowGfx.fillRect(x0, y0 + T - 7, T, 7);
            this.caveShadowGfx.fillStyle(0x2a1409, 0.06);
            this.caveShadowGfx.fillRect(x0, y0 + T - 14, T, 7);
          }
          if (wSolid) {
            this.caveShadowGfx.fillStyle(0x2a1409, 0.2);
            this.caveShadowGfx.fillRect(x0, y0, 7, T);
            this.caveShadowGfx.fillStyle(0x2a1409, 0.07);
            this.caveShadowGfx.fillRect(x0 + 7, y0, 7, T);
          }
          if (eSolid) {
            this.caveShadowGfx.fillStyle(0x2a1409, 0.2);
            this.caveShadowGfx.fillRect(x0 + T - 7, y0, 7, T);
            this.caveShadowGfx.fillStyle(0x2a1409, 0.07);
            this.caveShadowGfx.fillRect(x0 + T - 14, y0, 7, T);
          }

          const rimOuter = 0x452312;
          const rimFill = 0x734326;
          const rimHi = 0x99623b;

          if (nSolid) {
            this.caveWallGfx.fillStyle(rimFill, 0.98);
            this.caveWallGfx.fillRoundedRect(x0 - 3, y0 - 5, T + 6, 12, 5);
            const bump = hash2D(x * 7 + 1, y * 11 + 2);
            this.caveWallGfx.fillCircle(x0 + T * (0.28 + bump * 0.14), y0 + 4.5, 5.5);
            this.caveWallGfx.fillCircle(x0 + T * (0.68 + bump * 0.12), y0 + 4, 5);
            this.caveWallGfx.fillStyle(rimHi, 0.5);
            this.caveWallGfx.fillRect(x0, y0 - 2, T, 2.5);
            this.caveWallGfx.lineStyle(2, rimOuter, 0.8);
            this.caveWallGfx.lineBetween(x0, y0 + 7, x0 + T, y0 + 7);

            // Organic soft green moss patches clinging along upper cave wall edge
            const mossRoll = hash2D(x * 19 + 3, y * 23 + 7);
            if (mossRoll < 0.8) {
              const mx = x0 + 10 + hash2D(x * 5 + 1, y * 7 + 3) * (T - 20);
              const my = y0 + 2 + hash2D(x * 17, y * 19) * 2.2;
              const patchW = 14 + hash2D(x * 11, y * 13) * 20;
              this.caveWallGfx.fillStyle(mossDark, 0.84);
              this.caveWallGfx.fillEllipse(mx, my + 2.8, patchW + 4, 9.5);
              this.caveWallGfx.fillStyle(mossRoll < 0.42 ? mossMid : mossOlive, 0.94);
              this.caveWallGfx.fillEllipse(mx - 3, my + 0.6, patchW * 0.8, 8.2);
              this.caveWallGfx.fillEllipse(mx + patchW * 0.24, my + 2.0, patchW * 0.56, 7.0);
              this.caveWallGfx.fillStyle(mossSage, 0.92);
              this.caveWallGfx.fillCircle(mx - patchW * 0.18, my - 0.4, 4.2);
              this.caveWallGfx.fillCircle(mx + patchW * 0.12, my + 0.5, 3.8);
              this.caveWallGfx.fillCircle(mx + patchW * 0.3, my + 2.4, 2.8);
              this.caveWallGfx.fillStyle(mossHi, 0.75);
              this.caveWallGfx.fillCircle(mx - patchW * 0.12, my - 1.3, 2.1);
              this.caveWallGfx.fillCircle(mx + patchW * 0.16, my - 0.6, 1.7);
            }

            // Occasional gentle swaying hanging vine / root from upper cave rim
            const vineRoll = hash2D(x * 37 + 11, y * 41 + 17);
            if (vineRoll < 0.42) {
              const vx = x0 + 11 + hash2D(x * 23 + 5, y * 29 + 9) * (T - 22);
              const len = 14 + hash2D(x * 13 + 7, y * 17 + 11) * 16;
              this.hangingVines.push({
                x: vx,
                y: y0 + 4.5,
                length: len,
                phase: hash2D(x * 31, y * 43) * Math.PI * 2,
                speed: 1.15 + hash2D(x * 7, y * 19) * 0.75,
                swayAmp: 2.2 + hash2D(x * 11, y * 23) * 2.4,
                leafCount: len > 22 ? 4 : 3,
                hasBud: hash2D(x * 47, y * 53) < 0.38,
                tintLeaf: vineRoll < 0.2 ? mossSage : mossMid,
              });
            }

            const r = hash2D(x * 3 + 7, y * 5 + 11);
            if (r < 0.28) {
              const rx = x0 + 14 + r * 75;
              this.caveWallGfx.lineStyle(2, 0x6b4328, 0.68);
              this.caveWallGfx.lineBetween(rx, y0 + 5, rx - 3, y0 + 12);
              this.caveWallGfx.lineBetween(rx - 3, y0 + 12, rx + 1, y0 + 16);
            }
          }
          if (sSolid) {
            this.caveWallGfx.fillStyle(rimFill, 0.98);
            this.caveWallGfx.fillRoundedRect(x0 - 3, y0 + T - 6, T + 6, 11, 5);
            const bump = hash2D(x * 5 + 3, y * 9 + 4);
            this.caveWallGfx.fillCircle(x0 + T * (0.3 + bump * 0.15), y0 + T - 4.5, 5);
            this.caveWallGfx.fillCircle(x0 + T * (0.72 - bump * 0.1), y0 + T - 4, 4.5);
            this.caveWallGfx.lineStyle(2, rimOuter, 0.8);
            this.caveWallGfx.lineBetween(x0, y0 + T - 6, x0 + T, y0 + T - 6);

            // Subtle moss tufts along lower inner rim
            const smRoll = hash2D(x * 23 + 9, y * 19 + 5);
            if (smRoll < 0.46) {
              const mx = x0 + 12 + hash2D(x * 9, y * 11) * (T - 24);
              const my = y0 + T - 4.5;
              this.caveWallGfx.fillStyle(mossDark, 0.78);
              this.caveWallGfx.fillEllipse(mx, my, 15, 7);
              this.caveWallGfx.fillStyle(mossMid, 0.9);
              this.caveWallGfx.fillEllipse(mx - 2, my - 0.5, 11, 5.5);
              this.caveWallGfx.fillStyle(mossSage, 0.88);
              this.caveWallGfx.fillCircle(mx + 2, my - 1, 2.8);
            }
          }
          if (wSolid) {
            this.caveWallGfx.fillStyle(rimFill, 0.98);
            this.caveWallGfx.fillRoundedRect(x0 - 5, y0 - 3, 11, T + 6, 5);
            const bump = hash2D(x * 9 + 2, y * 7 + 5);
            this.caveWallGfx.fillCircle(x0 + 4.5, y0 + T * (0.32 + bump * 0.14), 5);
            this.caveWallGfx.fillCircle(x0 + 4, y0 + T * (0.72 - bump * 0.1), 4.5);
            this.caveWallGfx.lineStyle(2, rimOuter, 0.8);
            this.caveWallGfx.lineBetween(x0 + 6, y0, x0 + 6, y0 + T);

            const wmRoll = hash2D(x * 29 + 1, y * 17 + 4);
            if (wmRoll < 0.52) {
              const my = y0 + 12 + hash2D(x * 7, y * 13) * (T - 24);
              this.caveWallGfx.fillStyle(mossDark, 0.8);
              this.caveWallGfx.fillEllipse(x0 + 4.5, my, 7.5, 15);
              this.caveWallGfx.fillStyle(mossMid, 0.9);
              this.caveWallGfx.fillEllipse(x0 + 5, my - 1.5, 5.5, 11);
              this.caveWallGfx.fillStyle(mossSage, 0.85);
              this.caveWallGfx.fillCircle(x0 + 5.2, my + 2, 2.6);
            }
          }
          if (eSolid) {
            this.caveWallGfx.fillStyle(rimFill, 0.98);
            this.caveWallGfx.fillRoundedRect(x0 + T - 6, y0 - 3, 11, T + 6, 5);
            const bump = hash2D(x * 11 + 4, y * 3 + 6);
            this.caveWallGfx.fillCircle(x0 + T - 4.5, y0 + T * (0.3 + bump * 0.14), 5);
            this.caveWallGfx.fillCircle(x0 + T - 4, y0 + T * (0.72 - bump * 0.1), 4.5);
            this.caveWallGfx.lineStyle(2, rimOuter, 0.8);
            this.caveWallGfx.lineBetween(x0 + T - 6, y0, x0 + T - 6, y0 + T);

            const emRoll = hash2D(x * 31 + 2, y * 13 + 8);
            if (emRoll < 0.52) {
              const my = y0 + 12 + hash2D(x * 11, y * 7) * (T - 24);
              this.caveWallGfx.fillStyle(mossDark, 0.8);
              this.caveWallGfx.fillEllipse(x0 + T - 4.5, my, 7.5, 15);
              this.caveWallGfx.fillStyle(mossOlive, 0.9);
              this.caveWallGfx.fillEllipse(x0 + T - 5, my - 1.5, 5.5, 11);
              this.caveWallGfx.fillStyle(mossSage, 0.85);
              this.caveWallGfx.fillCircle(x0 + T - 5.2, my + 2, 2.6);
            }
          }

          if (nSolid && wSolid) this.drawCornerFillet(x0, y0, cornerR, 0, rimFill, rimOuter);
          if (nSolid && eSolid) this.drawCornerFillet(x0 + T, y0, cornerR, 1, rimFill, rimOuter);
          if (sSolid && wSolid) this.drawCornerFillet(x0, y0 + T, cornerR, 2, rimFill, rimOuter);
          if (sSolid && eSolid) this.drawCornerFillet(x0 + T, y0 + T, cornerR, 3, rimFill, rimOuter);

          const pr = hash2D(x * 13 + 3, y * 17 + 9);
          if (pr < 0.25 && (nSolid || sSolid || wSolid || eSolid)) {
            const px = x0 + 14 + hash2D(x + 1, y + 5) * (T - 28);
            const py = y0 + 14 + hash2D(x + 9, y + 2) * (T - 28);
            this.caveShadowGfx.fillStyle(0xb58d63, 0.55);
            this.caveShadowGfx.fillEllipse(px, py, 6.5, 4.2);
            this.caveShadowGfx.fillStyle(0xdec099, 0.45);
            this.caveShadowGfx.fillEllipse(px - 1, py - 0.8, 3, 2);
          }

          // Floor Clover Tufts, Tiny Sprouts & Soft Glowing Ferns near dug-out floor edges & deeper chambers
          const isOpenEmptyFloor =
            cell.type === 'floor' && cell.room === 'none' && cell.decor === null;
          const touchesWall = nSolid || sSolid || wSolid || eSolid;
          const distFromCenter = Math.hypot(x - this.world.centerGx, y - this.world.centerGy);
          const floraRoll = hash2D(x * 43 + 17, y * 59 + 29);
          const spawnThreshold = touchesWall ? 0.42 : distFromCenter > 3.2 ? 0.16 : 0.0;

          if (isOpenEmptyFloor && floraRoll < spawnThreshold) {
            // Tucked gently toward adjacent cave wall so walkways stay airy and readable
            let ox = (hash2D(x * 17 + 3, y * 23 + 1) - 0.5) * 16;
            let oy = (hash2D(x * 29 + 5, y * 31 + 2) - 0.5) * 14;
            if (nSolid && !sSolid) oy = -13 + hash2D(x, y + 3) * 7;
            else if (sSolid && !nSolid) oy = 12 - hash2D(x, y + 7) * 6;
            if (wSolid && !eSolid) ox = -13 + hash2D(x + 5, y) * 7;
            else if (eSolid && !wSolid) ox = 13 - hash2D(x + 9, y) * 7;

            const fx = x0 + T * 0.5 + ox;
            const fy = y0 + T * 0.5 + oy + 8;

            // Choose flora variant: clovers (0), glowing fern (1, more common in deeper chambers), mossy wildflowers (2)
            const typeRoll = hash2D(x * 61 + 7, y * 67 + 13);
            const isDeep = distFromCenter > 3.1;
            const frame =
              isDeep && typeRoll < 0.48
                ? 1
                : typeRoll < 0.52
                ? 0
                : typeRoll < 0.78
                ? 2
                : 1;

            const scaleJitter = 0.84 + hash2D(x * 13, y * 19) * 0.24;
            const floraImg = this.add
              .image(fx, fy, 'cave_flora', frame)
              .setOrigin(0.5, 0.88)
              .setDisplaySize(T * 0.86 * scaleJitter, T * 0.86 * scaleJitter)
              .setFlipX(hash2D(x * 7, y * 11) > 0.5)
              .setAlpha(0.95)
              .setDepth(12.6);
            this.decorSprites.push(floraImg);

            // Soft bioluminescent chartreuse-green glow on ferns (frame 1) & deeper wildflowers
            if (frame === 1 || (isDeep && frame === 2)) {
              const glowAlpha = frame === 1 ? 0.34 : 0.22;
              const fglow = this.add
                .image(fx, fy - 10, 'lantern_glow')
                .setDisplaySize(T * (frame === 1 ? 1.55 : 1.2), T * (frame === 1 ? 1.55 : 1.2))
                .setTint(frame === 1 ? 0xb4f584 : 0xd4f2a0)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setAlpha(glowAlpha)
                .setDepth(12.5);
              this.decorSprites.push(fglow);
              this.floraGlows.push({
                sprite: fglow,
                phase: hash2D(x * 37, y * 41) * Math.PI * 2,
                baseAlpha: glowAlpha,
              });
            }
          }
        } else {
          const nOpen = !this.isSolidVisual(x, y - 1);
          const sOpen = !this.isSolidVisual(x, y + 1);
          const wOpen = !this.isSolidVisual(x - 1, y);
          const eOpen = !this.isSolidVisual(x + 1, y);

          if ((nOpen || sOpen) && (wOpen || eOpen)) {
            const cx = wOpen ? x0 + 6 : x0 + T - 6;
            const cy = nOpen ? y0 + 6 : y0 + T - 6;
            this.caveWallGfx.fillStyle(0x734326, 0.96);
            this.caveWallGfx.fillCircle(cx, cy, 8);
            this.caveWallGfx.lineStyle(2, 0x452312, 0.78);
            this.caveWallGfx.strokeCircle(cx, cy, 8);
          }

          const cell = this.world.grid[y][x];
          const isRockLike =
            cell.type === 'rock' ||
            (!cell.revealed &&
              (cell.type === 'ruin_floor' ||
                cell.type === 'ruin_pedestal' ||
                cell.type === 'ruin_chest'));
          if (isRockLike) {
            const softEarth = 0x5c3720;
            const nDirt = this.world.getCell(x, y - 1)?.type === 'dirt';
            const sDirt = this.world.getCell(x, y + 1)?.type === 'dirt';
            const wDirt = this.world.getCell(x - 1, y)?.type === 'dirt';
            const eDirt = this.world.getCell(x + 1, y)?.type === 'dirt';
            this.caveWallGfx.fillStyle(softEarth, 0.52);
            if (nDirt) this.caveWallGfx.fillRoundedRect(x0 - 2, y0 - 4, T + 4, 8, 4);
            if (sDirt) this.caveWallGfx.fillRoundedRect(x0 - 2, y0 + T - 4, T + 4, 8, 4);
            if (wDirt) this.caveWallGfx.fillRoundedRect(x0 - 4, y0 - 2, 8, T + 4, 4);
            if (eDirt) this.caveWallGfx.fillRoundedRect(x0 + T - 4, y0 - 2, 8, T + 4, 4);
          }

          const dist = Math.hypot(x - this.world.centerGx, y - this.world.centerGy);
          const mr = hash2D(x * 29 + 5, y * 31 + 13);
          if (dist > 4.2 && mr < (isRockLike ? 0.13 : 0.05)) {
            const mx = x0 + T * (0.35 + hash2D(x + 2, y) * 0.3);
            const my = y0 + T * (0.35 + hash2D(x, y + 4) * 0.3);
            const mglow = this.add
              .image(mx, my, 'lantern_glow')
              .setDisplaySize(T * 1.35, T * 1.35)
              .setTint(0x9be2ff)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setAlpha(0.26)
              .setDepth(11.5);
            const dec = this.add
              .image(mx, my, 'items_sheet', 2)
              .setDisplaySize(T * 0.68, T * 0.68)
              .setAlpha(0.92)
              .setDepth(12);
            this.decorSprites.push(mglow, dec);
          }
        }
      }
    }

    this.terrainDirty = false;
  }

  private renderHangingVines(tSec: number): void {
    this.vineGfx.clear();
    for (const v of this.hangingVines) {
      const sway = Math.sin(tSec * v.speed + v.phase) * v.swayAmp;
      const midX = v.x + sway * 0.45;
      const midY = v.y + v.length * 0.52;
      const tipX = v.x + sway;
      const tipY = v.y + v.length;

      // Soft warm olive-brown vine stem
      this.vineGfx.lineStyle(1.8, 0x4f6b35, 0.88);
      this.vineGfx.beginPath();
      this.vineGfx.moveTo(v.x, v.y);
      this.vineGfx.lineTo(midX, midY);
      this.vineGfx.lineTo(tipX, tipY);
      this.vineGfx.strokePath();

      // Tiny hand-painted sage/moss leaves along the swaying stem
      for (let i = 1; i <= v.leafCount; i++) {
        const frac = i / (v.leafCount + 0.5);
        const lx = v.x + sway * frac * frac;
        const ly = v.y + v.length * frac;
        const side = i % 2 === 0 ? 1 : -1;
        this.vineGfx.fillStyle(0x3a5429, 0.85);
        this.vineGfx.fillEllipse(lx + side * 3.1, ly + 0.5, 5.2, 3.2);
        this.vineGfx.fillStyle(v.tintLeaf, 0.95);
        this.vineGfx.fillEllipse(lx + side * 2.8, ly, 4.4, 2.5);
      }

      // Occasional tiny warm cream/yellow cave flower bud at tip
      if (v.hasBud) {
        this.vineGfx.fillStyle(0xfff4c2, 0.94);
        this.vineGfx.fillCircle(tipX, tipY + 0.8, 2.1);
      }
    }
  }

  private drawCornerFillet(
    cx: number,
    cy: number,
    r: number,
    quadrant: number,
    fillColor: number,
    strokeColor: number
  ): void {
    const dx = quadrant === 0 || quadrant === 2 ? 1 : -1;
    const dy = quadrant === 0 || quadrant === 1 ? 1 : -1;

    this.caveWallGfx.fillStyle(fillColor, 0.98);
    this.caveWallGfx.beginPath();
    this.caveWallGfx.moveTo(cx, cy);
    this.caveWallGfx.lineTo(cx + dx * r, cy);
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const px =
        inv * inv * (cx + dx * r) + 2 * inv * t * (cx + dx * r * 0.22) + t * t * cx;
      const py =
        inv * inv * cy + 2 * inv * t * (cy + dy * r * 0.22) + t * t * (cy + dy * r);
      this.caveWallGfx.lineTo(px, py);
    }
    this.caveWallGfx.closePath();
    this.caveWallGfx.fillPath();

    this.caveWallGfx.lineStyle(2, strokeColor, 0.82);
    this.caveWallGfx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const px =
        inv * inv * (cx + dx * r) + 2 * inv * t * (cx + dx * r * 0.22) + t * t * cx;
      const py =
        inv * inv * cy + 2 * inv * t * (cy + dy * r * 0.22) + t * t * (cy + dy * r);
      if (i === 0) this.caveWallGfx.moveTo(px, py);
      else this.caveWallGfx.lineTo(px, py);
    }
    this.caveWallGfx.strokePath();
  }

  private isPlacementTool(tool: ToolType = this.activeTool): boolean {
    return (
      tool === 'granary' ||
      tool === 'nest' ||
      tool === 'workshop' ||
      tool === 'craftshop' ||
      tool === 'garden' ||
      tool === 'lantern' ||
      isAgriRoom(tool) ||
      tool === 'decor'
    );
  }

  private isCanvasEvent(pointer: Phaser.Input.Pointer): boolean {
    const evTarget = (pointer.event as Event | undefined)?.target;
    if (!evTarget) return true;
    return evTarget === this.game.canvas;
  }

  public suppressCanvasInput(ms = 240): void {
    this.inputGuardUntil = Math.max(this.inputGuardUntil, performance.now() + ms);
    this.isPointerDown = false;
    this.isPanning = false;
    this.hasDragged = false;
    this.strokeStarted = false;
    this.hoverActive = false;
    this.lastStrokeGx = -1;
    this.lastStrokeGy = -1;
  }

  private updateCanvasCursor(): void {
    const canvas = this.game?.canvas;
    if (!canvas) return;
    if (this.screen !== 'playing') {
      canvas.style.cursor = 'default';
      return;
    }
    const spaceHeld = Boolean(this.keys?.SPACE?.isDown);
    if (this.isPanning && this.hasDragged) {
      canvas.style.cursor = 'grabbing';
    } else if (spaceHeld || this.activeTool === 'select') {
      canvas.style.cursor = 'grab';
    } else if (this.isPlacementTool()) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'crosshair';
    }
  }

  private setupInput(): void {
    this.input.mouse?.disableContextMenu();

    if (this.input.keyboard) {
      this.keys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        UP: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        DOWN: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        LEFT: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        RIGHT: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        SPACE: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };

      this.input.keyboard.on('keydown-ONE', () => this.screen === 'playing' && this.selectTool('select'));
      this.input.keyboard.on('keydown-TWO', () => this.screen === 'playing' && this.selectTool('dig'));
      this.input.keyboard.on('keydown-THREE', () => this.screen === 'playing' && this.selectTool('granary'));
      this.input.keyboard.on('keydown-FOUR', () => this.screen === 'playing' && this.selectTool('nest'));
      this.input.keyboard.on('keydown-FIVE', () => this.screen === 'playing' && this.selectTool('workshop'));
      this.input.keyboard.on('keydown-SIX', () => this.screen === 'playing' && this.selectTool('lantern'));
      this.input.keyboard.on('keydown-SEVEN', () => this.screen === 'playing' && this.selectTool('craftshop'));
      this.input.keyboard.on('keydown-EIGHT', () => this.screen === 'playing' && this.selectTool('garden'));
      this.input.keyboard.on('keydown-NINE', () => this.screen === 'playing' && this.selectTool('cancel'));
      this.input.keyboard.on('keydown-B', () => {
        if (this.screen === 'playing') this.triggerBreed();
      });
      this.input.keyboard.on('keydown-ESC', () => {
        if (this.screen === 'playing') this.cancelActiveSelection();
      });
      this.input.keyboard.on('keydown-P', () => {
        if (this.screen === 'playing') this.togglePause();
      });
      this.input.keyboard.on('keydown-PLUS', () => this.screen === 'playing' && this.zoomBy(1.18));
      this.input.keyboard.on('keydown-MINUS', () => this.screen === 'playing' && this.zoomBy(1 / 1.18));
      this.input.keyboard.on('keydown-ZERO', () => this.screen === 'playing' && this.resetCameraView());
    }

    const cancelGesture = () => {
      this.isPinching = false;
      this.suppressCanvasInput(120);
    };
    this.input.on('pointerupoutside',cancelGesture);
    this.game.canvas.addEventListener('touchcancel',cancelGesture,true);
    window.addEventListener('blur',cancelGesture);
    this.events.once('shutdown',()=>{
      window.removeEventListener('blur',cancelGesture);
      this.game.canvas.removeEventListener('touchcancel',cancelGesture,true);
    });
    const DRAG_THRESHOLD_MOUSE = 8;
    const DRAG_THRESHOLD_TOUCH = 12;

    this.input.on('gameout', () => {
      this.hoverActive = false;
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') return;
      if (!this.isCanvasEvent(pointer)) return;
      sound.unlock();

      // Check 2-finger pinch start on touch devices
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;
      if (p1.isDown && p2.isDown) {
        this.isPinching = true;
        this.isPanning = false;
        this.isPointerDown = false;
        this.hasDragged = true;
        this.strokeStarted = false;
        this.hoverActive = false;
        this.pinchPrevDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        this.pinchPrevMidX = (p1.x + p2.x) * 0.5;
        this.pinchPrevMidY = (p1.y + p2.y) * 0.5;
        this.camTargetScrollX = null;
        this.camTargetScrollY = null;
        return;
      }

      const nowMs = performance.now();
      if (nowMs < this.inputGuardUntil || nowMs < this.pinchCooldownUntil) {
        return;
      }

      this.isPointerDown = true;
      this.hasDragged = false;
      this.strokeStarted = false;
      this.lastStrokeGx = -1;
      this.lastStrokeGy = -1;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.panLastX = pointer.x;
      this.panLastY = pointer.y;
      this.pointerButton = pointer.rightButtonDown()
        ? 2
        : pointer.middleButtonDown()
        ? 1
        : 0;
      this.camTargetScrollX = null;
      this.camTargetScrollY = null;

      const spaceHeld = Boolean(this.keys?.SPACE?.isDown);
      if (
        this.pointerButton === 2 ||
        this.pointerButton === 1 ||
        spaceHeld ||
        this.activeTool === 'select'
      ) {
        this.isPanning = true;
      } else {
        this.isPanning = false;
      }
      this.updateCanvasCursor();
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const cam = this.cameras.main;
      const isTouch = Boolean(
        pointer.wasTouch || (pointer.event as PointerEvent | undefined)?.pointerType === 'touch'
      );
      const onCanvas = this.isCanvasEvent(pointer);

      if (onCanvas && !isTouch) {
        const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
        this.hoverGx = Math.floor(worldPt.x / TILE_SIZE);
        this.hoverGy = Math.floor(worldPt.y / TILE_SIZE);
        this.hoverActive = true;
      } else if (!onCanvas && !this.isPointerDown) {
        this.hoverActive = false;
      }

      if (this.screen !== 'playing') return;

      // Two-finger pinch zoom & pan (works in ANY tool mode)
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;
      if (this.isPinching && p1.isDown && p2.isDown) {
        const dpr = this.getDpr();
        const minPinchDist = 12 * dpr;
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5;

        if (this.pinchPrevDist > minPinchDist && dist > minPinchDist) {
          const factor = dist / this.pinchPrevDist;
          const worldMid = cam.getWorldPoint(midX, midY);
          const nextLogical = Phaser.Math.Clamp((cam.zoom / dpr) * factor, MIN_ZOOM, MAX_ZOOM);
          cam.setZoom(nextLogical * dpr);
          this.targetZoom = nextLogical;
          // Anchor zoom around pinch midpoint
          const afterMid = cam.getWorldPoint(midX, midY);
          cam.scrollX += worldMid.x - afterMid.x;
          cam.scrollY += worldMid.y - afterMid.y;
          this.hooks?.onZoomChange(this.getZoomPercent());
        }

        cam.scrollX -= (midX - this.pinchPrevMidX) / cam.zoom;
        cam.scrollY -= (midY - this.pinchPrevMidY) / cam.zoom;

        this.pinchPrevDist = dist;
        this.pinchPrevMidX = midX;
        this.pinchPrevMidY = midY;
        return;
      }

      if (!this.isPointerDown) {
        this.updateCanvasCursor();
        return;
      }

      const threshold = (isTouch ? DRAG_THRESHOLD_TOUCH : DRAG_THRESHOLD_MOUSE) * this.getDpr();
      const movedDist = Math.hypot(pointer.x - this.dragStartX, pointer.y - this.dragStartY);
      if (!this.hasDragged && movedDist >= threshold) {
        this.hasDragged = true;
        // In build or decor mode, dragging beyond threshold seamlessly pans the camera instead of misplacing!
        if (this.isPlacementTool()) {
          this.isPanning = true;
          this.panLastX = pointer.x;
          this.panLastY = pointer.y;
        }
      }

      if (this.isPanning) {
        if (this.hasDragged) {
          cam.scrollX -= (pointer.x - this.panLastX) / cam.zoom;
          cam.scrollY -= (pointer.y - this.panLastY) / cam.zoom;
        }
        this.panLastX = pointer.x;
        this.panLastY = pointer.y;
        this.updateCanvasCursor();
        return;
      }

      // Dig / Cancel brush stroke only activates after exceeding drag threshold (prevents stray marks before pinch/tap)
      if (this.hasDragged && (this.activeTool === 'dig' || this.activeTool === 'cancel')) {
        if (!this.strokeStarted) {
          this.strokeStarted = true;
          const startWorld = cam.getWorldPoint(this.dragStartX, this.dragStartY);
          const startGx = Math.floor(startWorld.x / TILE_SIZE);
          const startGy = Math.floor(startWorld.y / TILE_SIZE);
          this.applyBrushTile(startGx, startGy);
        }
        const currWorld = cam.getWorldPoint(pointer.x, pointer.y);
        const currGx = Math.floor(currWorld.x / TILE_SIZE);
        const currGy = Math.floor(currWorld.y / TILE_SIZE);
        this.applyBrushLine(this.lastStrokeGx, this.lastStrokeGy, currGx, currGy);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const isTouch = Boolean(
        pointer.wasTouch || (pointer.event as PointerEvent | undefined)?.pointerType === 'touch'
      );
      if (isTouch) {
        this.hoverActive = false;
      }

      if (this.isPinching) {
        if (!this.input.pointer1.isDown && !this.input.pointer2.isDown) {
          this.isPinching = false;
          this.pinchCooldownUntil = performance.now() + 220;
        }
        this.isPointerDown = false;
        this.isPanning = false;
        this.hasDragged = false;
        this.strokeStarted = false;
        return;
      }

      const nowMs = performance.now();
      const canClick = this.isCanvasEvent(pointer) &&
        this.screen === 'playing' &&
        this.isPointerDown &&
        !this.hasDragged &&
        nowMs >= this.inputGuardUntil &&
        nowMs >= this.pinchCooldownUntil;

      if (canClick) {
        if (this.pointerButton === 2) {
          // Short right-click cancels current tool or closes panels/selection cleanly
          this.cancelActiveSelection();
        } else if (this.pointerButton === 0) {
          if (this.activeTool === 'select') {
            this.inspectAtPointer(pointer);
          } else if (this.activeTool === 'dig') {
            const hitH = this.findHamsterAtPointer(pointer);
            if (hitH) {
              this.interactWithHamster(hitH);
            } else {
              this.applyToolAtPointer(pointer, isTouch);
            }
          } else if (!this.keys?.SPACE?.isDown) {
            this.applyToolAtPointer(pointer, isTouch);
          }
        }
      }

      this.isPointerDown = false;
      this.isPanning = false;
      this.hasDragged = false;
      this.strokeStarted = false;
      this.lastStrokeGx = -1;
      this.lastStrokeGy = -1;
      this.updateCanvasCursor();
    });

    this.input.on(
      'wheel',
      (pointer: Phaser.Input.Pointer, _gos: unknown, _dx: number, dy: number) => {
        if (this.screen !== 'playing') return;
        const cam = this.cameras.main;
        const factor = dy > 0 ? 0.89 : 1.12;
        const nextZoom = Phaser.Math.Clamp(this.targetZoom * factor, MIN_ZOOM, MAX_ZOOM);
        const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
        this.targetZoom = nextZoom;
        this.zoomAnchorScreenX = pointer.x;
        this.zoomAnchorScreenY = pointer.y;
        this.zoomAnchorWorldX = worldPt.x;
        this.zoomAnchorWorldY = worldPt.y;
        this.camTargetScrollX = null;
        this.camTargetScrollY = null;
      }
    );
  }

  private applyBrushTile(gx: number, gy: number): void {
    if (gx === this.lastStrokeGx && gy === this.lastStrokeGy) return;
    this.lastStrokeGx = gx;
    this.lastStrokeGy = gy;
    if (!this.world.inBounds(gx, gy)) return;

    if (this.activeTool === 'dig') {
      if (this.world.markDig(gx, gy)) {
        sound.play('click');
      }
    } else if (this.activeTool === 'cancel') {
      if (this.world.cancelMark(gx, gy)) {
        sound.play('cancel');
        this.processWorldEvents();
        this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      }
    }
  }

  private applyBrushLine(x0: number, y0: number, x1: number, y1: number): void {
    if (x0 < 0 || y0 < 0) {
      this.applyBrushTile(x1, y1);
      return;
    }
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const steps = Math.max(dx, dy);
    if (steps <= 1) {
      this.applyBrushTile(x1, y1);
      return;
    }
    for (let i = 1; i <= steps; i++) {
      const gx = Math.round(x0 + ((x1 - x0) * i) / steps);
      const gy = Math.round(y0 + ((y1 - y0) * i) / steps);
      this.applyBrushTile(gx, gy);
    }
  }

  public cancelActiveSelection(): void {
    const uiClosedSomething = this.hooks?.onCancelRequested?.() ?? false;
    if (this.activeTool !== 'select') {
      this.activeTool = 'select';
      this.selectedDecor = null;
      this.tapFeedback = null;
      this.suppressCanvasInput(200);
      sound.play('cancel');
      this.updateCanvasCursor();
      this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      return;
    }
    if (uiClosedSomething) {
      this.suppressCanvasInput(200);
      sound.play('cancel');
      return;
    }
    if (this.selectedHamsterId !== null) {
      this.selectHamster(null);
      sound.play('cancel');
      return;
    }
    this.hooks?.onClearInspect();
  }

  private findHamsterAtPointer(pointer: Phaser.Input.Pointer): HamsterEntity | null {
    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    let best: HamsterEntity | null = null;
    let bestDist = TILE_SIZE * 0.62;
    for (const h of this.world.hamsters) {
      const d = Math.hypot(h.x - worldPt.x, h.y - worldPt.y);
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }
    return best;
  }

  private interactWithHamster(h: HamsterEntity): void {
    this.selectHamster(h.id);
    this.world.petHamster(h.id);
    this.processWorldEvents();
    this.hooks?.onClearInspect();
  }

  public selectHamster(id: number | null): void {
    this.selectedHamsterId = id;
    const h = id !== null ? this.world.getHamsterById(id) : null;
    this.hooks?.onSelectHamster(h);
  }

  public petSelectedHamster(): boolean {
    if (this.selectedHamsterId === null) return false;
    sound.unlock();
    const ok = this.world.petHamster(this.selectedHamsterId);
    if (ok) {
      this.processWorldEvents();
      this.hooks?.onSelectHamster(this.world.getHamsterById(this.selectedHamsterId));
    }
    return ok;
  }

  public feedSelectedHamster(): boolean {
    if (this.selectedHamsterId === null) return false;
    sound.unlock();
    const res = this.world.feedHamster(this.selectedHamsterId);
    if (!res.ok) {
      sound.play('error');
    }
    this.processWorldEvents();
    this.hooks?.onSelectHamster(this.world.getHamsterById(this.selectedHamsterId));
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return res.ok;
  }

  public focusHamster(id: number): void {
    const h = this.world.getHamsterById(id);
    if (!h) return;
    const cam = this.cameras.main;
    this.camTargetScrollX = h.x - cam.width * 0.5;
    this.camTargetScrollY = h.y - cam.height * 0.5;
  }

  private applyToolAtPointer(pointer: Phaser.Input.Pointer, isTouch = false): void {
    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const gx = Math.floor(worldPt.x / TILE_SIZE);
    const gy = Math.floor(worldPt.y / TILE_SIZE);
    if (!this.world.inBounds(gx, gy)) return;

    if (this.activeTool === 'dig') {
      if (this.world.markDig(gx, gy)) {
        sound.play('click');
      }
    } else if (this.activeTool === 'cancel') {
      if (this.world.cancelMark(gx, gy)) {
        sound.play('cancel');
        this.processWorldEvents();
        this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      }
    } else if (
      this.activeTool === 'granary' ||
      this.activeTool === 'nest' ||
      this.activeTool === 'workshop' ||
      this.activeTool === 'craftshop' ||
      this.activeTool === 'garden' ||
      this.activeTool === 'lantern' ||
      isAgriRoom(this.activeTool)
    ) {
      const roomTool = this.activeTool;
      const check = this.world.checkBuildPlacement(gx, gy, roomTool);
      if (this.world.buildRoom(gx, gy, roomTool)) {
        this.terrainDirty = true;
        this.tapFeedback = null;
        this.processWorldEvents();
        // Smooth continuous placement while affordable; auto-exit cleanly when food runs out
        if (this.world.food < ROOM_CONFIG[roomTool].cost) {
          this.activeTool = 'select';
          this.updateCanvasCursor();
        }
        this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      } else {
        sound.play('error');
        this.tapFeedback = {
          gx,
          gy,
          ok: false,
          label: check.reason,
          until: this.time.now + (isTouch ? 1200 : 950),
        };
        this.processWorldEvents();
      }
    } else if (this.activeTool === 'decor' && this.selectedDecor) {
      const decor = this.selectedDecor;
      const check = this.world.checkDecorPlacement(gx, gy, decor);
      const ok = this.world.placeDecor(gx, gy, decor);
      if (ok) {
        this.terrainDirty = true;
        this.tapFeedback = null;
        this.processWorldEvents();
        if ((this.world.decorInventory[decor] ?? 0) <= 0) {
          this.selectedDecor = null;
          this.activeTool = 'select';
          this.updateCanvasCursor();
        }
        this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      } else {
        sound.play('error');
        this.tapFeedback = {
          gx,
          gy,
          ok: false,
          label: check.reason,
          until: this.time.now + (isTouch ? 1200 : 950),
        };
        this.processWorldEvents();
      }
    }
  }

  private inspectAtPointer(pointer: Phaser.Input.Pointer): void {
    const hitHamster = this.findHamsterAtPointer(pointer);
    if (hitHamster) {
      this.interactWithHamster(hitHamster);
      return;
    }

    this.selectHamster(null);
    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const gx = Math.floor(worldPt.x / TILE_SIZE);
    const gy = Math.floor(worldPt.y / TILE_SIZE);
    const cell = this.world.getCell(gx, gy);
    if (!cell) {
      this.hooks?.onClearInspect();
      return;
    }

    if (cell.room !== 'none') {
      const cfg = ROOM_CONFIG[cell.room];
      const roomIcon: IconName = cell.room === 'hall' ? 'home' : cell.room;
      if (isAgriRoom(cell.room)) {
        sound.play('click');
        if (this.hooks?.onInspectPlot) {
          this.hooks.onInspectPlot(cell);
          return;
        }
      }
      if (cell.room === 'craftshop') {
        sound.play('click');
        this.hooks?.onOpenDecorDrawer?.();
        const craftStatus = cell.craftDecor
          ? `制作中：${DECOR_CONFIG[cell.craftDecor].shortName} (${Math.round(cell.craftProgress * 100)}%)`
          : '空闲中 · 可在下方装扮栏安排制作家具';
        this.hooks?.onInspect(cfg.name, craftStatus, 'craftshop');
        return;
      }
      if (cell.room === 'garden') {
        const pct = Math.min(100, Math.round(cell.gardenGrowth * 100));
        const stage = pct >= 72 ? '繁茂盛开' : pct >= 35 ? '抽芽生长' : '刚发嫩芽';
        this.hooks?.onInspect(cfg.name, `${cfg.shortEffect} · ${stage} (${pct}%)`, 'garden');
        return;
      }
      this.hooks?.onInspect(cfg.name, `${cfg.shortEffect} · ${cfg.desc}`, roomIcon);
      return;
    }

    if (cell.decor !== null) {
      const dcfg = DECOR_CONFIG[cell.decor];
      this.hooks?.onInspect(
        dcfg.name,
        `${dcfg.shortEffect} · 用「取消」工具点击可收回库存`,
        dcfg.icon
      );
      return;
    }

    if (cell.revealed && (cell.type === 'ruin_pedestal' || cell.type === 'ruin_chest')) {
      this.hooks?.onInspect(
        cell.type === 'ruin_chest' ? '远古宝藏箱' : '远古符文祭坛',
        cell.explored ? '此遗迹已完成发掘。' : '仓鼠会自动前来发掘远古遗物！',
        'relic'
      );
      return;
    }

    if (cell.revealed && cell.biome !== 'none' && cell.type === 'floor') {
      const bcfg = BIOME_CONFIG[cell.biome];
      const resNote =
        cell.biomeResource === 'water'
          ? '天然地下泉水，为蓄水池与农田提供水源。'
          : cell.biomeResource
          ? cell.biomeRegrowTimer > 0
            ? `自然资源再生中 (${Math.ceil(cell.biomeRegrowTimer)}s)...`
            : '蕴含可采集的自然物产，采集员仓鼠会前来采集！'
          : bcfg.desc;
      this.hooks?.onInspect(bcfg.name, resNote, bcfg.icon);
      return;
    }

    if (cell.type === 'dirt') {
      this.hooks?.onInspect('棕色泥土', '可挖掘开垦，留意边缘微光与水滴以发现隐藏生态！', 'dig');
    } else if (cell.type === 'rock') {
      this.hooks?.onInspect('坚硬岩层', '挖掘较慢，但更容易藏有丰厚粮食、晶石与遗迹。', 'dig');
    } else if (cell.type === 'floor') {
      this.hooks?.onInspect('空地洞穴', '可建造房间、地下农田或摆放手工艺品家具。', 'build');
    } else {
      this.hooks?.onClearInspect();
    }
  }

  public startGame(freshReset = false): void {
    sound.unlock();
    sound.setMode('playing');
    sound.play('build');
    if (freshReset) {
      this.world.reset();
      this.clearDynamicVisuals();
      this.selectedHamsterId = null;
      this.selectedDecor = null;
      this.hooks?.onSelectHamster(null);
    }
    this.paused = false;
    this.screen = 'playing';
    this.activeTool = 'dig';
    this.tapFeedback = null;
    this.suppressCanvasInput(260);
    this.targetZoom = this.getDefaultZoom();
    this.zoomAnchorScreenX = null;
    this.zoomAnchorScreenY = null;
    if (sound.getSettings().animationsEnabled) {
      this.cameras.main.setZoom(this.getEffectiveZoom(this.targetZoom * 0.84));
    }
    this.centerCameraOnHall(false);
    this.syncVisuals(0);
    this.updateCanvasCursor();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    this.hooks?.onToast('欢迎来到仓鼠地下王国！挖掘洞穴发现隐藏生态，建造农田开启四季丰收~', false, 'hamster');
  }

  public continueGame(saveData: KingdomSaveData): boolean {
    sound.unlock();
    if (!this.world.hydrate(saveData)) {
      this.startGame(true);
      return false;
    }
    sound.setMode('playing');
    this.paused = false;
    this.clearDynamicVisuals();
    this.selectedHamsterId = null;
    this.selectedDecor = null;
    this.hooks?.onSelectHamster(null);
    this.screen = 'playing';
    this.activeTool = 'select';
    this.tapFeedback = null;
    this.suppressCanvasInput(260);
    this.targetZoom = this.getDefaultZoom();
    if (sound.getSettings().animationsEnabled) {
      this.cameras.main.setZoom(this.getEffectiveZoom(this.targetZoom * 0.84));
    }
    this.centerCameraOnHall(true);
    this.syncVisuals(0);
    this.updateCanvasCursor();
    sound.play('build');
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    this.hooks?.onToast(`欢迎回来！第 ${this.world.day} 天 · ${this.world.hamsters.length} 只小仓鼠`, false, 'home');
    return true;
  }

  public returnToMenu(): void {
    if (this.world) {
      void saveKingdomData(this.world.serialize());
    }
    sound.play('click');
    sound.setMode('title');
    this.paused = false;
    this.screen = 'title';
    this.selectedHamsterId = null;
    this.selectedDecor = null;
    this.tapFeedback = null;
    this.suppressCanvasInput(260);
    this.hooks?.onSelectHamster(null);
    this.hooks?.onClearInspect();
    this.targetZoom = this.getDefaultZoom() * 1.06;
    this.updateCanvasCursor();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
  }

  public selectTool(tool: ToolType): void {
    this.activeTool = tool;
    if (tool !== 'decor') {
      this.selectedDecor = null;
    }
    this.tapFeedback = null;
    this.suppressCanvasInput(200);
    sound.play('click');
    if (tool !== 'select') {
      this.hooks?.onClearInspect();
    }
    this.updateCanvasCursor();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
  }

  public selectDecorForPlacement(decor: DecorType): boolean {
    sound.unlock();
    if ((this.world.decorInventory[decor] ?? 0) <= 0) {
      sound.play('error');
      this.hooks?.onToast(`「${DECOR_CONFIG[decor].shortName}」暂无库存，请先点击制作！`, false, DECOR_CONFIG[decor].icon);
      return false;
    }
    this.selectedDecor = decor;
    this.activeTool = 'decor';
    this.tapFeedback = null;
    this.suppressCanvasInput(200);
    sound.play('click');
    this.hooks?.onClearInspect();
    this.updateCanvasCursor();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return true;
  }

  public queueCraft(decor: DecorType): boolean {
    sound.unlock();
    const ok = this.world.queueCraft(decor);
    sound.play(ok ? 'click' : 'error');
    this.processWorldEvents();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return ok;
  }

  public upgradeRoom(gx: number, gy: number): boolean {
    sound.unlock();
    const ok = this.world.upgradeRoom(gx, gy);
    sound.play(ok ? 'build' : 'error');
    this.processWorldEvents();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return ok;
  }

  public setPlotCrop(gx: number, gy: number, crop: CropType): boolean {
    sound.unlock();
    const ok = this.world.setPlotCrop(gx, gy, crop);
    sound.play(ok ? 'click' : 'error');
    this.processWorldEvents();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return ok;
  }

  public setHamsterRole(id: number, role: HamsterRole): boolean {
    sound.unlock();
    const ok = this.world.setHamsterRole(id, role);
    sound.play(ok ? 'click' : 'error');
    this.processWorldEvents();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    if (this.selectedHamsterId === id) {
      this.hooks?.onSelectHamster(this.world.getHamsterById(id));
    }
    return ok;
  }

  public resolveEcoEvent(choiceIdx: number): string {
    sound.unlock();
    sound.play('sparkle_star' as never);
    const msg = this.world.resolveEcoEvent(choiceIdx);
    this.processWorldEvents();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return msg;
  }

  public triggerBreed(): boolean {
    sound.unlock();
    const ok = this.world.triggerBreed(true);
    if (!ok) sound.play('error');
    this.processWorldEvents();
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return ok;
  }

  public togglePause(): boolean {
    this.paused = !this.paused;
    sound.play('click');
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return this.paused;
  }

  public toggleSpeed(): number {
    this.world.speedMultiplier =
      this.world.speedMultiplier === 1 ? 2 : this.world.speedMultiplier === 2 ? 4 : 1;
    if (this.paused) this.paused = false;
    sound.play('click');
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    return this.world.speedMultiplier;
  }

  public setSpeed(mult: 1 | 2 | 4): void {
    this.world.speedMultiplier = mult;
    if (this.paused) this.paused = false;
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
  }

  public zoomBy(factor: number): void {
    const next = Phaser.Math.Clamp(this.targetZoom * factor, MIN_ZOOM, MAX_ZOOM);
    this.setZoom(next);
  }

  public setZoom(zoom: number): void {
    const cam = this.cameras.main;
    const clamped = Phaser.Math.Clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    this.targetZoom = clamped;
    // Anchor at screen center for button/API zoom
    const cx = cam.width * 0.5;
    const cy = cam.height * 0.5;
    const worldPt = cam.getWorldPoint(cx, cy);
    this.zoomAnchorScreenX = cx;
    this.zoomAnchorScreenY = cy;
    this.zoomAnchorWorldX = worldPt.x;
    this.zoomAnchorWorldY = worldPt.y;
    this.hooks?.onZoomChange(Math.round(clamped * 100));
  }

  public getZoomPercent(): number {
    return Math.round(this.getLogicalZoom() * 100);
  }

  public resetCameraView(): void {
    this.targetZoom = this.getDefaultZoom();
    this.zoomAnchorScreenX = null;
    this.zoomAnchorScreenY = null;
    this.centerCameraOnHall(false);
    this.hooks?.onZoomChange(Math.round(this.targetZoom * 100));
  }

  public centerCameraOnHall(immediate = false): void {
    const cam = this.cameras.main;
    const cx = (this.world.centerGx + 0.5) * TILE_SIZE;
    const cy = (this.world.centerGy + 0.5) * TILE_SIZE;
    if (immediate) {
      cam.centerOn(cx, cy);
      this.camTargetScrollX = null;
      this.camTargetScrollY = null;
    } else {
      this.camTargetScrollX = cx - cam.width * 0.5;
      this.camTargetScrollY = cy - cam.height * 0.5;
    }
  }

  public stepSimulation(seconds: number): void {
    const step = 1 / 30;
    let remaining = seconds;
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.world.step(dt);
      remaining -= dt;
    }
    this.processWorldEvents();
    this.syncVisuals(0);
    this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
    if (this.selectedHamsterId !== null) {
      this.hooks?.onSelectHamster(this.world.getHamsterById(this.selectedHamsterId));
    }
  }

  private handleResize = (gameSize: Phaser.Structs.Size): void => {
    const cam = this.cameras.main;
    if (cam) {
      if (this.screen === 'title') {
        this.targetZoom = this.getDefaultZoom() * 1.06;
        cam.setZoom(this.getEffectiveZoom(this.targetZoom));
        this.centerCameraOnHall(true);
      } else {
        cam.setZoom(this.getEffectiveZoom(this.targetZoom));
      }
    }
    const textRes = this.getTextResolution();
    if (this.buildHintText) {
      this.buildHintText.setResolution(textRes);
    }
    for (const vis of this.hamsterVisuals.values()) {
      vis.nameTag.setResolution(textRes);
    }
    this.updateScreenOverlays(gameSize.width, gameSize.height);
  };

  private updateScreenOverlays(width?: number, height?: number): void {
    const cam = this.cameras?.main;
    const w = width ?? cam?.width ?? this.scale.width;
    const h = height ?? cam?.height ?? this.scale.height;
    const zoom = Math.max(0.1, cam?.zoom ?? 1);
    const coverW = w / zoom + 4;
    const coverH = h / zoom + 4;
    const cx = w * 0.5;
    const cy = h * 0.5;

    if (this.vignetteImg) {
      this.vignetteImg.setPosition(cx, cy).setDisplaySize(coverW, coverH);
    }
    if (this.seasonOverlay) {
      this.seasonOverlay.setPosition(cx, cy).setDisplaySize(coverW, coverH);
    }
  }

  public update(_time: number, delta: number): void {
    // Independent lightweight title showcase handles the start screen;
    // never step the player's actual colony or heavy visuals in the background.
    if (this.screen === 'title') {
      return;
    }

    const dt = Math.min(delta / 1000, 0.1);
    const cam = this.cameras.main;

    {
      // Smooth zoom interpolation with cursor/center anchoring
      const dpr = this.getDpr();
      const desiredZoom = this.targetZoom * dpr;
      if (Math.abs(cam.zoom - desiredZoom) > 0.0015 * dpr) {
        const nextZoom = Phaser.Math.Linear(cam.zoom, desiredZoom, Math.min(1, dt * 12));
        cam.setZoom(nextZoom);
        if (this.zoomAnchorScreenX !== null && this.zoomAnchorScreenY !== null) {
          const after = cam.getWorldPoint(this.zoomAnchorScreenX, this.zoomAnchorScreenY);
          cam.scrollX += this.zoomAnchorWorldX - after.x;
          cam.scrollY += this.zoomAnchorWorldY - after.y;
        }
        this.hooks?.onZoomChange(this.getZoomPercent());
      } else if (cam.zoom !== desiredZoom) {
        cam.setZoom(desiredZoom);
        this.zoomAnchorScreenX = null;
        this.zoomAnchorScreenY = null;
        this.hooks?.onZoomChange(this.getZoomPercent());
      }

      // Smooth camera center/focus glide
      if (this.camTargetScrollX !== null && this.camTargetScrollY !== null) {
        cam.scrollX = Phaser.Math.Linear(cam.scrollX, this.camTargetScrollX, Math.min(1, dt * 8));
        cam.scrollY = Phaser.Math.Linear(cam.scrollY, this.camTargetScrollY, Math.min(1, dt * 8));
        if (
          Math.abs(cam.scrollX - this.camTargetScrollX) < 1.5 &&
          Math.abs(cam.scrollY - this.camTargetScrollY) < 1.5
        ) {
          this.camTargetScrollX = null;
          this.camTargetScrollY = null;
        }
      }

      // Keyboard panning
      if (this.keys) {
        const panSpeed = 420 / Math.max(0.1, this.getLogicalZoom());
        let panned = false;
        if (this.keys.A.isDown || this.keys.LEFT.isDown) {
          cam.scrollX -= panSpeed * dt;
          panned = true;
        }
        if (this.keys.D.isDown || this.keys.RIGHT.isDown) {
          cam.scrollX += panSpeed * dt;
          panned = true;
        }
        if (this.keys.W.isDown || this.keys.UP.isDown) {
          cam.scrollY -= panSpeed * dt;
          panned = true;
        }
        if (this.keys.S.isDown || this.keys.DOWN.isDown) {
          cam.scrollY += panSpeed * dt;
          panned = true;
        }
        if (panned) {
          this.camTargetScrollX = null;
          this.camTargetScrollY = null;
        }
      }
    }

    if (!this.paused) {
      this.world.step(dt);
      this.processWorldEvents();
    }

    this.syncVisuals(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.2) {
      this.hudSyncTimer = 0;
      this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      if (this.selectedHamsterId !== null) {
        this.hooks?.onSelectHamster(this.world.getHamsterById(this.selectedHamsterId));
      }
    }
  }

  private processWorldEvents(): void {
    const events = this.world.drainEvents();
    for (const ev of events) {
      if (ev.type === 'dig_hit' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('dig');
        this.spawnParticles(ev.gx, ev.gy, 0xd49a62, 5);
      } else if (ev.type === 'tile_dug' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('tile_dug');
        this.terrainDirty = true;
        this.spawnParticles(ev.gx, ev.gy, 0xe8b67d, 9);
      } else if (ev.type === 'pickup') {
        sound.play('pickup');
      } else if (ev.type === 'deposit' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('deposit');
        this.spawnParticles(ev.gx, ev.gy, 0xffe48f, 6);
        this.spawnFloatingText(ev.gx, ev.gy, ev.text ?? '+1', ev.color ?? '#ffe28a');
      } else if (ev.type === 'room_built' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('build');
        this.spawnParticles(ev.gx, ev.gy, 0xffe599, 12);
        this.spawnFloatingText(ev.gx, ev.gy, ev.text ?? '建造完成', '#ffe599');
      } else if (ev.type === 'room_upgraded' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('build');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnIconBurst(cx, cy - 12, 'star_particle', 5);
        this.spawnFloatingText(ev.gx, ev.gy, ev.text ?? '升级完成！', '#b8f59a');
        if (ev.text) this.hooks?.onToast(ev.text, false, 'upgrade');
      } else if (ev.type === 'crop_sow' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('click');
        this.spawnParticles(ev.gx, ev.gy, 0xa8e07c, 4);
      } else if (ev.type === 'crop_water' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('water');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnWaterDroplets(cx, cy - 8, 4);
      } else if (ev.type === 'crop_harvest' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('garden_harvest');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnIconBurst(cx, cy - 10, 'star_particle', 4);
        this.spawnIconBurst(cx, cy - 12, 'leaf_particle', 3);
        this.spawnFloatingWorldText(cx, cy - 26, ev.text ?? '丰收！', ev.color ?? '#ffe588');
      } else if (ev.type === 'biome_discovered' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('ruin');
        this.terrainDirty = true;
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnIconBurst(cx, cy - 12, 'star_particle', 6);
        this.spawnFloatingText(ev.gx, ev.gy, '发现新生态！', '#fff0a8');
        if (ev.text) this.hooks?.onToast(ev.text, Boolean(ev.isRuin), ev.icon ?? 'compendium');
      } else if (ev.type === 'biome_gathered' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('pickup');
        this.spawnParticles(ev.gx, ev.gy, 0xffe48f, 7);
        this.spawnFloatingText(ev.gx, ev.gy, ev.text ?? '采集成功', ev.color ?? '#ffe599');
      } else if (ev.type === 'achievement_unlocked') {
        sound.play('season');
        if (ev.text) this.hooks?.onToast(ev.text, true, ev.icon ?? 'trophy');
      } else if (ev.type === 'stage_unlocked') {
        sound.play('ruin');
        if (ev.text) this.hooks?.onToast(ev.text, true, ev.icon ?? 'kingdom');
      } else if (ev.type === 'eco_event' && ev.ecoEvent) {
        sound.play('season');
        this.hooks?.onEcoEvent?.(ev.ecoEvent);
      } else if (ev.type === 'craft_tick' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('craft_tick');
        this.spawnParticles(ev.gx, ev.gy, 0xffd98a, 3);
      } else if (ev.type === 'craft_done' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('craft_done');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnIconBurst(cx, cy - 12, 'star_particle', 5);
        const label = ev.decor ? `制成${DECOR_CONFIG[ev.decor].shortName}！` : '制作完成！';
        this.spawnFloatingText(ev.gx, ev.gy, label, '#ffe899');
        if (ev.text) this.hooks?.onToast(ev.text, false, ev.icon ?? 'craftshop');
        this.hooks?.onHudSync(this.world, this.activeTool, this.screen);
      } else if (ev.type === 'decor_placed' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('decor_place');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnIconBurst(cx, cy - 10, 'heart_particle', 4);
        this.spawnParticles(ev.gx, ev.gy, 0xffe599, 8);
        this.spawnFloatingText(ev.gx, ev.gy, ev.text ?? '布置完成！', '#ffd8e8');
      } else if (ev.type === 'decor_removed' && ev.gx !== undefined && ev.gy !== undefined) {
        this.terrainDirty = true;
        this.spawnParticles(ev.gx, ev.gy, 0xdec49e, 6);
        if (ev.text) this.hooks?.onToast(ev.text, false, ev.icon ?? 'decor');
      } else if (ev.type === 'garden_tend' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('water');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnWaterDroplets(cx, cy - 8, 4);
        this.spawnIconBurst(cx, cy - 12, 'leaf_particle', 2);
      } else if (ev.type === 'garden_harvest' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('garden_harvest');
        const cx = (ev.gx + 0.5) * TILE_SIZE;
        const cy = (ev.gy + 0.5) * TILE_SIZE;
        this.spawnIconBurst(cx, cy - 10, 'leaf_particle', 4);
        this.spawnIconBurst(cx, cy - 14, 'star_particle', 3);
        this.spawnFloatingWorldText(cx, cy - 28, ev.text ?? '+3 嫩芽浆果', ev.color ?? '#b4f596');
      } else if (ev.type === 'breed' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('breed');
        this.spawnParticles(ev.gx, ev.gy, 0xffa6cf, 14);
        this.spawnFloatingText(ev.gx, ev.gy, '新仓鼠加入！', '#ffb8d6');
        if (ev.text) this.hooks?.onToast(ev.text, false, ev.icon ?? 'breed');
      } else if (ev.type === 'pet' && ev.x !== undefined && ev.y !== undefined) {
        sound.play('squeak');
        this.spawnIconBurst(ev.x, ev.y - 18, 'heart_particle', 4);
      } else if (ev.type === 'feed' && ev.x !== undefined && ev.y !== undefined) {
        sound.play('feed');
        this.spawnIconBurst(ev.x, ev.y - 18, 'star_particle', 5);
        this.spawnFloatingWorldText(ev.x, ev.y - 30, '加速中！', '#ffe680');
      } else if (ev.type === 'season_change') {
        sound.play('season');
        if (ev.text) this.hooks?.onToast(ev.text, false, ev.icon ?? this.world.season);
      } else if (ev.type === 'ruin_revealed' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('ruin');
        this.terrainDirty = true;
        this.spawnParticles(ev.gx, ev.gy, 0xffdf73, 18);
        this.spawnFloatingText(ev.gx, ev.gy, '发现遗迹！', '#ffe680');
        if (ev.text) this.hooks?.onToast(ev.text, true, ev.icon ?? 'relic');
      } else if (ev.type === 'relic_found' && ev.gx !== undefined && ev.gy !== undefined) {
        sound.play('ruin');
        this.spawnParticles(ev.gx, ev.gy, 0xffe785, 22);
        this.spawnFloatingText(ev.gx, ev.gy, '获得遗物！', '#fff0a8');
        if (ev.text) this.hooks?.onToast(ev.text, true, ev.icon ?? 'relic');
      } else if (ev.type === 'toast' && ev.text) {
        this.hooks?.onToast(ev.text, ev.isRuin, ev.icon);
      }
    }
  }

  private spawnParticles(gx: number, gy: number, tint: number, count: number): void {
    const cx = (gx + 0.5) * TILE_SIZE;
    const cy = (gy + 0.5) * TILE_SIZE;
    const texScale = 20 / 32;
    for (let i = 0; i < count; i++) {
      const p = this.add
        .image(cx, cy, 'dirt_puff')
        .setTint(tint)
        .setScale((0.45 + Math.random() * 0.55) * texScale)
        .setDepth(55);
      const angle = Math.random() * Math.PI * 2;
      const dist = 12 + Math.random() * 24;
      this.tweens.add({
        targets: p,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist - 6,
        alpha: 0,
        scale: 0.12 * texScale,
        duration: 340 + Math.random() * 190,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnWaterDroplets(x: number, y: number, count: number): void {
    const texScale = 20 / 64;
    for (let i = 0; i < count; i++) {
      const ox = (Math.random() - 0.5) * 18;
      const startY = y - 10 - Math.random() * 8;
      const drop = this.add
        .image(x + ox, startY, 'water_drop')
        .setScale((0.42 + Math.random() * 0.2) * texScale)
        .setDepth(71);

      const spreadX = (Math.random() - 0.5) * 20;
      this.tweens.add({
        targets: drop,
        x: x + ox + spreadX,
        y: y + 12 + Math.random() * 8,
        scale: 0.25 * texScale,
        alpha: 0,
        duration: 520 + Math.random() * 180,
        ease: 'Quad.easeIn',
        onComplete: () => drop.destroy(),
      });
    }
  }

  private spawnIconBurst(
    x: number,
    y: number,
    textureKey: 'heart_particle' | 'star_particle' | 'leaf_particle',
    count: number
  ): void {
    const texScale = textureKey === 'leaf_particle' ? 20 / 64 : 24 / 64;
    for (let i = 0; i < count; i++) {
      const ox = (Math.random() - 0.5) * 26;
      const oy = (Math.random() - 0.5) * 10;
      const img = this.add
        .image(x + ox, y + oy, textureKey)
        .setScale((0.68 + Math.random() * 0.28) * texScale)
        .setDepth(72);

      this.tweens.add({
        targets: img,
        x: x + ox * 1.6,
        y: y + oy - 28 - Math.random() * 16,
        scale: 0.98 * texScale,
        alpha: 0,
        duration: 680 + Math.random() * 220,
        ease: 'Cubic.easeOut',
        onComplete: () => img.destroy(),
      });
    }
  }

  private spawnZzzBubble(x: number, y: number): void {
    const txt = this.add
      .text(x + 10, y - 30, 'z', {
        fontFamily: '"Varela Round", "PingFang SC", "Microsoft YaHei", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff4d9',
        stroke: '#52301b',
        strokeThickness: 3,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setAlpha(0.9)
      .setDepth(66);

    this.tweens.add({
      targets: txt,
      x: x + 20,
      y: y - 52,
      scale: 1.25,
      alpha: 0,
      duration: 1150,
      ease: 'Sine.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private spawnFloatingText(gx: number, gy: number, msg: string, color: string): void {
    this.spawnFloatingWorldText((gx + 0.5) * TILE_SIZE, (gy + 0.15) * TILE_SIZE, msg, color);
  }

  private spawnFloatingWorldText(cx: number, cy: number, msg: string, color: string): void {
    const txt = this.add
      .text(cx, cy, msg, {
        fontFamily: '"Varela Round", "PingFang SC", "Microsoft YaHei", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#2b160a',
        strokeThickness: 4,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(70);

    this.tweens.add({
      targets: txt,
      y: cy - 34,
      alpha: 0,
      duration: 1100,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private syncVisuals(dt: number): void {
    this.overlayGfx.clear();
    this.hoverGfx.clear();
    this.biomeFxGfx.clear();
    this.sunbeamGfx.clear();
    this.critterGfx.clear();
    this.buildHintBg.clear().setVisible(false);
    this.buildHintText.setVisible(false);
    this.buildPreviewSprite.setVisible(false);

    const now = this.time.now;
    const tSec = now * 0.001;
    const cam = this.cameras.main;
    const view = cam.worldView;
    const visMinGx = Math.max(0, Math.floor(view.left / TILE_SIZE) - 2);
    const visMaxGx = Math.min(GRID_W - 1, Math.ceil(view.right / TILE_SIZE) + 2);
    const visMinGy = Math.max(0, Math.floor(view.top / TILE_SIZE) - 2);
    const visMaxGy = Math.min(GRID_H - 1, Math.ceil(view.bottom / TILE_SIZE) + 2);

    // Animate cozy floating green/golden spore motes
    for (const sp of this.spores) {
      const px = sp.baseX + Math.sin(tSec * sp.speedX + sp.phase) * sp.ampX;
      const py = sp.baseY + Math.cos(tSec * sp.speedY + sp.phase * 1.3) * sp.ampY;
      const alpha = sp.baseAlpha * (0.62 + 0.38 * Math.sin(tSec * 1.4 + sp.phase));
      sp.sprite.setPosition(px, py).setAlpha(alpha);
    }

    const sc = SEASON_CONFIG[this.world.season];
    this.updateScreenOverlays();
    // Subtle seasonal light tint (underground stays cozy, never covered in snow)
    this.seasonOverlay.setFillStyle(sc.ambientColor, Math.min(sc.ambientAlpha, 0.11));

    if (this.terrainDirty) {
      this.rebuildCaveEdges();
    }

    // Animate gently swaying cave hanging vines & pulsing glowing ferns
    this.renderHangingVines(tSec);
    for (const fg of this.floraGlows) {
      fg.sprite.setAlpha(fg.baseAlpha * (0.76 + 0.24 * Math.sin(tSec * 2.1 + fg.phase)));
    }

    const daylight = getDaylightFactor(this.world);

    // 1. Tiles, biomes, rooms, crops, placed decorations, ruins, and dig marks
    const activeDecorKeys = new Set<string>();
    const activeCraftKeys = new Set<string>();
    const activeCropKeys = new Set<string>();
    const activeBiomePropKeys = new Set<string>();

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const cell = this.world.grid[y][x];
        const img = this.tileImages[y][x];
        const frameIdx = (y % 4) * 4 + (x % 4);
        const key = `${x},${y}`;
        const inView = x >= visMinGx && x <= visMaxGx && y >= visMinGy && y <= visMaxGy;

        let texKey = 'dirt_wall';
        let tint = 0xffffff;

        if (cell.type === 'floor') {
          texKey = 'burrow_floor';
          if (cell.biome !== 'none') {
            tint = BIOME_CONFIG[cell.biome].floorTint;
            // Autumn warm leaf tint on underground garden & sunlight fissure
            if (
              this.world.season === 'autumn' &&
              (cell.biome === 'underground_garden' || cell.biome === 'sunlight_fissure')
            ) {
              tint = 0xffe4b8;
            }
          } else {
            tint = 0xfff8ee;
          }
        } else if (cell.type === 'rock') {
          texKey = 'hard_rock';
          const dist = Math.hypot(x - this.world.centerGx, y - this.world.centerGy);
          const t = Phaser.Math.Clamp((dist - 4) / 12, 0, 1);
          const r = Math.round(Phaser.Math.Linear(238, 192, t));
          const g = Math.round(Phaser.Math.Linear(222, 174, t));
          const b = Math.round(Phaser.Math.Linear(212, 166, t));
          tint = Phaser.Display.Color.GetColor(r, g, b);
        } else if (
          cell.type === 'ruin_floor' ||
          cell.type === 'ruin_pedestal' ||
          cell.type === 'ruin_chest'
        ) {
          if (cell.revealed) {
            texKey = 'ruin_floor';
            tint = 0xfff7e6;
          } else {
            texKey = 'hard_rock';
            tint = 0xebd8c2;
          }
        } else {
          const dist = Math.hypot(x - this.world.centerGx, y - this.world.centerGy);
          const t = Phaser.Math.Clamp((dist - 3) / 13, 0, 1);
          const r = Math.round(Phaser.Math.Linear(248, 182, t));
          const g = Math.round(Phaser.Math.Linear(230, 152, t));
          const b = Math.round(Phaser.Math.Linear(212, 130, t));
          tint = Phaser.Display.Color.GetColor(r, g, b);
        }

        if (img.texture.key !== texKey) {
          img.setTexture(texKey, frameIdx);
        }
        img.setTint(tint);

        const cx = (x + 0.5) * TILE_SIZE;
        const cy = (y + 0.5) * TILE_SIZE;

        // Subtle hidden biome edge hints on un-dug dirt adjacent to open floor (viewport culled)
        if (inView && (cell.type === 'dirt' || cell.type === 'rock') && cell.biome !== 'none') {
          const nearOpen =
            !this.isSolidVisual(x + 1, y) ||
            !this.isSolidVisual(x - 1, y) ||
            !this.isSolidVisual(x, y + 1) ||
            !this.isSolidVisual(x, y - 1);
          if (nearOpen) {
            const bcfg = BIOME_CONFIG[cell.biome];
            const pulse = 0.45 + 0.35 * Math.sin(tSec * 2.6 + x * 1.1 + y * 0.7);
            this.biomeFxGfx.fillStyle(bcfg.ambientGlow, pulse * 0.7);
            this.biomeFxGfx.fillCircle(cx - 10, cy - 8, 2.8);
            this.biomeFxGfx.fillCircle(cx + 9, cy + 7, 2.2);
            if (bcfg.hintType === 'droplets') {
              const dropY = ((tSec * 14 + x * 5) % 14) - 6;
              this.biomeFxGfx.fillStyle(0x8be8ff, 0.8);
              this.biomeFxGfx.fillCircle(cx, cy + dropY, 2.4);
            } else if (bcfg.hintType === 'roots') {
              this.biomeFxGfx.lineStyle(2, 0x996032, 0.75);
              this.biomeFxGfx.lineBetween(cx - 12, cy - 6, cx + 10, cy + 8);
            }
          }
        }

        // Revealed Biome Visuals (Spring Water Pool, Sunlight Fissure Sunbeams, Natural Biome Props)
        if (cell.revealed && cell.type === 'floor' && cell.biome !== 'none') {
          if (inView && cell.biome === 'underground_spring' && cell.biomeResource === 'water') {
            this.drawSpringWaterTile(cx, cy, tSec, x, y);
          } else if (inView && cell.biome === 'sunlight_fissure') {
            this.drawSunlightFissureFx(cx, cy, tSec, x, y, daylight);
          }

          // Natural gatherable biome props (mushrooms, crystals, roots, ruins, wild sunflowers)
          if (
            cell.room === 'none' &&
            cell.decor === null &&
            cell.biomeResource &&
            cell.biomeResource !== 'water' &&
            cell.biomeRegrowTimer <= 0
          ) {
            activeBiomePropKeys.add(key);
            let bp = this.biomePropSprites.get(key);
            const res = cell.biomeResource;
            const isWildSun = res === 'wild_sunflower';
            const propTex = isWildSun ? 'sunflowers' : 'biome_props';
            const propFrame = isWildSun
              ? 0
              : res === 'mushroom' || res === 'glow_mushroom' || res === 'rare_mushroom'
              ? 0
              : res.startsWith('crystal_')
              ? 1
              : res === 'roots'
              ? 2
              : res === 'ruin_pillar' || res === 'ruin_pot'
              ? 3
              : 0;

            if (!bp) {
              bp = this.add
                .image(cx, cy + 4, propTex, propFrame)
                .setOrigin(0.5, isWildSun ? 0.65 : 0.85)
                .setDisplaySize(
                  TILE_SIZE * (isWildSun ? 0.78 : 1.55),
                  TILE_SIZE * (isWildSun ? 0.78 : 1.55)
                )
                .setDepth(14.6);
              if (res === 'wildflower') {
                bp.setTexture('crops_b', 2)
                  .setOrigin(0.5, 0.65)
                  .setDisplaySize(TILE_SIZE * 0.72, TILE_SIZE * 0.72);
              } else if (res === 'crystal_purple') {
                bp.setTint(0xe3ccff);
              } else if (res === 'crystal_pink') {
                bp.setTint(0xffcce0);
              } else if (res === 'crystal_gold') {
                bp.setTint(0xffe88c);
              } else if (res === 'rare_mushroom') {
                bp.setTint(0xffd4f5);
              }
              this.biomePropSprites.set(key, bp);
            }
            if (inView) {
              if (isWildSun || res === 'wildflower') {
                bp.setRotation(Math.sin(tSec * 2.1 + x + y) * 0.06);
              } else if (res === 'glow_mushroom' || res.startsWith('crystal_')) {
                const shimmer = 0.88 + 0.12 * Math.sin(tSec * 2.8 + x * 1.4 + y);
                bp.setAlpha(shimmer);
              }
            }
          }
        }

        if (cell.room !== 'none') {
          if (!this.roomSprites.has(key)) {
            const cfg = ROOM_CONFIG[cell.room];
            const isLantern = cell.room === 'lantern';
            const isAgri = isAgriRoom(cell.room);

            const shadow = this.add
              .ellipse(
                cx,
                cy + 12,
                TILE_SIZE * (isLantern ? 0.62 : 0.84),
                TILE_SIZE * (isLantern ? 0.3 : 0.42),
                0x261207,
                0.34
              )
              .setDepth(13);
            this.roomShadows.set(key, shadow);

            let rs: Phaser.GameObjects.Image;
            if (isAgri) {
              const acfg = AGRI_ROOM_CONFIG[cell.room];
              rs = this.add.image(
                cx,
                acfg.isLargeSheet ? cy + 12 : cy + 2,
                acfg.textureKey,
                acfg.frameIndex
              );
              const sMult = acfg.isLargeSheet ? 1.88 : 1.06;
              rs.setOrigin(0.5, acfg.isLargeSheet ? 0.85 : 0.56)
                .setDisplaySize(TILE_SIZE * sMult, TILE_SIZE * sMult)
                .setDepth(14.8);
            } else {
              rs =
                cell.room === 'garden'
                  ? this.add.image(cx, cy + 2, 'sprout_garden', 0)
                  : cfg.textureKey
                  ? this.add.image(cx, cy + 2, cfg.textureKey)
                  : this.add.image(cx, cy + 2, 'rooms_sheet', cfg.frameIndex);
              const sizeMult = isLantern ? 0.84 : cell.room === 'garden' ? 1.12 : 1.08;
              rs.setOrigin(0.5, 0.56)
                .setDisplaySize(TILE_SIZE * sizeMult, TILE_SIZE * sizeMult)
                .setDepth(15);
            }
            if (isLantern) {
              rs.setTint(0xfff4d4);
            }
            this.roomSprites.set(key, rs);

            const glow = this.add
              .image(cx, cy, 'lantern_glow')
              .setDisplaySize(TILE_SIZE * cfg.glowRadius, TILE_SIZE * cfg.glowRadius)
              .setTint(cfg.glowColor)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setAlpha(
                isLantern || cell.room === 'grow_lamp'
                  ? 0.62
                  : isAgri
                  ? 0.22
                  : cell.room === 'garden'
                  ? 0.42
                  : 0.48
              )
              .setDepth(60);
            this.glowSprites.set(key, glow);
          }

          const glow = this.glowSprites.get(key);
          if (glow && inView) {
            const baseA =
              cell.room === 'lantern' || cell.room === 'grow_lamp'
                ? 0.58
                : isAgriRoom(cell.room)
                ? 0.22
                : cell.room === 'garden'
                ? 0.38
                : 0.44;
            const pulse = baseA + Math.sin(now * 0.0028 + x * 1.3 + y * 0.9) * 0.08;
            glow.setAlpha(pulse);
          }

          // Upgrade level stars on Lv2/Lv3 agriculture facilities
          if (inView && isAgriRoom(cell.room) && cell.roomLevel > 1) {
            for (let s = 0; s < cell.roomLevel - 1; s++) {
              this.overlayGfx.fillStyle(0xffe169, 0.95);
              this.overlayGfx.fillCircle(cx - 14 + s * 8, cy + 16, 2.8);
            }
          }

          // Render 6-stage crops on Agriculture Plots!
          if (isPlotRoom(cell.room) && cell.crop) {
            this.syncCropVisual(cell, key, cx, cy, tSec, inView, activeCropKeys);
          }

          // Update Sprout Garden 3-stage growth visuals & tending progress bar
          if (cell.room === 'garden') {
            const rs = this.roomSprites.get(key);
            if (rs) {
              const targetFrame = cell.gardenGrowth >= 0.72 ? 2 : cell.gardenGrowth >= 0.35 ? 1 : 0;
              if (Number(rs.frame.name) !== targetFrame) {
                rs.setFrame(targetFrame);
              }
              const beingTended =
                cell.gardenTenderId !== null &&
                this.world.hamsters.some(
                  (h) =>
                    h.id === cell.gardenTenderId &&
                    h.task === 'tend_garden' &&
                    h.path.length === 0
                );
              const leafSway = beingTended
                ? Math.sin(now * 0.016 + x) * 0.035
                : targetFrame === 2
                ? Math.sin(now * 0.003 + x + y) * 0.014
                : 0;
              rs.setRotation(leafSway);
              if (beingTended) {
                this.drawProgressBar(cx, cy - TILE_SIZE * 0.48, cell.gardenGrowth, 0x8be07b);
              }
            }
          }

          // Active crafting progress bar & bobbing recipe preview bubble on craftshop
          if (cell.room === 'craftshop' && cell.craftDecor !== null) {
            activeCraftKeys.add(key);
            const dcfg = DECOR_CONFIG[cell.craftDecor];
            this.drawProgressBar(cx, cy - TILE_SIZE * 0.48, cell.craftProgress, 0xffbe6b);

            const bob = Math.sin(now * 0.006 + x * 1.1) * 2.5;
            const by = cy - TILE_SIZE * 0.84 + bob;
            let bubble = this.craftBubbles.get(key);
            if (!bubble) {
              const bg = this.add
                .circle(cx, by, 14, 0xfff6e5, 0.94)
                .setStrokeStyle(2, 0xd48e3b, 0.96)
                .setDepth(40);
              const icon = this.add
                .image(cx, by, dcfg.textureKey)
                .setDisplaySize(21, 21)
                .setDepth(41);
              bubble = { bg, icon };
              this.craftBubbles.set(key, bubble);
            } else {
              if (bubble.icon.texture.key !== dcfg.textureKey) {
                bubble.icon.setTexture(dcfg.textureKey).setDisplaySize(21, 21);
              }
              bubble.bg.setPosition(cx, by);
              bubble.icon.setPosition(cx, by);
            }
          }
        }

        // Placed Furniture & Cave Decorations
        if (cell.decor !== null) {
          activeDecorKeys.add(key);
          const dcfg = DECOR_CONFIG[cell.decor];
          const existing = this.placedDecorSprites.get(key);
          if (!existing || existing.decor !== cell.decor) {
            if (existing) {
              existing.sprite.destroy();
              this.placedDecorShadows.get(key)?.destroy();
              this.placedDecorShadows.delete(key);
              this.placedDecorGlows.get(key)?.destroy();
              this.placedDecorGlows.delete(key);
            }

            if (!dcfg.isFloorFlat) {
              const shadow = this.add
                .ellipse(cx, cy + 11, TILE_SIZE * 0.68, TILE_SIZE * 0.32, 0x261207, 0.32)
                .setDepth(13);
              this.placedDecorShadows.set(key, shadow);
            }

            const sizeFactor = dcfg.isFloorFlat ? 1.04 : cell.decor === 'mushroom_lamp' ? 0.84 : 0.92;
            const ds = this.add
              .image(cx, dcfg.isFloorFlat ? cy : cy + 2, dcfg.textureKey)
              .setOrigin(0.5, dcfg.isFloorFlat ? 0.5 : 0.58)
              .setDisplaySize(TILE_SIZE * sizeFactor, TILE_SIZE * sizeFactor)
              .setDepth(dcfg.isFloorFlat ? 13.5 : 15.5);
            this.placedDecorSprites.set(key, { decor: cell.decor, sprite: ds });

            if (dcfg.hasGlow) {
              const glow = this.add
                .image(cx, cy, 'lantern_glow')
                .setDisplaySize(
                  TILE_SIZE * (dcfg.glowRadius ?? 3.8),
                  TILE_SIZE * (dcfg.glowRadius ?? 3.8)
                )
                .setTint(dcfg.glowColor ?? 0xffd87a)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setAlpha(0.52)
                .setDepth(60);
              this.placedDecorGlows.set(key, glow);
            }
          }

          if (dcfg.hasGlow && inView) {
            const glow = this.placedDecorGlows.get(key);
            if (glow) {
              glow.setAlpha(0.46 + Math.sin(now * 0.0032 + x * 1.7 + y * 1.1) * 0.1);
            }
          }

          if (cell.decor === 'hamster_wheel' && inView) {
            const entry = this.placedDecorSprites.get(key);
            if (entry) {
              const occupied = this.world.hamsters.some(
                (h) =>
                  h.task === 'play_wheel' &&
                  h.path.length === 0 &&
                  h.targetGx === x &&
                  h.targetGy === y
              );
              entry.sprite.setRotation(occupied ? Math.sin(now * 0.024 + x) * 0.09 : 0);
            }
          }
        }

        if (cell.revealed && (cell.type === 'ruin_pedestal' || cell.type === 'ruin_chest')) {
          if (!this.ruinSprites.has(key)) {
            const shadow = this.add
              .ellipse(cx, cy + 12, TILE_SIZE * 0.76, TILE_SIZE * 0.36, 0x261207, 0.36)
              .setDepth(14);
            this.roomShadows.set(`ruin_${key}`, shadow);

            const rs =
              cell.type === 'ruin_pedestal'
                ? this.add
                    .image(cx, cy, 'ruin_pedestal')
                    .setDisplaySize(TILE_SIZE * 0.98, TILE_SIZE * 0.98)
                    .setDepth(16)
                : this.add
                    .image(cx, cy, 'items_sheet', 3)
                    .setDisplaySize(TILE_SIZE * 0.96, TILE_SIZE * 0.96)
                    .setDepth(16);
            this.ruinSprites.set(key, rs);

            const glow = this.add
              .image(cx, cy, 'lantern_glow')
              .setDisplaySize(TILE_SIZE * 3.8, TILE_SIZE * 3.8)
              .setTint(0xffdf73)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setAlpha(0.68)
              .setDepth(60);
            this.glowSprites.set(`ruin_${key}`, glow);
          }

          if (cell.explored) {
            this.ruinSprites.get(key)?.setAlpha(0.72);
            this.glowSprites.get(`ruin_${key}`)?.setAlpha(0.2);
          } else {
            const glow = this.glowSprites.get(`ruin_${key}`);
            if (glow) {
              glow.setAlpha(0.58 + Math.sin(now * 0.004 + x) * 0.14);
            }
            if (cell.exploreProgress > 0) {
              this.drawProgressBar(cx, cy - TILE_SIZE * 0.46, cell.exploreProgress, 0xffe066);
            }
          }
        }

        if (cell.markedForDig && (cell.type === 'dirt' || cell.type === 'rock')) {
          const pulse = 0.78 + Math.sin(now * 0.006 + x * 0.5 + y * 0.5) * 0.18;
          this.overlayGfx.lineStyle(2.5, 0xffe07d, pulse);
          this.overlayGfx.fillStyle(0xf5b942, 0.2);
          this.overlayGfx.fillRoundedRect(
            x * TILE_SIZE + 5,
            y * TILE_SIZE + 5,
            TILE_SIZE - 10,
            TILE_SIZE - 10,
            10
          );
          this.overlayGfx.strokeRoundedRect(
            x * TILE_SIZE + 5,
            y * TILE_SIZE + 5,
            TILE_SIZE - 10,
            TILE_SIZE - 10,
            10
          );

          if (cell.hp < cell.maxHp) {
            this.drawProgressBar(cx, cy - TILE_SIZE * 0.4, 1 - cell.hp / cell.maxHp, 0xffd260);
          }
        }
      }
    }

    // Prune removed decorations, crops, biome props & finished craft bubbles
    for (const [key, entry] of this.placedDecorSprites.entries()) {
      if (!activeDecorKeys.has(key)) {
        entry.sprite.destroy();
        this.placedDecorSprites.delete(key);
        this.placedDecorShadows.get(key)?.destroy();
        this.placedDecorShadows.delete(key);
        this.placedDecorGlows.get(key)?.destroy();
        this.placedDecorGlows.delete(key);
      }
    }
    for (const [key, bubble] of this.craftBubbles.entries()) {
      if (!activeCraftKeys.has(key)) {
        bubble.bg.destroy();
        bubble.icon.destroy();
        this.craftBubbles.delete(key);
      }
    }
    for (const [key, sp] of this.cropSprites.entries()) {
      if (!activeCropKeys.has(key)) {
        sp.destroy();
        this.cropSprites.delete(key);
      }
    }
    for (const [key, bp] of this.biomePropSprites.entries()) {
      if (!activeBiomePropKeys.has(key)) {
        bp.destroy();
        this.biomePropSprites.delete(key);
      }
    }

    // Render viewport-culled ambient critters!
    this.renderCritters(tSec, view);

    // 2. Ground food items
    const activeFoodIds = new Set<number>();
    for (const item of this.world.groundFoods) {
      activeFoodIds.add(item.id);
      let fv = this.foodVisuals.get(item.id);
      const fx = (item.gx + 0.5) * TILE_SIZE;
      const fy = (item.gy + 0.5) * TILE_SIZE;
      if (!fv) {
        const glow = this.add
          .image(fx, fy, 'lantern_glow')
          .setDisplaySize(TILE_SIZE * 1.45, TILE_SIZE * 1.45)
          .setTint(item.kind === 'berry' ? 0xff94a1 : 0xffe082)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.35)
          .setDepth(18);
        const shadow = this.add
          .ellipse(fx, fy + 11, TILE_SIZE * 0.52, TILE_SIZE * 0.24, 0x261207, 0.34)
          .setDepth(19);
        const sprite = this.add
          .image(fx, fy, 'items_sheet', item.kind === 'seed' ? 0 : 1)
          .setDisplaySize(TILE_SIZE * 0.72, TILE_SIZE * 0.72)
          .setDepth(20);
        fv = { sprite, shadow, glow, baseY: fy };
        this.foodVisuals.set(item.id, fv);
      }

      const bob = Math.sin(now * 0.0042 + item.id * 1.9) * 2.4;
      fv.sprite.setPosition(fx, fv.baseY + bob);
      fv.shadow.setScale(1 - bob * 0.03, 1 - bob * 0.03);
      fv.glow.setAlpha(0.28 + Math.sin(now * 0.0042 + item.id * 1.9) * 0.1);
    }
    for (const [id, fv] of this.foodVisuals.entries()) {
      if (!activeFoodIds.has(id)) {
        fv.sprite.destroy();
        fv.shadow.destroy();
        fv.glow.destroy();
        this.foodVisuals.delete(id);
      }
    }

    // 3. Cute Chibi Hamsters with coat patterns, accessories, reactions, boost aura, and selection ring
    const activeHamsters = new Set<number>();
    for (const h of this.world.hamsters) {
      activeHamsters.add(h.id);
      ensureCoatTextures(this, h.coat);
      let vis = this.hamsterVisuals.get(h.id);
      if (!vis) {
        const boostAura = this.add
          .image(h.x, h.y + 8, 'lantern_glow')
          .setDisplaySize(TILE_SIZE * 1.65, TILE_SIZE * 1.65)
          .setTint(0xffe066)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setVisible(false)
          .setDepth(22);
        const selectRing = this.add
          .circle(h.x, h.y + 12, TILE_SIZE * 0.36, 0xffe48f, 0.18)
          .setStrokeStyle(2.5, 0xffe48f, 0.95)
          .setVisible(false)
          .setDepth(23);
        const shadow = this.add
          .ellipse(h.x, h.y + 13, TILE_SIZE * 0.58, TILE_SIZE * 0.26, 0x241106, 0.36)
          .setDepth(24);
        const sprite = this.add
          .sprite(h.x, h.y + 14, coatTextureKey(h.coat, 'idle'))
          .setOrigin(0.5, 0.96)
          .setScale(this.baseHamsterScale)
          .setDepth(28);
        const accDef = HAMSTER_ACCESSORIES[h.accessory] ?? HAMSTER_ACCESSORIES.none;
        const accessorySprite = this.add
          .image(h.x, h.y - 24, accDef.textureKey || 'acc_sprout')
          .setOrigin(0.5, 0.5)
          .setScale(accDef.baseScale * ACCESSORY_TEX_SCALE)
          .setVisible(h.accessory !== 'none')
          .setDepth(28.05);
        const nameTag = this.add
          .text(h.x, h.y - 38, h.name, {
            fontFamily: '"Varela Round", "PingFang SC", "Microsoft YaHei", sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fff8e8',
            backgroundColor: 'rgba(54, 32, 18, 0.85)',
            padding: { left: 5, right: 5, top: 2, bottom: 2 },
            resolution: this.getTextResolution(),
          })
          .setOrigin(0.5)
          .setVisible(false)
          .setDepth(68);
        const carryBg = this.add
          .circle(h.x, h.y - 36, 13, 0xfff6e5, 0.92)
          .setStrokeStyle(2, 0xc78942, 0.95)
          .setVisible(false)
          .setDepth(30);
        const carryIcon = this.add
          .image(h.x, h.y - 36, 'items_sheet', 0)
          .setDisplaySize(20, 20)
          .setVisible(false)
          .setDepth(31);
        vis = {
          sprite,
          accessorySprite,
          coat: h.coat,
          shadow,
          boostAura,
          selectRing,
          nameTag,
          carryBg,
          carryIcon,
          lastAnim: '',
          zzzTimer: 0.4 + (h.id % 3) * 0.3,
        };
        this.hamsterVisuals.set(h.id, vis);
      } else if (vis.coat !== h.coat) {
        vis.coat = h.coat;
        vis.lastAnim = '';
      }

      const groundY = h.y + 14;
      const isSelected = this.selectedHamsterId === h.id;
      const yDepth = 26 + (h.y / WORLD_H) * 6;
      vis.sprite.setDepth(yDepth);

      // Selection ring & name tag
      if (isSelected) {
        const ringPulse = 1 + Math.sin(now * 0.008) * 0.08;
        vis.selectRing.setPosition(h.x, groundY - 2).setScale(ringPulse, ringPulse * 0.56).setVisible(true);
        const tagY = h.carryingFood > 0 ? groundY - 68 : groundY - 56;
        vis.nameTag.setText(h.name).setPosition(h.x, tagY).setVisible(true);
      } else {
        vis.selectRing.setVisible(false);
        vis.nameTag.setVisible(false);
      }

      // Snack boost golden aura
      if (h.boostTimer > 0) {
        vis.boostAura
          .setPosition(h.x, h.y + 4)
          .setAlpha(0.45 + Math.sin(now * 0.012 + h.id) * 0.16)
          .setVisible(true);
      } else {
        vis.boostAura.setVisible(false);
      }

      // Reaction hop & playful spin offset
      let reactHop = 0;
      let reactRot = 0;
      let reactFlipOverride: boolean | null = null;
      if (h.reactionTimer > 0) {
        const p = 1 - h.reactionTimer / 0.88;
        reactHop = Math.abs(Math.sin(p * Math.PI * 2)) * 14;
        if (h.reactionType === 'spin') {
          reactRot = Math.sin(p * Math.PI * 4) * 0.22;
          reactFlipOverride = Math.floor(p * 4) % 2 === 0;
        } else {
          reactRot = Math.sin(p * Math.PI * 3) * 0.14;
        }
      }

      const flipX = reactFlipOverride !== null ? reactFlipOverride : !h.facingRight;
      vis.sprite.setFlipX(flipX);

      const isMoving = h.path.length > 0;
      const isDigging = !isMoving && h.task === 'dig';
      const isCrafting = !isMoving && h.task === 'craft';
      const isTendingGarden = !isMoving && h.task === 'tend_garden';
      const isPlayingWheel = !isMoving && h.task === 'play_wheel';
      const isSleeping =
        !isMoving &&
        !isDigging &&
        !isCrafting &&
        !isTendingGarden &&
        !isPlayingWheel &&
        h.carryingFood === 0 &&
        h.isSleeping &&
        h.reactionTimer <= 0;

      let currentPose: HamsterPose = 'idle';
      let activeBaseScale = this.baseHamsterScale;

      if (h.carryingFood > 0) {
        currentPose = 'cheeks';
        if (vis.lastAnim !== 'cheeks') {
          vis.sprite.anims.stop();
          vis.sprite.setTexture(coatTextureKey(h.coat, 'cheeks'));
          vis.lastAnim = 'cheeks';
        }
        const phase = now * 0.015 + h.id * 1.7;
        const hop = (isMoving ? Math.abs(Math.sin(phase)) * 4.5 : Math.abs(Math.sin(now * 0.005 + h.id)) * 1.5) + reactHop;
        const wobble = (isMoving ? Math.sin(phase) * 0.09 : 0) + reactRot;
        const sq = isMoving ? Math.sin(phase * 2) * 0.04 : 0;

        vis.sprite.setPosition(h.x, groundY - hop);
        vis.sprite.setRotation(wobble);
        vis.sprite.setScale(
          activeBaseScale * (1.03 + sq),
          activeBaseScale * (0.98 - sq)
        );
        vis.shadow.setPosition(h.x, groundY - 1).setScale(1 - hop * 0.03, 1 - hop * 0.03);

        const iconY = groundY - 50 - hop * 0.8;
        vis.carryBg.setPosition(h.x, iconY).setVisible(true).setDepth(yDepth + 1);
        vis.carryIcon
          .setFrame(h.carryingKind === 'berry' ? 1 : 0)
          .setPosition(h.x, iconY)
          .setVisible(true)
          .setDepth(yDepth + 2);
      } else if (isDigging || isCrafting) {
        currentPose = 'dig';
        activeBaseScale = this.baseHamsterScale * SHEET_WORLD_SCALE_MULT;
        vis.carryBg.setVisible(false);
        vis.carryIcon.setVisible(false);
        if (vis.lastAnim !== 'dig') {
          vis.sprite.play(coatAnimKey(h.coat, 'dig'));
          vis.lastAnim = 'dig';
        }
        const digPhase = now * (isCrafting ? 0.018 : 0.022) + h.id;
        const nudgeX = Math.sin(digPhase) * (isCrafting ? 1.8 : 2.2) * (h.facingRight ? 1 : -1);
        const hop = isCrafting ? Math.abs(Math.sin(digPhase)) * 3.2 : 0;
        const sq = Math.sin(digPhase) * 0.045;
        vis.sprite.setPosition(h.x + nudgeX, groundY - hop - reactHop);
        vis.sprite.setRotation((isCrafting ? Math.sin(digPhase) * 0.08 : 0) + reactRot);
        vis.sprite.setScale(
          activeBaseScale * (1 + sq),
          activeBaseScale * (1 - sq * 0.8)
        );
        vis.shadow.setPosition(h.x, groundY - 1).setScale(1, 1);
      } else if (isTendingGarden) {
        currentPose = 'idle';
        vis.carryBg.setVisible(false);
        vis.carryIcon.setVisible(false);
        if (vis.lastAnim !== 'idle') {
          vis.sprite.anims.stop();
          vis.sprite.setTexture(coatTextureKey(h.coat, 'idle'));
          vis.lastAnim = 'idle';
        }
        const tendPhase = now * 0.011 + h.id * 1.5;
        const hop = Math.abs(Math.sin(tendPhase)) * 3.4 + reactHop;
        const tilt = Math.sin(tendPhase) * 0.1 + reactRot;
        const sq = Math.sin(tendPhase * 2) * 0.035;
        vis.sprite.setPosition(h.x, groundY - hop);
        vis.sprite.setRotation(tilt);
        vis.sprite.setScale(
          activeBaseScale * (1 + sq),
          activeBaseScale * (1 - sq)
        );
        vis.shadow.setPosition(h.x, groundY - 1).setScale(1 - hop * 0.025, 1 - hop * 0.025);
      } else if (isPlayingWheel) {
        currentPose = 'walk';
        activeBaseScale = this.baseHamsterScale * SHEET_WORLD_SCALE_MULT;
        vis.carryBg.setVisible(false);
        vis.carryIcon.setVisible(false);
        if (vis.lastAnim !== 'walk') {
          vis.sprite.play(coatAnimKey(h.coat, 'walk'));
          vis.lastAnim = 'walk';
        }
        const phase = now * 0.022 + h.id * 1.9;
        const hop = Math.abs(Math.sin(phase)) * 5.2 + 4 + reactHop;
        const tilt = Math.sin(phase) * 0.1 + reactRot;
        vis.sprite.setPosition(h.x, groundY - hop);
        vis.sprite.setRotation(tilt);
        vis.sprite.setScale(activeBaseScale * 0.94, activeBaseScale * 0.94);
        vis.shadow.setPosition(h.x, groundY - 1).setScale(0.75, 0.75);
        if (dt > 0) {
          vis.zzzTimer -= dt;
          if (vis.zzzTimer <= 0) {
            vis.zzzTimer = 1.6 + Math.random() * 0.8;
            this.spawnIconBurst(h.x, groundY - 26, 'heart_particle', 1);
          }
        }
      } else if (isMoving) {
        currentPose = 'walk';
        activeBaseScale = this.baseHamsterScale * SHEET_WORLD_SCALE_MULT;
        vis.carryBg.setVisible(false);
        vis.carryIcon.setVisible(false);
        if (vis.lastAnim !== 'walk') {
          vis.sprite.play(coatAnimKey(h.coat, 'walk'));
          vis.lastAnim = 'walk';
        }
        const phase = now * 0.014 + h.id * 2.1;
        const hop = Math.abs(Math.sin(phase)) * 3.6 + reactHop;
        const tilt = Math.sin(phase) * 0.055 + reactRot;
        const sq = Math.cos(phase * 2) * 0.03;

        vis.sprite.setPosition(h.x, groundY - hop);
        vis.sprite.setRotation(tilt);
        vis.sprite.setScale(
          activeBaseScale * (1 + sq),
          activeBaseScale * (1 - sq)
        );
        vis.shadow.setPosition(h.x, groundY - 1).setScale(1 - hop * 0.03, 1 - hop * 0.03);
      } else if (isSleeping) {
        currentPose = 'sleep';
        activeBaseScale = this.sleepHamsterScale * SHEET_WORLD_SCALE_MULT;
        vis.carryBg.setVisible(false);
        vis.carryIcon.setVisible(false);
        if (vis.lastAnim !== 'sleep') {
          vis.sprite.anims.stop();
          vis.sprite.setTexture(coatTextureKey(h.coat, 'sleep'));
          vis.lastAnim = 'sleep';
        }
        const breath = Math.sin(now * 0.0032 + h.id * 1.4) * 0.038;
        vis.sprite.setPosition(h.x, groundY + 1);
        vis.sprite.setRotation(0);
        vis.sprite.setScale(
          activeBaseScale * (1 + breath),
          activeBaseScale * (1 - breath)
        );
        vis.shadow.setPosition(h.x, groundY).setScale(1.06, 1.02);

        if (dt > 0) {
          vis.zzzTimer -= dt;
          if (vis.zzzTimer <= 0) {
            vis.zzzTimer = 1.45 + Math.random() * 0.7;
            this.spawnZzzBubble(h.x, groundY);
          }
        }
      } else {
        currentPose = 'idle';
        vis.carryBg.setVisible(false);
        vis.carryIcon.setVisible(false);
        if (vis.lastAnim !== 'idle') {
          vis.sprite.anims.stop();
          vis.sprite.setTexture(coatTextureKey(h.coat, 'idle'));
          vis.lastAnim = 'idle';
        }
        const breath = Math.sin(now * 0.0045 + h.id * 1.3) * 0.025;
        vis.sprite.setPosition(h.x, groundY - reactHop);
        vis.sprite.setRotation(reactRot);
        vis.sprite.setScale(
          activeBaseScale * (1 + breath),
          activeBaseScale * (1 - breath)
        );
        vis.shadow.setPosition(h.x, groundY - 1).setScale(1 - reactHop * 0.02, 1 - reactHop * 0.02);
      }

      // Sync cute accessory with hamster's exact pose, hop, squash, rotation & facing
      const accDef = HAMSTER_ACCESSORIES[h.accessory] ?? HAMSTER_ACCESSORIES.none;
      const anc = accDef.anchors[currentPose];
      if (h.accessory !== 'none' && !anc.hidden) {
        if (vis.accessorySprite.texture.key !== accDef.textureKey) {
          vis.accessorySprite.setTexture(accDef.textureKey);
        }
        const facingSign = flipX ? -1 : 1;
        const relScaleX = vis.sprite.scaleX / activeBaseScale;
        const relScaleY = vis.sprite.scaleY / activeBaseScale;
        const lx = anc.dx * facingSign * relScaleX;
        const ly = anc.dy * relScaleY;
        const rot = vis.sprite.rotation;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const ax = vis.sprite.x + lx * cos - ly * sin;
        const ay = vis.sprite.y + lx * sin + ly * cos;
        const sproutSway =
          h.accessory === 'sprout' ? Math.sin(now * 0.007 + h.id * 1.9) * 0.12 : 0;
        const accScale =
          accDef.baseScale *
          ACCESSORY_TEX_SCALE *
          (anc.scaleMult ?? 1) *
          ((relScaleX + relScaleY) * 0.5);

        vis.accessorySprite
          .setPosition(ax, ay)
          .setFlipX(flipX)
          .setRotation(rot + (anc.rot ?? 0) * facingSign + sproutSway)
          .setScale(accScale)
          .setDepth(yDepth + 0.05)
          .setVisible(true);
      } else {
        vis.accessorySprite.setVisible(false);
      }
    }

    for (const [id, vis] of this.hamsterVisuals.entries()) {
      if (!activeHamsters.has(id)) {
        vis.sprite.destroy();
        vis.accessorySprite.destroy();
        vis.shadow.destroy();
        vis.boostAura.destroy();
        vis.selectRing.destroy();
        vis.nameTag.destroy();
        vis.carryBg.destroy();
        vis.carryIcon.destroy();
        this.hamsterVisuals.delete(id);
      }
    }

    // 4. Subtle buildable floor guides when placing rooms or decorations
    const isPlacingNow = this.screen === 'playing' && this.isPlacementTool();
    if (isPlacingNow && !this.isPinching) {
      const minGx = Math.max(0, Math.floor(view.left / TILE_SIZE) - 1);
      const maxGx = Math.min(GRID_W - 1, Math.ceil(view.right / TILE_SIZE) + 1);
      const minGy = Math.max(0, Math.floor(view.top / TILE_SIZE) - 1);
      const maxGy = Math.min(GRID_H - 1, Math.ceil(view.bottom / TILE_SIZE) + 1);
      const guidePulse = 0.24 + Math.sin(now * 0.005) * 0.08;

      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const c = this.world.grid[gy][gx];
          if (
            c.type === 'floor' &&
            c.room === 'none' &&
            c.decor === null &&
            !(c.biome === 'underground_spring' && c.biomeResource === 'water')
          ) {
            this.hoverGfx.fillStyle(0x9be884, 0.08);
            this.hoverGfx.lineStyle(1.4, 0xa8f092, guidePulse);
            this.hoverGfx.fillRoundedRect(
              gx * TILE_SIZE + 5,
              gy * TILE_SIZE + 5,
              TILE_SIZE - 10,
              TILE_SIZE - 10,
              8
            );
            this.hoverGfx.strokeRoundedRect(
              gx * TILE_SIZE + 5,
              gy * TILE_SIZE + 5,
              TILE_SIZE - 10,
              TILE_SIZE - 10,
              8
            );
          }
        }
      }
    }

    // 5. Hover cursor preview & smart viewport-clamped placement tooltip
    const showHover =
      this.screen === 'playing' &&
      this.hoverActive &&
      !(this.isPanning && this.hasDragged) &&
      !this.isPinching &&
      this.world.inBounds(this.hoverGx, this.hoverGy);

    if (showHover) {
      const cell = this.world.grid[this.hoverGy][this.hoverGx];
      const cx = (this.hoverGx + 0.5) * TILE_SIZE;
      const cy = (this.hoverGy + 0.5) * TILE_SIZE;
      let color = 0xfff3d1;

      if (this.activeTool === 'dig') {
        color = cell.type === 'dirt' || cell.type === 'rock' ? 0xffe07d : 0xe86a58;
      } else if (
        this.activeTool === 'granary' ||
        this.activeTool === 'nest' ||
        this.activeTool === 'workshop' ||
        this.activeTool === 'craftshop' ||
        this.activeTool === 'garden' ||
        this.activeTool === 'lantern' ||
        isAgriRoom(this.activeTool)
      ) {
        const check = this.world.checkBuildPlacement(this.hoverGx, this.hoverGy, this.activeTool);
        const cfg = ROOM_CONFIG[this.activeTool];
        color = check.ok ? 0x8be07b : 0xe86a58;

        const isLantern = this.activeTool === 'lantern';
        if (isAgriRoom(this.activeTool)) {
          const acfg = AGRI_ROOM_CONFIG[this.activeTool];
          const sMult = acfg.isLargeSheet ? 1.88 : 1.06;
          this.buildPreviewSprite
            .setTexture(acfg.textureKey, acfg.frameIndex)
            .setOrigin(0.5, acfg.isLargeSheet ? 0.85 : 0.56)
            .setPosition(cx, acfg.isLargeSheet ? cy + 12 : cy + 2)
            .setDisplaySize(TILE_SIZE * sMult, TILE_SIZE * sMult);
        } else {
          if (this.activeTool === 'garden') {
            this.buildPreviewSprite.setTexture('sprout_garden', 2);
          } else if (cfg.textureKey) {
            this.buildPreviewSprite.setTexture(cfg.textureKey);
          } else {
            this.buildPreviewSprite.setTexture('rooms_sheet', cfg.frameIndex);
          }
          this.buildPreviewSprite
            .setOrigin(0.5, 0.56)
            .setPosition(cx, cy + 2)
            .setDisplaySize(
              TILE_SIZE * (isLantern ? 0.84 : 1.05),
              TILE_SIZE * (isLantern ? 0.84 : 1.05)
            );
        }
        this.buildPreviewSprite
          .setTint(check.ok ? 0xd4ffc9 : 0xff9b8f)
          .setAlpha(check.ok ? 0.74 : 0.42)
          .setVisible(true);

        const label = check.ok ? `建造 · ${check.reason}` : check.reason;
        this.drawSmartTileHint(cx, cy, label, check.ok);
      } else if (this.activeTool === 'decor' && this.selectedDecor) {
        const check = this.world.checkDecorPlacement(this.hoverGx, this.hoverGy, this.selectedDecor);
        const dcfg = DECOR_CONFIG[this.selectedDecor];
        color = check.ok ? 0x8be07b : 0xe86a58;

        const sizeFactor = dcfg.isFloorFlat ? 1.04 : 0.9;
        this.buildPreviewSprite
          .setTexture(dcfg.textureKey)
          .setOrigin(0.5, dcfg.isFloorFlat ? 0.5 : 0.58)
          .setPosition(cx, dcfg.isFloorFlat ? cy : cy + 2)
          .setDisplaySize(TILE_SIZE * sizeFactor, TILE_SIZE * sizeFactor)
          .setTint(check.ok ? 0xd4ffc9 : 0xff9b8f)
          .setAlpha(check.ok ? 0.76 : 0.42)
          .setVisible(true);

        const label = check.ok ? `摆放 · ${check.reason}` : check.reason;
        this.drawSmartTileHint(cx, cy, label, check.ok);
      } else if (this.activeTool === 'cancel') {
        color = cell.markedForDig || cell.decor !== null ? 0xff9a6b : 0xdec49e;
      }

      this.hoverGfx.lineStyle(2.8, color, 0.92);
      this.hoverGfx.strokeRoundedRect(
        this.hoverGx * TILE_SIZE + 3,
        this.hoverGy * TILE_SIZE + 3,
        TILE_SIZE - 6,
        TILE_SIZE - 6,
        10
      );
    } else if (this.screen === 'playing' && this.tapFeedback) {
      if (now < this.tapFeedback.until) {
        const tf = this.tapFeedback;
        const cx = (tf.gx + 0.5) * TILE_SIZE;
        const cy = (tf.gy + 0.5) * TILE_SIZE;
        const col = tf.ok ? 0x8be07b : 0xe86a58;
        this.hoverGfx.lineStyle(2.8, col, 0.9);
        this.hoverGfx.strokeRoundedRect(
          tf.gx * TILE_SIZE + 3,
          tf.gy * TILE_SIZE + 3,
          TILE_SIZE - 6,
          TILE_SIZE - 6,
          10
        );
        this.drawSmartTileHint(cx, cy, tf.label, tf.ok);
      } else {
        this.tapFeedback = null;
      }
    }
  }

  private drawSpringWaterTile(cx: number, cy: number, tSec: number, gx: number, gy: number): void {
    const r = TILE_SIZE * 0.46;
    // Soft mossy stone rim
    this.biomeFxGfx.fillStyle(0x4c7c58, 0.55);
    this.biomeFxGfx.fillEllipse(cx, cy, r * 2.15, r * 1.9);
    // Clear turquoise underground spring water
    this.biomeFxGfx.fillStyle(0x4dbbe8, 0.88);
    this.biomeFxGfx.fillEllipse(cx, cy, r * 1.85, r * 1.62);
    this.biomeFxGfx.fillStyle(0x88e6ff, 0.55);
    this.biomeFxGfx.fillEllipse(cx - 4, cy - 3, r * 1.25, r * 0.95);
    // Animated concentric ripples
    const rip = (tSec * 0.55 + gx * 0.3 + gy * 0.5) % 1;
    this.biomeFxGfx.lineStyle(1.6, 0xe8fbff, (1 - rip) * 0.72);
    this.biomeFxGfx.strokeEllipse(cx, cy, r * (0.4 + rip * 1.25), r * (0.32 + rip * 1.05));
    // Gentle falling water droplet shimmer
    const dropPhase = (tSec * 1.1 + gx * 0.7 + gy) % 1;
    if (dropPhase < 0.35) {
      const dy = -16 + dropPhase * 42;
      this.biomeFxGfx.fillStyle(0xc4f5ff, 0.88);
      this.biomeFxGfx.fillCircle(cx + 3, cy + dy, 2.2);
    }
  }

  private drawSunlightFissureFx(
    cx: number,
    cy: number,
    tSec: number,
    gx: number,
    gy: number,
    daylight: number
  ): void {
    // Lush sunlit grass & moss patch on fertile soil
    this.biomeFxGfx.fillStyle(0x7ccf62, 0.34);
    this.biomeFxGfx.fillEllipse(cx, cy + 4, TILE_SIZE * 0.96, TILE_SIZE * 0.76);
    // Diagonal warm sunbeam shaft streaming from top-left surface fissure
    const beamAlpha = Phaser.Math.Clamp(0.14 * daylight, 0.05, 0.22);
    const sway = Math.sin(tSec * 0.6 + gx * 0.4) * 4;
    this.sunbeamGfx.fillStyle(0xffe985, beamAlpha);
    this.sunbeamGfx.beginPath();
    this.sunbeamGfx.moveTo(cx - 34 + sway, cy - 86);
    this.sunbeamGfx.lineTo(cx - 4 + sway, cy - 86);
    this.sunbeamGfx.lineTo(cx + 26, cy + 16);
    this.sunbeamGfx.lineTo(cx - 22, cy + 16);
    this.sunbeamGfx.closePath();
    this.sunbeamGfx.fillPath();

    // Warm sunlit pool on cave floor
    this.sunbeamGfx.fillStyle(0xfff0a6, beamAlpha * 1.25);
    this.sunbeamGfx.fillEllipse(cx + 2, cy + 8, TILE_SIZE * 0.92, TILE_SIZE * 0.56);

    // Floating golden dust motes inside the sunbeam
    for (let i = 0; i < 3; i++) {
      const ph = tSec * (0.8 + i * 0.3) + gx * 1.7 + gy * 2.3 + i * 2.1;
      const mx = cx - 10 + Math.sin(ph) * 14;
      const my = cy - 26 + ((ph * 9) % 38);
      const ma = (0.45 + 0.4 * Math.sin(ph * 2)) * Math.min(1, daylight);
      this.sunbeamGfx.fillStyle(0xfff7c4, ma);
      this.sunbeamGfx.fillCircle(mx, my, 1.8);
    }
  }

  private syncCropVisual(
    cell: TileCell,
    key: string,
    cx: number,
    cy: number,
    tSec: number,
    inView: boolean,
    activeCropKeys: Set<string>
  ): void {
    const crop = cell.crop;
    if (!crop) return;

    // Missing water / light gentle indicator
    if (inView && crop.planted && crop.stage < 5) {
      if (crop.water < 0.18) {
        const pulse = 0.6 + 0.35 * Math.sin(tSec * 4.5);
        this.overlayGfx.fillStyle(0x6dd6ff, pulse);
        this.overlayGfx.fillCircle(cx + 15, cy - 16, 3.8);
      } else if (!CROP_CONFIG[crop.cropType].prefersDark && crop.light < CROP_CONFIG[crop.cropType].needLight * 0.55) {
        const pulse = 0.6 + 0.35 * Math.sin(tSec * 4.0);
        this.overlayGfx.fillStyle(0xffe066, pulse);
        this.overlayGfx.fillCircle(cx - 15, cy - 16, 3.8);
      }
    }

    if (!crop.planted) return;

    const stage = crop.stage; // 0:播种 1:发芽 2:幼苗 3:成长 4:成熟 5:收获
    // Stages 0..2: draw distinct hand-drawn soil seeds / tiny sprouts / leafy seedlings
    if (stage <= 2) {
      if (inView) {
        if (stage === 0) {
          // 播种: neat little seed dots in soil
          this.biomeFxGfx.fillStyle(0xf5d68a, 0.95);
          this.biomeFxGfx.fillCircle(cx - 6, cy + 2, 2.2);
          this.biomeFxGfx.fillCircle(cx + 5, cy - 1, 2.2);
          this.biomeFxGfx.fillCircle(cx, cy + 5, 2.2);
        } else if (stage === 1) {
          // 发芽: tiny twin cotyledon sprout
          this.biomeFxGfx.lineStyle(2, 0x4b7d38, 1);
          this.biomeFxGfx.lineBetween(cx, cy + 4, cx, cy - 3);
          this.biomeFxGfx.fillStyle(0x9be87a, 1);
          this.biomeFxGfx.fillEllipse(cx - 3.5, cy - 4, 5, 3);
          this.biomeFxGfx.fillEllipse(cx + 3.5, cy - 4, 5, 3);
        } else {
          // 幼苗: taller leafy green shoot
          this.biomeFxGfx.lineStyle(2.4, 0x3f6e2d, 1);
          this.biomeFxGfx.lineBetween(cx, cy + 5, cx, cy - 8);
          this.biomeFxGfx.fillStyle(0x7fd665, 1);
          this.biomeFxGfx.fillEllipse(cx - 6, cy - 5, 8.5, 4.5);
          this.biomeFxGfx.fillEllipse(cx + 6, cy - 6, 8.5, 4.5);
          this.biomeFxGfx.fillStyle(0xa8f089, 1);
          this.biomeFxGfx.fillEllipse(cx, cy - 10, 6.5, 5);
        }
      }
      return;
    }

    // Stages 3..5: render full hand-drawn raster crop sprite!
    activeCropKeys.add(key);
    const def = CROP_CONFIG[crop.cropType];
    const isSunflower = crop.cropType === 'sunflower';
    const texKey = def.spriteSheet;
    const frameIdx =
      isSunflower && crop.variety
        ? SUNFLOWER_VARIETIES[crop.variety].frameIndex
        : def.frameIndex;

    let sp = this.cropSprites.get(key);
    if (!sp) {
      sp = this.add
        .image(cx, cy, texKey, frameIdx)
        .setDepth(16.2);
      this.cropSprites.set(key, sp);
    } else if (sp.texture.key !== texKey || Number(sp.frame.name) !== frameIdx) {
      sp.setTexture(texKey, frameIdx);
    }

    // Stage scale progression: stage 3 (成长 0.72x) -> stage 4 (成熟 0.94x) -> stage 5 (收获 1.04x + gentle sparkle)
    const stageMult = stage === 3 ? 0.72 : stage === 4 ? 0.94 : 1.04;
    if (isSunflower) {
      // Draw lush green stem & leaves beneath the sunflower head!
      if (inView) {
        const stemH = stage === 3 ? 11 : 16;
        const swayX = Math.sin(tSec * 2.2 + cell.gx * 1.3 + cell.gy) * (stage >= 4 ? 2.4 : 1.0);
        this.biomeFxGfx.lineStyle(3.2, 0x3b6929, 1);
        this.biomeFxGfx.lineBetween(cx, cy + 6, cx + swayX, cy + 6 - stemH);
        this.biomeFxGfx.fillStyle(0x6cc454, 1);
        this.biomeFxGfx.fillEllipse(cx - 7, cy + 1, 10, 5.2);
        this.biomeFxGfx.fillEllipse(cx + 7, cy - 1, 10, 5.2);

        // Subtle warm glow on Rare Sunrise Sunflower!
        if (crop.variety === 'sunrise' && stage >= 4) {
          this.sunbeamGfx.fillStyle(0xffb84d, 0.22 + 0.08 * Math.sin(tSec * 3.0));
          this.sunbeamGfx.fillCircle(cx + swayX, cy - 12, 20);
        }

        // Face toward nearby light source (sunlight fissure or grow lamp)
        let lightTilt = 0;
        const lightDir = this.findNearestLightDirX(cell.gx, cell.gy);
        lightTilt = lightDir * 0.14;
        sp.setOrigin(0.5, 0.55)
          .setPosition(cx + swayX, cy - (stage === 3 ? 7 : 12))
          .setDisplaySize(TILE_SIZE * 0.76 * stageMult, TILE_SIZE * 0.76 * stageMult)
          .setRotation(lightTilt + Math.sin(tSec * 2.2 + cell.gx) * 0.06);
      }
    } else {
      const baseDisp = def.isLargeSheet ? TILE_SIZE * 1.42 : TILE_SIZE * 0.74;
      sp.setOrigin(0.5, def.isLargeSheet ? 0.84 : 0.65)
        .setPosition(cx, def.isLargeSheet ? cy + 8 : cy - 2)
        .setDisplaySize(baseDisp * stageMult, baseDisp * stageMult);
      if (inView) {
        sp.setRotation(stage >= 4 ? Math.sin(tSec * 2.0 + cell.gx + cell.gy) * 0.04 : 0);
      }
    }

    // Golden harvest-ready sparkle indicator at Stage 5
    if (inView && stage >= 5) {
      const spAlpha = 0.55 + 0.4 * Math.sin(tSec * 5.0 + cell.gx);
      this.overlayGfx.fillStyle(0xfff08a, spAlpha);
      this.overlayGfx.fillCircle(cx + 12, cy - 18, 3.2);
      this.overlayGfx.fillCircle(cx - 10, cy - 14, 2.2);
    }
  }

  private findNearestLightDirX(gx: number, gy: number): number {
    let bestDx = 0;
    let bestDist = 99;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const c = this.world.getCell(gx + dx, gy + dy);
        if (!c) continue;
        if ((c.biome === 'sunlight_fissure' && c.revealed) || c.room === 'grow_lamp' || c.room === 'lantern') {
          const d = Math.hypot(dx, dy);
          if (d < bestDist && d > 0.1) {
            bestDist = d;
            bestDx = dx / d;
          }
        }
      }
    }
    return bestDx;
  }

  private renderCritters(tSec: number, view: Phaser.Geom.Rectangle): void {
    const pad = TILE_SIZE * 1.5;
    for (const cr of this.world.critters) {
      // Viewport culling: skip offscreen critter rendering!
      if (
        cr.x < view.left - pad ||
        cr.x > view.right + pad ||
        cr.y < view.top - pad ||
        cr.y > view.bottom + pad
      ) {
        continue;
      }
      const cfg = CRITTER_CONFIG[cr.type];
      if (cr.type === 'firefly') {
        const bob = Math.sin(cr.phase) * 5;
        const glowA = 0.35 + 0.35 * Math.sin(tSec * 4.2 + cr.id);
        this.critterGfx.fillStyle(cfg.color, glowA);
        this.critterGfx.fillCircle(cr.x, cr.y - 8 + bob, 8);
        this.critterGfx.fillStyle(0xffffe0, 0.95);
        this.critterGfx.fillCircle(cr.x, cr.y - 8 + bob, 2.4);
      } else if (cr.type === 'butterfly') {
        const bob = Math.sin(cr.phase * 1.4) * 6;
        const wing = 2.5 + Math.abs(Math.sin(tSec * 12 + cr.id)) * 4.5;
        this.critterGfx.fillStyle(cfg.color, 0.92);
        this.critterGfx.fillEllipse(cr.x - wing * 0.65, cr.y - 10 + bob, wing, 5);
        this.critterGfx.fillEllipse(cr.x + wing * 0.65, cr.y - 10 + bob, wing, 5);
        this.critterGfx.fillStyle(0x442412, 0.9);
        this.critterGfx.fillRect(cr.x - 0.8, cr.y - 13 + bob, 1.6, 6);
      } else if (cr.type === 'earthworm') {
        const wig = Math.sin(cr.phase) * 2.5;
        this.critterGfx.lineStyle(3.2, cfg.color, 0.92);
        this.critterGfx.lineBetween(cr.x - 5, cr.y + 4, cr.x, cr.y + 4 + wig);
        this.critterGfx.lineBetween(cr.x, cr.y + 4 + wig, cr.x + 5, cr.y + 4);
      } else if (cr.type === 'snail') {
        this.critterGfx.fillStyle(0xf2d6a7, 0.95);
        this.critterGfx.fillEllipse(cr.x, cr.y + 5, 10, 4);
        this.critterGfx.fillStyle(cfg.color, 0.98);
        this.critterGfx.fillCircle(cr.x - 1, cr.y + 1, 4.2);
      } else if (cr.type === 'beetle') {
        this.critterGfx.fillStyle(cfg.color, 0.96);
        this.critterGfx.fillEllipse(cr.x, cr.y + 3, 7, 5.5);
        this.critterGfx.fillStyle(0x3a2010, 0.9);
        this.critterGfx.fillCircle(cr.x + 3, cr.y + 3, 1.8);
      } else if (cr.type === 'ladybug') {
        this.critterGfx.fillStyle(cfg.color, 0.98);
        this.critterGfx.fillCircle(cr.x, cr.y + 2, 4);
        this.critterGfx.fillStyle(0x2b160a, 0.95);
        this.critterGfx.fillCircle(cr.x - 1.4, cr.y + 1.2, 1);
        this.critterGfx.fillCircle(cr.x + 1.4, cr.y + 2.6, 1);
      }
    }
  }

  private drawSmartTileHint(cx: number, cy: number, label: string, ok: boolean): void {
    const cam = this.cameras.main;
    const view = cam.worldView;

    this.buildHintText
      .setText(label)
      .setColor(ok ? '#e3ffd9' : '#ffd1c9')
      .setVisible(true);

    const padX = 8;
    const padY = 4;
    const bw = this.buildHintText.width + padX * 2;
    const bh = this.buildHintText.height + padY * 2;

    const logicalZoom = Math.max(0.4, this.getLogicalZoom());

    const topSafeWorld = view.top + 88 / logicalZoom;
    const aboveY = cy - TILE_SIZE * 0.76;
    const belowY = cy + TILE_SIZE * 0.76;
    const tipY = aboveY - bh * 0.5 < topSafeWorld ? belowY : aboveY;

    const marginWorld = 10 / logicalZoom;
    const minX = view.left + bw * 0.5 + marginWorld;
    const maxX = view.right - bw * 0.5 - marginWorld;
    const tipX = minX <= maxX ? Phaser.Math.Clamp(cx, minX, maxX) : cx;

    this.buildHintText.setPosition(tipX, tipY);
    this.buildHintBg
      .setVisible(true)
      .fillStyle(ok ? 0x243b1e : 0x4a1d17, 0.92)
      .lineStyle(1.5, ok ? 0x8be07b : 0xe86a58, 0.95)
      .fillRoundedRect(tipX - bw * 0.5, tipY - bh * 0.5, bw, bh, 8)
      .strokeRoundedRect(tipX - bw * 0.5, tipY - bh * 0.5, bw, bh, 8);
  }

  private drawProgressBar(cx: number, cy: number, ratio: number, color: number): void {
    const w = TILE_SIZE * 0.72;
    const h = 7;
    const clamped = Phaser.Math.Clamp(ratio, 0, 1);
    this.overlayGfx.fillStyle(0x241208, 0.88);
    this.overlayGfx.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 3.5);
    this.overlayGfx.fillStyle(color, 1);
    this.overlayGfx.fillRoundedRect(cx - w / 2 + 1, cy - h / 2 + 1, (w - 2) * clamped, h - 2, 2.5);
  }
}
