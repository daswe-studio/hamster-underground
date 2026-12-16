import {
  ACHIEVEMENTS,
  AGRI_ROOM_CONFIG,
  COMPENDIUM_ITEMS,
  CROP_CONFIG,
  CROP_ORDER,
  CROP_STAGE_NAMES,
  CRYSTAL_CONFIG,
  CRYSTAL_ORDER,
  HAMSTER_ROLE_ORDER,
  HAMSTER_ROLES,
  isAgriRoom,
  isPlotRoom,
  PROGRESSION_STAGES,
  RARITY_LABELS,
  SUNFLOWER_VARIETIES,
} from './ecologyConfig';
import { HAMSTER_COATS } from './hamsterAppearance';
import { svgIcon } from './icons';
import { sound } from './platform';
import type { BurrowScene } from './scenes/BurrowScene';
import type {
  ActiveEcoEvent,
  CompendiumCategory,
  CropType,
  HamsterRole,
  TileCell,
} from './types';
import type { ColonyWorld } from './world';

export type KingdomTab = 'agri' | 'compendium' | 'achievements' | 'roles';

export class EcoPanelsController {
  private scene: BurrowScene;
  private kingdomPanel = document.getElementById('kingdom-panel')!;
  private kingdomBody = document.getElementById('kingdom-body')!;
  private btnCloseKingdom = document.getElementById('btn-close-kingdom')!;
  private kingdomTabBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.kingdom-tab-btn')
  );

  private plotInspector = document.getElementById('plot-inspector')!;
  private plotInspIcon = document.getElementById('plot-insp-icon')!;
  private plotInspTitle = document.getElementById('plot-insp-title')!;
  private plotInspBody = document.getElementById('plot-insp-body')!;
  private btnClosePlotInsp = document.getElementById('btn-close-plot-insp')!;

  private ecoEventModal = document.getElementById('eco-event-modal')!;
  private ecoEventIcon = document.getElementById('eco-event-icon')!;
  private ecoEventTitle = document.getElementById('eco-event-title')!;
  private ecoEventDesc = document.getElementById('eco-event-desc')!;
  private ecoEventChoices = document.getElementById('eco-event-choices')!;

  public isOpen = false;
  private activeTab: KingdomTab = 'agri';
  private activeCompCat: CompendiumCategory = 'plants';
  private inspectedPlotPos: { gx: number; gy: number } | null = null;
  private onKingdomOpenChange?: (open: boolean) => void;
  private lastAgriLiveKey = '';
  private lastPlotInspKey = '';

  constructor(scene: BurrowScene, onKingdomOpenChange?: (open: boolean) => void) {
    this.scene = scene;
    this.onKingdomOpenChange = onKingdomOpenChange;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnCloseKingdom.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.play('click');
      this.setOpen(false);
    });

    for (const btn of this.kingdomTabBtns) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        sound.play('click');
        const tab = btn.dataset.ktab as KingdomTab | undefined;
        if (!tab) return;
        this.activeTab = tab;
        this.lastAgriLiveKey = '';
        this.syncTabButtons();
        this.renderKingdomBody(this.scene.world);
      });
    }

    this.btnClosePlotInsp.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.play('cancel');
      this.closePlotInspector();
    });
  }

  private syncTabButtons(): void {
    for (const btn of this.kingdomTabBtns) {
      btn.classList.toggle('active', btn.dataset.ktab === this.activeTab);
    }
  }

  public setOpen(open: boolean, tab?: KingdomTab): void {
    const changed = this.isOpen !== open;
    if (changed) {
      this.scene.suppressCanvasInput(240);
    }
    this.isOpen = open;
    if (tab) {
      this.activeTab = tab;
    }
    this.kingdomPanel.classList.toggle('hud-hidden', !open);
    if (open) {
      this.closePlotInspector();
      this.lastAgriLiveKey = '';
      this.syncTabButtons();
      this.renderKingdomBody(this.scene.world);
    }
    if (changed) {
      this.onKingdomOpenChange?.(open);
    }
  }

  public closePlotInspector(): void {
    this.inspectedPlotPos = null;
    this.lastPlotInspKey = '';
    this.plotInspector.classList.add('hud-hidden');
  }

  public showPlotInspector(cell: TileCell): void {
    this.inspectedPlotPos = { gx: cell.gx, gy: cell.gy };
    this.lastPlotInspKey = '';
    this.plotInspector.classList.remove('hud-hidden');
    this.renderPlotInspector(this.scene.world);
  }

  public showEcoEvent(ev: ActiveEcoEvent): void {
    this.ecoEventIcon.innerHTML = svgIcon(ev.icon, 'ui-svg xl');
    this.ecoEventTitle.textContent = ev.title;
    this.ecoEventDesc.textContent = ev.desc;
    this.ecoEventChoices.innerHTML = '';
    ev.choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.className = 'eco-choice-btn';
      btn.innerHTML = `
        <span class="eco-choice-label">${ch.label}</span>
        <span class="eco-choice-hint">${ch.resultHint}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.scene.suppressCanvasInput(240);
        this.ecoEventModal.classList.add('hud-hidden');
        this.scene.resolveEcoEvent(idx);
      });
      this.ecoEventChoices.appendChild(btn);
    });
    this.ecoEventModal.classList.remove('hud-hidden');
  }

  private computeAgriLiveKey(world: ColonyWorld): string {
    let planted = 0;
    let ready = 0;
    let dry = 0;
    for (let y = 0; y < world.grid.length; y++) {
      for (let x = 0; x < world.grid[y].length; x++) {
        const cr = world.grid[y][x].crop;
        if (!cr) continue;
        if (cr.planted) planted++;
        if (cr.stage >= 5) ready++;
        if (cr.planted && cr.water < 0.25) dry++;
      }
    }
    const seeds = CROP_ORDER.map((c) => world.seedStock[c] ?? 0).join(',');
    const crys = CRYSTAL_ORDER.map((c) => world.crystals[c] ?? 0).join(',');
    return [
      Math.floor(world.food),
      world.maxFood,
      Math.floor(world.water),
      world.maxWater,
      Math.floor(world.compost),
      Math.floor(world.plantResidue),
      world.selfSufficiencyPct,
      world.estimatedDailyFoodConsume,
      world.estimatedDailyFoodYield,
      world.agriPlotCount,
      planted,
      ready,
      dry,
      seeds,
      crys,
    ].join('|');
  }

  private computePlotInspKey(world: ColonyWorld): string {
    if (!this.inspectedPlotPos) return '';
    const cell = world.getCell(this.inspectedPlotPos.gx, this.inspectedPlotPos.gy);
    if (!cell || !isAgriRoom(cell.room)) return 'invalid';
    const cr = cell.crop;
    const seeds = CROP_ORDER.map((c) => world.seedStock[c] ?? 0).join(',');
    return [
      cell.gx,
      cell.gy,
      cell.room,
      cell.roomLevel,
      Math.floor(world.food),
      cr ? `${cr.cropType}:${cr.desiredCrop}:${cr.variety ?? ''}:${cr.planted ? 1 : 0}:${cr.stage}:${Math.round(cr.growth * 100)}:${Math.round(cr.water * 100)}:${Math.round(cr.light * 100)}:${Math.round(cr.fertility * 100)}` : 'nocrop',
      seeds,
    ].join('|');
  }

  public syncLive(world: ColonyWorld): void {
    if (this.isOpen && this.activeTab === 'agri') {
      const nextKey = this.computeAgriLiveKey(world);
      if (nextKey !== this.lastAgriLiveKey) {
        this.lastAgriLiveKey = nextKey;
        const prevScroll = this.kingdomBody.scrollTop;
        this.renderKingdomBody(world);
        this.kingdomBody.scrollTop = prevScroll;
      }
    }
    if (this.inspectedPlotPos && !this.plotInspector.classList.contains('hud-hidden')) {
      const nextKey = this.computePlotInspKey(world);
      if (nextKey !== this.lastPlotInspKey) {
        this.lastPlotInspKey = nextKey;
        const prevScroll = this.plotInspector.scrollTop;
        this.renderPlotInspector(world);
        this.plotInspector.scrollTop = prevScroll;
      }
    }
  }

  public renderPlotInspector(world: ColonyWorld): void {
    if (!this.inspectedPlotPos) return;
    const cell = world.getCell(this.inspectedPlotPos.gx, this.inspectedPlotPos.gy);
    if (!cell || !isAgriRoom(cell.room)) {
      this.closePlotInspector();
      return;
    }

    const acfg = AGRI_ROOM_CONFIG[cell.room];
    this.plotInspIcon.innerHTML = svgIcon(acfg.icon, 'ui-svg md');
    this.plotInspTitle.textContent = `${acfg.name} · Lv${cell.roomLevel}`;

    const parts: string[] = [];
    parts.push(`<div class="pi-lv-effect">${acfg.levelBonusText[cell.roomLevel - 1]}</div>`);

    if (isPlotRoom(cell.room) && cell.crop) {
      const crop = cell.crop;
      const cdef = CROP_CONFIG[crop.cropType];
      const stageName = CROP_STAGE_NAMES[crop.stage] ?? '播种';
      const pct = Math.min(100, Math.round(crop.growth * 100));
      const waterPct = Math.round(crop.water * 100);
      const lightPct = Math.round(crop.light * 100);
      const fertPct = Math.round(crop.fertility * 100);

      const varietyLabel =
        crop.cropType === 'sunflower' && crop.variety
          ? ` (${SUNFLOWER_VARIETIES[crop.variety].name})`
          : '';

      const missing: string[] = [];
      if (crop.water < 0.2) missing.push('缺水(减速/暂停)');
      if (!cdef.prefersDark && crop.light < cdef.needLight * 0.55) missing.push('光照不足(减速)');
      const etaSec =
        crop.stage >= 5
          ? '已成熟，等待仓鼠收获！'
          : !crop.planted
          ? '等待农夫仓鼠取种播种...'
          : missing.length > 0
          ? `缺少：${missing.join(' · ')}`
          : `预计成熟：约 ${Math.max(1, Math.ceil((1 - crop.growth) * cdef.growSec))} 秒`;

      parts.push(`
        <div class="pi-crop-status">
          <div class="pi-crop-row">
            <span>${svgIcon(cdef.icon, 'ui-svg sm')} <strong>${cdef.name}${varietyLabel}</strong></span>
            <span class="pi-stage-pill">${stageName} ${pct}%</span>
          </div>
          <div class="pi-bar-track"><div class="pi-bar-fill growth" style="width:${pct}%"></div></div>
          <div class="pi-eta">${etaSec}</div>
          <div class="pi-meters">
            <span>水分 ${waterPct}%</span>
            <span>光照 ${lightPct}%</span>
            <span>肥力 ${fertPct}%</span>
          </div>
        </div>
      `);

      // Crop switcher buttons
      const allowed = acfg.allowedCrops ?? CROP_ORDER;
      parts.push(`<div class="pi-sub-label">切换种植作物（库存种子）：</div><div class="pi-crop-grid">`);
      for (const cid of allowed) {
        const cd = CROP_CONFIG[cid];
        const stock = world.seedStock[cid] ?? 0;
        const active = crop.desiredCrop === cid;
        parts.push(`
          <button class="pi-crop-btn ${active ? 'active' : ''}" data-pick-crop="${cid}">
            ${svgIcon(cd.icon, 'ui-svg sm')}
            <span>${cd.name}</span>
            <small>×${stock}</small>
          </button>
        `);
      }
      parts.push(`</div>`);
    } else {
      parts.push(`<div class="pi-desc">${acfg.desc}</div>`);
    }

    if (cell.roomLevel < 3) {
      const upCost = acfg.upgradeCosts[cell.roomLevel - 1];
      const canAfford = world.food >= upCost;
      parts.push(`
        <button class="pi-upgrade-btn" id="btn-pi-upgrade" ${canAfford ? '' : 'disabled'}>
          ${svgIcon('upgrade', 'ui-svg sm')}
          <span>升级至 Lv${cell.roomLevel + 1}（消耗 ${upCost} 食物）</span>
        </button>
      `);
    } else {
      parts.push(`<div class="pi-max-lv">已升至最高等级 Lv3</div>`);
    }

    this.plotInspBody.innerHTML = parts.join('');

    // Wire crop pickers & upgrade button
    const gx = cell.gx;
    const gy = cell.gy;
    this.plotInspBody.querySelectorAll<HTMLButtonElement>('[data-pick-crop]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cid = btn.dataset.pickCrop as CropType;
        this.scene.setPlotCrop(gx, gy, cid);
        this.renderPlotInspector(this.scene.world);
      });
    });

    const upBtn = this.plotInspBody.querySelector<HTMLButtonElement>('#btn-pi-upgrade');
    if (upBtn) {
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.scene.upgradeRoom(gx, gy);
        this.renderPlotInspector(this.scene.world);
      });
    }
  }

  public renderKingdomBody(world: ColonyWorld): void {
    if (this.activeTab === 'agri') {
      this.renderAgriTab(world);
    } else if (this.activeTab === 'compendium') {
      this.renderCompendiumTab(world);
    } else if (this.activeTab === 'achievements') {
      this.renderAchievementsTab(world);
    } else if (this.activeTab === 'roles') {
      this.renderRolesTab(world);
    }
  }

  private renderAgriTab(world: ColonyWorld): void {
    const consume = world.estimatedDailyFoodConsume;
    const yld = world.estimatedDailyFoodYield;
    const selfPct = world.selfSufficiencyPct;
    const lowFood = world.food < 10;

    // Count crops by status
    let plantedCount = 0;
    let readyCount = 0;
    let dryCount = 0;
    for (let y = 0; y < world.grid.length; y++) {
      for (let x = 0; x < world.grid[y].length; x++) {
        const cr = world.grid[y][x].crop;
        if (!cr) continue;
        if (cr.planted) plantedCount++;
        if (cr.stage >= 5) readyCount++;
        if (cr.planted && cr.water < 0.25) dryCount++;
      }
    }

    const seedChips = CROP_ORDER.map((cid) => {
      const cd = CROP_CONFIG[cid];
      const cnt = world.seedStock[cid] ?? 0;
      return `
        <div class="agri-seed-chip">
          ${svgIcon(cd.icon, 'ui-svg sm')}
          <span>${cd.name}</span>
          <strong>×${cnt}</strong>
        </div>
      `;
    }).join('');

    const crystalChips = CRYSTAL_ORDER.map((ck) => {
      const cfg = CRYSTAL_CONFIG[ck];
      return `<span class="agri-crystal-pill" style="border-color:${cfg.hex}55;color:${cfg.hex}">${cfg.name} ×${world.crystals[ck] ?? 0}</span>`;
    }).join('');

    this.kingdomBody.innerHTML = `
      <div class="agri-kpi-grid">
        <div class="agri-kpi">
          <span class="kpi-label">${svgIcon('basket', 'ui-svg sm')} 粮食储备</span>
          <strong class="kpi-val">${Math.floor(world.food)} / ${world.maxFood}</strong>
        </div>
        <div class="agri-kpi">
          <span class="kpi-label">${svgIcon('water', 'ui-svg sm')} 储水量</span>
          <strong class="kpi-val">${Math.floor(world.water)} / ${world.maxWater}</strong>
        </div>
        <div class="agri-kpi">
          <span class="kpi-label">${svgIcon('compost', 'ui-svg sm')} 有机堆肥</span>
          <strong class="kpi-val">${Math.floor(world.compost)} (残叶 ${Math.floor(world.plantResidue)})</strong>
        </div>
        <div class="agri-kpi">
          <span class="kpi-label">${svgIcon('crop_wheat', 'ui-svg sm')} 粮食自给率</span>
          <strong class="kpi-val ${selfPct >= 100 ? 'ok' : 'warn'}">${selfPct}%</strong>
        </div>
      </div>

      <div class="agri-summary-row">
        <span>每日耗粮：<strong>${consume}</strong></span>
        <span>预计日产：<strong>${yld}</strong></span>
        <span>种植床：<strong>${world.agriPlotCount}</strong>（在种 ${plantedCount} · 待收 ${readyCount}${dryCount > 0 ? ` · 缺水 ${dryCount}` : ''}）</span>
      </div>

      ${
        lowFood
          ? `<div class="agri-emergency-box">
               <span>粮食储备偏低！可以派小仓鼠翻找应急干粮以渡过难关。</span>
               <button class="mini-btn" id="btn-emergency-forage">应急觅食 (+8食)</button>
             </div>`
          : ''
      }

      <div class="k-section-title">种子库存（建造种植床后由农夫自动取种播种）</div>
      <div class="agri-seed-grid">${seedChips}</div>

      <div class="k-section-title">地下晶石收藏</div>
      <div class="agri-crystal-row">${crystalChips}</div>
    `;

    const forageBtn = this.kingdomBody.querySelector<HTMLButtonElement>('#btn-emergency-forage');
    if (forageBtn) {
      forageBtn.addEventListener('click', () => {
        sound.play('pickup');
        world.emergencyForage();
        this.renderAgriTab(world);
      });
    }
  }

  private renderCompendiumTab(world: ColonyWorld): void {
    const cats: Array<{ id: CompendiumCategory; label: string }> = [
      { id: 'plants', label: '植物' },
      { id: 'critters', label: '生物' },
      { id: 'crystals', label: '晶石' },
      { id: 'biomes', label: '景观' },
      { id: 'relics', label: '遗物' },
    ];

    const items = COMPENDIUM_ITEMS.filter((it) => it.category === this.activeCompCat);
    const totalUnlocked = COMPENDIUM_ITEMS.filter((it) => world.compendium[it.id]?.unlocked).length;

    const subTabsHtml = cats
      .map((c) => {
        const list = COMPENDIUM_ITEMS.filter((it) => it.category === c.id);
        const got = list.filter((it) => world.compendium[it.id]?.unlocked).length;
        return `<button class="comp-sub-btn ${this.activeCompCat === c.id ? 'active' : ''}" data-ccat="${c.id}">${c.label} ${got}/${list.length}</button>`;
      })
      .join('');

    const cardsHtml = items
      .map((it) => {
        const rec = world.compendium[it.id];
        const unlocked = Boolean(rec?.unlocked);
        const rar = RARITY_LABELS[it.rarity];
        if (!unlocked) {
          return `
            <div class="comp-card locked">
              <div class="comp-ico silhouette">${svgIcon(it.icon, 'ui-svg lg')}</div>
              <div class="comp-info">
                <div class="comp-name-row">
                  <span class="comp-name">？？？</span>
                  <span class="comp-rarity" style="color:${rar.color}">${rar.label}</span>
                </div>
                <div class="comp-hint">线索：${it.hint}</div>
              </div>
            </div>
          `;
        }
        return `
          <div class="comp-card unlocked">
            <div class="comp-ico">${svgIcon(it.icon, 'ui-svg lg')}</div>
            <div class="comp-info">
              <div class="comp-name-row">
                <span class="comp-name">${it.name}</span>
                <span class="comp-rarity" style="color:${rar.color}">${rar.label}</span>
              </div>
              <div class="comp-desc">${it.desc}</div>
              <div class="comp-meta">用途：${it.uses} · 第${rec.firstDay}天首见 · 收集${rec.count}次</div>
            </div>
          </div>
        `;
      })
      .join('');

    this.kingdomBody.innerHTML = `
      <div class="comp-top-meta">自然图鉴总收录：<strong>${totalUnlocked} / ${COMPENDIUM_ITEMS.length}</strong></div>
      <div class="comp-sub-tabs">${subTabsHtml}</div>
      <div class="comp-list">${cardsHtml}</div>
    `;

    this.kingdomBody.querySelectorAll<HTMLButtonElement>('[data-ccat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activeCompCat = btn.dataset.ccat as CompendiumCategory;
        this.renderCompendiumTab(world);
      });
    });
  }

  private renderAchievementsTab(world: ColonyWorld): void {
    const curStage = PROGRESSION_STAGES[world.unlockedStage - 1] ?? PROGRESSION_STAGES[0];
    const nextStage = PROGRESSION_STAGES[world.unlockedStage] ?? null;

    const stageCard = `
      <div class="stage-banner">
        <div class="stage-head">
          <span class="stage-pill">第 ${curStage.stage} / 5 阶段</span>
          <strong>${curStage.name}</strong>
        </div>
        <div class="stage-desc">${curStage.desc}</div>
        <div class="stage-unlocks">已解锁：${curStage.unlocksText}</div>
        ${
          nextStage
            ? `<div class="stage-next">下一阶段「${nextStage.name}」条件：${nextStage.unlockHint}（解锁：${nextStage.unlocksText}）</div>`
            : `<div class="stage-next">已达最高阶段！自由经营并收集全图鉴吧~</div>`
        }
      </div>
    `;

    const achHtml = ACHIEVEMENTS.map((a) => {
      const done = world.achievements.includes(a.id);
      return `
        <div class="ach-row ${done ? 'done' : ''}">
          <div class="ach-ico">${svgIcon(a.icon, 'ui-svg md')}</div>
          <div class="ach-info">
            <div class="ach-title-row">
              <strong>${a.name}</strong>
              <span class="ach-badge ${done ? 'done' : ''}">${done ? '已达成' : '进行中'}</span>
            </div>
            <div class="ach-desc">${a.desc}</div>
            <div class="ach-reward">奖励：${a.rewardText}</div>
          </div>
        </div>
      `;
    }).join('');

    this.kingdomBody.innerHTML = `
      ${stageCard}
      <div class="k-section-title">长期收集成就 (${world.achievements.length} / ${ACHIEVEMENTS.length})</div>
      <div class="ach-list">${achHtml}</div>
    `;
  }

  private renderRolesTab(world: ColonyWorld): void {
    const rows = world.hamsters
      .map((h) => {
        const coat = HAMSTER_COATS[h.coat];
        const roleBtns = HAMSTER_ROLE_ORDER.map((r) => {
          const rdef = HAMSTER_ROLES[r];
          return `<button class="role-chip ${h.role === r ? 'active' : ''}" data-hid="${h.id}" data-role="${r}">${rdef.shortName}</button>`;
        }).join('');
        const coatDotBg = coat?.swatchAccentHex
          ? `linear-gradient(135deg, ${coat.swatchHex} 50%, ${coat.swatchAccentHex} 50%)`
          : coat?.swatchHex ?? '#f6c78d';
        return `
          <div class="role-row">
            <div class="role-ham-info">
              <span class="hc-coat-dot" style="background:${coatDotBg}"></span>
              <strong>${h.name}</strong>
              <span class="role-personality">${coat?.name ?? ''} · ${h.personality}</span>
            </div>
            <div class="role-chips">${roleBtns}</div>
          </div>
        `;
      })
      .join('');

    this.kingdomBody.innerHTML = `
      <div class="k-section-title">仓鼠工作分工（点击切换优先职责，可随时改为自由分配）</div>
      <div class="role-list">${rows}</div>
    `;

    this.kingdomBody.querySelectorAll<HTMLButtonElement>('[data-hid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hid = Number(btn.dataset.hid);
        const role = btn.dataset.role as HamsterRole;
        this.scene.setHamsterRole(hid, role);
        this.renderRolesTab(this.scene.world);
      });
    });
  }
}
