import {
  DAY_DURATION_SEC,
  DECOR_CONFIG,
  DECOR_ORDER,
  RELICS,
  ROOM_CONFIG,
  SEASON_CONFIG,
  SEASON_ORDER,
  SNACK_FOOD_COST,
  TOOL_HINTS,
} from './config';
import {
  AGRI_ROOM_CONFIG,
  AGRI_ROOM_ORDER,
  HAMSTER_ROLE_ORDER,
  HAMSTER_ROLES,
  isAgriRoom,
} from './ecologyConfig';
import { EcoPanelsController } from './ecoPanels';
import { GAME_INFO } from './gameInfo';
import {
  getHamsterPortraitDataUrl,
  HAMSTER_ACCESSORIES,
  HAMSTER_COATS,
} from './hamsterAppearance';
import { hydrateStaticIcons, svgIcon, type IconName } from './icons';
import {
  deleteKingdomSave,
  loadAudioSettings,
  loadKingdomSave,
  saveAudioSettings,
  sound,
} from './platform';
import type { BurrowScene } from './scenes/BurrowScene';
import { TitleSceneController } from './titleScene';
import type {
  ActiveEcoEvent,
  DecorType,
  HamsterEntity,
  HamsterRole,
  KingdomSaveData,
  RoomType,
  TileCell,
  ToolType,
} from './types';
import type { ColonyWorld } from './world';

const BUILD_TOOLS: ReadonlyArray<Exclude<RoomType, 'none' | 'hall'>> = [
  'granary',
  'nest',
  'workshop',
  'lantern',
  'craftshop',
  'garden',
  ...AGRI_ROOM_ORDER,
];

function isBuildTool(tool: ToolType): tool is Exclude<RoomType, 'none' | 'hall'> {
  return (BUILD_TOOLS as ReadonlyArray<string>).includes(tool);
}

interface DecorCardEls {
  card: HTMLDivElement;
  stockBadge: HTMLSpanElement;
  craftBtn: HTMLButtonElement;
  placeBtn: HTMLButtonElement;
}

export class GameUI {
  private topBar = document.getElementById('top-bar')!;
  private bottomWrap = document.getElementById('bottom-bar-wrap')!;
  private zoomControls = document.getElementById('zoom-controls')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleStage = document.getElementById('title-stage')!;
  private titleFxCanvas = document.getElementById('title-fx-canvas') as HTMLCanvasElement;
  private btnLogoHamster = document.getElementById('btn-logo-hamster');
  private btnStart = document.getElementById('btn-start')!;
  private btnContinue = document.getElementById('btn-continue')!;
  private continueMeta = document.getElementById('continue-meta')!;
  private btnSettings = document.getElementById('btn-settings')!;
  private btnAbout = document.getElementById('btn-about')!;

  private confirmNewModal = document.getElementById('confirm-new-modal')!;
  private confirmNewDesc = document.getElementById('confirm-new-desc')!;
  private btnConfirmCancel = document.getElementById('btn-confirm-cancel')!;
  private btnConfirmOk = document.getElementById('btn-confirm-ok')!;

  private settingsModal = document.getElementById('settings-modal')!;
  private btnCloseSettings = document.getElementById('btn-close-settings')!;
  private btnSettingsBack = document.getElementById('btn-settings-back')!;
  private setBgmVol = document.getElementById('set-bgm-vol') as HTMLInputElement;
  private setBgmToggle = document.getElementById('set-bgm-toggle')!;
  private setAmbVol = document.getElementById('set-amb-vol') as HTMLInputElement;
  private setAmbToggle = document.getElementById('set-amb-toggle')!;
  private setSfxVol = document.getElementById('set-sfx-vol') as HTMLInputElement;
  private setSfxToggle = document.getElementById('set-sfx-toggle')!;
  private setUiVol = document.getElementById('set-ui-vol') as HTMLInputElement;
  private setUiToggle = document.getElementById('set-ui-toggle')!;
  private setDynBgToggle = document.getElementById('set-dynbg-toggle')!;
  private setAnimToggle = document.getElementById('set-anim-toggle')!;

  private aboutModal = document.getElementById('about-modal')!;
  private btnCloseAbout = document.getElementById('btn-close-about')!;
  private btnAboutBack = document.getElementById('btn-about-back')!;
  private aboutGameName = document.getElementById('about-game-name')!;
  private aboutGameDesc = document.getElementById('about-game-desc')!;
  private aboutGameDev = document.getElementById('about-game-dev')!;
  private aboutGameGit = document.getElementById('about-game-git')!;

  private valSeeds = document.getElementById('val-seeds')!;
  private valBerries = document.getElementById('val-berries')!;
  private statFood = document.getElementById('stat-food')!;
  private valFood = document.getElementById('val-food')!;
  private valPop = document.getElementById('val-pop')!;
  private btnBreed = document.getElementById('btn-breed')!;
  private iconSeason = document.getElementById('icon-season')!;
  private valSeason = document.getElementById('val-season')!;
  private barSeason = document.getElementById('bar-season')!;
  private statRelics = document.getElementById('stat-relics')!;
  private valRelics = document.getElementById('val-relics')!;

  private btnPause = document.getElementById('btn-pause')!;
  private iconPause = document.getElementById('icon-pause')!;
  private btnSpeed = document.getElementById('btn-speed')!;
  private valSpeed = document.getElementById('val-speed')!;
  private btnMute = document.getElementById('btn-mute')!;
  private iconMute = document.getElementById('icon-mute')!;
  private btnMenu = document.getElementById('btn-menu')!;
  private audioPopover = document.getElementById('audio-popover')!;

  private hudVolSlider = document.getElementById('hud-vol-slider') as HTMLInputElement;
  private hudAmbToggle = document.getElementById('hud-amb-toggle')!;
  private hudSfxToggle = document.getElementById('hud-sfx-toggle')!;
  private hudMuteToggle = document.getElementById('hud-mute-toggle')!;

  private titleScene: TitleSceneController;

  private btnZoomIn = document.getElementById('btn-zoom-in')!;
  private btnZoomOut = document.getElementById('btn-zoom-out')!;
  private btnZoomReset = document.getElementById('btn-zoom-reset')!;
  private valZoom = document.getElementById('val-zoom')!;

  private toastStack = document.getElementById('toast-stack')!;
  private relicPanel = document.getElementById('relic-panel')!;
  private relicList = document.getElementById('relic-list')!;
  private btnCloseRelics = document.getElementById('btn-close-relics')!;

