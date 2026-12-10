import {
  GameConfig,
  getZoneById,
  type DogId,
  type LevelId,
  type PlayModeId,
  type PurchasableVehicleId,
  type SkinId,
  type SpecialNpcId,
  type UpgradeId,
} from '../config/GameConfig';
import { Strings } from '../config/Strings';
import type { StorageManager } from '../core/StorageManager';
import type { BottleSystem } from '../systems/BottleSystem';

export type ShopTabId = 'dogs' | 'vehicles' | 'npcs' | 'upgrades' | 'skins';

export interface OverlayHandlers {
  onPlay: () => void;
  onRetry: () => void;
  onNextLevel: () => void;
  onResume: () => void;
  onReturnToMenu: () => void;
  onPauseClick: () => void;
  onToggleMute: () => void;
  onSelectMode: (mode: PlayModeId) => void;
  onShopChanged: () => void;
}

const SHOP_TAB_ORDER: readonly ShopTabId[] = ['dogs', 'vehicles', 'npcs', 'upgrades', 'skins'];

/**
 * Manages classic 2D arcade HTML overlays outside the 60 FPS Canvas draw loop:
 * Portrait Guard, Title Menu + Level Selector + Visual Control Cards, Pause,
 * Level Complete Victory, Folder-Tabbed Shop (zero scrolling), Game Over,
 * bottom-right SPRAY/SHAKE, and Sneeze QTE.
 * All visible strings are centralized in src/config/Strings.ts (Slovak).
 */
export class OverlayManager {
  public readonly sprayBtn: HTMLButtonElement;
  public readonly qteBtn: HTMLButtonElement;

  private readonly rotateOverlay: HTMLElement;
  private readonly hudControls: HTMLElement;
  private readonly touchControls: HTMLElement;
  private readonly menuOverlay: HTMLElement;
  private readonly mapsOverlay: HTMLElement;
  private readonly rulesOverlay: HTMLElement;
  private readonly pauseOverlay: HTMLElement;
  private readonly victoryOverlay: HTMLElement;
  private readonly gameoverOverlay: HTMLElement;
  private readonly shopOverlay: HTMLElement;

  private readonly menuBestEl: HTMLElement;
  private readonly menuCurrencyEl: HTMLElement;
  private readonly mapsGridEl: HTMLElement;
  private readonly btnMapsStart: HTMLButtonElement;
  private readonly btnMute: HTMLButtonElement;
  private readonly btnMenuMute: HTMLButtonElement;

  private readonly sprayIconEl: HTMLElement;
  private readonly sprayTitleEl: HTMLElement;
  private readonly spraySubEl: HTMLElement;
  private readonly qtePipsEl: HTMLElement;
  private readonly qteBarEl: HTMLElement;

  private readonly vicTitleEl: HTMLElement;
  private readonly vicSubtitleEl: HTMLElement;
  private readonly vicDistanceEl: HTMLElement;
  private readonly vicBonusEl: HTMLElement;
  private readonly vicEarnedEl: HTMLElement;
  private readonly vicNextEl: HTMLElement;
  private readonly btnNextLevel: HTMLButtonElement;

  private readonly goDistanceEl: HTMLElement;
  private readonly goZoneEl: HTMLElement;
  private readonly goEarnedEl: HTMLElement;
  private readonly goBestEl: HTMLElement;
  private readonly goSubtitleEl: HTMLElement;

  private readonly shopCurrencyEl: HTMLElement;
  private readonly shopTabsEl: HTMLElement;
  private readonly shopActiveHeadingEl: HTMLElement;
  private readonly shopTabGridEl: HTMLElement;
  private readonly rulesGridEl: HTMLElement;

  private readonly storage: StorageManager;
  private readonly handlers: OverlayHandlers;

  private activeShopTab: ShopTabId = 'dogs';
  private pendingMapSelection: PlayModeId | null = null;
  private lastSpraySignature = '';

