# THE LOST SIGNAL

**WORLD 00 / THE RECEIVER**

A first-person WebGL 2 greybox set in a concrete listening station above a cosmic chasm. Follow the cables from the entrance corridor to the receiver, the observation edge, the archive cabinet, and the sealed exit.

## Run locally

Use Node.js 22.12 or later in the 22.x line. Node.js 20.19 or later in the 20.x line also works.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite, usually `http://localhost:5173`. Installation downloads the dependencies. The running experience uses local code and procedural assets and needs no API keys. A WebGL 2 browser is required for exploration. The entry screen and pause menu also offer an HTML archive.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Enter | Select **Enter Signal** to capture the mouse | Tap **Enter Signal** |
| Move | WASD or arrow keys | Left thumbstick |
| Look | Mouse | Drag the view |
| Inspect | Aim at a nearby object and press **E** | Aim and tap **Inspect** |
| Pause | **Esc** | **Pause** |
| Continue | **Resume** | **Resume** |
| Reset | **Reset Position** in the pause menu, then **Resume** | Same |

Settings include look sensitivity, resolution quality, and a debug overlay. Losing pointer lock or leaving the active tab pauses movement. If mouse capture fails, choose **Continue with drag look** and move with the keyboard.

## Verify

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright serves the production build on loopback. With Google Chrome already installed, set `PLAYWRIGHT_CHROME=1` to use it. For runners with no working GPU, optionally set `PLAYWRIGHT_SOFTWARE_GL=1` to use Chromium's SwiftShader software renderer. Browser setup may require [Playwright's system dependencies](https://playwright.dev/docs/browsers#install-system-dependencies).

`npm run preview` serves the current production build for a manual check.

## Project references

- [Design bible](docs/the-lost-signal-design-bible.md)
- [Technical plan, coordinate map, and hardware benchmark checklist](docs/TECHNICAL_PLAN.md)
- [Implementation decisions and concept deviations](docs/DECISION_LOG.md)
- [Asset register](docs/ASSET_REGISTER.md)
