export class SettingsMenu {
  constructor({ store, onBack }) {
    this.store = store;
    this.onBack = onBack;
    this.root = document.getElementById('settings-menu');

    // Input elements
    this.inSensitivity = document.getElementById('set-sensitivity');
    this.inVolume = document.getElementById('set-volume');
    this.inQuality = document.getElementById('set-quality');
    this.inFullscreen = document.getElementById('set-fullscreen');
    this.inEffects = document.getElementById('set-effects');

    // Output elements
    this.outSensitivity = document.getElementById('out-sensitivity');
    this.outVolume = document.getElementById('out-volume');
    this.outQuality = document.getElementById('out-quality');

    // Handlers
    this._onSensitivity = () => {
      const value = parseFloat(this.inSensitivity.value);
      this.store.set('mouseSensitivity', value);
      this.outSensitivity.textContent = value.toFixed(2);
    };
    this._onVolume = () => {
      const value = parseFloat(this.inVolume.value);
      this.store.set('masterVolume', value);
      this.outVolume.textContent = `${Math.round(value * 100)}%`;
    };
    this._onQuality = () => {
      const value = this.inQuality.value;
      this.store.set('graphicsQuality', value);
      this.outQuality.textContent = value[0].toUpperCase() + value.slice(1);
    };
    this._onEffects = () => {
      this.store.set('visualEffects', this.inEffects.checked);
    };
    this._onFullscreen = () => {
      const want = this.inFullscreen.checked;
      if (want) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {
            this.inFullscreen.checked = false;
          });
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      this.store.set('fullscreen', want);
    };
    this._onFullscreenChange = () => {
      const actual = !!document.fullscreenElement;
      if (actual !== this.store.get('fullscreen')) {
        this.store.set('fullscreen', actual);
      }
      this.inFullscreen.checked = actual;
    };

    this._onBack = () => this.onBack?.();
    this._onReset = () => this.reset();

    // Wiring
    this.inSensitivity?.addEventListener('input', this._onSensitivity);
    this.inVolume?.addEventListener('input', this._onVolume);
    this.inQuality?.addEventListener('change', this._onQuality);
    this.inEffects?.addEventListener('change', this._onEffects);
    this.inFullscreen?.addEventListener('change', this._onFullscreen);
    document
      .getElementById('btn-settings-back')
      ?.addEventListener('click', this._onBack);
    document
      .getElementById('btn-settings-reset')
      ?.addEventListener('click', this._onReset);
    document.addEventListener('fullscreenchange', this._onFullscreenChange);

    // React to programmatic updates (e.g. reset)
    this._unsubscribe = this.store.subscribe(() => this.refresh());

    this.refresh();
  }

  refresh() {
    const s = this.store.values;

    if (this.inSensitivity) {
      this.inSensitivity.value = String(s.mouseSensitivity);
      if (this.outSensitivity) {
        this.outSensitivity.textContent = Number(s.mouseSensitivity).toFixed(2);
      }
    }
    if (this.inVolume) {
      this.inVolume.value = String(s.masterVolume);
      if (this.outVolume) {
        this.outVolume.textContent = `${Math.round(s.masterVolume * 100)}%`;
      }
    }
    if (this.inQuality) {
      this.inQuality.value = s.graphicsQuality;
      if (this.outQuality) {
        this.outQuality.textContent =
          s.graphicsQuality[0].toUpperCase() + s.graphicsQuality.slice(1);
      }
    }
    if (this.inEffects) {
      this.inEffects.checked = s.visualEffects;
    }
    if (this.inFullscreen) {
      this.inFullscreen.checked = s.fullscreen || !!document.fullscreenElement;
    }
  }

  reset() {
    this.store.reset();
    this.refresh();
  }

  show() {
    this.root.classList.remove('hidden');
    this.refresh();
  }

  hide() {
    this.root.classList.add('hidden');
  }

  dispose() {
    this.inSensitivity?.removeEventListener('input', this._onSensitivity);
    this.inVolume?.removeEventListener('input', this._onVolume);
    this.inQuality?.removeEventListener('change', this._onQuality);
    this.inEffects?.removeEventListener('change', this._onEffects);
    this.inFullscreen?.removeEventListener('change', this._onFullscreen);
    document
      .getElementById('btn-settings-back')
      ?.removeEventListener('click', this._onBack);
    document
      .getElementById('btn-settings-reset')
      ?.removeEventListener('click', this._onReset);
    document.removeEventListener('fullscreenchange', this._onFullscreenChange);
    this._unsubscribe?.();
  }
}