  constructor(storage: StorageManager, handlers: OverlayHandlers) {
    this.storage = storage;
    this.handlers = handlers;

    this.rotateOverlay = this.mustGet('rotate-overlay');
    this.hudControls = this.mustGet('hud-controls');
    this.touchControls = this.mustGet('touch-controls');
    this.menuOverlay = this.mustGet('menu-overlay');
    this.mapsOverlay = this.mustGet('maps-overlay');
    this.rulesOverlay = this.mustGet('rules-overlay');
    this.pauseOverlay = this.mustGet('pause-overlay');
    this.victoryOverlay = this.mustGet('victory-overlay');
    this.gameoverOverlay = this.mustGet('gameover-overlay');
    this.shopOverlay = this.mustGet('shop-overlay');

    this.sprayBtn = this.mustGet<HTMLButtonElement>('btn-spray');
    this.qteBtn = this.mustGet<HTMLButtonElement>('btn-qte');

    this.menuBestEl = this.mustGet('menu-best');
    this.menuCurrencyEl = this.mustGet('menu-currency');
    this.mapsGridEl = this.mustGet('maps-grid');
    this.btnMapsStart = this.mustGet<HTMLButtonElement>('btn-maps-start');
    this.btnMute = this.mustGet<HTMLButtonElement>('btn-mute');
    this.btnMenuMute = this.mustGet<HTMLButtonElement>('btn-menu-mute');

    this.sprayIconEl = this.mustGet('spray-icon');
    this.sprayTitleEl = this.mustGet('spray-title');
    this.spraySubEl = this.mustGet('spray-sub');
    this.qtePipsEl = this.mustGet('qte-pips');
    this.qteBarEl = this.mustGet('qte-bar');

    this.vicTitleEl = this.mustGet('vic-title');
    this.vicSubtitleEl = this.mustGet('vic-subtitle');
    this.vicDistanceEl = this.mustGet('vic-distance');
    this.vicBonusEl = this.mustGet('vic-bonus');
    this.vicEarnedEl = this.mustGet('vic-earned');
    this.vicNextEl = this.mustGet('vic-next');
    this.btnNextLevel = this.mustGet<HTMLButtonElement>('btn-next-level');

    this.goDistanceEl = this.mustGet('go-distance');
    this.goZoneEl = this.mustGet('go-zone');
    this.goEarnedEl = this.mustGet('go-earned');
    this.goBestEl = this.mustGet('go-best');
    this.goSubtitleEl = this.mustGet('gameover-subtitle');

    this.shopCurrencyEl = this.mustGet('shop-currency');
    this.shopTabsEl = this.mustGet('shop-tabs');
    this.shopActiveHeadingEl = this.mustGet('shop-active-heading');
    this.shopTabGridEl = this.mustGet('shop-tab-grid');
    this.rulesGridEl = this.mustGet('rules-grid');

    this.hydrateStaticStrings();
    this.bindButtons();
    this.refreshMenuStats();
    this.syncMuteUI(this.storage.isMuted());
  }

