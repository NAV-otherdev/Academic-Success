/**
 * Global game states. Settings/Credits are UI overlays, not game states.
 */
export const GameState = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED'
});

/**
 * Minimal state machine with change notifications.
 */
export class StateMachine {
  constructor(initial) {
    this.current = initial;
    this._listeners = new Set();
  }

  is(state) {
    return this.current === state;
  }

  set(next) {
    if (next === this.current) return;
    const previous = this.current;
    this.current = next;
    for (const listener of this._listeners) listener(next, previous);
  }

  onChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  dispose() {
    this._listeners.clear();
  }
}