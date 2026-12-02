export class PauseMenu {
  constructor({ onResume, onSettings, onQuit }) {
    this.root = document.getElementById('pause-menu');
    this.onResume = onResume;
    this.onSettings = onSettings;
    this.onQuit = onQuit;

    this._onResume = () => this.onResume?.();
    this._onSettings = () => this.onSettings?.();
    this._onQuit = () => this.onQuit?.();

    document.getElementById('btn-resume')?.addEventListener('click', this._onResume);
    document.getElementById('btn-pause-settings')?.addEventListener('click', this._onSettings);
    document.getElementById('btn-quit')?.addEventListener('click', this._onQuit);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  dispose() {
    document.getElementById('btn-resume')?.removeEventListener('click', this._onResume);
    document.getElementById('btn-pause-settings')?.removeEventListener('click', this._onSettings);
    document.getElementById('btn-quit')?.removeEventListener('click', this._onQuit);
  }
}