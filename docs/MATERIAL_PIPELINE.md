# Material pipeline

Runtime materials use Three.js and local WebP textures. The asset register records origins, usage, and memory estimates. The Receiver keeps one copy of each authored map per active world, including textures shared between its Quality presets and between masonry, piers, and stair flights. [Asset inventory](ASSET_REGISTER.md)

## Add a surface

1. Inspect the provider's albedo and a shaded preview. Prefer CC0 sources with neutral lighting, plausible physical scale, and details that suit the existing geometry. Prefer seam-free paving where the scene already models joints.
2. Acquire the albedo, OpenGL normal, and roughness individually. The Poly Haven file APIs in the table below provide official CDN URLs and hashes. Use 1K or smaller downloads when possible. The file API lists the names under `Diffuse`, `nor_gl`, and `Rough`.
3. Put the prepared files in `src/assets/materials/`. Import each filename with Vite's `?no-inline` suffix so the browser can request it separately from the application JavaScript. A built installation works from a relative HTTP path.
4. Define the shared surface in the world's material registry. Supply albedo, roughness, normal strength, and a scalar metalness appropriate to the material. The current surfaces use vertex colors for tints and broad lighting. Treat the albedo as a multiplier when preparing a map for that approach.
5. Choose a projection in metres before batching geometry. Match the source dimensions and the direction of grain, allowing intentional artistic scaling. Use close and ordinary-distance views to check repetition, stretch, normal direction, and seam alignment.
6. Run the native production walkthrough and test unavailable maps. Record compressed bytes, decoded dimensions, origin, licence, and any changes made to the source maps.

Make derivatives with optional Python and Pillow installed on the authoring machine. Runtime and Vite builds only use the checked-in WebP files.

```sh
python3 scripts/materials/prepare.py input-diffuse.jpg src/assets/materials/example-albedo.webp \
  --edge 1024 --albedo-mean 218 --contrast 0.61 --chroma 0.12
python3 scripts/materials/prepare.py input-normal-gl.jpg src/assets/materials/example-normal.webp --edge 512
```

Albedo is recentered in sRGB to preserve the station's vertex tints and the intensity of its baked spill. The script scales source luminance contrast and chroma separately. The optional `--secondary-albedo` and `--secondary-contrast` add centered luminance variation from a second approved source without another texture binding. The longest edge is capped at the requested size while preserving aspect ratio. It encodes albedo as WebP quality 87 and downsamples data maps with Lanczos before lossless WebP encoding. The source GL normals retain their green channel orientation. Provider previews, displacement, and AO are excluded from the Receiver material sets. The runtime source uses the M07A.1 vertex lighting approximations and contact shadows for broad local shading.

| Set | Albedo mean / contrast / chroma | Physical mapping | Official files |
| --- | --- | --- | --- |
| Cast | 218 / 0.61 / 0.12, plus Concrete diffuse variation at 0.43 | 1.23 m local concrete, 2.4 m exterior tiles | [Rough Concrete files](https://api.polyhaven.com/files/rough_concrete) · [Concrete files](https://api.polyhaven.com/files/concrete) |
| Paving | 213 / 1.48 / 0.22 | 3 m tile with deterministic slab offsets | [Concrete Floor Worn 001 files](https://api.polyhaven.com/files/concrete_floor_worn_001) |
| Timber | 210 / 1.38 / 0.22 | Grain follows the length of the desk and ceiling. Desk tile 1.50 × 0.95 m, ceiling tile 2.00 × 1.55 m | [Dark Wood files](https://api.polyhaven.com/files/dark_wood) |
| Upholstery | 219 / 1.25 / 0.08 | 0.27 m tile on the seat and back, reduced from the original 0.50 m | [Fabric Pattern 05 files](https://api.polyhaven.com/files/fabric_pattern_05) |
| Enamel | 227 / 1.55 / 0.30 | 1 m tile with deterministic piece offsets | [Green Metal Rust files](https://api.polyhaven.com/files/green_metal_rust) |

## Runtime behavior

- `surfaceLibrary.ts` uses sRGB for color and linear sampling for map data. OpenGL tangent-space normals use positive Y with per-surface strength. When an authored set needs packed AO, roughness and metalness, use the same local URL for all three slots. Three.js reads red, green and blue respectively. Use an AO set only where the geometry and existing lighting warrant it.
- The textures repeat with trilinear mip filtering. The geometry projects along each dominant face normal in metres, with tangent orientation preserved on opposing faces. The stair's UVs travel with the geometry when it transforms. Sparse cast joints, slab seams and all furniture geometry stay in their original places.
- Low shades the large surfaces with Lambert and fetches the five albedo files. Small exposed steel, brass and Bakelite pieces use untextured PBR. Medium and High use Standard shading for near concrete, paving, timber, cloth and enamel, and share their albedo, normal and roughness maps. Exterior concrete stays diffuse across the presets.
- Each binding starts with a one-pixel map and its final shader variant. The entry and HTML archive stay available while local images decode. Invalid or missing images keep their neutral fallback. Successful decodes replace the placeholder GPU allocation and invalidate demand rendering. A quality switch reuses requested images. Unmount disposes texture and material GPU resources and ignores callbacks from the previous generation.
- These sources use 1024-pixel architecture albedo, 512 or 256-pixel detail and no displacement. Fresh Low uses about 14.7 MiB in material textures and Medium or High adds about 6.0 MiB. This estimate excludes the framebuffer, procedural sky, UI textures and render targets.

[Matched material comparisons and native benchmark](screenshots/milestone-07a.2/README.md)
