/**
 * Frame-rate independent loop.
 * - Clamps delta time to avoid physics explosions after a tab switch.
 * - Supports a "paused" mode that suspends simulation but keeps rendering.
 */
export class GameLoop {
  constructor(callback) {
    this.callback = callback;
    this.running = false;
    this.paused = false;
    this.elapsed = 0;
    this.lastTime = 0;
    this._rafId = 0;

    this._tick = this._tick.bind(this);
    this._onVisibility = this._onVisibility.bind(this);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._rafId);
  }

  setPaused(paused) {
    this.paused = paused;
    this.lastTime = performance.now();
  }

  _onVisibility() {
    // Reset the clock so the first frame after refocus has a sane delta.
    this.lastTime = performance.now();
  }

  _tick(now) {
    if (!this.running) return;
    this._rafId = requestAnimationFrame(this._tick);

    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.1) dt = 0.1; // 100 ms max step

    if (!this.paused) this.elapsed += dt;

    this.callback(dt, this.elapsed, this.paused);
  }

  dispose() {
    this.stop();
    document.removeEventListener('visibilitychange', this._onVisibility);
  }
}