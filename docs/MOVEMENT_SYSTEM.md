# Movement System (`M08`)

First-person movement in *The Lost Signal* combines planar walking, surface-height detection, velocity-based jumping, overhead ceiling clamping, and deterministic fall recovery inside a lightweight rectilinear 3D volume solver (`src/game/core/collision.ts`, `src/game/core/player.ts`), avoiding full physics-engine overhead on Intel HD Graphics 4400.

## Parameters (`DEFAULT_MOVEMENT_CONFIG`)

| Parameter | Default | Purpose |
| :--- | :--- | :--- |
| `walkSpeed` | `2.6 m/s` | Horizontal walk speed independent of camera pitch or diagonal direction |
| `jumpVelocity` | `3.2 m/s` | Initial vertical launch speed from grounded surfaces (`h = v^2 / 2g ≈ 0.522 m`) |
| `gravity` | `{ magnitude: 9.81, direction: [0, -1, 0] }` | Per-world gravitational acceleration magnitude and normalized down vector |
| `eyeHeight` | `1.70 m` | Camera offset above standing foot elevation `motion.y` |
| `playerHeight` | `1.80 m` | Vertical player hull height checked against `ceilings` |
| `stepHeight` | `0.24 m` | Maximum height a grounded player steps onto without jumping (`0.18 m` stairs) |
| `minSafeY` | `-4.0 m` | Hard out-of-bounds threshold triggering recovery to `safePose` / `fallbackSpawn` |
| `PLAYER_RADIUS` | `0.27 m` | Horizontal axis-aligned footprint half-extent (`0.54 × 0.54 m`) |

## Integration and Substepping

`stepPlayer` (`src/game/core/player.ts`) avoids frame-rate dependence and tab-resume tunneling:
1. **Delta clamp**: Incoming frame time is clamped to `dt = Math.min(0.12, Math.max(0, seconds))`.
2. **Jump consumption**: A jump triggers at most once per step while `motion.grounded` is `true` (preventing mid-air double jumps).
3. **Substepping (`<= 1/60 s`)**: Each frame splits into `subSteps = Math.max(1, Math.ceil(dt / (1 / 60)))` substeps.
4. **Constant-acceleration vertical step**: `vy1 = vy0 - gravity * subDt`, `y1 = y0 + 0.5 * (vy0 + vy1) * subDt` (exact Velocity Verlet parabola regardless of 30/60/120 Hz tick rate).

## Collision Model (`src/game/core/collision.ts`)

Each `WorldDefinition` provides `{ floors, obstacles, ceilings, occluders }`:
- **Floors (`FloorBounds`)**: XZ rectangles with `topY` (`0` default) and optional `minY`. Slabs with `topY > y + climbAllowance` (`stepHeight` when grounded, `0.02 m` when airborne) act horizontally as vertical riser faces so sheer ledges (e.g., Memory Tide's `0.40 m` plinth and `0.42 m` east terrace) block walking until the player jumps above them. Walkable floor coverage is enforced via recursive rectangle difference (`coveredByFloor`), so multi-slab joins are seamless while open outer edges remain impossible to cross.
- **Obstacles (`ObstacleBounds`)**: Optional vertical spans `[minY, maxY]` default to `[-Infinity, Infinity]`.
- **Ceilings (`CeilingBounds`)**: Overhead volumes `{ minX, maxX, minZ, maxZ, bottomY, topY? }` clamp upward jumps (`y + playerHeight <= bottomY`, zeroing upward `vy`) and prevent horizontally walking headfirst into low beams while elevated.
- **Receiver hardening (`src/game/worlds/receiver/layout.ts` & `world.ts`)**: All Receiver walls, observation bay parapets, passage walls, workstation furniture, archive cabinet, and the closed exit span `[-Infinity, Infinity]` vertically so jumping cannot bypass any architectural barrier. Four explicit `ceilings` slabs cover the entrance lintel (`2.688 m`), corridor (`2.935 m`), exit header (`2.52 m`), and passage ceiling (`3.10 m`).
- **Recovery (`recoverSafePose`)**: Out-of-bounds falls (`motion.y < minSafeY`), invalid geometry overlaps, or non-finite state restore cleanly to the most recent grounded `safePose` (or active world spawn), clearing `vy` to `0`.

## Controls and Accessibility

- **Input**: `Space` triggers jump during `'playing'` unless focus is currently inside an interactive HTML control (`button`, `input`, `select`, `textarea`, `a[href]`, `summary`, `[role="button"]`, `[role="slider"]`). Mobile touch interfaces provide `.touch-jump` (`JumpButton` in `TouchControls.tsx`) alongside `.move-stick`, `.drag-look`, and `.touch-inspect`.
- **Disabled phases**: Jumping and movement are suspended in `'entry'`, `'instrument'`, `'artifact'`, `'transitioning'`, `'paused'`, `'settings'`, and `'archive'`.
- **Visual comfort**: Zero camera shake, FOV pulse, or involuntary head-bobbing is applied during walking, jumping, or landing.

## Future Directional Gravity Roadmap (M11 — *The Anomaly*)

In M08, `MovementConfig.gravity` already captures per-world `magnitude` and unit `direction`, and vertical acceleration scales by `gravity.magnitude` (`downComponent` validated along `-Y`). To support M11 wall-walking and arbitrary localized gravity fields without breaking World 00–02:
1. Replace world `-Y` scalar extraction in `stepPlayer` with a full orthonormal local basis `(right, up = -normalize(gravity.direction), forward)` derived per frame.
2. Rotate look yaw/pitch cleanly around the local `up` normal and smoothly slerp the camera up-vector across gravity zone boundaries (snapping immediately when `prefers-reduced-motion: reduce` is enabled).
3. Replace axis-aligned XZ+Y floor decomposition with oriented bounding boxes (`OBB`) or surface-normal ray/capsule queries (`up` support normal vs obstacle lateral projection) inside gravity-anomaly volumes while leaving rectilinear XZ+Y worlds unchanged.
4. Keep M08's rule against persisting mid-air or unstable tilted checkpoint poses: saves persist only named safe anchor IDs (`currentWorldId`, `currentSpawnId`).
