# THE LOST SIGNAL

## Artistic direction

Keep the balance at approximately 40% cosmic brutalism, 25% analog futurism, 25% cosmic nostalgia, and 10% impossible reality. Contrast human-scale wood, warm lamplight, and analog equipment with cold, monumental concrete and a sparse cosmic vista. Keep the interface quiet and the camera stable.

## Hardware and rendering

Build for beauty and scale down for compatibility across all worlds. High targets cinematic 1920 × 1080 at 60 FPS on the owner's HP Omen with an NVIDIA GeForce RTX 5060 Laptop GPU (8 GB VRAM), AMD Ryzen 7 (reported 8000 HX series), 16 GB RAM and 1 TB SSD. The exact CPU SKU and GPU power limit are unconfirmed. Low targets at least 30 FPS on the Ubuntu development laptop with an Intel Core i5-4210U, Intel HD Graphics 4400 and approximately 8 GB RAM. Measure High on the Omen before making High quality tradeoffs based on frame time. Treat High on Intel as a compatibility observation.

Keep WebGL 2, one active scene and no rendering while hidden. Choose geometry, materials, batching, fog and DPR per preset and verify results on the corresponding graphics hardware. Preserve existing preset IDs and saved progress.

## Architecture

- Use React and TypeScript for the interface, React Three Fiber and Three.js for the scene, and Vite for the build.
- Keep source of truth for the floor, wall envelopes, furniture bounds, and spawn in `src/game/worlds/receiver/layout.ts`. One unit is one metre. X increases east, Y up, and Z south.
- Keep movement and collision separate from render geometry. Use the inspection ray and dedicated target bounds for interaction.
- Keep high-frequency player and input updates out of React state. Use the session reducer for UI transitions and versioned local storage for user settings.
- Use original assets or permissively licensed assets with explicit redistribution rights. Record provenance, derivatives and runtime costs for every asset. Keep the experience local and independent of accounts, network services, or API keys.

## Current boundary

M10A.2 covers the Cold Storage archive interior and restoration. Use M10A.1R as the landscape baseline. Preserve all three playable worlds, world transitions, layout, controls, save compatibility and HTML fallback. Additional worlds, further landscape production and deployment require a separate milestone.

Treat `concept-art/02-hero-view.png` as the primary visual reference, `03-reverse-view.png` as the secondary architectural reference, and `04-floor-plan.png` as the spatial reference for the Receiver. Use the approved hero, reverse exterior and floor plan in `concept-art/cold-storage/` for Cold Storage. Preserve all original concepts and the design bible. Record significant deviations in the decision log.

## Testing

Run `npm run typecheck`, `npm test`, `npm run build`, and the Playwright production-preview smoke tests before calling a milestone verified. Exercise the corridor seam, off-platform boundaries, short-range inspection, settings, pointer-lock release, resize, and reset. Check the browser console. See [the technical plan](docs/TECHNICAL_PLAN.md) for the hardware procedure.
