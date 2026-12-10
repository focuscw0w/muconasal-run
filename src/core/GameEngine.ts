import {
  GameConfig,
  getNextLevel,
  getZoneById,
  type AudioKey,
  type LevelId,
  type PlayModeId,
} from '../config/GameConfig';
import { Strings } from '../config/Strings';
import { AudioManager } from './AudioManager';
import { InputManager } from './InputManager';
import { StorageManager } from './StorageManager';
import { DogCompanion } from '../entities/DogCompanion';
import { Player, type PlayerEventSink } from '../entities/Player';
import { BottleSystem } from '../systems/BottleSystem';
import { BreathingSystem } from '../systems/BreathingSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { ParallaxRenderer } from '../systems/ParallaxRenderer';
import { SpawnerSystem } from '../systems/SpawnerSystem';
import { HudRenderer } from '../ui/HudRenderer';
import { OverlayManager } from '../ui/OverlayManager';

export type GameState = 'menu' | 'playing' | 'paused' | 'victory' | 'gameover';

/**
 * Core game engine running a frame-rate independent delta-time RAF loop.
 * Orchestrates systems, immune DogCompanions (Benny & Max), level/biome progression,
 * and polymorphic entities with zero entity-type switch statements.
 */
export class GameEngine implements PlayerEventSink {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  public readonly storage: StorageManager;
  public readonly audio: AudioManager;
  public readonly breathing: BreathingSystem;
  public readonly bottle: BottleSystem;
  public readonly player: Player;
  public readonly parallax: ParallaxRenderer;
  public readonly spawner: SpawnerSystem;
  public readonly collisions: CollisionSystem;
  public readonly hud: HudRenderer;
  public readonly overlays: OverlayManager;
  private readonly input: InputManager;

  public state: GameState = 'menu';
  public distanceMeters = 0;
  public goldenTissues = 0;

  private readonly activeDogs: DogCompanion[] = [];
  private activeMode: PlayModeId = 'crete';
  private lockedLevelId: LevelId | null = 'crete';
  private levelTargetMeters: number | null = GameConfig.ZONES[0]!.targetMeters;

  private rafId = 0;
  private lastTimestamp = 0;
  private currentZoneId: LevelId = GameConfig.ZONES[0]!.id;
  private screenShakeIntensity = 0;
  private portraitPaused = false;

  // Sneeze QTE state (1.5s, 3 taps to cancel)
  private qteActive = false;
  private qteTimer = 0;
  private qteTaps = 0;

