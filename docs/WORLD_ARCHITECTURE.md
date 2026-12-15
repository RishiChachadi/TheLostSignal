# World architecture

Milestone 08 implements the incremental multi-world engine around the frozen World 00 (*The Receiver*) vertical slice and validates transitions, jumping, and resource disposal with the **World 01 (*Memory Tide*) traversal blockout**.

## Implemented Ownership (`M08`)

- **Registry & Contracts (`src/game/worlds/types.ts`, `src/game/worlds/registry.ts`)**: Synchronous `worldMetadataRegistry` holds stable IDs (`'receiver'`, `'memory-tide'`, `'cold-storage'`), display codes/names, named spawns, validated bidirectional `connections`, `MovementConfig` (including per-world `gravity`), environment presets, and lazy `load()` factories so reading settings/Archive never imports 3D scene chunks.
- **Shared Engine Shell**:
  - `WorldCanvas.tsx`: Owns the single WebGL 2 `<Canvas>`, frame loop, dynamic camera parameters, `CaptureBridge` (`photography.ts`, world-scoped filenames), `Diagnostics` (`worldId`, draw calls, triangles, `gl.info.memory.geometries` / `textures`), and mounts strictly one `activeWorld.Scene` at a time.
  - `player.ts`, `collision.ts`, `input.ts`: Frame-rate-independent 3D walking, jumping, floor-slab/obstacle/ceiling collision, configurable gravity magnitude, and out-of-bounds recovery ([Movement system](MOVEMENT_SYSTEM.md)).
  - `useGame.ts`, `App.tsx`, `TouchControls.tsx`, `style.css`: Session state machine (`session.ts` with `'transitioning'` phase), monotonic transition token, lazy load error retry / safe-world fallback, pause/settings, Photography Mode, Archive UI, desktop `Space` jump + mobile `JumpButton`, and shared gesture-gated Web Audio lifecycle (`canyonAudio.ts` switching between Receiver industrial hum and courtyard ambience with zero duplicate open contexts).
  - `progress.ts`: Versioned multi-world save & M07A.5 migration (`lost-signal:world-progress:v1`).
- **World Implementations**:
  - **World 00 (`src/game/worlds/receiver/world.ts`)**: Frozen Receiver geometry, shaders, DSP, local radio audio, personal artifacts, staircase anomaly, full-height jump-safe obstacles, and `portal-memory-tide` threshold unlocked once the south bulkhead opens.
  - **World 01 (`src/game/worlds/memoryTide/world.ts`)**: Completed 40 × 48 m Indian stepwell courtyard (*Memory Tide*) combining a 9-module carved sandstone kit, seamless local PBR stone sets, `WATER_Y = 0.12 m` planar-reflective water (`WaterBasin.tsx`), walkable 1F/2F central pavilion (`3.60 m`), north return portal (`portal-receiver`), interactive `PaperBoat.tsx` (`boat-released`), East gathering alcove (`memory-courtyard-fragment`), `Enter Cold Storage` threshold, optional `0.40 m` side plinths, and dusk gradient dome (`SkyDome.tsx`).
  - **World 02 (`src/game/worlds/coldStorage/world.ts`)**: Completed alpine mountainside archive (*Cold Storage*) with deterministic ridged-FBM mountain terrain (`MountainTerrain.tsx`), blue-hour twilight sky (`BlueHourSky.tsx`), interior-masked falling snow & terrace drifts (`SnowSystem.tsx`), frost-bordered 6-pane windows (`coldStorageMaterials.ts`), 18-step `0.18 m` exterior cliff staircase, restoration workstation, frozen records vault, seated mountain-view overlook (`seat?: SeatView`), bidirectional Memory Tide portal, and `The Anomaly Threshold` preview.

## Lifecycle & Transition Sequence

1. Inspecting a valid `WorldConnectionMeta` threshold (`Enter Memory Tide` or `Return to The Receiver`) clears movement/jump/inspect input, closes active feedback/photography overlays, increments `transitionTokenRef`, sets phase `'transitioning'`, and displays a brief accessible fade scrim (`0 ms` delay and no CSS animation under `prefers-reduced-motion: reduce`).
2. `loadWorldDefinition` dynamically imports the target world chunk (`world-*.js` in production build). If interrupted by `Escape` / pause / reset / visibility loss, stale async completions see a mismatched token and abort without mutating state.
3. On failure, `transitionError` offers **Retry transition** (fresh token) or **Return to safe world** cleanly without erasing saved progress.
4. On success, React unmounts the outgoing `<Scene />` (triggering `useEffect` disposal of all world-owned geometries, `useSurfaceMaterials` textures/materials, shaders, and previous world `AudioContext`), updates `worldProgress` atomically, places the player cleanly at the destination `SpawnPoint`, updates camera parameters, and resumes exploration.

## Save Migration & Compatibility (`src/game/state/progress.ts`)

- Preserves existing keys `lost-signal:settings:v1`, `lost-signal:transmissions:v1`, `lost-signal:anomalies:v1`, and `lost-signal:artifacts:v1` untouched.
- Migrates M07A.5 saves automatically on first load (unlocking `'memory-tide'` immediately if `anomaly-001` is `'resolved'`, while preserving Receiver transmissions, anomalies, and artifacts).
- Persists only stable named spawn IDs (`currentWorldId`, `currentSpawnId`, `unlockedWorlds`, `worldDiscoveries`, `returnSpawns`) — never mid-air coordinates or in-flight transition state.
- `Reset Position` keeps all multi-world progress and restores the player cleanly to a valid spawn in the active world; confirmed `Reset Progress` clears all four versioned keys and returns cleanly to World 00 `entry`.

