import Phaser from 'phaser';
import { RELICS } from './config';
import { hydrateStaticIcons } from './icons';
import { BurrowScene } from './scenes/BurrowScene';
import type { CropType, GameHandle, HamsterRole, RoomType, ToolType } from './types';
import { GameUI } from './ui';

// Suppress browser double-click defaults without swallowing repeated game taps.
document.addEventListener('dblclick', event => event.preventDefault(), {capture: true});
hydrateStaticIcons(document);

const burrowScene = new BurrowScene();
let ui: GameUI | null = null;

function getRenderDpr(): number {
  return Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
}

function getViewportCssSize(): { width: number; height: number } {
  const container = document.getElementById('game-container');
  const width = Math.max(1, Math.round(container?.clientWidth || window.innerWidth));
  const height = Math.max(1, Math.round(container?.clientHeight || window.innerHeight));
  return { width, height };
}

const initialDpr = getRenderDpr();
const initialCss = getViewportCssSize();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: Math.max(1, Math.round(initialCss.width * initialDpr)),
  height: Math.max(1, Math.round(initialCss.height * initialDpr)),
  backgroundColor: '#1d120b',
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.NO_CENTER,
    zoom: 1 / initialDpr,
  },
  render: {
    antialias: true,
    antialiasGL: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    roundPixels: false,
  },
  audio: {
    noAudio: true,
  },
  scene: [burrowScene],
});

let resizeRaf = 0;
const syncCanvasResolution = (): void => {
  if (!game.isBooted || !game.scale?.canvas) return;
  const { width: cssW, height: cssH } = getViewportCssSize();
  const dpr = getRenderDpr();
  const physW = Math.max(1, Math.round(cssW * dpr));
  const physH = Math.max(1, Math.round(cssH * dpr));
  const targetZoom = 1 / dpr;

  if (Math.abs(game.scale.zoom - targetZoom) > 0.0001) {
    game.scale.setZoom(targetZoom);
  }
  if (game.scale.width !== physW || game.scale.height !== physH) {
    game.scale.resize(physW, physH);
  }
  const canvas = game.scale.canvas;
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  game.scale.updateBounds();
};

const scheduleCanvasSync = (): void => {
  if (resizeRaf) cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    syncCanvasResolution();
  });
};

window.addEventListener('resize', scheduleCanvasSync);
window.addEventListener('orientationchange', scheduleCanvasSync);
window.visualViewport?.addEventListener('resize', scheduleCanvasSync);
game.events.once(Phaser.Core.Events.READY, syncCanvasResolution);

// Background tab safety: prevent runaway growth/consumption and pause audio/title FX while hidden
let autoPausedByVisibility = false;
document.addEventListener('visibilitychange', () => {
  ui?.setDocumentHidden(document.hidden);
  if (document.hidden) {
    if (burrowScene.screen === 'playing' && !burrowScene.paused) {
      burrowScene.paused = true;
      autoPausedByVisibility = true;
    }
  } else if (autoPausedByVisibility) {
    burrowScene.paused = false;
    autoPausedByVisibility = false;
  }
});

burrowScene.bindHooks({
  onHudSync: (world, tool, screen) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.sync(world, tool, screen);
  },
  onToast: (text, isRuin, icon) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.showToast(text, isRuin, icon);
  },
  onInspect: (title, body, icon) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.showInspector(title, body, icon);
  },
  onInspectPlot: (cell) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.showPlotInspector(cell);
  },
  onEcoEvent: (ev) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.showEcoEvent(ev);
  },
  onClearInspect: () => {
    ui?.clearInspector();
  },
  onSelectHamster: (hamster) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.syncHamsterCard(hamster);
  },
  onZoomChange: (zoomPercent) => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.syncZoom(zoomPercent);
  },
  onOpenDecorDrawer: () => {
    if (!ui) ui = new GameUI(burrowScene);
    ui.openDecorDrawer();
  },
  onCancelRequested: () => {
    return ui ? ui.closeOpenPanels() : false;
  },
});

