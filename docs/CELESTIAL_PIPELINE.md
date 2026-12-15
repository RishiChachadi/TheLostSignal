# Celestial Rendering Pipeline

Milestone 07A.4 introduces a modular celestial rendering pipeline under [`src/game/rendering/celestial/`](../src/game/rendering/celestial/) composed through [`Vista.tsx`](../src/game/rendering/Vista.tsx), paired with refined exterior atmospheric perspective in [`Receiver.tsx`](../src/game/worlds/receiver/Receiver.tsx), [`bakedLighting.ts`](../src/game/worlds/receiver/bakedLighting.ts), and [`CanyonHaze.tsx`](../src/game/worlds/receiver/CanyonHaze.tsx).

## 1. Architecture and Scene Layering

The pipeline keeps astronomical vistas isolated from interior world physics, collision bounds, and anomaly state machines:

- **`CosmicSkyDome`** ([CosmicSkyDome.tsx](../src/game/rendering/celestial/CosmicSkyDome.tsx)): Inverted sky sphere (`radius = 358`, `32 × 20` segments, `BackSide`, `depthWrite = false`, `renderOrder = 10`) rendered in the opaque pass *after* opaque architectural batches and the planet sphere so occluded screen fragments exit early at hardware depth testing.
- **`Starfield`** ([Starfield.tsx](../src/game/rendering/celestial/Starfield.tsx)): Single `Points` draw call (`2,400` deterministic seeded points at `radius = 336`, `renderOrder = 1`, `AdditiveBlending`, `depthWrite = false`). Draws in the transparent pass after the opaque planet (`z ≈ -225`) and concrete piers have populated the depth buffer, guaranteeing clean occlusion behind dark planetary hemispheres and foreground masonry.
- **`GasGiant`** ([GasGiant.tsx](../src/game/rendering/celestial/GasGiant.tsx)): Coplanar parent transform (`RING_TILT`) nesting the planetary sphere (`72 × 48` segments) and ring disc (`RingGeometry`, `128` radial segments, `DoubleSide`, `forceSinglePass`, `depthWrite = false`), paired with a soft `BackSide` exosphere shell (`1.042 × R`).
- **`celestialTypes.ts`** ([celestialTypes.ts](../src/game/rendering/celestial/celestialTypes.ts)): Shared configuration contracts for sky dust palettes, starfields, planetary bodies, rings, and planned future phenomena.

## 2. Procedural Texture Pipeline (`celestialTextures.ts`)

All celestial textures are deterministic, zero-network CPU-generated `DataTexture` maps built once per scene mount (`src/game/rendering/celestial/celestialTextures.ts`):

| Asset | Dimensions | Filtering & Wrapping | Channel Layout | Approx. GPU Memory |
| :--- | :--- | :--- | :--- | :--- |
| Cosmic dust map | `512 × 256` RGBA | `LinearMipmapLinearFilter`, `RepeatWrapping` (S & T) | `R`: broad nebula envelope, `G`: filament ridge wisps, `B`: dark dust rift mask, `A`: warm core condensation | `~0.67 MiB` (incl. mipmaps) |
| Gas giant cloud map | `1024 × 512` RGBA | `LinearMipmapLinearFilter`, `RepeatWrapping` S / `ClampToEdgeWrapping` T | `R`: zonal belt luminance, `G`: micro-relief height, `B`: zone tint mask, `A`: `255` | `~2.67 MiB` (incl. mipmaps) |
| Ring profile map | `512 × 2` RGBA (linear) | `LinearMipmapLinearFilter`, `ClampToEdgeWrapping` | `RGB`: linear ice/dust albedo, `A`: radial optical depth (`C`-ring, `B`-ring, Cassini Division, `A`-ring, Encke gap, `F`-ring) | `< 6 KiB` |

Packing octaves into RGBA texture channels moves multi-octave turbulent FBM computation off the full-screen fragment shader onto a one-time ~1–2 ms CPU startup synthesis, avoiding expensive noise loops on Intel HD Graphics 4400. Because `CosmicSkyDome` rotates detail octaves in UV space, both `wrapS` and `wrapT` use periodic `RepeatWrapping` to prevent border-clamp streaking.

## 3. Shader Techniques

- **Spherical Gas Giant & Dusk Terminator**: Combines Minnaert-style limb darkening (`pow(lambert, 0.72) * pow(facing, 0.34)`) with subtle warm Rayleigh/aerosol scattering across the dusk terminator (`smoothstep(-0.16, 0.14, sunDot)`), faint ring-shine illumination on the night hemisphere facing the illuminated ring plane, and Fresnel limb scattering integrated against the `1.042 × R` outer exosphere shell (`pow(clamp(facing / 0.281, 0, 1), 3.0)` so opacity falls smoothly to zero at the outer silhouette).
- **Exact Mutual Planet–Ring Shadows**:
  - *Ring shadow on planet*: Intersects each surface ray toward `CELESTIAL_SUNLIGHT` with the equatorial ring plane and samples `ringMap` radially, projecting crisp Cassini Division sunlight and B/A-ring attenuation bands onto the cloud tops without raymarching.
  - *Planet umbra on rings*: Computes closest solar-ray distance to the sphere core (`umbra`), tinting the shadowed arc to cold twilight slate with a faint warm penumbra refraction rim while **preserving `ring.a`** so shadowed rings continue to occlude stars cleanly.
