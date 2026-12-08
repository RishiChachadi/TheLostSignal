# Water Rendering Architecture (`Memory Tide`)

`src/game/worlds/memoryTide/WaterBasin.tsx` implements shallow courtyard water calibrated specifically for Intel HD Graphics 4400 (WebGL 2, Mesa ANGLE) with deterministic disposal and dynamic presets.

## Technique & Shader Pipeline

1. **Plane & Projection**: Single basin quad (`y = WATER_Y = 0.12 m`) covering `BASIN_BOUNDS` (`X in [-13.5..13.5], Z in [-14.2..14.2]`).
2. **Precomputed Static Depth & Mask (`tDepth`, `256 × 256` RGBA `DataTexture`)**:
   - Computed once from `courtyardFloors` (`topY < WATER_Y`).
   - Pixels inside raised stairs, colonnades, stepping stones, or Pavilion plinths write `alpha = 0` and discard cleanly in the fragment shader so water wraps tightly around stepped ghat profiles with zero z-fighting.
   - Red channel encodes subtle depth feathering toward the basin interior for Beer-Lambert optical absorption (`exp(-waterDepth * 2.2)` blending shallow warm stone transmittance `#859c90` into deeper courtyard teal `#355f66`).
3. **Reduced-Resolution Planar Reflection Pass (`tReflection`)**:
   - Mirrors the active `PerspectiveCamera` cleanly across `y = WATER_Y` (`pos.y = 2 * WATER_Y - cam.y`, `lookAt` mirrored cleanly, `up.y = -up.y` keeping a right-handed `det = +1` view matrix without reversed face winding).
   - Uses `gl.clippingPlanes = [Plane(Vector3(0, 1, 0), -WATER_Y + 0.01)]` during the reflection sub-pass (disabling the water mesh itself and `localClippingEnabled = false` afterward) so submerged flagstones never bleed above the reflection plane.
   - Render target scaling by quality preset (`LinearFilter`, mipmaps off, no MSAA):

| Preset | Viewport (`960×600 @ 1.5x`) | Reflection Target Long Edge | Estimated Reflection RT Memory | Reflections Updated |
| --- | --- | --- | --- | --- |
| **Low** | `816 × 510` (`DPR 0.85`) | `256 px` (`~256 × 160`) | `~160 KB` (RGBA8) | Every 2nd rendered frame (`frameCount % 2`) |
| **Medium** | `960 × 600` (`DPR 1.00`) | `512 px` (`~512 × 320`) | `~640 KB` | Every frame |
| **High** | `1344 × 840` (`DPR 1.40`) | `896 px` (`~896 × 560`) | `~1.9 MB` | Every frame |

4. **Fresnel, Ripples & Reduced Motion (`uRipples[8]`, `uReducedMotion`)**:
   - Schlick Fresnel (`clamp(0.04 + 0.92 * pow(1 - NoV, 4.2), 0.05, 0.94)`) blends grazing sky/colonade mirror reflections with overhead top-down visibility of the `0.00 m` submerged flagstones (`46%` to `95%` opacity gradient).
   - Eight fixed `THREE.Vector4` uniform slots (`(x, z, t0, strength)`) track expanding ring wave gradients fed simultaneously by player basin footsteps (`WorldCanvas.tsx` pose velocity over `y < WATER_Y`) and `PaperBoat.tsx` launch/trailing wakes without dynamic uniform reallocation.
   - Multi-directional micro-waves (`w1`, `w2`, `w3`) freeze smoothly (`uReducedMotion = 1`) when `(prefers-reduced-motion: reduce)` matches.

## Intel HD Graphics 4400 Frame Pacing (`benchmark-{low,medium,high}.json`)

Measured on Mesa `Intel(R) HD Graphics 4400 (HSW GT2)` (`OpenGL ES 3.2`):

- **Low (`341.6 s` sustained walkthrough + 6 full basin laps, `20,470` frames)**: `16.7 ms` median, `16.7 ms` p95, `16.8 ms` p99 (`0` long tasks, `0` frames `>25 ms` across 4 of the 6 one-minute windows), `12–13` draw calls, `33.2k` triangles, steady `15` GPU geometries and `6` textures.
- **Medium (`105.4 s` full walkthrough, `5,809` frames)**: `16.7 ms` median, `16.8 ms` p95, `33.4 ms` p99 (`12–14` draw calls, `76.0k` triangles, `12` GPU textures).
- **High (`88.5 s` walkthrough with shadows + `896 px` reflections, `3,439` frames)**: `33.3 ms` median, `33.4 ms` p95, `33.4 ms` p99 (`0` long tasks, `14` GPU textures).

## Resource Disposal

Upon world transition (`MemoryTide` unmount), `WaterBasin` disposes its `WebGLRenderTarget`, `tDepth` `DataTexture`, `ShaderMaterial`, and basin `PlaneGeometry`, restoring `gl.localClippingEnabled = false` and clearing `gl.clippingPlanes`. Ten consecutive `Receiver ↔ Memory Tide` cycles confirmed flat GPU resource counts (`memory-tide: 14 geometries / 6 textures`, `receiver: 40 geometries / 13 textures`).
