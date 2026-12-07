# Static prop asset pipeline

The Receiver uses original fitted geometry for its furniture, lamp and instrument. The headphones demonstrate a standalone local GLB. The game uses Three.js's bundled loader, loaded asynchronously from the build. The same application runs with the model file missing or malformed. [Prop inventory and budgets](ASSET_REGISTER.md#m07a3-prop-inventory)

## Acquire and prepare an asset

1. Select a source whose rendered silhouette fits the concept and whose redistribution rights are explicit. Record the source URL, creator, licence, attribution requirements, and any edits. Prefer CC0 and supply artwork and texture notices with the build when a licence requires them.
2. Check the silhouette and dimensions in the receiving environment. glTF uses metres and Y up. Use a floor or tabletop contact pivot and document forward orientation. Model coordinates are local. Position, Euler rotation, and uniform or per-axis scale are assigned at the scene boundary. Make final assembly and inspection decisions against the bounds in the world layout.
3. Remove unnecessary hidden surfaces, repeated material variants and unused vertex attributes. Merge or instance compatible geometry, weld vertices where UV, color and normal seams agree, and keep simple material slots. Measure triangles from accessor indices or the decoded mesh. Use the established 256/512-pixel prop texture budgets, reserving 1024 for a measured hero use.
4. Check each embedded image and renderer feature against the existing runtime. Keep albedo in sRGB and roughness, metalness and normal channels in linear data space. Use vertex colors or reuse existing material maps where a model can share them. Audit decoded storage separately from download bytes. The current loader supports standard static glTF 2.0 and GLB. Assets with animation, skinning or decoder-dependent compression belong to a separate integration review.
5. Put the prepared GLB in `src/assets/props/` and import it with Vite's `?url&no-inline`. For split glTF, ship the JSON and its companion paths together as local resources. Verify a production build from its intended relative base.
6. Render through `StaticProp.tsx` using the fixed world transform, a map from glTF material names to scene finishes, the preset shadow flag, and a procedural fallback. Use the same coordinates and clearance in both forms. Capture close views and ordinary gameplay views. Check failed responses, malformed model data, context recovery and the target-GPU walkthrough.

## Runtime ownership

The URL cache holds one shared decode promise and resource set while a prop is in use. Each instance clones the object hierarchy, so local transforms and material overrides are independent. Geometries and original materials stay shared. Scene overrides retain their existing material-library ownership. The last reference releases the cached geometry, materials, textures and owned image bitmaps, including an in-flight decode that finishes after unmount. Resource URLs remain local to the application origin, with inline glTF data supported. The fallback renders while the request is pending and remains visible on failure. An arriving model refreshes the static lamp shadow on High.

## Receiver headphones

The local origin is the tabletop anchor at `(-4.727, 0.845, -0.087)`. The Y axis is up, the headband points toward negative X, and the cups lie along Z. Approximate extents are 0.470 × 0.101 × 0.404 m including the laid cable and yokes. The pads rest against the desk and the model clears the postcard. The GLB names its three materials `rubber`, `bakelite` and `hardware`, which map directly to the Receiver's corresponding finishes. Low and Medium use the same mesh and colors. High also uses the existing lamp shadow.

Regenerate the binary and audit the authored geometry with the repository's installed Vite tooling.

```sh
node_modules/.bin/vite-node scripts/props/export-headphones.ts
node_modules/.bin/vite-node scripts/props/audit.ts
```

The exporter uses Three.js's GLTFExporter and vertex welding. The index, UV, normal and color data stay in the GLB. The lower-detail fallback uses the same parametric source and needs no image or model request. No owner-supplied model or additional acquisition is pending for M07A.3.

[Matched views, fit checks and native measurements](screenshots/milestone-07a.3/README.md)
