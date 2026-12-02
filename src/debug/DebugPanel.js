/**
 * Developer overlay (F3).
 *
 * Reads real values from game / player / world on every refresh tick and
 * exposes live tuning + test toggles. Zero hardcoded display values.
 */
export class DebugPanel {
  constructor({ game, player, world, hud }) {
    this.game = game;
    this.player = player;
    this.world = world;
    this.hud = hud;

    this.root = document.getElementById('debug-panel');
    this.visible = false;

    // FPS tracking (always active, even when panel is hidden)
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._fps = 0;
    this._frameMs = 0;

    // DOM update throttle (~10 Hz)
    this._domTimer = 0;

    this._buildUI();
    this._wireEvents();
    this._cache = {};
    this.root.querySelectorAll('[data-k]').forEach((el) => {
      this._cache[el.dataset.k] = el;
    });
    this._toggles = {};
    this.root.querySelectorAll('[data-t]').forEach((el) => {
      this._toggles[el.dataset.t] = el;
    });
    this._sliders = {};
    this.root.querySelectorAll('[data-s]').forEach((el) => {
      this._sliders[el.dataset.s] = el;
    });

    this._syncSlidersFromGame();
  }

  // ------------------------------------------------------------------
  // UI construction
  // ------------------------------------------------------------------
  _buildUI() {
    this.root.innerHTML = `
      <div class="debug-header">
        <span class="debug-title">DEBUG · F3</span>
        <button class="debug-close" type="button" data-act="close" aria-label="Close debug panel">×</button>
      </div>

      <section class="debug-section">
        <h3>Performance</h3>
        <div class="debug-row"><span>FPS</span><span data-k="fps">--</span></div>
        <div class="debug-row"><span>Frame</span><span data-k="frame">--</span></div>
        <div class="debug-row"><span>Draw calls</span><span data-k="calls">--</span></div>
        <div class="debug-row"><span>Triangles</span><span data-k="tris">--</span></div>
      </section>

      <section class="debug-section">
        <h3>Player</h3>
        <div class="debug-row"><span>Position</span><span data-k="pos">--</span></div>
        <div class="debug-row"><span>Speed</span><span data-k="speed">--</span></div>
        <div class="debug-row"><span>State</span><span data-k="pstate">--</span></div>
        <div class="debug-row"><span>Grounded</span><span data-k="grounded">--</span></div>
        <div class="debug-row"><span>Yaw / Pitch</span><span data-k="rot">--</span></div>
      </section>

      <section class="debug-section">
        <h3>Game</h3>
        <div class="debug-row"><span>State</span><span data-k="gstate">--</span></div>
        <div class="debug-row"><span>Elapsed</span><span data-k="elapsed">--</span></div>
        <div class="debug-row"><span>Pointer Lock</span><span data-k="lock">--</span></div>
        <div class="debug-row"><span>Quality</span><span data-k="quality">--</span></div>
      </section>

      <section class="debug-section">
        <h3>Visualizers</h3>
        <label class="debug-toggle"><input type="checkbox" data-t="axes" />World axes</label>
        <label class="debug-toggle"><input type="checkbox" data-t="grid" />Grid</label>
        <label class="debug-toggle"><input type="checkbox" data-t="collision" />Collision capsule</label>
        <label class="debug-toggle"><input type="checkbox" data-t="hud" checked />HUD visible</label>
      </section>

      <section class="debug-section">
        <h3>Tuning</h3>
        <label class="debug-slider">
          <span>Walk speed</span>
          <input type="range" min="1" max="15" step="0.5" data-s="walk" />
          <output data-k="walkOut">--</output>
        </label>
        <label class="debug-slider">
          <span>Sprint speed</span>
          <input type="range" min="2" max="30" step="0.5" data-s="sprint" />
          <output data-k="sprintOut">--</output>
        </label>
        <label class="debug-slider">
          <span>Sensitivity</span>
          <input type="range" min="0.1" max="3" step="0.05" data-s="sens" />
          <output data-k="sensOut">--</output>
        </label>
      </section>

      <section class="debug-section">
        <h3>Teleport</h3>
        <div class="debug-teleport">
          <input type="number" data-k="tx" placeholder="X" step="1" value="0" />
          <input type="number" data-k="ty" placeholder="Y" step="1" value="0" />
          <input type="number" data-k="tz" placeholder="Z" step="1" value="0" />
          <button type="button" data-act="tp">Go</button>
        </div>
        <button type="button" class="debug-wide-btn" data-act="reset">
          Reset player position
        </button>
      </section>
    `;
  }

  _wireEvents() {
    this.root.addEventListener('click', (event) => {
      const target = event.target;
      const action = target?.dataset?.act;
      if (!action) return;
      if (action === 'close') this.hide();
      if (action === 'tp') this._teleport();
      if (action === 'reset') {
        this.player.reset();
        this._syncSlidersFromGame();
      }
    });

    // Toggles
    this.root.addEventListener('change', (event) => {
      const input = event.target;
      const toggle = input?.dataset?.t;
      if (toggle) {
        this._applyToggle(toggle, input.checked);
        return;
      }
      const slider = input?.dataset?.s;
      if (slider) {
        this._applySlider(slider, parseFloat(input.value));
      }
    });

    // Slider live updates
    this.root.addEventListener('input', (event) => {
      const input = event.target;
      const slider = input?.dataset?.s;
      if (slider) this._applySlider(slider, parseFloat(input.value));
    });
  }

