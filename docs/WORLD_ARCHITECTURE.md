# World architecture proposal

WORLD 00 (*The Receiver*) is frozen as the completed reference implementation as of Milestone 07A.5. Introduce this multi-world boundary in Milestone 08 when building World 01 (*Memory Tide*).

## Current ownership

- `WorldCanvas` owns the canvas, frame loop, camera, and lightweight `CaptureBridge` (`photography.ts`) for render-on-demand local PNG capture, and imports the Receiver scene, layout, ray targets, anomaly visibility and console camera directly.
- `player.ts` owns movement and look math. Its spawn and calls to `getFloors` and `getObstacles` are Receiver-specific. `collision.ts` already accepts rectilinear floor and obstacle lists and will extend in M08+ for traversal, jumping, and variable-gravity volumes.
- `useGame` owns the session reducer, input, pointer lock, visibility, settings, and Photography Mode transitions, along with Receiver anomaly state, exit progression and station audio. `useInstrument` owns Receiver tuning and transmission recovery.
- `App` renders one world and the shared station-styled HTML shell (`src/style.css`). Its archive composes Receiver content and progression summaries directly. The flooded south passage ends inside WORLD 00.

## Planned world progression (Creative Bible 2.0)

- `World 00` (`receiver`): **The Receiver** — frozen vertical slice (M01–M07A.5).
- `World 01`: **Memory Tide** — oceanic threshold beyond the flooded south passage (M08+).
- `World 02`: **Cold Storage** — vault/archive architecture (planned M09+).
- `World 03`: **The Anomaly** — observation-law escalation (planned).
- `World 04`: **The Singularity + The Void** — deep celestial/gravitational transition (planned).
- `World 05`: **The Unwritten Frontier** — late-arc frontier (planned).
- `World 06`: **Outside the Delivery Zone** — closing threshold (planned).

Keep public builds limited to owner-approved worlds and entries per [Creative Bible 2.0](the-lost-signal-design-bible.md).

## Registry and world definition

Keep a synchronous registry of stable world IDs, public display names and lazy loaders. The Receiver entry could point to `import('./receiver/world')`. Keep archive metadata and save schemas in lightweight modules so reading the archive does not load a 3D scene. Require each reachable world to have a default spawn and each connection to name a valid destination spawn. Persist stable world and portal IDs independent of folder names.

A module supplies its scene, camera preferences, named spawn poses, collision query, inspection targets and occluders, progression hooks and optional audio factory. It accepts shared input and player pose, graphics and accessibility settings, a view of local progress, and functions to record discoveries or request a transition. Receiver candidate selection, console controls, lamp response and anomaly checks belong behind this interface. Keep WebGL 2, metre units and the current axes across worlds initially.

## Lifecycle and transition interface

Keep one application shell, player/input record and canvas. Use the session reducer to coordinate loading, exploring, inspection and transition UI. A portal requests `{ destinationWorldId, destinationSpawnId, returnSpawnId }` once its source rule passes.

1. Resolve the destination, pause movement, clear held input, save the source checkpoint and suspend its sound. Show a brief text status. Use a cut or a short fade that respects reduced motion.
2. Load the module under a transition token. Keep the source mounted until the destination definition and spawn are validated. A failed load restores the source checkpoint. Retries get a fresh token, and stale completions are ignored.
3. Detach the source and release owned resources. Activate the destination scene, resolve collision, apply the named arrival pose and invalidate once. Restore movement through the existing pointer-lock or touch activation path.
4. Commit the destination checkpoint after activation. Keep only one heavy scene mounted. Suspend rendering on hidden tabs, including during pending transitions. A graphics error returns control to the shared HTML archive and offers retry from the last valid checkpoint.

## Collision and spawn management

Pass a world collision query to the shared mover on each step. Supply the Receiver's existing floors and obstacles through that port, including the bulkhead state, and retain its collision tests. Keep collision independent of render geometry and ray occluders. Add a new collision representation only if another environment requires it.

Give each spawn a position, yaw and pitch, and validate its player footprint against current collision before use. Use named safe anchors for entry, return journeys and Reset Position. Keep the live pose through local overlays. Save anchors rather than raw collision or pointer-lock state.

## Assets and audio

Load procedural generators and tracked art with each lazy module. A world owns its scene-specific geometries, materials, textures, audio sources, listeners and timers. Release them together on exit or failure. Manage shared resource ownership explicitly so an outgoing world cannot dispose assets still in use. Measure GPU and memory behavior across repeated round trips before prefetching heavy assets. A small module preload may precede a transition if hardware headroom permits.

Keep audio choice and gesture handling in the shell. Each world starts its graph only after user authorization, keeps sources bounded, and suspends or disposes them on exit, blur or visibility loss. Receiver radio/DSP and station synthesis remain world-owned. Require readable cues for audio that gates progress.

## Return journeys and save compatibility

Use explicit connections between world and spawn IDs in both directions. Store the last successfully entered portal and its return anchor in the checkpoint. Fall back to Receiver for unknown or invalid checkpoints. Returning visitors see durable changes such as an unsealed bulkhead, while transient timers restart from the saved durable state.

Keep the versioned settings, transmission, anomaly and artifact keys readable. Preserve existing IDs, including the distinction between the transmission and artifact both numbered 001. Qualify future records by world, kind and local ID and map old records into the Receiver namespace. The shell owns shared discoveries and publication filtering. Each world owns its durable progression schema and transitions. Add a separate versioned checkpoint key for world ID and arrival anchor. Validate known IDs and keep in-memory progress when storage is unavailable. The HTML archive remains available before any world loads.

## First implementation step

Extract a Receiver world adapter and exercise fresh-save, resume, reset, visibility, archive and graphics-loss tests against it. Add the registry and transition coordinator when a second world needs them. Use a disposable fixture to prove outbound and return travel, failed-load recovery, save migration and disposal before connecting packaged environments. Keep the public registry limited to owner-approved worlds.