  private hamsterCard = document.getElementById('hamster-card')!;
  private hcAvatar = document.getElementById('hc-avatar')!;
  private hcAvatarImg = document.getElementById('hc-avatar-img') as HTMLImageElement;
  private hcName = document.getElementById('hc-name')!;
  private hcTrait = document.getElementById('hc-trait')!;
  private hcCoatDot = document.getElementById('hc-coat-dot')!;
  private hcCoatName = document.getElementById('hc-coat-name')!;
  private hcAccTag = document.getElementById('hc-acc-tag')!;
  private hcStatus = document.getElementById('hc-status')!;
  private lastAvatarKey = '';
  private hcBarSatiety = document.getElementById('hc-bar-satiety')!;
  private hcValSatiety = document.getElementById('hc-val-satiety')!;
  private hcBarMood = document.getElementById('hc-bar-mood')!;
  private hcValMood = document.getElementById('hc-val-mood')!;
  private btnPet = document.getElementById('btn-pet')!;
  private btnFeed = document.getElementById('btn-feed')!;
  private btnFeedText = document.getElementById('btn-feed-text')!;
  private btnCloseHamster = document.getElementById('btn-close-hamster')!;

  private inspectorCard = document.getElementById('inspector-card')!;
  private inspectorIcon = document.getElementById('inspector-icon')!;
  private inspectorTitle = document.getElementById('inspector-title')!;
  private inspectorBody = document.getElementById('inspector-body')!;
  private btnCloseInspector = document.getElementById('btn-close-inspector')!;
  private hintStrip = document.getElementById('hint-strip')!;

  private placementBar = document.getElementById('placement-bar')!;
  private placementIcon = document.getElementById('placement-icon')!;
  private placementName = document.getElementById('placement-name')!;
  private placementMeta = document.getElementById('placement-meta')!;
  private btnPlacementSwitch = document.getElementById('btn-placement-switch')!;
  private btnPlacementExit = document.getElementById('btn-placement-exit')!;

  private buildDrawer = document.getElementById('build-drawer')!;
  private btnBuildToggle = document.getElementById('btn-build-toggle')!;
  private iconBuildToggle = document.getElementById('icon-build-toggle')!;
  private labelBuildToggle = document.getElementById('label-build-toggle')!;
  private subBuildToggle = document.getElementById('sub-build-toggle')!;
  private btnCloseBuild = document.getElementById('btn-close-build')!;
  private buildTabBase = document.getElementById('build-tab-base')!;
  private buildTabAgri = document.getElementById('build-tab-agri')!;
  private baseBuildGrid = document.getElementById('base-build-grid')!;
  private agriBuildGrid = document.getElementById('agri-build-grid')!;

  private btnKingdomToggle = document.getElementById('btn-kingdom-toggle')!;
  private hcRoleRow = document.getElementById('hc-role-row')!;

  private decorDrawer = document.getElementById('decor-drawer')!;
  private decorGrid = document.getElementById('decor-grid')!;
  private decorWorkshopStatus = document.getElementById('decor-workshop-status')!;
  private btnDecorToggle = document.getElementById('btn-decor-toggle')!;
  private iconDecorToggle = document.getElementById('icon-decor-toggle')!;
  private labelDecorToggle = document.getElementById('label-decor-toggle')!;
  private subDecorToggle = document.getElementById('sub-decor-toggle')!;
  private btnCloseDecor = document.getElementById('btn-close-decor')!;

  private decorCardEls = new Map<DecorType, DecorCardEls>();
  private ecoPanels: EcoPanelsController;

  private toolButtons: HTMLButtonElement[] = [];
  private buildCards: HTMLButtonElement[] = [];

  private scene: BurrowScene;
  private savedKingdom: KingdomSaveData | null = null;
  private isCoarse = false;
  private lastScreen: 'title' | 'playing' = 'title';
  private lastSeasonIcon: IconName | null = null;
  private lastBuildIconKey = '';
  private lastDecorIconKey = '';
  private lastPlacementIconKey = '';
  private lastHcStatusKey = '';
  private lastHcRoleKey = '';
  private lastPaused: boolean | null = null;
  private lastActiveTool: ToolType = 'dig';
  private buildDrawerOpen = false;
  private decorDrawerOpen = false;
  private buildTab: 'base' | 'agri' = 'base';
  private transitioningToPlay = false;