  // ------------------------------------------------------------------
  // Controls logic
  // ------------------------------------------------------------------
  _applyToggle(name, value) {
    switch (name) {
      case 'axes':
        this.world.setAxesVisible(value);
        break;
      case 'grid':
        this.world.setGridVisible(value);
        break;
      case 'collision':
        this.player.setCollisionVisible(value);
        break;
      case 'hud':
        if (value) this.hud.show();
        else this.hud.hide();
        break;
    }
  }

  _applySlider(name, value) {
    if (!Number.isFinite(value)) return;
    switch (name) {
      case 'walk':
        this.player.movement.walkSpeed = value;
        this._cache.walkOut.textContent = value.toFixed(1);
        break;
      case 'sprint':
        this.player.movement.sprintSpeed = value;
        this._cache.sprintOut.textContent = value.toFixed(1);
        break;
      case 'sens':
        this.game.settings.set('mouseSensitivity', value);
        this._cache.sensOut.textContent = value.toFixed(2);
        break;
    }
  }

  _syncSlidersFromGame() {
    if (this._sliders.walk) {
      this._sliders.walk.value = String(this.player.movement.walkSpeed);
      this._cache.walkOut.textContent = this.player.movement.walkSpeed.toFixed(1);
    }
    if (this._sliders.sprint) {
      this._sliders.sprint.value = String(this.player.movement.sprintSpeed);
      this._cache.sprintOut.textContent = this.player.movement.sprintSpeed.toFixed(1);
    }
    const sens = this.game.settings.get('mouseSensitivity');
    if (this._sliders.sens) {
      this._sliders.sens.value = String(sens);
      this._cache.sensOut.textContent = Number(sens).toFixed(2);
    }
  }

  _teleport() {
    const x = parseFloat(this._cache.tx?.value) || 0;
    const y = parseFloat(this._cache.ty?.value) || 0;
    const z = parseFloat(this._cache.tz?.value) || 0;
    this.player.teleport(x, y, z);
  }

  // ------------------------------------------------------------------
  // Public API
  // ------------------------------------------------------------------
  show() {
    this.visible = true;
    this.root.classList.remove('hidden');
    this.root.setAttribute('aria-hidden', 'false');
    this._syncSlidersFromGame();
    this._refresh();
  }

  hide() {
    this.visible = false;
    this.root.classList.add('hidden');
    this.root.setAttribute('aria-hidden', 'true');
  }

  toggle() {
    if (this.visible) this.hide();
    else this.show();
  }

  update(dt) {
    // FPS tracking (always, even hidden)
    this._frameCount += 1;
    this._fpsTimer += dt;
    if (this._fpsTimer >= 0.25) {
      this._fps = this._frameCount / this._fpsTimer;
      this._frameMs = (this._fpsTimer / this._frameCount) * 1000;
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    if (!this.visible) return;

    // Throttle DOM writes to ~10 Hz
    this._domTimer += dt;
    if (this._domTimer < 0.1) return;
    this._domTimer = 0;

    this._refresh();
  }

  _refresh() {
    const c = this._cache;
    const p = this.player;
    const rendererInfo = this.game.renderer.info?.render;

    // Performance
    if (c.fps) c.fps.textContent = this._fps.toFixed(0);
    if (c.frame) c.frame.textContent = `${this._frameMs.toFixed(2)} ms`;
    if (c.calls) c.calls.textContent = String(rendererInfo?.calls ?? '--');
    if (c.tris) c.tris.textContent = String(rendererInfo?.triangles ?? '--');

    // Player
    if (c.pos) {
      c.pos.textContent = `${p.position.x.toFixed(2)} / ${p.position.y.toFixed(2)} / ${p.position.z.toFixed(2)}`;
    }
    if (c.speed) c.speed.textContent = `${p.speed.toFixed(2)} m/s`;
    if (c.pstate) c.pstate.textContent = p.state;
    if (c.grounded) c.grounded.textContent = p.grounded ? 'yes' : 'no';
    if (c.rot) {
      const yawDeg = ((p.yaw * 180) / Math.PI).toFixed(1);
      const pitchDeg = ((p.pitch * 180) / Math.PI).toFixed(1);
      c.rot.textContent = `${yawDeg}° / ${pitchDeg}°`;
    }

    // Game
    if (c.gstate) c.gstate.textContent = this.game.state.current;
    if (c.elapsed) c.elapsed.textContent = `${this.game.elapsed.toFixed(1)} s`;
    if (c.lock) c.lock.textContent = this.game.controls.locked ? 'locked' : 'released';
    if (c.quality) c.quality.textContent = this.game.settings.get('graphicsQuality');
  }

  dispose() {
    this.hide();
  }
}