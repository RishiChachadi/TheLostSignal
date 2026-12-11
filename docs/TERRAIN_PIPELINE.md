# Alpine Terrain Pipeline (`M10`)

Cold Storage's mountain panorama (`src/game/worlds/coldStorage/MountainTerrain.tsx`) renders an expansive alpine canyon and distant ridge skyline on Intel HD Graphics 4400 without external heightmap downloads or multi-pass terrain shaders.

## Deterministic Ridged Multifractal Synthesis

`sampleAlpineElevation(x, z)` combines:
1. **Domain-warped 4-octave ridged FBM (`ridgedFbm`)**: Generates sharp geological ridgelines (`1 - |noise|`) rather than smooth sinusoidal hills or repetitive cones.
2. **Glacial Valley & Cliff Shaping**: Carves a deep canyon trough around `Z ~ 32` (`-22 m`), raises a steep north/west mountainside behind the facility (`Z < -3`, `X < -16`), and builds an opposite cliff shoulder (`Z > 52`) culminating in twin hero alpine peaks (`[42, 152]` and `[-64, 145]`).
3. **Facility Pad Carving**: Smoothly clamps elevation beneath playable Cold Storage slabs (`Y <= 1.4 m` under upper terrace/rooms, `Y <= -1.6 m` under stairs/lower walkway) so piers anchor cleanly into rock without terrain intersecting floors.

## Vertex-Baked Slope & Dusk Shading

To keep draw calls minimal (`2` static `MeshLambertMaterial` terrain meshes + `1` conifer `InstancedMesh` + `1` outpost/pylon batch), `buildTerrainPatch` computes vertex normals and bakes material transitions directly into vertex colors:
- Steep slopes (`normal.y < 0.72`) expose dark slate rock (`#1e2633`–`#333f52`).
- Gentler ledges accumulate blue-shadowed (`#8ea4c2`) to silver-white (`#dce6f2`) snow.
- High south-east flanks (`y > 16 m`) receive a restrained lavender-pink sunset rim kiss (`#c99ba6`).
- Conifer trees (`Low: 65`, `Standard: 125`, `High: 180` instances) and the distant opposite-cliff research outpost + cable-car pylons reuse single merged/instanced draw calls.