const handle: GameHandle = {
  get state() {
    const w = burrowScene.world;
    const lead = w?.hamsters[0];
    const compUnlocked = w
      ? Object.values(w.compendium).filter((r) => r?.unlocked).length
      : 0;
    return {
      screen: burrowScene.screen,
      score: w ? w.score : 0,
      lives: w ? w.hamsters.length : 0,
      food: w ? Math.floor(w.food) : 0,
      seeds: w ? Math.floor(w.seeds) : 0,
      berries: w ? Math.floor(w.berries) : 0,
      maxFood: w ? w.maxFood : 45,
      water: w ? Math.floor(w.water) : 0,
      maxWater: w ? w.maxWater : 30,
      compost: w ? Math.floor(w.compost) : 0,
      hamsters: w ? w.hamsters.length : 0,
      maxHamsters: w ? w.maxHamsters : 6,
      season: w ? w.season : 'spring',
      day: w ? w.day : 1,
      relicsFound: w ? w.discoveredRelics.length : 0,
      totalRelics: RELICS.length,
      activeTool: burrowScene.activeTool,
      selectedDecor: burrowScene.selectedDecor,
      dugTiles: w ? w.dugTiles : 0,
      roomsBuilt: w ? w.roomsBuilt : 0,
      craftshops: w ? w.craftshopCount : 0,
      gardens: w ? w.gardenCount : 0,
      agriPlots: w ? w.agriPlotCount : 0,
      cropsHarvested: w ? w.cropsHarvested : 0,
      discoveredBiomes: w ? [...w.discoveredBiomes] : [],
      compendiumUnlocked: compUnlocked,
      achievementsUnlocked: w ? w.achievements.length : 0,
      progressionStage: w ? w.unlockedStage : 1,
      speedMultiplier: w ? w.speedMultiplier : 1,
      paused: burrowScene.paused,
      decorCrafted: w ? w.decorCraftedCount : 0,
      decorsPlaced: w ? w.decorsPlaced : 0,
      decorInventory: w
        ? { ...w.decorInventory }
        : {
            mushroom_lamp: 0,
            woven_rug: 0,
            acorn_table: 0,
            berry_plant: 0,
            hamster_wheel: 0,
          },
      zoom: burrowScene.getZoomPercent(),
      selectedHamsterId: burrowScene.selectedHamsterId,
      player: lead ? { x: Math.round(lead.x), y: Math.round(lead.y) } : { x: 0, y: 0 },
    };
  },
  sim(seconds: number) {
    if (burrowScene.world) {
      burrowScene.stepSimulation(seconds);
    }
  },
  pause() {
    burrowScene.paused = true;
  },
  resume() {
    burrowScene.paused = false;
  },
  startGame() {
    burrowScene.startGame(false);
  },
  selectTool(tool: ToolType) {
    burrowScene.selectTool(tool);
  },
  triggerBreed() {
    return burrowScene.triggerBreed();
  },
  markDig(gx: number, gy: number) {
    return burrowScene.world ? burrowScene.world.markDig(gx, gy) : false;
  },
  buildRoom(gx: number, gy: number, room: RoomType) {
    return burrowScene.world ? burrowScene.world.buildRoom(gx, gy, room) : false;
  },
  upgradeRoom(gx: number, gy: number) {
    return burrowScene.upgradeRoom(gx, gy);
  },
  setPlotCrop(gx: number, gy: number, crop: CropType) {
    return burrowScene.setPlotCrop(gx, gy, crop);
  },
  setHamsterRole(id: number, role: HamsterRole) {
    return burrowScene.setHamsterRole(id, role);
  },
  setSpeed(mult: 1 | 2 | 4) {
    burrowScene.setSpeed(mult);
  },
  queueCraft(decor) {
    return burrowScene.queueCraft(decor);
  },
  placeDecor(gx, gy, decor) {
    return burrowScene.world ? burrowScene.world.placeDecor(gx, gy, decor) : false;
  },
  setZoom(zoom: number) {
    burrowScene.setZoom(zoom);
  },
  petHamster(id: number) {
    burrowScene.selectHamster(id);
    return burrowScene.petSelectedHamster();
  },
  feedHamster(id: number) {
    burrowScene.selectHamster(id);
    return burrowScene.feedSelectedHamster();
  },
};

// 开发调试接口不暴露在部署页面。
if (import.meta.env?.DEV) window.game = handle;

window.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
});

void game;
