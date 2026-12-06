# THE LOST SIGNAL

## Artistic direction

Keep the balance at approximately 40% cosmic brutalism, 25% analog futurism, 25% cosmic nostalgia, and 10% impossible reality. Contrast human-scale wood, warm lamplight, and analog equipment with cold, monumental concrete and a sparse cosmic vista. Keep the interface quiet and the camera stable.

## Hardware and rendering

The target is an Ubuntu laptop with an Intel Core i5-4210U, approximately 8 GB of RAM, and integrated graphics. Keep WebGL 2 as the baseline. Mesh batching, simple materials, distance fog, and capped DPR are preferred. Use one active scene, and suspend rendering while the document is hidden. Check changes on the target graphics hardware before reporting a GPU frame rate.

## Architecture

- Use React and TypeScript for the interface, React Three Fiber and Three.js for the scene, and Vite for the build.
- Keep source of truth for the floor, wall envelopes, furniture bounds, and spawn in `src/game/worlds/receiver/layout.ts`. One unit is one metre. X increases east, Y up, and Z south.
- Keep movement and collision separate from render geometry. Use the inspection ray and dedicated target bounds for interaction.
- Keep high-frequency player and input updates out of React state. Use the session reducer for UI transitions and versioned local storage for user settings.
- Favor procedural, original assets. Record provenance for every runtime asset. Keep the experience local and independent of accounts, network services, or API keys.

## Current boundary

Milestone 02 covers architectural fidelity in World 00, including the canyon, spiral stair, workstation, archive, cable fittings, and ringed planet. Preserve the playable layout, controls, interactions, and HTML fallback from Milestone 01. Wait for explicit instruction before starting Milestone 03. Cinematic rendering, puzzle logic, recovered content, other worlds, audio, and deployment are outside this milestone.

Treat `concept-art/02-hero-view.png` as the primary visual reference, `03-reverse-view.png` as the secondary architectural reference, and `04-floor-plan.png` as the spatial reference. Preserve all original concepts and the design bible. Record significant deviations in the decision log.

## Testing

Run `npm run typecheck`, `npm test`, `npm run build`, and the Playwright production-preview smoke tests before calling a milestone verified. Exercise the corridor seam, off-platform boundaries, short-range inspection, settings, pointer-lock release, resize, and reset. Check the browser console. See [the technical plan](docs/TECHNICAL_PLAN.md) for the hardware procedure.