  constructor(scene: BurrowScene) {
    this.scene = scene;
    this.isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    this.titleScene = new TitleSceneController(this.titleFxCanvas, this.btnLogoHamster);
    this.ecoPanels = new EcoPanelsController(scene, (open) => {
      this.btnKingdomToggle.classList.toggle('drawer-open', open);
      this.btnKingdomToggle.classList.toggle('active', open);
      this.syncPlacementBarVisibility();
    });
    hydrateStaticIcons(document);
    this.renderAboutGameInfo();
    this.buildAgriCards();
    this.toolButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>('.tool-btn-selectable')
    );
    this.buildCards = Array.from(document.querySelectorAll<HTMLButtonElement>('.build-card'));
    this.buildDecorCards();
    this.bindEvents();
    this.updateHintForTool('dig');
    this.updateTitlePrimaryButtons();
    if (this.scene.screen === 'title') {
      sound.setMode('title');
      this.titleScene.start();
    }
    void this.hydratePersistentState();
  }

  private buildAgriCards(): void {
    this.agriBuildGrid.innerHTML = '';
    for (const id of AGRI_ROOM_ORDER) {
      const cfg = AGRI_ROOM_CONFIG[id];
      const btn = document.createElement('button');
      btn.className = 'build-card tool-btn-selectable agri-build-card';
      btn.dataset.tool = id;
      btn.dataset.unlockStage = String(cfg.unlockStage);
      btn.title = `${cfg.name} (${cfg.cost}食) · ${cfg.desc}`;
      btn.innerHTML = `
        <span class="lock-stage-badge hud-hidden">第${cfg.unlockStage}阶段</span>
        <span class="ico">${svgIcon(cfg.icon, 'ui-svg lg')}</span>
        <span class="build-card-name">${cfg.shortName}</span>
        <span class="build-card-meta"><span class="cost-tag">${cfg.cost}食</span><span>${cfg.shortEffect}</span></span>
      `;
      this.agriBuildGrid.appendChild(btn);
    }
  }

  private buildDecorCards(): void {
    this.decorGrid.innerHTML = '';
    this.decorCardEls.clear();
    for (const id of DECOR_ORDER) {
      const cfg = DECOR_CONFIG[id];
      const card = document.createElement('div');
      card.className = 'decor-card';
      card.title = cfg.desc;

      const stockBadge = document.createElement('span');
      stockBadge.className = 'decor-stock-badge';
      stockBadge.textContent = '×0';

      const iconWrap = document.createElement('span');
      iconWrap.className = 'ico';
      iconWrap.innerHTML = svgIcon(cfg.icon, 'ui-svg lg');

      const nameEl = document.createElement('span');
      nameEl.className = 'decor-card-name';
      nameEl.textContent = cfg.shortName;

      const effectEl = document.createElement('span');
      effectEl.className = 'decor-card-effect';
      effectEl.textContent = cfg.shortEffect;

      const actions = document.createElement('div');
      actions.className = 'decor-card-actions';

      const craftBtn = document.createElement('button');
      craftBtn.className = 'decor-act-btn craft';
      craftBtn.textContent = `制作 ${cfg.craftCost}食`;
      craftBtn.title = `消耗 ${cfg.craftCost} 食物制作「${cfg.name}」`;
      craftBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.scene.suppressCanvasInput(220);
        this.scene.queueCraft(id);
      });

      const handlePickDecor = (e: Event) => {
        e.stopPropagation();
        const isAlreadyPlacing =
          this.scene.activeTool === 'decor' && this.scene.selectedDecor === id;
        if (isAlreadyPlacing) {
          this.setDecorDrawerOpen(false);
          this.scene.selectTool('select');
          return;
        }
        if (this.scene.selectDecorForPlacement(id)) {
          this.setDecorDrawerOpen(false);
        }
      };

      const placeBtn = document.createElement('button');
      placeBtn.className = 'decor-act-btn place';
      placeBtn.textContent = '摆放';
      placeBtn.title = `摆放「${cfg.name}」`;
      placeBtn.disabled = true;
      placeBtn.addEventListener('click', handlePickDecor);

      card.addEventListener('click', (e) => {
        if ((this.scene.world.decorInventory[id] ?? 0) > 0) {
          handlePickDecor(e);
        }
      });

      actions.appendChild(craftBtn);
      actions.appendChild(placeBtn);

      card.appendChild(stockBadge);
      card.appendChild(iconWrap);
      card.appendChild(nameEl);
      card.appendChild(effectEl);
      card.appendChild(actions);

      this.decorGrid.appendChild(card);
      this.decorCardEls.set(id, { card, stockBadge, craftBtn, placeBtn });
    }
  }

  private formatSaveSummary(save: KingdomSaveData): string {
    const seasonKey = SEASON_ORDER[save.seasonIndex % SEASON_ORDER.length] ?? 'spring';
    const seasonName = SEASON_CONFIG[seasonKey]?.name ?? '春季';
    return `${seasonName} · 第${save.day}天 · ${save.hamsters.length}只仓鼠`;
  }

  private updateTitlePrimaryButtons(): void {
    const hasSave = this.savedKingdom !== null;
    this.btnContinue.classList.toggle('hud-hidden', !hasSave);
    this.btnContinue.classList.toggle('is-primary', hasSave);
    this.btnStart.classList.toggle('is-primary', !hasSave);
    if (hasSave && this.savedKingdom) {
      this.continueMeta.textContent = this.formatSaveSummary(this.savedKingdom);
    } else {
      this.continueMeta.textContent = '';
    }
  }

  private renderAboutGameInfo(): void {
    this.aboutGameName.textContent = GAME_INFO.name;
    this.aboutGameDesc.textContent = GAME_INFO.description;
    this.aboutGameDev.textContent = GAME_INFO.developer;

    this.aboutGameGit.innerHTML = '';
    const rawUrl = GAME_INFO.gitUrl.trim();
    if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
      const link = document.createElement('a');
      link.className = 'about-git-link';
      link.href = rawUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = rawUrl;
      this.aboutGameGit.appendChild(link);
    }
  }

  private setTitleSubModal(which: 'none' | 'settings' | 'about' | 'confirm'): void {
    this.settingsModal.classList.toggle('hud-hidden', which !== 'settings');
    this.aboutModal.classList.toggle('hud-hidden', which !== 'about');
    this.confirmNewModal.classList.toggle('hud-hidden', which !== 'confirm');
    this.titleStage.classList.toggle('stage-dimmed', which !== 'none');
  }

  public setDocumentHidden(hidden: boolean): void {
    sound.setDocumentHidden(hidden);
    this.titleScene.setDocumentHidden(hidden);
  }

  private async hydratePersistentState(): Promise<void> {
    const [audioCfg, save] = await Promise.all([loadAudioSettings(), loadKingdomSave()]);
    if (audioCfg) {
      sound.applySettings(audioCfg);
    }
    this.syncAudioControls();

    this.savedKingdom = save;
    this.updateTitlePrimaryButtons();
  }

  private refreshSaveBadge(): void {
    void loadKingdomSave().then((save) => {
      this.savedKingdom = save;
      this.updateTitlePrimaryButtons();
    });
  }

  private setBuildDrawerOpen(open: boolean): void {
    if (this.buildDrawerOpen !== open) {
      this.scene.suppressCanvasInput(240);
    }
    this.buildDrawerOpen = open;
    if (open) {
      this.decorDrawerOpen = false;
      this.decorDrawer.classList.add('hud-hidden');
      this.btnDecorToggle.classList.remove('drawer-open');
      this.ecoPanels.setOpen(false);
      this.ecoPanels.closePlotInspector();
      this.inspectorCard.classList.add('hud-hidden');
      this.relicPanel.classList.add('hud-hidden');
      this.audioPopover.classList.add('hud-hidden');
      if (this.scene.selectedHamsterId !== null) {
        this.scene.selectHamster(null);
      } else {
        this.hamsterCard.classList.add('hud-hidden');
      }
    }
    this.buildDrawer.classList.toggle('hud-hidden', !open);
    this.btnBuildToggle.classList.toggle('drawer-open', open);
    this.syncPlacementBarVisibility();
  }

  private setDecorDrawerOpen(open: boolean): void {
    if (this.decorDrawerOpen !== open) {
      this.scene.suppressCanvasInput(240);
    }
    this.decorDrawerOpen = open;
    if (open) {
      this.buildDrawerOpen = false;
      this.buildDrawer.classList.add('hud-hidden');
      this.btnBuildToggle.classList.remove('drawer-open');
      this.ecoPanels.setOpen(false);
      this.ecoPanels.closePlotInspector();
      this.inspectorCard.classList.add('hud-hidden');
      this.relicPanel.classList.add('hud-hidden');
      this.audioPopover.classList.add('hud-hidden');
      if (this.scene.selectedHamsterId !== null) {
        this.scene.selectHamster(null);
      } else {
        this.hamsterCard.classList.add('hud-hidden');
      }
    }
    this.decorDrawer.classList.toggle('hud-hidden', !open);
    this.btnDecorToggle.classList.toggle('drawer-open', open);
    this.syncPlacementBarVisibility();
  }

  private setKingdomOpen(open: boolean): void {
    if (open) {
      this.setBuildDrawerOpen(false);
      this.setDecorDrawerOpen(false);
      this.inspectorCard.classList.add('hud-hidden');
      this.relicPanel.classList.add('hud-hidden');
      this.audioPopover.classList.add('hud-hidden');
      if (this.scene.selectedHamsterId !== null) {
        this.scene.selectHamster(null);
      } else {
        this.hamsterCard.classList.add('hud-hidden');
      }
    }
    this.ecoPanels.setOpen(open);
    this.syncPlacementBarVisibility();
  }

  public closeOpenPanels(): boolean {
    let closed = false;
    if (this.buildDrawerOpen) {
      this.setBuildDrawerOpen(false);
      closed = true;
    }
    if (this.decorDrawerOpen) {
      this.setDecorDrawerOpen(false);
      closed = true;
    }
    if (this.ecoPanels.isOpen) {
      this.ecoPanels.setOpen(false);
      closed = true;
    }
    this.ecoPanels.closePlotInspector();
    if (!this.relicPanel.classList.contains('hud-hidden')) {
      this.relicPanel.classList.add('hud-hidden');
      this.scene.suppressCanvasInput(240);
      closed = true;
    }
    if (!this.audioPopover.classList.contains('hud-hidden')) {
      this.audioPopover.classList.add('hud-hidden');
      this.scene.suppressCanvasInput(240);
      closed = true;
    }
    return closed;
  }

  private setBuildTab(tab: 'base' | 'agri'): void {
    this.buildTab = tab;
    this.buildTabBase.classList.toggle('active', tab === 'base');
    this.buildTabAgri.classList.toggle('active', tab === 'agri');
    this.baseBuildGrid.classList.toggle('hud-hidden', tab !== 'base');
    this.agriBuildGrid.classList.toggle('hud-hidden', tab !== 'agri');
  }

  public openDecorDrawer(): void {
    this.setDecorDrawerOpen(true);
    this.syncDecorDrawer(this.scene.world);
  }

  private syncPlacementBarVisibility(): void {
    const tool = this.scene.activeTool;
    const isBuilding = isBuildTool(tool);
    const isDecor = tool === 'decor' && this.scene.selectedDecor !== null;
    const anyDrawerOpen = this.buildDrawerOpen || this.decorDrawerOpen || this.ecoPanels.isOpen;
    const showPlacement = (isBuilding || isDecor) && !anyDrawerOpen;

    this.placementBar.classList.toggle('hud-hidden', !showPlacement);

    // Hide static hint-strip whenever a drawer or placement bar is open, or on narrow screens in select mode
    const isNarrow = window.innerWidth <= 600;
    const hideHint = anyDrawerOpen || showPlacement || (isNarrow && tool === 'select');
    this.hintStrip.classList.toggle('hud-hidden', hideHint);
  }

  private updateHintForTool(tool: ToolType): void {
    if (tool === 'decor' && this.scene.selectedDecor) {
      const dcfg = DECOR_CONFIG[this.scene.selectedDecor];
      this.hintStrip.textContent = this.isCoarse
        ? `摆放「${dcfg.shortName}」· 点空地放置 · 拖动移镜头`
        : `摆放「${dcfg.shortName}」· 点击空地放置 · 拖拽移镜头 · 右键退出`;
      return;
    }
    const entry = TOOL_HINTS[tool] ?? TOOL_HINTS.select;
    this.hintStrip.textContent = this.isCoarse ? entry.touch : entry.desktop;
  }

  private syncAudioControls(): void {
    const cfg = sound.getSettings();
    const volPct = Math.round(cfg.volume * 100);
    this.hudVolSlider.value = String(volPct);

    const isMuted = cfg.muted || volPct === 0;
    this.iconMute.innerHTML = svgIcon(isMuted ? 'sound_off' : 'sound_on');
    this.btnMute.classList.toggle('active-state', isMuted);

    this.hudAmbToggle.textContent = cfg.ambienceEnabled ? '开启' : '关闭';
    this.hudAmbToggle.classList.toggle('off', !cfg.ambienceEnabled);

    this.hudSfxToggle.textContent = cfg.sfxEnabled ? '开启' : '关闭';
    this.hudSfxToggle.classList.toggle('off', !cfg.sfxEnabled);

    this.hudMuteToggle.textContent = cfg.muted ? '已静音' : '未静音';
    this.hudMuteToggle.classList.toggle('off', !cfg.muted);

    // Sync unified Game Settings modal controls
    this.setBgmVol.value = String(Math.round(cfg.bgmVolume * 100));
    this.setBgmVol.disabled = !cfg.bgmEnabled;
    this.setBgmToggle.classList.toggle('off', !cfg.bgmEnabled);
    this.setBgmToggle.setAttribute('aria-pressed', String(cfg.bgmEnabled));

    this.setAmbVol.value = String(Math.round(cfg.ambienceVolume * 100));
    this.setAmbVol.disabled = !cfg.ambienceEnabled;
    this.setAmbToggle.classList.toggle('off', !cfg.ambienceEnabled);
    this.setAmbToggle.setAttribute('aria-pressed', String(cfg.ambienceEnabled));

    this.setSfxVol.value = String(Math.round(cfg.sfxVolume * 100));
    this.setSfxVol.disabled = !cfg.sfxEnabled;
    this.setSfxToggle.classList.toggle('off', !cfg.sfxEnabled);
    this.setSfxToggle.setAttribute('aria-pressed', String(cfg.sfxEnabled));

    this.setUiVol.value = String(Math.round(cfg.uiSfxVolume * 100));
    this.setUiVol.disabled = !cfg.uiSfxEnabled;
    this.setUiToggle.classList.toggle('off', !cfg.uiSfxEnabled);
    this.setUiToggle.setAttribute('aria-pressed', String(cfg.uiSfxEnabled));

    this.setDynBgToggle.classList.toggle('off', !cfg.titleDynamicBg);
    this.setDynBgToggle.setAttribute('aria-pressed', String(cfg.titleDynamicBg));

    this.setAnimToggle.classList.toggle('off', !cfg.animationsEnabled);
    this.setAnimToggle.setAttribute('aria-pressed', String(cfg.animationsEnabled));

    // Apply visual settings immediately
    this.titleScene.setDynamicEnabled(cfg.titleDynamicBg);
    this.titleScene.setAnimationsEnabled(cfg.animationsEnabled);
    document.body.classList.toggle('reduced-motion', !cfg.animationsEnabled);
  }

  private persistAudio(): void {
    this.syncAudioControls();
    void saveAudioSettings(sound.getSettings());
  }

  private smoothDismissMenuAndRun(action: () => void): void {
    if (this.transitioningToPlay) return;
    this.transitioningToPlay = true;
    this.setTitleSubModal('none');
    const fadeMs = sound.getSettings().animationsEnabled ? 320 : 20;
    this.titleOverlay.classList.add('title-fading');
    action();
    window.setTimeout(() => {
      this.titleScene.stop();
      this.titleOverlay.classList.add('hud-hidden');
      this.titleOverlay.classList.remove('title-fading');
      this.transitioningToPlay = false;
    }, fadeMs);
  }

  private startFreshKingdom(): void {
    const w = this.scene.world;
    const shouldReset =
      this.savedKingdom !== null ||
      w.dugTiles > 0 ||
      w.roomsBuilt > 0 ||
      w.day > 1 ||
      w.dayTimer > 0;
    void deleteKingdomSave();
    this.savedKingdom = null;
    this.updateTitlePrimaryButtons();
    this.closeOpenPanels();
    this.smoothDismissMenuAndRun(() => {
      this.scene.startGame(shouldReset);
    });
  }

  private bindEvents(): void {
    // Unlock title BGM & ambience on first user interaction anywhere on the title screen
    const unlockTitleAudio = () => {
      if (this.scene.screen === 'title') {
        sound.setMode('title');
        sound.unlock();
      }
    };
    this.titleOverlay.addEventListener('pointerdown', unlockTitleAudio, { passive: true });

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('click');
      if (this.savedKingdom) {
        const summary = this.formatSaveSummary(this.savedKingdom);
        this.confirmNewDesc.textContent = `检测到已有王国进度（${summary}）。开启新王国将会覆盖当前存档，确定要重新开始吗？`;
        this.setTitleSubModal('confirm');
        return;
      }
      this.startFreshKingdom();
    });

    this.btnConfirmCancel.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('cancel');
      this.setTitleSubModal('none');
    });

    this.btnConfirmOk.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('click');
      this.startFreshKingdom();
    });

    this.btnContinue.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.savedKingdom) return;
      sound.unlock();
      sound.play('click');
      const save = this.savedKingdom;
      this.closeOpenPanels();
      this.smoothDismissMenuAndRun(() => {
        this.scene.continueGame(save);
      });
    });

    this.btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('click');
      this.syncAudioControls();
      this.setTitleSubModal('settings');
    });

    this.btnAbout.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('click');
      this.renderAboutGameInfo();
      this.setTitleSubModal('about');
    });

    const closeSubModal = (e: Event) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('cancel');
      this.setTitleSubModal('none');
    };
    this.btnCloseSettings.addEventListener('click', closeSubModal);
    this.btnSettingsBack.addEventListener('click', closeSubModal);
    this.btnCloseAbout.addEventListener('click', closeSubModal);
    this.btnAboutBack.addEventListener('click', closeSubModal);

    // Click backdrop to close sub-modals cleanly
    for (const backdrop of [this.settingsModal, this.aboutModal, this.confirmNewModal]) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          closeSubModal(e);
        }
      });
    }

    // Unified Game Settings sliders & switches (instant apply + auto-save)
    this.setBgmVol.addEventListener('input', () => {
      sound.unlock();
      sound.setBgmVolume(Number(this.setBgmVol.value) / 100);
      this.persistAudio();
    });
    this.setBgmToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setBgmEnabled(!sound.getSettings().bgmEnabled);
      sound.play('click');
      this.persistAudio();
    });

    this.setAmbVol.addEventListener('input', () => {
      sound.unlock();
      sound.setAmbienceVolume(Number(this.setAmbVol.value) / 100);
      this.persistAudio();
    });
    this.setAmbToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setAmbienceEnabled(!sound.getSettings().ambienceEnabled);
      sound.play('click');
      this.persistAudio();
    });

    this.setSfxVol.addEventListener('input', () => {
      sound.unlock();
      sound.setSfxVolume(Number(this.setSfxVol.value) / 100);
      this.persistAudio();
    });
    this.setSfxToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setSfxEnabled(!sound.getSettings().sfxEnabled);
      sound.play('click');
      this.persistAudio();
    });

    this.setUiVol.addEventListener('input', () => {
      sound.unlock();
      sound.setUiSfxVolume(Number(this.setUiVol.value) / 100);
      this.persistAudio();
    });
    this.setUiToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setUiSfxEnabled(!sound.getSettings().uiSfxEnabled);
      sound.play('click');
      this.persistAudio();
    });

    this.setDynBgToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setTitleDynamicBg(!sound.getSettings().titleDynamicBg);
      sound.play('click');
      this.persistAudio();
    });

    this.setAnimToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setAnimationsEnabled(!sound.getSettings().animationsEnabled);
      sound.play('click');
      this.persistAudio();
    });

    window.addEventListener('keydown', (e) => {
      if (this.scene.screen !== 'title') return;
      if (e.code === 'Escape') {
        const anyOpen =
          !this.settingsModal.classList.contains('hud-hidden') ||
          !this.aboutModal.classList.contains('hud-hidden') ||
          !this.confirmNewModal.classList.contains('hud-hidden');
        if (anyOpen) {
          e.preventDefault();
          sound.play('cancel');
          this.setTitleSubModal('none');
        }
        return;
      }
      const anyModalOpen =
        !this.settingsModal.classList.contains('hud-hidden') ||
        !this.aboutModal.classList.contains('hud-hidden') ||
        !this.confirmNewModal.classList.contains('hud-hidden');
      if (!anyModalOpen && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        sound.unlock();
        if (this.savedKingdom) {
          const save = this.savedKingdom;
          this.smoothDismissMenuAndRun(() => {
            this.scene.continueGame(save);
          });
        } else {
          this.smoothDismissMenuAndRun(() => {
            this.scene.startGame(false);
          });
        }
      }
    });

    this.btnBreed.addEventListener('click', () => {
      this.scene.triggerBreed();
    });

    this.btnPause.addEventListener('click', () => {
      sound.unlock();
      this.scene.togglePause();
    });

    this.btnSpeed.addEventListener('click', () => {
      sound.unlock();
      const spd = this.scene.toggleSpeed();
      this.valSpeed.textContent = `${spd}x`;
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      sound.play('click');
      this.scene.suppressCanvasInput(200);
      this.audioPopover.classList.toggle('hud-hidden');
      this.syncAudioControls();
    });

    this.btnMenu.addEventListener('click', () => {
      this.closeOpenPanels();
      this.scene.returnToMenu();
      this.refreshSaveBadge();
    });

    // Close popovers / centered Kingdom modal when tapping outside on the canvas
    document.addEventListener('pointerdown', (e) => {
      const target = e.target as Node | null;
      if (
        !this.audioPopover.classList.contains('hud-hidden') &&
        target &&
        !this.audioPopover.contains(target) &&
        !this.btnMute.contains(target)
      ) {
        this.audioPopover.classList.add('hud-hidden');
        this.scene.suppressCanvasInput(240);
      }
      if (this.ecoPanels.isOpen && target === this.scene.game.canvas) {
        this.setKingdomOpen(false);
        this.scene.suppressCanvasInput(240);
      }
    });

    this.hudVolSlider.addEventListener('input', () => {
      sound.unlock();
      sound.setVolume(Number(this.hudVolSlider.value) / 100);
      this.persistAudio();
    });

    this.hudAmbToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setAmbienceEnabled(!sound.getSettings().ambienceEnabled);
      sound.play('click');
      this.persistAudio();
    });

    this.hudSfxToggle.addEventListener('click', () => {
      sound.unlock();
      sound.setSfxEnabled(!sound.getSettings().sfxEnabled);
      sound.play('click');
      this.persistAudio();
    });

    this.hudMuteToggle.addEventListener('click', () => {
      sound.unlock();
      sound.toggleMute();
      this.persistAudio();
    });

    // Zoom corner buttons
    this.btnZoomIn.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      this.scene.zoomBy(1.22);
    });
    this.btnZoomOut.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      this.scene.zoomBy(1 / 1.22);
    });
    this.btnZoomReset.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      this.scene.resetCameraView();
    });

    // Relic drawer
    this.statRelics.addEventListener('click', () => {
      sound.play('click');
      this.scene.suppressCanvasInput(220);
      const willOpen = this.relicPanel.classList.contains('hud-hidden');
      this.relicPanel.classList.toggle('hud-hidden', !willOpen);
      if (willOpen) {
        this.setBuildDrawerOpen(false);
        this.setDecorDrawerOpen(false);
        this.setKingdomOpen(false);
        this.ecoPanels.closePlotInspector();
        if (this.scene.selectedHamsterId !== null) {
          this.scene.selectHamster(null);
        } else {
          this.hamsterCard.classList.add('hud-hidden');
        }
        this.renderRelicList(this.scene.world);
      }
    });
    this.btnCloseRelics.addEventListener('click', () => {
      sound.play('click');
      this.relicPanel.classList.add('hud-hidden');
      this.scene.suppressCanvasInput(240);
    });

    // Inspector close
    this.btnCloseInspector.addEventListener('click', () => {
      sound.play('cancel');
      this.clearInspector();
      this.scene.suppressCanvasInput(240);
    });

    // Hamster Profile Card buttons
    this.btnPet.addEventListener('click', () => {
      this.scene.petSelectedHamster();
    });
    this.btnFeed.addEventListener('click', () => {
      this.scene.feedSelectedHamster();
    });
    this.btnCloseHamster.addEventListener('click', () => {
      sound.play('cancel');
      this.scene.selectHamster(null);
      this.scene.suppressCanvasInput(240);
    });
    this.hcAvatar.addEventListener('click', () => {
      if (this.scene.selectedHamsterId !== null) {
        sound.play('click');
        this.scene.focusHamster(this.scene.selectedHamsterId);
      }
    });

    // Compact placement bar buttons (quick switch or exit)
    this.btnPlacementSwitch.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      if (this.scene.activeTool === 'decor') {
        this.setDecorDrawerOpen(true);
        this.syncDecorDrawer(this.scene.world);
      } else {
        this.setBuildDrawerOpen(true);
      }
    });

    this.btnPlacementExit.addEventListener('click', () => {
      sound.unlock();
      this.scene.cancelActiveSelection();
    });

    // Build submenu toggle
    this.btnBuildToggle.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      const nextOpen = !this.buildDrawerOpen;
      this.setBuildDrawerOpen(nextOpen);
    });

    this.btnCloseBuild.addEventListener('click', () => {
      sound.play('click');
      this.setBuildDrawerOpen(false);
    });

    this.buildTabBase.addEventListener('click', () => {
      sound.play('click');
      this.setBuildTab('base');
    });

    this.buildTabAgri.addEventListener('click', () => {
      sound.play('click');
      this.setBuildTab('agri');
    });

    this.btnKingdomToggle.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      const nextOpen = !this.ecoPanels.isOpen;
      this.setKingdomOpen(nextOpen);
    });

    // Decor / Handicraft Workshop drawer toggle
    this.btnDecorToggle.addEventListener('click', () => {
      sound.unlock();
      sound.play('click');
      const nextOpen = !this.decorDrawerOpen;
      this.setDecorDrawerOpen(nextOpen);
      if (nextOpen) {
        this.syncDecorDrawer(this.scene.world);
      }
    });

    this.btnCloseDecor.addEventListener('click', () => {
      sound.play('click');
      this.setDecorDrawerOpen(false);
    });

    // Terrain & build tool buttons (tapping already-active tool exits back to select unless closing a panel)
    for (const btn of this.toolButtons) {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolType | undefined;
        if (!tool) return;

        if (isBuildTool(tool)) {
          if (this.scene.activeTool === tool) {
            this.setBuildDrawerOpen(false);
            this.scene.selectTool('select');
            return;
          }
          this.setBuildDrawerOpen(false);
          this.scene.selectTool(tool);
          return;
        }

        const hadOpenPanel =
          this.buildDrawerOpen || this.decorDrawerOpen || this.ecoPanels.isOpen;
        this.closeOpenPanels();
        if (
          !hadOpenPanel &&
          (tool === 'dig' || tool === 'cancel') &&
          this.scene.activeTool === tool
        ) {
          this.scene.selectTool('select');
          return;
        }
        this.scene.selectTool(tool);
      });
    }
  }

  private syncDecorDrawer(world: ColonyWorld): void {
    const shops = world.craftshopCount;
    const queued = world.craftQueue.length + world.activeCraftingCount;
    if (shops <= 0) {
      this.decorWorkshopStatus.textContent = '需先建造「手工艺坊」';
      this.decorWorkshopStatus.classList.add('warn');
    } else if (queued > 0) {
      this.decorWorkshopStatus.textContent = `作坊 ${shops}座 · 制作中/队列 ${queued}件`;
      this.decorWorkshopStatus.classList.remove('warn');
    } else {
      this.decorWorkshopStatus.textContent = `作坊 ${shops}座 · 已摆 ${world.decorsPlaced}件`;
      this.decorWorkshopStatus.classList.remove('warn');
    }

    for (const id of DECOR_ORDER) {
      const els = this.decorCardEls.get(id);
      if (!els) continue;
      const cfg = DECOR_CONFIG[id];
      const stock = world.decorInventory[id] ?? 0;
      const isPlacing = this.scene.activeTool === 'decor' && this.scene.selectedDecor === id;

      els.stockBadge.textContent = `×${stock}`;
      els.stockBadge.classList.toggle('has-stock', stock > 0);
      els.card.classList.toggle('active-place', isPlacing);
      els.card.classList.toggle('has-stock-card', stock > 0);

      els.craftBtn.disabled = shops <= 0 || world.food < cfg.craftCost;
      els.placeBtn.disabled = stock <= 0;
      els.placeBtn.textContent = isPlacing ? '取消' : '摆放';
    }
  }

  public sync(world: ColonyWorld, activeTool: ToolType, screen: 'title' | 'playing'): void {
    const playing = screen === 'playing';
    if (!this.transitioningToPlay) {
      this.titleOverlay.classList.toggle('hud-hidden', playing);
    }
    this.topBar.classList.toggle('hud-hidden', !playing);
    this.bottomWrap.classList.toggle('hud-hidden', !playing);
    this.zoomControls.classList.toggle('hud-hidden', !playing);

    if (screen === 'title' && this.lastScreen === 'playing') {
      this.hamsterCard.classList.add('hud-hidden');
      this.inspectorCard.classList.add('hud-hidden');
      this.closeOpenPanels();
      this.setTitleSubModal('none');
      this.titleScene.start();
    } else if (screen === 'playing' && this.lastScreen === 'title' && !this.transitioningToPlay) {
      this.titleScene.stop();
    }
    this.lastScreen = screen;

    if (!playing) return;

    this.valSeeds.textContent = String(Math.floor(world.seeds));
    this.valBerries.textContent = String(Math.floor(world.berries));
    const foodInt = Math.floor(world.food);
    this.valFood.textContent = `${foodInt} / ${world.maxFood}`;
    this.statFood.classList.toggle('warn', foodInt <= 5);

    this.valPop.textContent = `${world.hamsters.length} / ${world.maxHamsters}`;

    const breedReady = world.canBreed();
    this.btnBreed.classList.toggle('breed-ready', breedReady);
    this.btnBreed.classList.toggle('disabled', !breedReady);

    const sc = SEASON_CONFIG[world.season];
    if (this.lastSeasonIcon !== sc.icon) {
      this.iconSeason.innerHTML = svgIcon(sc.icon);
      this.lastSeasonIcon = sc.icon;
    }
    this.valSeason.textContent = `${sc.name} · 第${world.day}天`;
    const pct = Math.min(100, Math.round((world.dayTimer / DAY_DURATION_SEC) * 100));
    this.barSeason.style.width = `${pct}%`;

    this.valRelics.textContent = `${world.discoveredRelics.length}/${RELICS.length}`;

    // Pause & speed indicators
    if (this.lastPaused !== this.scene.paused) {
      this.iconPause.innerHTML = svgIcon(this.scene.paused ? 'play' : 'pause');
      this.btnPause.classList.toggle('active-state', this.scene.paused);
      this.btnPause.title = this.scene.paused ? '继续游戏 (快捷键 P)' : '暂停游戏 (快捷键 P)';
      this.lastPaused = this.scene.paused;
    }
    this.valSpeed.textContent = `${world.speedMultiplier}x`;
    this.btnSpeed.classList.toggle('active-state', world.speedMultiplier > 1 && !this.scene.paused);

    // Sync tool transition (keep drawers/panels closed when switching tools via hotkeys or clicks)
    if (activeTool !== this.lastActiveTool) {
      if (this.ecoPanels.isOpen) {
        this.ecoPanels.setOpen(false);
      }
      if (!isBuildTool(activeTool) && activeTool !== 'decor') {
        this.setBuildDrawerOpen(false);
        if (this.lastActiveTool === 'decor') {
          this.setDecorDrawerOpen(false);
        }
      }
      this.lastActiveTool = activeTool;
    }

    for (const btn of this.toolButtons) {
      btn.classList.toggle('active', btn.dataset.tool === activeTool);
    }

    const buildingActive = isBuildTool(activeTool);
    this.btnBuildToggle.classList.toggle('active', buildingActive);
    if (buildingActive) {
      const cfg = ROOM_CONFIG[activeTool];
      if (this.lastBuildIconKey !== activeTool) {
        this.iconBuildToggle.innerHTML = svgIcon(activeTool, 'ui-svg md');
        this.lastBuildIconKey = activeTool;
      }
      this.labelBuildToggle.textContent = cfg.name;
      this.subBuildToggle.textContent = `${cfg.cost}食 · 切换`;

      if (this.lastPlacementIconKey !== activeTool) {
        this.placementIcon.innerHTML = svgIcon(activeTool, 'ui-svg md');
        this.lastPlacementIconKey = activeTool;
      }
      this.placementName.textContent = `建造 · ${cfg.name}`;
      this.placementMeta.textContent = `${cfg.cost}食 (${cfg.shortEffect}) · 点空地放置`;
    } else {
      if (this.lastBuildIconKey !== 'build') {
        this.iconBuildToggle.innerHTML = svgIcon('build', 'ui-svg md');
        this.lastBuildIconKey = 'build';
      }
      this.labelBuildToggle.textContent = '建造';
      this.subBuildToggle.textContent = '房间/农业';
    }

    const decorActive = activeTool === 'decor' && this.scene.selectedDecor !== null;
    const totalStock = world.totalDecorInventory;
    this.btnDecorToggle.classList.toggle('active', decorActive);
    if (decorActive && this.scene.selectedDecor) {
      const dcfg = DECOR_CONFIG[this.scene.selectedDecor];
      const stock = world.decorInventory[this.scene.selectedDecor] ?? 0;
      if (this.lastDecorIconKey !== dcfg.icon) {
        this.iconDecorToggle.innerHTML = svgIcon(dcfg.icon, 'ui-svg md');
        this.lastDecorIconKey = dcfg.icon;
      }
      this.labelDecorToggle.textContent = dcfg.shortName;
      this.subDecorToggle.textContent = `剩 ${stock}件`;

      if (this.lastPlacementIconKey !== dcfg.icon) {
        this.placementIcon.innerHTML = svgIcon(dcfg.icon, 'ui-svg md');
        this.lastPlacementIconKey = dcfg.icon;
      }
      this.placementName.textContent = `装扮 · ${dcfg.shortName}`;
      this.placementMeta.textContent = `剩 ${stock}件 (${dcfg.shortEffect}) · 点空地摆放`;
    } else {
      if (this.lastDecorIconKey !== 'decor') {
        this.iconDecorToggle.innerHTML = svgIcon('decor', 'ui-svg md');
        this.lastDecorIconKey = 'decor';
      }
      this.labelDecorToggle.textContent = '装扮';
      this.subDecorToggle.textContent = totalStock > 0 ? `库存 ${totalStock}件` : '手工艺品';
    }

    if (this.decorDrawerOpen) {
      this.syncDecorDrawer(world);
    }

    // Live affordability & progression stage unlock styling on build cards
    for (const card of this.buildCards) {
      const tool = card.dataset.tool as Exclude<RoomType, 'none' | 'hall'> | undefined;
      if (!tool) continue;
      const cost = ROOM_CONFIG[tool].cost;
      const reqStage = Number(card.dataset.unlockStage || '1');
      const locked = reqStage > world.unlockedStage;
      card.classList.toggle('stage-locked', locked);
      card.classList.toggle('cant-afford', !locked && world.food < cost);
      const badge = card.querySelector('.lock-stage-badge');
      if (badge) badge.classList.toggle('hud-hidden', !locked);
    }

    this.ecoPanels.syncLive(world);
    this.updateHintForTool(activeTool);
    this.syncPlacementBarVisibility();

    if (!this.relicPanel.classList.contains('hud-hidden')) {
      this.renderRelicList(world);
    }
  }

  public syncZoom(zoomPercent: number): void {
    this.valZoom.textContent = `${zoomPercent}%`;
  }

  public syncHamsterCard(h: HamsterEntity | null): void {
    if (!h || this.scene.screen !== 'playing') {
      this.hamsterCard.classList.add('hud-hidden');
      this.lastHcStatusKey = '';
      this.lastHcRoleKey = '';
      return;
    }

    this.inspectorCard.classList.add('hud-hidden');
    this.ecoPanels.closePlotInspector();
    this.hamsterCard.classList.remove('hud-hidden');

    this.hcName.textContent = h.name;
    this.hcTrait.textContent = h.personality;

    const coatDef = HAMSTER_COATS[h.coat] ?? HAMSTER_COATS.golden_pudding;
    const accDef = HAMSTER_ACCESSORIES[h.accessory] ?? HAMSTER_ACCESSORIES.none;
    this.hcCoatName.textContent = coatDef.name;
    this.hcCoatDot.style.background = coatDef.swatchAccentHex
      ? `linear-gradient(135deg, ${coatDef.swatchHex} 50%, ${coatDef.swatchAccentHex} 50%)`
      : coatDef.swatchHex;
    if (h.accessory !== 'none') {
      this.hcAccTag.textContent = accDef.name;
      this.hcAccTag.classList.remove('hud-hidden');
    } else {
      this.hcAccTag.classList.add('hud-hidden');
    }

    const avatarKey = `${h.coat}__${h.accessory}`;
    if (this.lastAvatarKey !== avatarKey) {
      this.lastAvatarKey = avatarKey;
      this.hcAvatarImg.src = getHamsterPortraitDataUrl(this.scene, h.coat, h.accessory);
    }

    const taskInfo: Record<string, { icon: IconName; label: string }> = {
      idle: h.isSleeping
        ? { icon: 'sleep', label: '正在蜷成一团香甜午睡' }
        : { icon: 'paw', label: '正在打理胡须发呆' },
      dig: { icon: 'dig', label: '正在卖力挖掘洞穴' },
      haul:
        h.carryingFood > 0
          ? { icon: 'haul', label: `抱着${h.carryingLabel ?? '粮食'}搬运回家` }
          : { icon: 'seed', label: '正前去拾取地上的食物' },
      explore: { icon: 'relic', label: '正在探索神秘地下遗迹' },
      craft: { icon: 'craft', label: '正在手工艺坊精心制作家具' },
      tend_garden: { icon: 'garden', label: '正在给嫩芽花圃浇水照料' },
      play_wheel: { icon: 'decor_hamster_wheel', label: '正在小型跑轮上欢快奔跑' },
      fetch_seed: { icon: 'seed_cabinet', label: '正在前往取种子准备播种' },
      sow_crop: { icon: 'plot_basic', label: '正在种植床播撒希望的种子' },
      water_crop: { icon: 'water', label: '正提着小水壶给作物浇水' },
      tend_crop: { icon: 'crop_clover', label: '正在细心照料农田里的嫩芽' },
      harvest_crop: { icon: 'crop_sunflower', label: '正在开心收获成熟的农作物' },
      gather_biome: { icon: 'biome_mushroom', label: '正在自然生态区采集物产' },
      sniff_plant: { icon: 'crop_clover', label: '正在植物旁好奇地轻嗅花香' },
      rest_flower: { icon: 'biome_garden', label: '正在地下花园的花丛中休息' },
      eat_mushroom: { icon: 'biome_mushroom', label: '正坐在蘑菇旁悠闲享用小零食' },
      chase_firefly: { icon: 'critter_firefly', label: '正欢快地追着萤火虫玩耍' },
      nap_sun: { icon: 'biome_sunlight', label: '正在温暖的阳光裂隙下打盹' },
      wander: { icon: 'paw', label: '正在地下王国里巡逻散步' },
    };

    const info = taskInfo[h.task] ?? { icon: 'paw', label: '忙碌中' };
    const boostSec = h.boostTimer > 0 ? Math.ceil(h.boostTimer) : 0;
    const statusKey = `${info.icon}|${info.label}|${boostSec}`;
    if (this.lastHcStatusKey !== statusKey) {
      this.lastHcStatusKey = statusKey;
      const boostHtml =
        boostSec > 0
          ? `<span class="hc-boost-pill">${svgIcon('boost', 'ui-svg sm')}加速 ${boostSec}s</span>`
          : '';
      this.hcStatus.innerHTML = `<span class="ico">${svgIcon(info.icon, 'ui-svg sm')}</span><span>${info.label}</span>${boostHtml}`;
    }

    // Render compact role selector chips inside hamster profile card (only when hamster/role changes)
    const roleKey = `${h.id}|${h.role}`;
    if (this.lastHcRoleKey !== roleKey) {
      this.lastHcRoleKey = roleKey;
      this.hcRoleRow.innerHTML = HAMSTER_ROLE_ORDER.map((r) => {
        const rdef = HAMSTER_ROLES[r];
        return `<button class="role-chip ${h.role === r ? 'active' : ''}" data-hc-role="${r}">${rdef.shortName}</button>`;
      }).join('');
      this.hcRoleRow.querySelectorAll<HTMLButtonElement>('[data-hc-role]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const role = btn.dataset.hcRole as HamsterRole;
          this.scene.setHamsterRole(h.id, role);
        });
      });
    }

    const sat = Math.round(h.satiety);
    const mood = Math.round(h.mood);
    this.hcBarSatiety.style.width = `${sat}%`;
    this.hcValSatiety.textContent = `${sat}%`;
    this.hcBarMood.style.width = `${mood}%`;
    this.hcValMood.textContent = `${mood}%`;

    this.btnFeedText.textContent = `投喂零食 (${SNACK_FOOD_COST}食)`;
  }

  public showPlotInspector(cell: TileCell): void {
    this.hamsterCard.classList.add('hud-hidden');
    this.inspectorCard.classList.add('hud-hidden');
    this.ecoPanels.showPlotInspector(cell);
  }

  public showEcoEvent(ev: ActiveEcoEvent): void {
    this.ecoPanels.showEcoEvent(ev);
  }

  private renderRelicList(world: ColonyWorld): void {
    this.relicList.innerHTML = '';
    for (const relic of RELICS) {
      const found = world.hasRelic(relic.id);
      const row = document.createElement('div');
      row.className = `relic-row${found ? ' found' : ''}`;
      const iconHtml = svgIcon(found ? relic.icon : 'relic_unknown', 'ui-svg lg');
      row.innerHTML = `
        <div class="relic-badge">${iconHtml}</div>
        <div>
          <div class="relic-name">${found ? relic.name : '未发掘的远古遗物'}</div>
          <div class="relic-desc">${found ? `${relic.bonusText} · ${relic.description}` : '继续向地下深处挖掘以发现神秘遗迹。'}</div>
        </div>
      `;
      this.relicList.appendChild(row);
    }
  }

  public showToast(text: string, isRuin = false, icon?: IconName): void {
    const item = document.createElement('div');
    item.className = `toast-item${isRuin ? ' ruin' : ''}`;

    const resolvedIcon: IconName = icon ?? (isRuin ? 'relic' : 'sparkle_star');
    const iconSpan = document.createElement('span');
    iconSpan.className = 'ico';
    iconSpan.innerHTML = svgIcon(resolvedIcon, 'ui-svg md');

    const textSpan = document.createElement('span');
    textSpan.textContent = text;

    item.appendChild(iconSpan);
    item.appendChild(textSpan);
    this.toastStack.appendChild(item);

    while (this.toastStack.children.length > 2) {
      this.toastStack.firstElementChild?.remove();
    }

    window.setTimeout(() => {
      item.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      item.style.opacity = '0';
      item.style.transform = 'translateY(-6px)';
      window.setTimeout(() => item.remove(), 320);
    }, isRuin ? 3800 : 2500);
  }

  public showInspector(title: string, body: string, icon: IconName = 'select'): void {
    this.hamsterCard.classList.add('hud-hidden');
    this.ecoPanels.closePlotInspector();
    this.inspectorIcon.innerHTML = svgIcon(icon, 'ui-svg');
    this.inspectorTitle.textContent = title;
    this.inspectorBody.textContent = body;
    this.inspectorCard.classList.remove('hud-hidden');
  }

  public clearInspector(): void {
    this.inspectorCard.classList.add('hud-hidden');
    this.ecoPanels.closePlotInspector();
  }
}
