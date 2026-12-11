# THE LOST SIGNAL

**WORLD 00 / THE RECEIVER**

A first-person WebGL 2 vertical slice set in a concrete listening station above a cosmic chasm. Follow the cables from the entrance corridor to the receiver, the observation edge, the archive cabinet, and the sealed exit.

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
| Inspect | Aim at a nearby object and press **E** or click with the mouse captured | Aim and tap **Inspect** |
| Pause | **Esc** | **Pause** |
| Continue | **Resume** | **Resume** |
| Reset | **Reset Position** in the pause menu, then **Resume** | Same |

Settings include look sensitivity, resolution quality, and a debug overlay. Losing pointer lock or leaving the active tab pauses movement. If mouse capture fails, choose **Continue with drag look** and move with the keyboard.

### Ubuntu touchpad look

If look stops only while using movement keys with the built-in touchpad, check GNOME’s **Disable While Typing** setting. Ubuntu can suppress touchpad motion at the input-driver level while the internal keyboard is in use, even with pointer lock active. An external mouse bypasses this touchpad setting. [libinput palm detection](https://wayland.freedesktop.org/libinput/doc/latest/palm-detection.html#disable-while-typing)

```sh
gsettings get org.gnome.desktop.peripherals.touchpad disable-while-typing
```

To turn it off for your GNOME session, set the value to `false`. This preference applies to all apps. Set it back to `true` to restore disable-while-typing.

```sh
gsettings set org.gnome.desktop.peripherals.touchpad disable-while-typing false
```

## Verify

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright serves the production build on loopback. With Google Chrome already installed, set `PLAYWRIGHT_CHROME=1` to use it. Set `PLAYWRIGHT_NATIVE_GL=1` to request native ANGLE OpenGL on the Linux test laptop, or `PLAYWRIGHT_SOFTWARE_GL=1` to use SwiftShader on a runner without GPU access. Browser setup may require [Playwright's system dependencies](https://playwright.dev/docs/browsers#install-system-dependencies).

`npm run preview` serves the current production build for a manual check.

## Project references

- [Cold Storage M10A.2 archive interior, restoration, and owner review](docs/screenshots/milestone-10a.2/README.md)
- [Cold Storage M10A.1R exterior, benchmarks, and owner review](docs/screenshots/milestone-10a.1r/README.md)
- [Private Windows launch and RTX 5060 playtest](docs/OMEN_PLAYTEST.md)
- [Design bible](docs/the-lost-signal-design-bible.md)
- [Technical plan, coordinate map, and hardware benchmark checklist](docs/TECHNICAL_PLAN.md)
- [Implementation decisions and concept deviations](docs/DECISION_LOG.md)
- [Asset register](docs/ASSET_REGISTER.md)
- [Private preview and owner playtest](docs/RECEIVER_PREVIEW.md)
- [Vertical-slice walkthrough and hardware measurements](docs/screenshots/milestone-07/README.md)
- [M07A.1 cinematic comparison and hardware measurements](docs/screenshots/milestone-07a.1/README.md)
- [M07A.2 material comparisons and hardware measurements](docs/screenshots/milestone-07a.2/README.md)
- [Material authoring workflow](docs/MATERIAL_PIPELINE.md)
- [M07A.3 prop comparisons and hardware measurements](docs/screenshots/milestone-07a.3/README.md)
- [Static prop asset workflow](docs/PROP_PIPELINE.md)
- [Proposed architecture for additional worlds](docs/WORLD_ARCHITECTURE.md)
- [Milestone 02 baseline and final screenshots](docs/screenshots/milestone-02/README.md)
- [Milestone 03 visual passes and Intel GPU measurements](docs/screenshots/milestone-03/README.md)

## The receiver

Approach the receiver and press **E**, or use **Inspect** on touch. Drag its dials or adjust the Frequency and Gain sliders with touch or the arrow keys. Follow the coherence meter and hold a clean signal until it locks. Radio audio is optional. **Escape** or **Leave receiver** returns to the pause menu. Use **Read the archive** to revisit recovered transmissions and anomaly records.

[Signal model](docs/TECHNICAL_PLAN.md#milestone-04-signal-model) · [Anomaly & exit progression](docs/TECHNICAL_PLAN.md#milestone-05-anomaly-and-exit-progression) · [Receiver screenshots and measurements](docs/screenshots/milestone-04/README.md) · [Milestone 05 screenshots](docs/screenshots/milestone-05/README.md)


## Personal artifacts

Look for the deck, postcard, interests board and stray receipt at the workstation, and the small catalogue at the archive cabinet. Aim at an object until its name appears. Inspecting adds one record to the HTML archive. **Return to exploration** takes you back to the same spot. **Reset Position** keeps discoveries. **Reset Progress** clears them after confirmation.

Station ambience, footsteps and artifact sounds are optional under **Settings**. The development server includes a labeled preview of the pending letter. The production build omits it. [Content status](docs/PERSONAL_CONTENT.md) · [Milestone 06 screenshots](docs/screenshots/milestone-06/README.md)