  // Canvas logical-to-device transform cached on resize
  private renderScale = 1;
  private offsetX = 0;
  private offsetY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('HTML5 Canvas 2D context is not available.');
    }
    this.ctx = context;

    this.storage = new StorageManager();
    this.audio = new AudioManager(this.storage.isMuted());
    this.breathing = new BreathingSystem();
    this.bottle = new BottleSystem();
    this.player = new Player(this.breathing, this.bottle, this);
    this.parallax = new ParallaxRenderer();
    this.spawner = new SpawnerSystem();
    this.collisions = new CollisionSystem();
    this.hud = new HudRenderer();

    this.overlays = new OverlayManager(this.storage, {
      onPlay: () => this.startRun(),
      onRetry: () => this.startRun(),
      onNextLevel: () => this.advanceToNextLevelAndPlay(),
      onResume: () => this.resumeGame(),
      onReturnToMenu: () => this.returnToMenu(),
      onPauseClick: () => this.togglePause(),
      onToggleMute: () => this.toggleMute(),
      onSelectMode: (mode) => this.selectMode(mode),
      onShopChanged: () => this.syncPlayerWithStorage(),
    });

    this.input = new InputManager(
      this.canvas,
      this.overlays.sprayBtn,
      this.overlays.qteBtn,
      {
        onJumpPress: () => {
          if (this.state === 'playing') this.player.startJump();
        },
        onJumpRelease: () => {
          if (this.state === 'playing') this.player.releaseJump();
        },
        onDuckStart: () => {
          if (this.state === 'playing') this.player.startDuck();
        },
        onDuckEnd: () => {
          if (this.state === 'playing') this.player.endDuck();
        },
        onSprayPress: () => {
          if (this.state === 'playing') this.handleSprayPress();
        },
        onQteTap: () => {
          if (this.state === 'playing') this.handleQteTap();
        },
        onPauseToggle: () => {
          if (this.state === 'playing' || this.state === 'paused') {
            this.togglePause();
          }
        },
      }
    );

    this.selectMode(this.storage.getSelectedMode());
    this.syncPlayerWithStorage();
    this.overlays.showMenu();
  }

  public start(): void {
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.input.dispose();
  }

  public handleResize(viewportWidth: number, viewportHeight: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, GameConfig.MAX_DPR);
    this.canvas.width = Math.max(1, Math.floor(viewportWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(viewportHeight * dpr));

    const scaleX = this.canvas.width / GameConfig.CANVAS_WIDTH;
    const scaleY = this.canvas.height / GameConfig.CANVAS_HEIGHT;
    this.renderScale = Math.min(scaleX, scaleY);
    this.offsetX = (this.canvas.width - GameConfig.CANVAS_WIDTH * this.renderScale) * 0.5;
    this.offsetY = (this.canvas.height - GameConfig.CANVAS_HEIGHT * this.renderScale) * 0.5;

    const isPortrait = viewportHeight > viewportWidth;
    this.overlays.setPortraitGuardVisible(isPortrait);

    if (isPortrait && this.state === 'playing') {
      this.portraitPaused = true;
      this.state = 'paused';
    } else if (!isPortrait && this.portraitPaused && this.state === 'paused') {
      this.portraitPaused = false;
      this.state = 'playing';
      this.lastTimestamp = performance.now();
    }
  }

  public selectMode(mode: PlayModeId): void {
    if (!this.storage.setSelectedMode(mode)) return;
    this.activeMode = mode;
    if (mode === 'endless') {
      this.lockedLevelId = null;
      this.levelTargetMeters = null;
      this.currentZoneId = GameConfig.ZONES[0]!.id;
    } else {
      const zone = getZoneById(mode);
      this.lockedLevelId = zone.id;
      this.levelTargetMeters = zone.targetMeters;
      this.currentZoneId = zone.id;
    }
  }

  public startRun(): void {
    this.audio.unlock();

    this.distanceMeters = 0;
    this.goldenTissues = 0;
    this.screenShakeIntensity = 0;
    this.qteActive = false;
    this.qteTimer = 0;
    this.qteTaps = 0;

    const save = this.storage.getData();
    this.selectMode(save.selectedMode);

    this.breathing.reset();
    this.bottle.reset(save.upgrades);
    this.player.reset();
    this.player.setSkin(save.equippedSkin);
    this.player.setVehicle(save.equippedVehicle, save.activeDogs);
    this.rebuildActiveDogs();
    this.parallax.reset();
    this.spawner.reset();
    this.hud.reset();

    this.audio.setCongestionLevel(0);
    this.state = 'playing';
    this.overlays.showPlaying();
    this.overlays.updateSprayButton(this.bottle);

    const startZone = this.parallax.getZoneAtDistance(0, this.lockedLevelId);
    this.currentZoneId = startZone.id;
    const bannerLabel =
      this.levelTargetMeters !== null
        ? Strings.hud.levelBanner(startZone.levelNumber, startZone.name, this.levelTargetMeters)
        : Strings.hud.endlessBanner(startZone.name);
    this.hud.showZoneBanner(bannerLabel);

    if (this.activeDogs.length > 0) {
      this.audio.play('bark');
    }

    this.lastTimestamp = performance.now();
  }

  public advanceToNextLevelAndPlay(): void {
    if (this.lockedLevelId) {
      const next = getNextLevel(this.lockedLevelId);
      this.selectMode(next ? next.id : 'endless');
    }
    this.startRun();
  }

  public togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.overlays.showPaused();
    } else if (this.state === 'paused' && !this.portraitPaused) {
      this.resumeGame();
    }
  }

  public resumeGame(): void {
    if (this.state !== 'paused') return;
    this.portraitPaused = false;
    this.state = 'playing';
    this.overlays.showPlaying();
    this.lastTimestamp = performance.now();
  }

  public returnToMenu(): void {
    this.state = 'menu';
    this.qteActive = false;
    this.screenShakeIntensity = 0;
    this.audio.setCongestionLevel(0);
    this.player.reset();
    this.player.setSkin(this.storage.getEquippedSkin());
    this.player.setVehicle(this.storage.getEquippedVehicle(), this.storage.getActiveDogs());
    this.rebuildActiveDogs();
    this.overlays.showMenu();
  }

  public toggleMute(): void {
    const nextMuted = !this.audio.isMuted();
    this.audio.setMuted(nextMuted);
    this.storage.setMuted(nextMuted);
    this.overlays.syncMuteUI(nextMuted);
  }

  private syncPlayerWithStorage(): void {
    this.player.setSkin(this.storage.getEquippedSkin());
    this.player.setVehicle(this.storage.getEquippedVehicle(), this.storage.getActiveDogs());
    this.rebuildActiveDogs();
    this.overlays.refreshMenuStats();
  }

  private rebuildActiveDogs(): void {
    this.activeDogs.length = 0;
    // When driving a vehicle, Benny & Max ride inside the car with their heads popping out!
    if (this.storage.getEquippedVehicle() !== 'none') {
      return;
    }
    const ids = this.storage.getActiveDogs();
    for (let i = 0; i < ids.length; i++) {
      this.activeDogs.push(new DogCompanion(ids[i]!));
    }
  }

  private handleSprayPress(): void {
    const result = this.bottle.triggerPress(this.breathing);

    if (result.type === 'spray') {
      this.player.triggerSprayAnim();
      this.audio.play('spray');
      if (result.outcome.quality === 'smart') {
        this.showCallout(
          Strings.callouts.smartSpray(result.outcome.airAdded),
          this.player.x + 24,
          this.player.y - 16,
          '#5eead4'
        );
      } else if (result.outcome.quality === 'panic') {
        this.showCallout(
          Strings.callouts.panicSpray(result.outcome.toleranceAdded.toFixed(2)),
          this.player.x + 24,
          this.player.y - 16,
          '#fbbf24'
        );
      } else {
        this.showCallout(
          Strings.callouts.normalSpray(result.outcome.airAdded),
          this.player.x + 24,
          this.player.y - 16,
          '#e0f2fe'
        );
      }
    } else if (result.type === 'doubleNostrilCombo') {
      this.player.activateDoubleNostrilDash();
    } else if (result.type === 'shakeProgress') {
      this.audio.play('rattle');
      this.triggerScreenShake(3);
      this.showCallout(
        Strings.callouts.shakeProgress(result.taps, result.required),
        this.player.x + 24,
        this.player.y - 12,
        '#fde047'
      );
    } else if (result.type === 'desperationSputter') {
      this.audio.play('spray');
      this.player.triggerSprayAnim();
      this.showCallout(
        Strings.callouts.desperationSputter(GameConfig.SHAKE_AIR_RECOVERY),
        this.player.x + 24,
        this.player.y - 16,
        '#fde047'
      );
    } else {
      this.audio.play('rattle');
      this.showCallout(Strings.callouts.boneDry, this.player.x + 24, this.player.y - 12, '#94a3b8');
    }

    this.overlays.updateSprayButton(this.bottle);
  }

  private handleQteTap(): void {
    if (!this.qteActive) return;
    this.qteTaps += 1;
    this.audio.play('sniff');

    if (this.qteTaps >= GameConfig.SNEEZE_QTE_REQUIRED_TAPS) {
      this.qteActive = false;
      this.overlays.hideSneezeQte();
      this.showCallout(Strings.callouts.sneezeHeldIn, this.player.x + 24, this.player.y - 16, '#5eead4');
    } else {
      this.overlays.updateSneezeQte(
        true,
        this.qteTaps,
        this.qteTimer / GameConfig.SNEEZE_QTE_DURATION
      );
    }
  }

  // --- PlayerEventSink implementation ---

  public playSound(key: AudioKey): void {
    this.audio.play(key);
  }

  public spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed?: number,
    gravity?: number
  ): void {
    this.spawner.spawnParticles(x, y, count, color, speed, gravity);
  }

  public showCallout(text: string, x: number, y: number, color = '#ffffff'): void {
    this.hud.showCallout(text, x, y, color);
  }

  public triggerSneezeQte(): void {
    if (this.qteActive) return;
    this.qteActive = true;
    this.qteTimer = GameConfig.SNEEZE_QTE_DURATION;
    this.qteTaps = 0;
    this.audio.play('sniff');
    this.overlays.updateSneezeQte(true, 0, 1);
  }

  public addGoldenTissue(): void {
    this.goldenTissues += 1;
  }

  public triggerScreenShake(intensity: number): void {
    this.screenShakeIntensity = Math.max(this.screenShakeIntensity, intensity);
  }

  public notifyDogsCelebrate(): void {
    for (let i = 0; i < this.activeDogs.length; i++) {
      this.activeDogs[i]!.celebrate();
    }
  }

  // --- Main Loop ---

  private readonly loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.max(0, Math.min(rawDt, GameConfig.MAX_DT));

    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'menu') {
      const idleSpeed = GameConfig.BASE_RUN_SPEED * 0.35;
      this.parallax.update(dt, idleSpeed);
      this.player.update(dt, idleSpeed);
      for (let i = 0; i < this.activeDogs.length; i++) {
        this.activeDogs[i]!.updateCompanion(dt, idleSpeed, this.player.x, []);
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private updatePlaying(dt: number): void {
    this.breathing.update(dt, this.distanceMeters);
    this.bottle.update(dt);
    this.audio.setCongestionLevel(this.breathing.congestionIntensity);

    // Instant Game Over as soon as air hits 0%
    if (this.breathing.isSuffocated) {
      this.triggerGameOver();
      return;
    }

    const baseSpeed = Math.min(
      GameConfig.MAX_RUN_SPEED,
      GameConfig.BASE_RUN_SPEED + this.distanceMeters * GameConfig.SPEED_INCREASE_PER_METER
    );
    const worldSpeed = baseSpeed * this.player.getSpeedMultiplier();
    this.distanceMeters += (worldSpeed * dt) / GameConfig.PIXELS_PER_METER;

    // Check Level Goal Victory
    if (
      this.lockedLevelId !== null &&
      this.levelTargetMeters !== null &&
      this.distanceMeters >= this.levelTargetMeters
    ) {
      this.triggerLevelComplete(this.lockedLevelId);
      return;
    }

    // Detect Commute Zone transitions (in Endless mode)
    const zone = this.parallax.getZoneAtDistance(this.distanceMeters, this.lockedLevelId);
    if (zone.id !== this.currentZoneId) {
      this.currentZoneId = zone.id;
      this.hud.showZoneBanner(Strings.hud.enteringZoneBanner(zone.name));
    }

    if (this.qteActive) {
      this.qteTimer -= dt;
      if (this.qteTimer <= 0) {
        this.qteActive = false;
        this.overlays.hideSneezeQte();
        this.player.applySneezeFailure();
      } else {
        this.overlays.updateSneezeQte(
          true,
          this.qteTaps,
          this.qteTimer / GameConfig.SNEEZE_QTE_DURATION
        );
      }
    }

    this.parallax.update(dt, worldSpeed);
    this.player.update(dt, worldSpeed);
    this.spawner.update(
      dt,
      worldSpeed,
      this.distanceMeters,
      this.bottle.puffs,
      zone.id,
      this.storage.isSpecialNpcActive('verstappen')
    );

    // Update immune dog companions (never checked for damage in CollisionSystem!)
    for (let i = 0; i < this.activeDogs.length; i++) {
      this.activeDogs[i]!.updateCompanion(
        dt,
        worldSpeed,
        this.player.x,
        this.spawner.activeHazards
      );
    }

    this.collisions.checkCollisions(
      this.player,
      this.spawner.activeHazards,
      this.spawner.activePickups,
      this.spawner.activeNpcs
    );

    // Also catch instant 0% death caused directly by a hazard hit on this exact frame
    if (this.breathing.isSuffocated) {
      this.triggerGameOver();
      return;
    }

    this.hud.update(dt);
    this.overlays.updateSprayButton(this.bottle);

    if (this.screenShakeIntensity > 0) {
      this.screenShakeIntensity = Math.max(0, this.screenShakeIntensity - dt * 22);
    }
  }

  private triggerLevelComplete(levelId: LevelId): void {
    this.state = 'victory';
    this.qteActive = false;
    this.screenShakeIntensity = 0;
    this.audio.setCongestionLevel(0);
    this.audio.play('levelComplete');
    if (this.activeDogs.length > 0) {
      this.audio.play('bark');
      this.notifyDogsCelebrate();
    }

    const zone = getZoneById(levelId);
    const newlyUnlockedId = this.storage.completeLevel(levelId);
    const nextZone = getNextLevel(levelId);
    const { earnedPoints } = this.storage.recordRun(
      zone.targetMeters,
      this.goldenTissues,
      zone.clearBonusPoints
    );

    this.overlays.showVictory({
      zoneName: zone.name,
      targetMeters: zone.targetMeters,
      clearBonusPoints: zone.clearBonusPoints,
      earnedPoints,
      nextLevelId: nextZone ? nextZone.id : null,
      newlyUnlocked: newlyUnlockedId !== null,
    });
  }

  private triggerGameOver(): void {
    this.state = 'gameover';
    this.qteActive = false;
    this.screenShakeIntensity = 0;
    this.audio.play('gameOver');

    const zone = this.parallax.getZoneAtDistance(this.distanceMeters, this.lockedLevelId);
    const { earnedPoints, isNewBest } = this.storage.recordRun(
      this.distanceMeters,
      this.goldenTissues
    );

    this.overlays.showGameOver({
      distanceMeters: this.distanceMeters,
      zoneName:
        this.activeMode === 'endless' ? Strings.gameOver.endlessSuffix(zone.name) : zone.name,
      earnedPoints,
      isNewBest,
    });
  }

  private render(): void {
    const ctx = this.ctx;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2b1a10';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Only apply screen shake during active gameplay (never while a modal is open!)
    const allowShake = this.state === 'playing' && this.screenShakeIntensity > 0;
    const shakeX = allowShake ? (Math.random() - 0.5) * this.screenShakeIntensity * 2 : 0;
    const shakeY = allowShake ? (Math.random() - 0.5) * this.screenShakeIntensity * 2 : 0;

    ctx.setTransform(
      this.renderScale,
      0,
      0,
      this.renderScale,
      this.offsetX + shakeX * this.renderScale,
      this.offsetY + shakeY * this.renderScale
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);
    ctx.clip();

    // 1. Parallax commute world (locked to level biome or transitioning in Endless)
    this.parallax.renderBackground(ctx, this.distanceMeters, this.lockedLevelId);

    // 2. Active NPCs, Hazards, Pickups
    const npcs = this.spawner.activeNpcs;
    for (let i = 0; i < npcs.length; i++) {
      npcs[i]!.render(ctx);
    }

    const hazards = this.spawner.activeHazards;
    for (let i = 0; i < hazards.length; i++) {
      hazards[i]!.render(ctx);
    }

    const pickups = this.spawner.activePickups;
    for (let i = 0; i < pickups.length; i++) {
      pickups[i]!.render(ctx);
    }

    // 3. Player & Immune Running Dogs (Benny & Max)
    this.player.render(ctx);
    for (let i = 0; i < this.activeDogs.length; i++) {
      this.activeDogs[i]!.render(ctx);
    }

    // 4. Particles
    const particles = this.spawner.activeParticles;
    for (let i = 0; i < particles.length; i++) {
      particles[i]!.render(ctx);
    }

    // 5. Pre-baked Congestion Fog Vignette
    if (this.state === 'playing' || this.state === 'gameover') {
      this.parallax.renderCongestionFog(ctx, this.breathing.congestionIntensity);
    }

    // 6. Canvas HUD
    if (this.state === 'playing' || this.state === 'paused') {
      const zone = this.parallax.getZoneAtDistance(this.distanceMeters, this.lockedLevelId);
      this.hud.render(
        ctx,
        this.player,
        this.distanceMeters,
        this.goldenTissues,
        zone.name,
        this.levelTargetMeters
      );
    }

    ctx.restore();
  }
}
