const STORAGE_KEY = 'academic-success:settings:v1';

export const DEFAULT_SETTINGS = Object.freeze({
  mouseSensitivity: 1.0,
  masterVolume: 0.8,
  graphicsQuality: 'medium',
  fullscreen: false,
  visualEffects: true
});

const QUALITY_VALUES = ['low', 'medium', 'high'];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Persisted settings store (LocalStorage).
 * Emits (key, value, values) on change; key === null means "all reset".
 */
export class SettingsStore {
  constructor() {
    this.values = { ...DEFAULT_SETTINGS };
    this._listeners = new Set();
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        this._sanitizeInto(this.values, parsed);
      }
    } catch (err) {
      console.warn('[Settings] Could not load settings:', err);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
    } catch (err) {
      console.warn('[Settings] Could not save settings:', err);
    }
  }

  _sanitizeInto(target, source) {
    if (typeof source.mouseSensitivity === 'number') {
      target.mouseSensitivity = clamp(source.mouseSensitivity, 0.1, 3);
    }
    if (typeof source.masterVolume === 'number') {
      target.masterVolume = clamp(source.masterVolume, 0, 1);
    }
    if (QUALITY_VALUES.includes(source.graphicsQuality)) {
      target.graphicsQuality = source.graphicsQuality;
    }
    if (typeof source.fullscreen === 'boolean') {
      target.fullscreen = source.fullscreen;
    }
    if (typeof source.visualEffects === 'boolean') {
      target.visualEffects = source.visualEffects;
    }
  }

  get(key) {
    return this.values[key];
  }

  set(key, value) {
    if (!(key in DEFAULT_SETTINGS)) return;
    if (this.values[key] === value) return;
    this.values[key] = value;
    this.save();
    this._emit(key, value);
  }

  reset() {
    this.values = { ...DEFAULT_SETTINGS };
    this.save();
    this._emit(null, null);
  }

  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _emit(key, value) {
    for (const listener of this._listeners) listener(key, value, this.values);
  }
}