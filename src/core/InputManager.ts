import { GameConfig } from '../config/GameConfig';

export interface InputCallbacks {
  onJumpPress: () => void;
  onJumpRelease: () => void;
  onDuckStart: () => void;
  onDuckEnd: () => void;
  onSprayPress: () => void;
  onQteTap: () => void;
  onPauseToggle: () => void;
}

/**
 * Unified zero-delay mobile Pointer Events + Desktop Keyboard input handler.
 * - Left half of screen: tap/hold = variable jump; swipe down = fast-fall / duck.
 * - Bottom-right SPRAY/SHAKE button & QTE button: bound via pointerdown.
 * - Desktop keyboard: Space/W/Up = jump, S/Down = duck/fast-fall, E/Shift/Enter = spray/shake, F/Q = QTE, Esc/P = pause.
 */
export class InputManager {
  private readonly canvas: HTMLCanvasElement;
  private readonly sprayBtn: HTMLButtonElement;
  private readonly qteBtn: HTMLButtonElement;
  private readonly callbacks: InputCallbacks;

  private activeLeftPointerId: number | null = null;
  private leftStartY = 0;
  private leftSwipedDown = false;
  private isJumpKeyHeld = false;
  private isDuckKeyHeld = false;

  constructor(
    canvas: HTMLCanvasElement,
    sprayBtn: HTMLButtonElement,
    qteBtn: HTMLButtonElement,
    callbacks: InputCallbacks
  ) {
    this.canvas = canvas;
    this.sprayBtn = sprayBtn;
    this.qteBtn = qteBtn;
    this.callbacks = callbacks;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown, { passive: false });
    window.addEventListener('pointermove', this.handleWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', this.handleWindowPointerUp);
    window.addEventListener('pointercancel', this.handleWindowPointerUp);

    this.sprayBtn.addEventListener('pointerdown', this.handleSprayPointerDown, { passive: false });
    this.qteBtn.addEventListener('pointerdown', this.handleQtePointerDown, { passive: false });

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    window.removeEventListener('pointermove', this.handleWindowPointerMove);
    window.removeEventListener('pointerup', this.handleWindowPointerUp);
    window.removeEventListener('pointercancel', this.handleWindowPointerUp);

    this.sprayBtn.removeEventListener('pointerdown', this.handleSprayPointerDown);
    this.qteBtn.removeEventListener('pointerdown', this.handleQtePointerDown);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private readonly handleCanvasPointerDown = (e: PointerEvent): void => {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const relX = e.clientX - rect.left;

    // Left 65% of screen handles jump / swipe-down duck so thumb placement is forgiving
    if (relX <= rect.width * 0.65) {
      if (this.activeLeftPointerId === null) {
        this.activeLeftPointerId = e.pointerId;
        this.leftStartY = e.clientY;
        this.leftSwipedDown = false;
        this.callbacks.onJumpPress();
      }
    }
  };

  private readonly handleWindowPointerMove = (e: PointerEvent): void => {
    if (this.activeLeftPointerId === null || e.pointerId !== this.activeLeftPointerId) return;

    const dy = e.clientY - this.leftStartY;
    if (!this.leftSwipedDown && dy >= GameConfig.SWIPE_DOWN_THRESHOLD_PX) {
      this.leftSwipedDown = true;
      this.callbacks.onJumpRelease();
      this.callbacks.onDuckStart();
    }
  };

  private readonly handleWindowPointerUp = (e: PointerEvent): void => {
    if (this.activeLeftPointerId === null || e.pointerId !== this.activeLeftPointerId) return;

    this.activeLeftPointerId = null;
    if (this.leftSwipedDown) {
      this.leftSwipedDown = false;
      this.callbacks.onDuckEnd();
    } else {
      this.callbacks.onJumpRelease();
    }
  };

  private readonly handleSprayPointerDown = (e: PointerEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    this.callbacks.onSprayPress();
  };

  private readonly handleQtePointerDown = (e: PointerEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    this.callbacks.onQteTap();
  };

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;

    switch (e.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        e.preventDefault();
        this.isJumpKeyHeld = true;
        this.callbacks.onJumpPress();
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this.isDuckKeyHeld = true;
        this.callbacks.onDuckStart();
        break;
      case 'KeyE':
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'Enter':
        e.preventDefault();
        this.callbacks.onSprayPress();
        break;
      case 'KeyF':
      case 'KeyQ':
        e.preventDefault();
        this.callbacks.onQteTap();
        break;
      case 'Escape':
      case 'KeyP':
        e.preventDefault();
        this.callbacks.onPauseToggle();
        break;
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        if (this.isJumpKeyHeld) {
          this.isJumpKeyHeld = false;
          this.callbacks.onJumpRelease();
        }
        break;
      case 'ArrowDown':
      case 'KeyS':
        if (this.isDuckKeyHeld) {
          this.isDuckKeyHeld = false;
          this.callbacks.onDuckEnd();
        }
        break;
    }
  };
}
