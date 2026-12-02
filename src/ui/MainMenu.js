export class MainMenu {
  constructor({ onPlay, onSettings, onCredits }) {
    this.root = document.getElementById('main-menu');
    this.onPlay = onPlay;
    this.onSettings = onSettings;
    this.onCredits = onCredits;

    // Bind handlers so removeEventListener works cleanly.
    this._onPlay = () => this.onPlay?.();
    this._onSettings = () => this.onSettings?.();
    this._onCredits = () => this.onCredits?.();

    document.getElementById('btn-play')?.addEventListener('click', this._onPlay);
    document.getElementById('btn-settings')?.addEventListener('click', this._onSettings);
    document.getElementById('btn-credits')?.addEventListener('click', this._onCredits);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  dispose() {
    document.getElementById('btn-play')?.removeEventListener('click', this._onPlay);
    document.getElementById('btn-settings')?.removeEventListener('click', this._onSettings);
    document.getElementById('btn-credits')?.removeEventListener('click', this._onCredits);
  }
}