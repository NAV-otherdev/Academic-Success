import * as THREE from 'three';
import { GameLoop } from './GameLoop.js';
import { GameState, StateMachine } from './GameState.js';
import { SettingsStore } from './Settings.js';
import { World } from '../world/World.js';
import { Player } from '../player/Player.js';
import { Controls } from '../player/Controls.js';
import { MainMenu } from '../ui/MainMenu.js';
import { HUD } from '../ui/HUD.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SettingsMenu } from '../ui/SettingsMenu.js';
import { DebugPanel } from '../debug/DebugPanel.js';

const SCREENS = ['main-menu', 'credits-menu', 'pause-menu', 'settings-menu'];

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.settings = new SettingsStore();
    this.state = new StateMachine(GameState.MENU);

    this.screen = 'menu';
    this.settingsOrigin = 'menu';
    this.elapsed = 0;

    // ---------- Renderer ----------
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      stencil: false,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x0a0e13, 1);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    // ---------- Scene / Camera ----------
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      2000
    );

    // ---------- World / Player / Input ----------
    this.world = new World(this.scene, this.renderer, this.settings);
    this.player = new Player({
      camera: this.camera,
      scene: this.scene,
      settings: this.settings
    });
    this.controls = new Controls(this.renderer.domElement, {
      onEscape: () => this.handleEscape(),
      onLockChange: (locked) => this.handleLockChange(locked),
      onLockError: () => this.handleLockError()
    });

    // ---------- UI ----------
    this.hud = new HUD();
    this.mainMenu = new MainMenu({
      onPlay: () => this.startGame(),
      onSettings: () => this.openSettings('menu'),
      onCredits: () => this.openCredits()
    });
    this.pauseMenu = new PauseMenu({
      onResume: () => this.resume(),
      onSettings: () => this.openSettings('pause'),
      onQuit: () => this.quitToMenu()
    });
    this.settingsMenu = new SettingsMenu({
      store: this.settings,
      onBack: () => this.closeSettings()
    });
    this.debug = new DebugPanel({
      game: this,
      player: this.player,
      world: this.world,
      hud: this.hud
    });

    // ---------- Loop ----------
    this.loop = new GameLoop((dt, elapsed, paused) => this.tick(dt, elapsed, paused));

    // ---------- Global events ----------
    this._onResize = this._onResize.bind(this);
    this._onGlobalKeyDown = this._onGlobalKeyDown.bind(this);
    this._onCanvasClick = this._onCanvasClick.bind(this);

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onGlobalKeyDown);
    this.canvas.addEventListener('click', this._onCanvasClick);

    this.settings.subscribe((key) => this._onSettingChanged(key));
    this.state.onChange((next) => {
      document.body.dataset.state = next;
    });
    document.body.dataset.state = this.state.current;

    // ---------- Apply initial configuration ----------
    this.applyQuality();
    this.world.setFogEnabled(this.settings.get('visualEffects'));

    this.hideScreens();
    this.mainMenu.show();
  }

  // =====================================================================
  // Lifecycle
  // =====================================================================
  start() {
    this.loop.start();
  }

  tick(dt, elapsed, paused) {
    this.elapsed = elapsed;

    if (this.state.is(GameState.PLAYING)) {
      this.player.update(dt, this.controls);
      this.hud.setState(this.player.state);
    } else if (this.state.is(GameState.MENU)) {
      // Slow idle drift behind the main menu (cosmetic only).
      this.player.yaw += dt * 0.04;
    }

    this.player.syncCamera();
    this.debug.update(dt);

    this.renderer.render(this.scene, this.camera);
  }

  // =====================================================================
  // State transitions
  // =====================================================================
  startGame() {
    this.hideScreens();
    this.state.set(GameState.PLAYING);
    this.hud.show();
    this.loop.setPaused(false);
    this.controls.reset();
    this.controls.requestLock();
  }

  pause() {
    if (!this.state.is(GameState.PLAYING)) return;
    this.state.set(GameState.PAUSED);
    this.hud.hide();
    this.controls.reset();
    this.controls.releaseLock();
    this.loop.setPaused(true);
    this.hideScreens();
    this.pauseMenu.show();
    this.screen = 'pause';
  }

  resume() {
    if (!this.state.is(GameState.PAUSED)) return;
    this.hideScreens();
    this.state.set(GameState.PLAYING);
    this.hud.show();
    this.loop.setPaused(false);
    this.controls.reset();
    this.controls.requestLock();
    this.screen = 'game';
  }

  quitToMenu() {
    this.state.set(GameState.MENU);
    this.hud.hide();
    this.loop.setPaused(false);
    this.controls.reset();
    this.controls.releaseLock();
    this.player.reset();
    this.hideScreens();
    this.mainMenu.show();
    this.screen = 'menu';
  }

  openSettings(origin) {
    this.settingsOrigin = origin;
    this.settingsMenu.refresh();
    this.hideScreens();
    this.settingsMenu.show();
    this.screen = 'settings';
  }

  closeSettings() {
    this.settingsMenu.hide();
    this.hideScreens();
    if (this.settingsOrigin === 'pause') {
      this.pauseMenu.show();
      this.screen = 'pause';
    } else {
      this.mainMenu.show();
      this.screen = 'menu';
    }
  }

  openCredits() {
    this.hideScreens();
    this.creditsMenu().show();
    this.screen = 'credits';
  }

  closeCredits() {
    this.hideScreens();
    this.mainMenu.show();
    this.screen = 'menu';
  }

  creditsMenu() {
    if (!this._creditsMenu) {
      const root = document.getElementById('credits-menu');
      this._creditsMenu = {
        show: () => root.classList.remove('hidden'),
        hide: () => root.classList.add('hidden')
      };
      document
        .getElementById('btn-credits-back')
        .addEventListener('click', () => this.closeCredits());
    }
    return this._creditsMenu;
  }

  hideScreens() {
    for (const id of SCREENS) {
      document.getElementById(id)?.classList.add('hidden');
    }
  }

  // =====================================================================
  // Event handlers
  // =====================================================================
  _onGlobalKeyDown(event) {
    if (event.code === 'F3') {
      event.preventDefault();
      this.debug.toggle();
      return;
    }
    if (event.code === 'Escape') {
      this.handleEscape();
    }
  }

  handleEscape() {
    if (this.screen === 'settings') {
      this.closeSettings();
      return;
    }
    if (this.screen === 'credits') {
      this.closeCredits();
      return;
    }
    if (this.state.is(GameState.PLAYING)) {
      this.pause();
    }
  }

  handleLockChange(locked) {
    // Losing the pointer lock while playing (ESC, alt-tab...) pauses the game.
    if (!locked && this.state.is(GameState.PLAYING)) {
      this.pause();
    }
  }

  handleLockError() {
    if (this.state.is(GameState.PLAYING)) {
      this.pause();
      this.toast('Pointer lock was blocked by the browser. Click "Resume" again.');
    }
  }

  _onCanvasClick() {
    if (this.state.is(GameState.PLAYING) && !this.controls.locked) {
      this.controls.requestLock();
    }
  }

  _onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.applyQuality();
  }

  _onSettingChanged(key) {
    if (key === 'graphicsQuality' || key === null) this.applyQuality();
    if (key === 'visualEffects' || key === null) {
      this.world.setFogEnabled(this.settings.get('visualEffects'));
    }
    // mouseSensitivity is read live by the player each frame.
  }

  applyQuality() {
    const quality = this.settings.get('graphicsQuality');
    const dpr = window.devicePixelRatio || 1;
    const scale = quality === 'low' ? 1 : quality === 'high' ? 2 : 1.5;

    this.renderer.setPixelRatio(Math.min(dpr, scale));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.world.setQuality(quality);
  }

  toast(message, duration = 2600) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
  }

  // =====================================================================
  dispose() {
    this.loop.dispose();
    this.controls.dispose();
    this.debug.dispose();
    this.settingsMenu.dispose();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onGlobalKeyDown);
    this.canvas.removeEventListener('click', this._onCanvasClick);
    this.world.dispose();
    this.player.dispose();
    this.renderer.dispose();
  }
}