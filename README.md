# Academic Success — v0.1 Alpha

Browser-based 3D first-person prototype for the future comedy-horror school game **Academic Success**.

> ⚠️ **This is a technical prototype.** The real school environment and gameplay will arrive in later versions. What you see here is the technical foundation: menus, first-person controller, test environment, and developer tools.

## ✨ Features in v0.1

- Functional main menu (Play / Settings / Credits / Version)
- Minimal HUD (crosshair + state indicator)
- First-person controller (AZERTY + QWERTY, sprint, jump, gravity, ground collision)
- Pointer Lock mouse look with sensitivity setting
- Pause menu (Resume / Settings / Return to main menu)
- Settings menu (sensitivity, volume, quality, fullscreen, visual effects)
- LocalStorage persistence of settings
- Developer debug panel (**F3**) with real-time values and live tuning
- Minimal test environment (infinite ground, gradient sky, lighting, fog)
- Vite build + Cloudflare Pages deployment ready

## 🎮 Controls

| Input | Action |
|---|---|
| **Z / W / ↑** | Move forward |
| **S / ↓** | Move backward |
| **Q / A / ←** | Strafe left |
| **D / →** | Strafe right |
| **Shift** | Sprint |
| **Space** | Jump |
| **Mouse** | Look |
| **Escape** | Pause / back |
| **F3** | Toggle debug panel |

> AZERTY and QWERTY are supported natively via `KeyboardEvent.code`.

## 🛠 Tech stack

- **Three.js** — WebGL 2 rendering
- **Vite** — dev server & production build
- **JavaScript ES Modules** — vanilla, no framework
- **Pointer Lock API** — first-person camera
- **LocalStorage** — settings persistence
- **Cloudflare Pages** — hosting

## 📦 Installation

```bash
git clone <your-repo-url> academic-success
cd academic-success
npm install
npm run dev