  private mustGet<T extends HTMLElement = HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required DOM element: #${id}`);
    return el as T;
  }

  private hydrateStaticStrings(): void {
    document.title = Strings.meta.pageTitle;
    this.mustGet('game-canvas').setAttribute('aria-label', Strings.meta.canvasAriaLabel);
    this.btnMute.setAttribute('aria-label', Strings.meta.muteAriaLabel);
    this.mustGet('btn-pause').setAttribute('aria-label', Strings.meta.pauseAriaLabel);

    this.mustGet('rotate-title').textContent = Strings.rotate.title;
    this.mustGet('rotate-body').textContent = Strings.rotate.body;

    this.mustGet('qte-label').textContent = Strings.touch.qteLabel;
    this.sprayTitleEl.textContent = Strings.touch.sprayTitle;

    this.mustGet('menu-badge').textContent = Strings.menu.badge;
    this.mustGet('menu-tagline').textContent = Strings.menu.tagline;
    this.mustGet('menu-best-label').textContent = Strings.menu.bestLabel;
    this.mustGet('menu-points-label').textContent = Strings.menu.pointsLabel;
    this.mustGet('btn-play').textContent = Strings.menu.playBtn;
    this.mustGet('btn-shop').textContent = Strings.menu.shopBtn;
    this.mustGet('btn-rules').textContent = Strings.menu.rulesBtn;

    this.mustGet('ctrl-jump-title').textContent = Strings.menu.controlCards.jumpTitle;
    this.mustGet('ctrl-jump-desc').textContent = Strings.menu.controlCards.jumpDesc;
    this.mustGet('ctrl-duck-title').textContent = Strings.menu.controlCards.duckTitle;
    this.mustGet('ctrl-duck-desc').textContent = Strings.menu.controlCards.duckDesc;
    this.mustGet('ctrl-spray-title').textContent = Strings.menu.controlCards.sprayTitle;
    this.mustGet('ctrl-spray-desc').textContent = Strings.menu.controlCards.sprayDesc;
    this.mustGet('ctrl-qte-title').textContent = Strings.menu.controlCards.qteTitle;
    this.mustGet('ctrl-qte-desc').textContent = Strings.menu.controlCards.qteDesc;

    this.mustGet('pause-title').textContent = Strings.pause.title;
    this.mustGet('pause-tagline').textContent = Strings.pause.tagline;
    this.mustGet('btn-resume').textContent = Strings.pause.resumeBtn;
    this.mustGet('btn-pause-menu').textContent = Strings.pause.menuBtn;

    this.mustGet('vic-badge').textContent = Strings.victory.badge;
    this.mustGet('vic-distance-label').textContent = Strings.victory.distanceLabel;
    this.mustGet('vic-bonus-label').textContent = Strings.victory.clearBonusLabel;
    this.mustGet('vic-earned-label').textContent = Strings.victory.totalEarnedLabel;
    this.mustGet('vic-next-label').textContent = Strings.victory.nextUnlockLabel;
    this.mustGet('btn-vic-retry').textContent = Strings.victory.replayBtn;
    this.mustGet('btn-vic-shop').textContent = Strings.victory.shopBtn;
    this.mustGet('btn-vic-menu').textContent = Strings.victory.menuBtn;

    this.mustGet('go-badge').textContent = Strings.gameOver.badge;
    this.mustGet('go-title').textContent = Strings.gameOver.title;
    this.mustGet('go-distance-label').textContent = Strings.gameOver.distanceLabel;
    this.mustGet('go-map-label').textContent = Strings.gameOver.mapLabel;
    this.mustGet('go-earned-label').textContent = Strings.gameOver.earnedLabel;
    this.mustGet('go-best-label').textContent = Strings.gameOver.bestLabel;
    this.mustGet('btn-retry').textContent = Strings.gameOver.retryBtn;
    this.mustGet('btn-go-shop').textContent = Strings.gameOver.shopBtn;
    this.mustGet('btn-go-menu').textContent = Strings.gameOver.menuBtn;

    this.mustGet('shop-title').textContent = Strings.shop.title;
    this.mustGet('shop-tagline').textContent = Strings.shop.tagline;
    this.mustGet('shop-points-label').textContent = Strings.shop.pointsLabel;
    this.mustGet('btn-shop-close').textContent = Strings.shop.doneBtn;

    this.mustGet('maps-title').textContent = Strings.maps.title;
    this.mustGet('maps-tagline').textContent = Strings.maps.tagline;
    this.mustGet('btn-maps-close').textContent = Strings.maps.closeBtn;
    this.btnMapsStart.textContent = Strings.maps.startBtn;

    this.mustGet('rules-title').textContent = Strings.rules.title;
    this.mustGet('rules-tagline').textContent = Strings.rules.tagline;
    this.mustGet('rules-intro-title').textContent = Strings.rules.introTitle;
    this.mustGet('rules-intro-body').textContent = Strings.rules.introBody;
    this.mustGet('btn-rules-close').textContent = Strings.rules.closeBtn;
    this.renderRulesCards();
  }

  private renderRulesCards(): void {
    this.rulesGridEl.innerHTML = '';
    for (const rule of Strings.rules.cards) {
      const card = document.createElement('div');
      card.className = 'rule-card';

      const head = document.createElement('div');
      head.className = 'rule-card-head';
      head.innerHTML = `<span class="rule-card-icon" aria-hidden="true">${rule.icon}</span><h4>${rule.title}</h4>`;

      const body = document.createElement('p');
      body.textContent = rule.body;

      card.append(head, body);
      this.rulesGridEl.appendChild(card);
    }
  }

  private bindButtons(): void {
    this.mustGet('btn-play').addEventListener('click', () => this.openMaps());
    this.mustGet('btn-retry').addEventListener('click', () => this.handlers.onRetry());
    this.btnNextLevel.addEventListener('click', () => this.handlers.onNextLevel());
    this.mustGet('btn-vic-retry').addEventListener('click', () => this.handlers.onRetry());
    this.mustGet('btn-vic-shop').addEventListener('click', () => this.openShop());
    this.mustGet('btn-vic-menu').addEventListener('click', () => this.handlers.onReturnToMenu());
    this.mustGet('btn-resume').addEventListener('click', () => this.handlers.onResume());
    this.mustGet('btn-pause-menu').addEventListener('click', () => this.handlers.onReturnToMenu());
    this.mustGet('btn-go-menu').addEventListener('click', () => this.handlers.onReturnToMenu());
    this.mustGet('btn-pause').addEventListener('click', () => this.handlers.onPauseClick());

    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());
    this.btnMenuMute.addEventListener('click', () => this.handlers.onToggleMute());

    this.mustGet('btn-shop').addEventListener('click', () => this.openShop());
    this.mustGet('btn-go-shop').addEventListener('click', () => this.openShop());
    this.mustGet('btn-shop-close').addEventListener('click', () => this.closeShop());
    this.mustGet('btn-maps-close').addEventListener('click', () => this.closeMaps());
    this.btnMapsStart.addEventListener('click', () => this.startSelectedMap());
    this.mustGet('btn-rules').addEventListener('click', () => this.openRules());
    this.mustGet('btn-rules-close').addEventListener('click', () => this.closeRules());
  }

  public setPortraitGuardVisible(visible: boolean): void {
    this.rotateOverlay.classList.toggle('hidden', !visible);
  }

  public syncMuteUI(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnMenuMute.textContent = muted ? Strings.menu.soundOffBtn : Strings.menu.soundOnBtn;
  }

  public showMenu(): void {
    this.refreshMenuStats();
    this.menuOverlay.classList.remove('hidden');
    this.mapsOverlay.classList.add('hidden');
    this.rulesOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.victoryOverlay.classList.add('hidden');
    this.gameoverOverlay.classList.add('hidden');
    this.shopOverlay.classList.add('hidden');
    this.hudControls.classList.add('hidden');
    this.touchControls.classList.add('hidden');
    this.hideSneezeQte();
  }

  public showPlaying(): void {
    this.menuOverlay.classList.add('hidden');
    this.mapsOverlay.classList.add('hidden');
    this.rulesOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.victoryOverlay.classList.add('hidden');
    this.gameoverOverlay.classList.add('hidden');
    this.shopOverlay.classList.add('hidden');
    this.hudControls.classList.remove('hidden');
    this.touchControls.classList.remove('hidden');
  }

  public showPaused(): void {
    this.pauseOverlay.classList.remove('hidden');
  }

  public showVictory(summary: {
    zoneName: string;
    targetMeters: number;
    clearBonusPoints: number;
    earnedPoints: number;
    nextLevelId: LevelId | null;
    newlyUnlocked: boolean;
  }): void {
    this.hudControls.classList.add('hidden');
    this.touchControls.classList.add('hidden');
    this.hideSneezeQte();

    this.vicTitleEl.textContent = Strings.victory.titleCleared(summary.zoneName);
    this.vicSubtitleEl.textContent = summary.newlyUnlocked
      ? Strings.victory.subtitleUnlocked
      : Strings.victory.subtitleClean;
    this.vicDistanceEl.textContent = Strings.units.meters(summary.targetMeters);
    this.vicBonusEl.textContent = Strings.units.pointsDelta(summary.clearBonusPoints);
    this.vicEarnedEl.textContent = Strings.units.pointsDelta(summary.earnedPoints);

    if (summary.nextLevelId) {
      const nextZone = getZoneById(summary.nextLevelId);
      this.vicNextEl.textContent = nextZone.shortName;
      this.btnNextLevel.textContent = Strings.victory.nextLevelBtn(nextZone.shortName);
      this.btnNextLevel.classList.remove('hidden');
    } else {
      this.vicNextEl.textContent = Strings.victory.allCleared;
      this.btnNextLevel.textContent = Strings.victory.playEndlessBtn;
      this.btnNextLevel.classList.remove('hidden');
    }

    this.victoryOverlay.classList.remove('hidden');
  }

  public showGameOver(summary: {
    distanceMeters: number;
    zoneName: string;
    earnedPoints: number;
    isNewBest: boolean;
  }): void {
    this.hudControls.classList.add('hidden');
    this.touchControls.classList.add('hidden');
    this.hideSneezeQte();

    this.goDistanceEl.textContent = Strings.units.meters(Math.floor(summary.distanceMeters));
    this.goZoneEl.textContent = summary.zoneName;
    this.goEarnedEl.textContent = Strings.units.pointsDelta(summary.earnedPoints);
    this.goBestEl.textContent = Strings.units.meters(this.storage.getBestDistance());
    this.goSubtitleEl.textContent = summary.isNewBest
      ? Strings.gameOver.subtitleNewBest
      : Strings.gameOver.subtitleDefault;

    this.gameoverOverlay.classList.remove('hidden');
  }

  public updateSprayButton(bottle: BottleSystem): void {
    const mode = bottle.isEmpty
      ? bottle.canShake
        ? 'shake'
        : 'spent'
      : bottle.isDoubleTapArmed
        ? 'combo'
        : 'spray';
    const sig = `${mode}:${bottle.puffs}:${bottle.maxPuffs}:${bottle.shakeTapCount}`;
    if (sig === this.lastSpraySignature) return;
    this.lastSpraySignature = sig;

    this.sprayBtn.classList.toggle('shake-mode', mode === 'shake');
    this.sprayBtn.classList.toggle('spent-mode', mode === 'spent');
    this.sprayBtn.classList.toggle('combo-ready', mode === 'combo');

    if (mode === 'shake') {
      this.sprayIconEl.textContent = '🫨';
      this.sprayTitleEl.textContent = Strings.touch.shakeTitle;
      this.spraySubEl.textContent = `${bottle.shakeTapCount}/${GameConfig.SHAKE_REQUIRED_TAPS}`;
    } else if (mode === 'spent') {
      this.sprayIconEl.textContent = '💨';
      this.sprayTitleEl.textContent = Strings.touch.emptyTitle;
      this.spraySubEl.textContent = Strings.touch.emptySub;
    } else if (mode === 'combo') {
      this.sprayIconEl.textContent = '⚡';
      this.sprayTitleEl.textContent = Strings.touch.comboTitle;
      this.spraySubEl.textContent = `${bottle.puffs}/${bottle.maxPuffs}`;
    } else {
      this.sprayIconEl.textContent = '💧';
      this.sprayTitleEl.textContent = Strings.touch.sprayTitle;
      this.spraySubEl.textContent = `${bottle.puffs}/${bottle.maxPuffs}`;
    }
  }

  public updateSneezeQte(active: boolean, taps: number, remainingRatio: number): void {
    if (!active) {
      this.hideSneezeQte();
      return;
    }
    this.qteBtn.classList.remove('hidden');
    const total = GameConfig.SNEEZE_QTE_REQUIRED_TAPS;
    let pips = '';
    for (let i = 0; i < total; i++) {
      pips += i < taps ? '●' : '○';
      if (i < total - 1) pips += ' ';
    }
    this.qtePipsEl.textContent = pips;
    this.qteBarEl.style.transform = `scaleX(${Math.max(0, Math.min(1, remainingRatio))})`;
  }

  public hideSneezeQte(): void {
    this.qteBtn.classList.add('hidden');
  }

  public openShop(): void {
    this.renderShop();
    this.shopOverlay.classList.remove('hidden');
  }

  public closeShop(): void {
    this.shopOverlay.classList.add('hidden');
    this.refreshMenuStats();
  }

  public openMaps(): void {
    this.pendingMapSelection = null;
    this.btnMapsStart.classList.add('hidden');
    this.renderMapsModal();
    this.mapsOverlay.classList.remove('hidden');
  }

  public closeMaps(): void {
    this.pendingMapSelection = null;
    this.btnMapsStart.classList.add('hidden');
    this.mapsOverlay.classList.add('hidden');
    this.refreshMenuStats();
  }

  private startSelectedMap(): void {
    if (!this.pendingMapSelection) return;
    this.handlers.onSelectMode(this.pendingMapSelection);
    this.mapsOverlay.classList.add('hidden');
    this.handlers.onPlay();
  }

  public openRules(): void {
    this.rulesOverlay.classList.remove('hidden');
  }

  public closeRules(): void {
    this.rulesOverlay.classList.add('hidden');
  }

  public refreshMenuStats(): void {
    this.menuBestEl.textContent = Strings.units.meters(this.storage.getBestDistance());
    this.menuCurrencyEl.textContent = `${this.storage.getCurrency()}`;
  }

  private renderMapsModal(): void {
    this.mapsGridEl.innerHTML = '';

    for (const zone of GameConfig.ZONES) {
      const unlocked = this.storage.isLevelUnlocked(zone.id);
      const completed = this.storage.isLevelCompleted(zone.id);
      const isSelected = this.pendingMapSelection === zone.id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `map-card${completed ? ' completed' : ''}${isSelected ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;

      const banner = document.createElement('div');
      banner.className = 'map-card-banner';
      banner.style.background = `linear-gradient(180deg, ${zone.skyTop} 0%, ${zone.skyBottom} 72%, ${zone.groundTop} 100%)`;

      if (completed) {
        const compPill = document.createElement('span');
        compPill.className = 'map-status-pill completed-pill';
        compPill.textContent = Strings.maps.completedBadge;
        banner.appendChild(compPill);
      }
      if (isSelected) {
        const selPill = document.createElement('span');
        selPill.className = 'map-status-pill selected-pill';
        selPill.textContent = Strings.maps.selectedBadge;
        banner.appendChild(selPill);
      } else if (!unlocked) {
        const lockPill = document.createElement('span');
        lockPill.className = 'map-status-pill locked-pill';
        lockPill.textContent = Strings.maps.lockedBadge;
        banner.appendChild(lockPill);
      }

      const body = document.createElement('div');
      body.className = 'map-card-body';
      body.innerHTML = `
        <span class="map-card-title">${zone.shortName}</span>
        <span class="map-card-meta">${
          unlocked
            ? `${Strings.menu.goalPrefix(zone.targetMeters)} • ${Strings.maps.bonusPrefix(zone.clearBonusPoints)}`
            : Strings.menu.lockedHint
        }</span>
      `;

      card.append(banner, body);
      card.addEventListener('click', () => {
        this.pendingMapSelection = zone.id;
        this.handlers.onSelectMode(zone.id);
        this.btnMapsStart.classList.remove('hidden');
        this.renderMapsModal();
      });
      this.mapsGridEl.appendChild(card);
    }

    // Endless Mode card
    const isEndlessSelected = this.pendingMapSelection === 'endless';
    const endlessCard = document.createElement('button');
    endlessCard.type = 'button';
    endlessCard.className = `map-card${isEndlessSelected ? ' selected' : ''}`;

    const endlessBanner = document.createElement('div');
    endlessBanner.className = 'map-card-banner';
    endlessBanner.style.background =
      'linear-gradient(135deg, #1d70b8 0%, #06b6d4 45%, #4c1d59 75%, #fb923c 100%)';
    if (isEndlessSelected) {
      const selPill = document.createElement('span');
      selPill.className = 'map-status-pill selected-pill';
      selPill.textContent = Strings.maps.selectedBadge;
      endlessBanner.appendChild(selPill);
    }

    const endlessBody = document.createElement('div');
    endlessBody.className = 'map-card-body';
    endlessBody.innerHTML = `
      <span class="map-card-title">${Strings.menu.endlessTitle}</span>
      <span class="map-card-meta">${Strings.maps.endlessDesc}</span>
    `;

    endlessCard.append(endlessBanner, endlessBody);
    endlessCard.addEventListener('click', () => {
      this.pendingMapSelection = 'endless';
      this.handlers.onSelectMode('endless');
      this.btnMapsStart.classList.remove('hidden');
      this.renderMapsModal();
    });
    this.mapsGridEl.appendChild(endlessCard);
  }

  private renderShop(): void {
    const currency = this.storage.getCurrency();
    this.shopCurrencyEl.textContent = `${currency}`;

    // Render folder-style category tabs (scalable, zero scrolling!)
    this.shopTabsEl.innerHTML = '';
    for (const tabId of SHOP_TAB_ORDER) {
      const tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.role = 'tab';
      tabBtn.setAttribute('aria-selected', String(this.activeShopTab === tabId));
      tabBtn.className = `shop-tab-btn${this.activeShopTab === tabId ? ' active' : ''}`;
      tabBtn.textContent = Strings.shop.tabs[tabId];
      tabBtn.addEventListener('click', () => {
        this.activeShopTab = tabId;
        this.renderShop();
      });
      this.shopTabsEl.appendChild(tabBtn);
    }

    this.shopTabGridEl.innerHTML = '';

    if (this.activeShopTab === 'dogs') {
      this.shopActiveHeadingEl.textContent = Strings.shop.dogsHeading;
      this.renderDogsTab(currency);
    } else if (this.activeShopTab === 'vehicles') {
      this.shopActiveHeadingEl.textContent = Strings.shop.vehiclesHeading;
      this.renderVehiclesTab(currency);
    } else if (this.activeShopTab === 'npcs') {
      this.shopActiveHeadingEl.textContent = Strings.shop.npcsHeading;
      this.renderNpcsTab(currency);
    } else if (this.activeShopTab === 'upgrades') {
      this.shopActiveHeadingEl.textContent = Strings.shop.upgradesHeading;
      this.renderUpgradesTab(currency);
    } else {
      this.shopActiveHeadingEl.textContent = Strings.shop.skinsHeading;
      this.renderSkinsTab(currency);
    }
  }

  private renderDogsTab(currency: number): void {
    for (const dog of GameConfig.DOGS) {
      const owned = this.storage.hasDog(dog.id);
      const active = this.storage.isDogActive(dog.id);
      const canAfford = currency >= dog.cost;

      const card = document.createElement('div');
      card.className = `shop-card${owned ? ' owned' : ''}${active ? ' equipped' : ''}`;

      const head = document.createElement('div');
      head.className = 'shop-card-top';
      head.innerHTML = `<span class="skin-swatch" style="background:${dog.swatch}"></span><h4>🐾 ${dog.name} (${dog.breed})</h4>`;

      const desc = document.createElement('p');
      desc.textContent = dog.description;

      const topWrap = document.createElement('div');
      topWrap.append(head, desc);

      const btn = document.createElement('button');
      btn.type = 'button';
      if (active) {
        btn.className = 'shop-action-btn equipped-btn';
        btn.textContent = Strings.shop.dogActiveBtn;
      } else if (owned) {
        btn.className = 'shop-action-btn equip-btn';
        btn.textContent = Strings.shop.dogBringBtn;
      } else {
        btn.className = 'shop-action-btn';
        btn.textContent = Strings.shop.dogAdoptBtn(dog.cost);
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => this.handleSelectDog(dog.id));

      card.append(topWrap, btn);
      this.shopTabGridEl.appendChild(card);
    }
  }

  private renderVehiclesTab(currency: number): void {
    const equippedVehicle = this.storage.getEquippedVehicle();
    for (const vehicle of GameConfig.VEHICLES) {
      const owned = this.storage.hasVehicle(vehicle.id);
      const active = equippedVehicle === vehicle.id;
      const canAfford = currency >= vehicle.cost;

      const card = document.createElement('div');
      card.className = `shop-card${owned ? ' owned' : ''}${active ? ' equipped' : ''}`;

      const head = document.createElement('div');
      head.className = 'shop-card-top';
      head.innerHTML = `<span class="skin-swatch" style="background:${vehicle.swatch}"></span><h4>${vehicle.name}</h4>`;

      const desc = document.createElement('p');
      desc.textContent = vehicle.description;

      const topWrap = document.createElement('div');
      topWrap.append(head, desc);

      const btn = document.createElement('button');
      btn.type = 'button';
      if (active) {
        btn.className = 'shop-action-btn equipped-btn';
        btn.textContent = Strings.shop.vehicleEquippedBtn;
      } else if (owned) {
        btn.className = 'shop-action-btn equip-btn';
        btn.textContent = Strings.shop.vehicleEquipBtn;
      } else {
        btn.className = 'shop-action-btn';
        btn.textContent = Strings.shop.vehicleBuyBtn(vehicle.cost);
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => this.handleSelectVehicle(vehicle.id));

      card.append(topWrap, btn);
      this.shopTabGridEl.appendChild(card);
    }
  }

  private renderNpcsTab(currency: number): void {
    for (const npc of GameConfig.SPECIAL_NPCS) {
      const owned = this.storage.hasSpecialNpc(npc.id);
      const active = this.storage.isSpecialNpcActive(npc.id);
      const canAfford = currency >= npc.cost;

      const card = document.createElement('div');
      card.className = `shop-card${owned ? ' owned' : ''}${active ? ' equipped' : ''}`;

      const head = document.createElement('div');
      head.className = 'shop-card-top';
      head.innerHTML = `<span class="skin-swatch" style="background:${npc.swatch}"></span><h4>🏁 ${npc.name}</h4>`;

      const desc = document.createElement('p');
      desc.textContent = npc.description;

      const topWrap = document.createElement('div');
      topWrap.append(head, desc);

      const btn = document.createElement('button');
      btn.type = 'button';
      if (active) {
        btn.className = 'shop-action-btn equipped-btn';
        btn.textContent = Strings.shop.npcActiveBtn;
      } else if (owned) {
        btn.className = 'shop-action-btn equip-btn';
        btn.textContent = Strings.shop.npcEnableBtn;
      } else {
        btn.className = 'shop-action-btn';
        btn.textContent = Strings.shop.npcBuyBtn(npc.cost);
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => this.handleSelectNpc(npc.id));

      card.append(topWrap, btn);
      this.shopTabGridEl.appendChild(card);
    }
  }

  private renderUpgradesTab(currency: number): void {
    for (const upg of GameConfig.UPGRADES) {
      const owned = this.storage.hasUpgrade(upg.id);
      const canAfford = currency >= upg.cost;

      const card = document.createElement('div');
      card.className = `shop-card${owned ? ' owned' : ''}`;

      const top = document.createElement('div');
      top.innerHTML = `<h4>${upg.name}</h4><p>${upg.description}</p>`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-action-btn${owned ? ' equipped-btn' : ''}`;
      btn.textContent = owned ? Strings.shop.upgradeOwnedBtn : Strings.shop.upgradeBuyBtn(upg.cost);
      btn.disabled = owned || !canAfford;
      btn.addEventListener('click', () => this.handleBuyUpgrade(upg.id));

      card.append(top, btn);
      this.shopTabGridEl.appendChild(card);
    }
  }

  private renderSkinsTab(currency: number): void {
    const equipped = this.storage.getEquippedSkin();
    for (const skin of GameConfig.SKINS) {
      const owned = this.storage.hasSkin(skin.id);
      const isEquipped = equipped === skin.id;
      const canAfford = currency >= skin.cost;

      const card = document.createElement('div');
      card.className = `shop-card${owned ? ' owned' : ''}${isEquipped ? ' equipped' : ''}`;

      const head = document.createElement('div');
      head.className = 'shop-card-top';
      head.innerHTML = `<span class="skin-swatch" style="background:${skin.swatch}"></span><h4>${skin.name}</h4>`;

      const desc = document.createElement('p');
      desc.textContent = skin.description;

      const topWrap = document.createElement('div');
      topWrap.append(head, desc);

      const btn = document.createElement('button');
      btn.type = 'button';
      if (isEquipped) {
        btn.className = 'shop-action-btn equipped-btn';
        btn.textContent = Strings.shop.skinEquippedBtn;
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'shop-action-btn equip-btn';
        btn.textContent = Strings.shop.skinEquipBtn;
      } else {
        btn.className = 'shop-action-btn';
        btn.textContent = Strings.shop.skinUnlockBtn(skin.cost);
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => this.handleSelectSkin(skin.id));

      card.append(topWrap, btn);
      this.shopTabGridEl.appendChild(card);
    }
  }

  private handleSelectDog(id: DogId): void {
    if (this.storage.buyOrToggleDog(id)) {
      this.handlers.onShopChanged();
      this.renderShop();
    }
  }

  private handleSelectVehicle(id: PurchasableVehicleId): void {
    if (this.storage.buyOrToggleVehicle(id)) {
      this.handlers.onShopChanged();
      this.renderShop();
    }
  }

  private handleSelectNpc(id: SpecialNpcId): void {
    if (this.storage.buyOrToggleSpecialNpc(id)) {
      this.handlers.onShopChanged();
      this.renderShop();
    }
  }

  private handleBuyUpgrade(id: UpgradeId): void {
    if (this.storage.buyUpgrade(id)) {
      this.handlers.onShopChanged();
      this.renderShop();
    }
  }

  private handleSelectSkin(id: SkinId): void {
    if (this.storage.buyOrEquipSkin(id)) {
      this.handlers.onShopChanged();
      this.renderShop();
    }
  }
}