## Reusable Atmospheric Threshold Transitions (`M09.1`)

Milestone 09.1 refines world travel into an atmospheric threshold pattern designed for all future worlds while keeping single-world mounting and clean resource disposal:

1. **Continuous Walk-Through & Accessible Fallback**: `WorldConnectionMeta` supports an optional `walkZone` box (`[[cx, cy, cz], [sx, sy, sz]]`) evaluated continuously in `WorldCanvas.tsx` alongside the `KeyE`/touch `Inspect` prompt. Crossing into an unlocked `walkZone` (`receiver -> memory-tide` at `z >= 9.65`, `memory-tide -> receiver` at `z <= -21.70`) triggers `onInspect(candidate)` immediately while setting `walkThresholdLock` until the visitor leaves the zone so spawns never re-trigger bouncing transitions.
2. **Preload & Veil Crossfade (`useGame.ts`, `App.tsx`, `style.css`)**:
   - Each connection declares `atmosphereTone` (`'warm-emergence'` or `'cool-descent'`).
   - During transition, `.transition-veil[data-tone=...]` renders a brief `280 ms` light/mist wash (`0 ms` when `prefers-reduced-motion: reduce`), preloads the lazy JS chunk and `world.preload(detailed)` (`preloadSurfaceLibrary` decodes & caches target textures ahead of scene mount), updates environmental audio crossfade, switches worlds cleanly, and fades out via `.transition-veil.is-releasing` (`380 ms`).
   - `.transition-card[role="status"]` is deferred behind a `550 ms` timer so fast local loads feel continuous without flashing modal text, while slow loads (`> 550 ms`) and errors (`role="alert"`) surface accessible retry and safe-world recovery UI.

## Planned World Progression Roadmap (Creative Bible 2.0)

- **World 00 (`receiver`) — The Receiver**: Frozen at M07A.5 (portal integration complete in M08).
- **World 01 (`memory-tide`) — Memory Tide**: Production art, water rendering, narrative flow, and Intel hardware verification complete in M09 ([Memory Tide design](MEMORY_TIDE_DESIGN.md), [Water rendering](WATER_RENDERING.md)).
- **World 02 (`cold-storage`) — Cold Storage**: Production terrain, snow rendering, warm/cold facility architecture, restoration interaction, seated overlook, and Intel HD Graphics 4400 verification complete in M10 ([Cold Storage design](COLD_STORAGE_DESIGN.md), [Terrain pipeline](TERRAIN_PIPELINE.md), [Snow rendering](SNOW_RENDERING.md)).
- **World 03 — The Anomaly** (planned M11; variable directional gravity).
- **World 04 — The Singularity & The Void** (planned M12–M13).
- **World 05 — The Unwritten Frontier** (planned M13).
- **World 06 — Outside the Delivery Zone** (planned M14; optional approved world).

Keep public builds restricted to owner-approved worlds and entries per [Creative Bible 2.0](the-lost-signal-design-bible.md).

## Rendering targets across worlds

High targets 1080p/60 on the NVIDIA-equipped HP Omen. Its budget is selected on that system. Low targets a playable 30 FPS on the Intel development laptop. Runtime scenes stay local and mount one at a time. Use preset-specific mesh density, materials and distance effects where they visibly improve the scene. The shared WebGL canvas requests the high-performance adapter and keeps the existing settings keys. [Production hardware targets](TECHNICAL_PLAN.md#production-hardware-targets)

## Cold Storage restoration lifecycle

The existing inspection ray selects a world target for reel inspection, deck activation or completed playback. The transient restoration phase sits in the game session and drives the local scene without a per-frame React update. Completion writes the original `cold-restoration-bench` discovery ID through the world progress API. A cancelled or interrupted cycle writes no partial state. The HTML Archive resolves discovery IDs to the corresponding public, fictional records.

## World 03 development slice · M11.1

The explicit `?preview=anomaly` branch in main.tsx is guarded by `import.meta.env.DEV`. [Residential](../src/game/worlds/anomaly/world.ts) has scene, environment, movement, spawn, collision and empty inspection contracts. The isolated preview shell owns one canvas and its input and audio lifecycle. No production WorldId, progress schema, Archive item or transition changes. The preview reads quality and sensitivity and keeps overrides local to the visit. Escape unmounts the district, releasing batches, labels, weather and reflection resources. The existing Cold Storage departure is unchanged. [Connection plan and controls](ANOMALY_DESIGN.md)

## World 03 · The Last Station

The M11.3 preview keeps a single Canvas. District owns the street, four glimpses and railway batches. The street and station have distance cutoffs and share the mapped surfaces and halo texture. The scene builds CPU geometry on entry or quality change. This makes the first visit heavier even at the residential spawn. Escaping unloads the scene. The gravity lab replaces the district for its own URL.

`stationLayout.ts` owns the route, dimensions, sign positions, collision and shortcut. `gravity.ts` maps chart positions and view orientation to world coordinates. `railKit.ts` sweeps static geometry with that map. The inspection ray works in world space. `anomaly-last-departure` uses the preview's existing versioned discovery store. Save and world registries, Cold Storage's threshold and all production scene controllers are unchanged. [Gravity model](DIRECTIONAL_GRAVITY.md)

## World 03 · Production connection

The lazy Anomaly definition registers one production arrival anchor and a return connection inside the new street passage. Cold Storage exposes its east connection once the restored reel and one of its existing supporting entries are present. The shared walk-zone and inspection system can activate either direction.

The shared controller solves the player's hull in chart metres. The Anomaly supplies a view frame and world-space inspection function. The other worlds use the default camera placement. Each world entry resets height, vertical velocity and ground state using its named spawn. Reloads in The Anomaly restore its sheltered arrival anchor.
