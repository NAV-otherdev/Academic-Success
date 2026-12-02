export class HUD {
  constructor() {
    this.root = document.getElementById('hud');
    this.stateEl = document.getElementById('hud-state');
    this.hintEl = document.getElementById('interaction-hint');
    this._lastState = null;
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  setState(state) {
    if (state === this._lastState) return;
    this._lastState = state;
    if (this.stateEl) this.stateEl.textContent = state;
  }

  showInteractionHint(text = 'Interact') {
    if (!this.hintEl) return;
    this.hintEl.textContent = text;
    this.hintEl.classList.remove('hidden');
  }

  hideInteractionHint() {
    this.hintEl?.classList.add('hidden');
  }
}