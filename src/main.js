import './styles/main.css';
import { Game } from './core/Game.js';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);
game.start();

// Expose for quick manual debugging in the console (dev only)
if (import.meta.env.DEV) {
  window.__game = game;
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.dispose());
}