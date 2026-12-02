/**
 * Keyboard + mouse input and Pointer Lock management.
 * Uses KeyboardEvent.code (physical keys) so AZERTY (ZQSD) and QWERTY (WASD)
 * are both supported automatically. Explicit aliases are added for safety.
 */
const FORWARD = ['KeyW', 'KeyZ', 'ArrowUp'];
const BACKWARD = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'KeyQ', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const SPRINT = ['ShiftLeft', 'ShiftRight'];
const JUMP = ['Space'];

export class Controls {
  constructor(domElement, { onEscape, onLockChange, onLockError } = {}) {
    this.domElement = domElement;
    this.onEscape = onEscape;
    this.onLockChange = onLockChange;
    this.onLockError = onLockError;

    this.keys = new Set();
    this.mouseDelta = { x: 0, y: 0 };
    this.locked = false;
    this.jumpRequested = false;

    this._mouseDeltaOut = { x: 0, y: 0 };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onPointerLockChange = this._onPointerLockChange.bind(this);
    this._onPointerLockError = this._onPointerLockError.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('pointerlockerror', this._onPointerLockError);
  }

  // ---------------- Derived input state ----------------
  get forward() {
    return FORWARD.some((code) => this.keys.has(code));
  }

  get backward() {
    return BACKWARD.some((code) => this.keys.has(code));
  }

  get left() {
    return LEFT.some((code) => this.keys.has(code));
  }

  get right() {
    return RIGHT.some((code) => this.keys.has(code));
  }

  get sprinting() {
    return SPRINT.some((code) => this.keys.has(code));
  }

  consumeJump() {
    if (!this.jumpRequested) return false;
    this.jumpRequested = false;
    return true;
  }

  consumeMouseDelta() {
    this._mouseDeltaOut.x = this.mouseDelta.x;
    this._mouseDeltaOut.y = this.mouseDelta.y;
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
    return this._mouseDeltaOut;
  }

  // ---------------- Pointer lock ----------------
  requestLock() {
    if (this.locked) return;
    const el = this.domElement;
    if (!el || typeof el.requestPointerLock !== 'function') return;
    try {
      const result = el.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (err) {
      /* pointerlockerror will fire if supported */
    }
  }

  releaseLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  reset() {
    this.keys.clear();
    this.jumpRequested = false;
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
  }

  // ---------------- Handlers ----------------
  _onKeyDown(event) {
    if (event.code === 'Space' && this.locked) event.preventDefault();
    if (event.code.startsWith('Arrow') && this.locked) event.preventDefault();

    this.keys.add(event.code);

    if (!event.repeat && JUMP.includes(event.code)) {
      this.jumpRequested = true;
    }
    if (event.code === 'Escape' && this.onEscape) {
      this.onEscape();
    }
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  _onBlur() {
    this.reset();
  }

  _onMouseMove(event) {
    if (!this.locked) return;
    const dx = event.movementX || 0;
    const dy = event.movementY || 0;
    // Guard against absurd spikes (some browsers report huge values on lock).
    this.mouseDelta.x += Math.max(-250, Math.min(250, dx));
    this.mouseDelta.y += Math.max(-250, Math.min(250, dy));
  }

  _onPointerLockChange() {
    this.locked = document.pointerLockElement === this.domElement;
    if (!this.locked) this.reset();
    if (this.onLockChange) this.onLockChange(this.locked);
  }

  _onPointerLockError() {
    this.locked = false;
    if (this.onLockError) this.onLockError();
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    document.removeEventListener('pointerlockerror', this._onPointerLockError);
  }
}