- **Galactic-Plane Sky & Spectral Starfield**: `CosmicSkyDome` projects directions into a tilted galactic plane (`galLat`, `galLon`) to eliminate zenith UV pinching and blends rotated, mip-filtered teal, muted violet, warm-gold dust, and dark absorption rifts. Stars use a Gaussian/Airy radial PSF over 4 spectral temperature tints with a power-law brightness curve and zero twinkling.
- **Atmospheric Perspective & Motion**: `Receiver.tsx` sets exponential depth fog to `#243d4d` at `0.0112` density alongside `'distant'` vertical lightwell baking in `bakedLighting.ts` and multi-depth haze shafts in `CanyonHaze.tsx`. Cloud (`0.0011` UV/s), dust (`0.00055` UV/s), and haze (`0.22` rad/s) drift deterministically only when `prefers-reduced-motion: reduce` is inactive.

## 4. Performance Considerations (Intel HD Graphics 4400 Baseline)

- **Zero fullscreen post-processing**: Tone mapping (`ACESFilmicToneMapping`, exposure `1.04`) and sRGB conversion remain inline via `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` inside each celestial material, avoiding extra render targets and full-screen passes.
- **Total celestial footprint**: `5` draw calls (`Sky`, `Starfield`, `Planet`, `Atmosphere`, `Rings`), `~10.9k` vertices/triangles across sphere + rings (`~6.7k` triangles added over M07A.3), ~`3.35 MiB` GPU celestial texture memory, and zero network asset transfers.
- **High-quality active-tuning finding**: Targeted M07A.4 profiling showed that High (`1344 × 840` buffer at `1.4` DPR, `4×` MSAA) filled the fragment pipeline near the `16.67 ms` vsync threshold (~2× pixel count vs Medium `960 × 600`), while software `ctx.shadowBlur = 9` on the 20 Hz oscilloscope CRT canvas (`ActiveScope`) and full-scene React re-renders pushed tail frames to `50–83.3 ms`. Replacing `ctx.shadowBlur` with a dual-pass stroke and isolating static geometry inside `memo(StationArchitecture)` preserves visual fidelity cleanly across Low, Medium, and High.

## 5. Planned Reuse in Future Worlds

The components under `src/game/rendering/celestial/` are world-agnostic and documented for subsequent environments (not implemented in M07A.4):

- **Starfields & Nebulae**: Reuse `Starfield` and `CosmicSkyDome` by parameterizing `StarfieldConfig`, `CosmicDustPalette`, and galactic-pole orientation (e.g., Memory Tide open-horizon reflections or Unwritten Frontier deep void).
- **Atmospheric Planets**: Reuse `GasGiant` and `createGasGiantTexture` with custom zonal profiles and limb/terminator color uniforms for rocky-haze or ice worlds.
- **Auroras**: Layer additive ribbon meshes referencing `AuroraRibbonSpec` with vertex-phase UV flow in `useFrame` (gated by reduced motion).
- **Black Holes & Large-Scale Luminous Phenomena**: Reuse the stationary celestial dome, analytical ray-plane shadow/glow math, and `SingularityHorizonSpec` contracts (an accretion disc shader + luminous slit sphere cleanly fits the existing zero-raymarch single-pass pattern without full-screen gravitational distortion passes).

## M12.1 · World 04 development renderer

The Singularity uses the shared seeded cosmic-dust generator and a dedicated world-space lens shader. Remapping the background direction before sampling the star atlas allows the same pass to shade the shadow, deflected stars, nebulae and two lensed images of the foreground accretion disk. One far, opaque draw follows the interior’s opaque batches. The glazing composites after that draw and every atlas is released with the scene. See the [black hole rendering notes](BLACK_HOLE_RENDERING.md) for approximations and future lookup-table options.

## M12.1A · Larger apparent lens and disk structure

The observatory refinement raises and widens the fixed celestial subject. Mipmapped filament colours and density use more radial frequency variation at the same texture binding count. The Low branch keeps its simpler sky and disk evaluation. Background-only points in the lens cone skip emission texture reads, and fully shadowed pixels bypass the sky sample. [Refinement and physical assumptions](BLACK_HOLE_RENDERING.md#m121a-framing-and-emission)
