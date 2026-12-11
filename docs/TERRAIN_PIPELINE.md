# Alpine Terrain Pipeline (`M10`)

Cold Storage's mountain panorama (`src/game/worlds/coldStorage/MountainTerrain.tsx`) renders an expansive alpine canyon and distant ridge skyline on Intel HD Graphics 4400 without external heightmap downloads or multi-pass terrain shaders.

## Deterministic Ridged Multifractal Synthesis (`M10A.1`)

`sampleAlpineElevation(x, z)` combines:
1. **Domain-warped 5-octave ridged FBM (`ridgedFbm`) + spur octaves**: Generates sharp geological ridgelines (`1 - |noise|`), branching spurs, and signature jagged alpine peaks (`[52, 178]`, `[6, 205]`, `[-74, 168]`).
2. **Three Distinct Depth Layers (`MountainTerrain.tsx`)**:
   - `nearCliff` (`-58..66, -42..46`): Craggy local cliffside and canyon floor (`54²` Low / `82²` Detailed).
   - `midMountains` (`-250..290, 38..138`): Opposite cliff shoulder, carved research-outpost shelf (`[48, 76]`), and forested valley slopes (`hazeBlend = 0.14`).
   - `farPeaks` (`-290..330, 118..290`, front skirt tapered cleanly below `midMountains`): Towering jagged alpine skyline (`hazeBlend = 0.36`).
3. **Facility Pad Carving**: Smoothly clamps elevation beneath playable Cold Storage slabs (`Y <= 1.4 m` under upper terrace/rooms, `Y <= -1.6 m` under stairs/lower walkway) so piers anchor cleanly into rock without terrain intersecting floors.

## Vertex-Baked Slope, Rock/Snow Detail & Grounded Groves

- `createTerrainDetailTexture()` synthesizes a `128 × 128` deterministic mineral/strata `CanvasTexture` (`terrainMat`) shared across all three terrain layers.
- Vertex colors separate exposed slate granite (`#364255`–`#54647a`), readable blue-hour shadow snow (`#8ea9cc`–`#e4eef9`), and upper SE-facing lavender-pink alpenglow (`#e3b1b6`).
- Clustered 3-tier snow-dusted conifers (`110` / `190` / `260` instances across 10 valley groves, slope-filtered and grounded `-0.65 m`) and the grounded opposite-cliff research outpost + dual-cable aerial tramway with 2 suspended gondolas complete the valley silhouette.

## M10A.1R production terrain

Low and Standard retain the M10A.1 elevation field, three meshes and inexpensive Lambert shading. High embeds asymmetric ridgeline profiles into the inherited terrain, including an eastern cirque in the arrival terrace sightline and a higher, softer rear range. The local floor pads stay in the inherited field. High uses 158 × 120, 270 × 100 and 270 × 168 segments for its cliff, opposite slope and connected skyline. The two distant patches share their seam coordinates. Farther mountains fade through a continuous vertex grade and scene distance fog.

High samples a 256² mipmapped procedural mineral map along three axes to reduce cliff streaking. Geological bedding, hillshade, elevation, and slope separate the exposed faces and snow-filled chutes. A height-weighted fog contribution fills the valley in the terrain shader. Tree bases and tram infrastructure use triangle interpolation on the actual preset meshes. Forest instances are filtered by slope, elevation and proximity to the outpost. High varies branch shape, tree scale and rotation within shared instanced groves. No terrain images or new model downloads are required.
