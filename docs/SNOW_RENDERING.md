# Snow & Winter Atmosphere Rendering (`M10`)

Cold Storage combines lightweight static snow accumulation, frosted industrial glazing, falling snow particles, and a blue-hour twilight dome while holding Low quality at `16.7 ms` median / `16.7 ms` p95 on Intel HD Graphics 4400.

## 1. Snow Accumulation (`buildFacility.ts`)

- **Irregular Wind-Drifted Fillets (`addSnowFillet`)**: Subdivided tapered snow strips hug terrace railings, wall bases, and overlook curbs with deterministic wave displacement along the inner edge so snow blends naturally into exposed concrete walking paths.
- **Stair & Railing Caps**: Exterior staircase tread edges carry snow wedges (`0.07 m` thick) leaving the center walking lane clear, and horizontal/sloped metal pipe railings carry thin aligned snow strips.

## 2. Frosted Industrial Windows (`coldStorageMaterials.ts`)

- `createFrostWindowTexture()` synthesizes a deterministic `128 × 128` `CanvasTexture` (`alphaMap`) concentrating crystalline ice along the perimeter of each glass pane while keeping pane centers clear so warm amber interior light remains visible from the frozen terrace.

## 3. Falling Snow Particles (`SnowSystem.tsx`)

- Single `THREE.Points` draw call with `AdditiveBlending` and `depthWrite: false`:
  - **Low**: `160` flakes
  - **Standard**: `300` flakes
  - **High**: `450` flakes
- Vertex shader `insideInterior(p)` masks flakes cleanly inside the Arrival Tunnel, Restoration Room, Main Archive Room, Frozen Vault, and Departure Tunnel so snow never falls indoors.
- Respects `prefers-reduced-motion: reduce` by freezing particle drift (`uTime = 0`).

## 4. Blue-Hour Twilight Sky (`BlueHourSky.tsx`)

- Single `BackSide` `SphereGeometry` shader blending twilight zenith (`#14213b`), slate blue (`#2e456b`), and lavender/dusty-pink horizon dusk (`#78668a` -> `#c28f91`) with subtle stationary-capable cirrus wisps and zenith stars.

## M10A.1R refinements

Snow fillets use upward-facing, continuously tapered strips with variable width and rounded cross sections. High adds drifts and thin frost variation across the terrace. Stair surfaces and collision heights remain independent. Falling snow remains one points draw, now with a near-camera fade and 160 / 260 / 355 flakes. Reduced motion holds the particles still. The sky's high-altitude stars are smaller and sparser to distinguish them from falling snow.
