# Black hole rendering

The celestial laboratory loads at `/?preview=singularity&stage=celestial` on the Vite development server. WASD translates the viewpoint, drag rotates it, and 1–3 switch presets. The playback clock is suspended in menus and stops advancing under reduced motion.

Every shaded fragment reconstructs a world-space sight line on the enclosing celestial sphere. A tangent plane at the fixed lens centre measures impact radius and orientation in units of the apparent shadow radius. The solver uses that coordinate for a softened radial sky remap and two warped images of the same procedural disk. The upper image opens into a broad arc. The lower image compresses toward the dark shadow. The foreground annulus layers across the shadow and flattens in response to inclination. Its light falls off with radius, and one side receives a Doppler-inspired brightness bias. The logarithmic winding of features in real disks is approximated by seeded radial and azimuthal filaments that shear slowly. A thin critical-curve highlight and a soft High-tier halo are computed inline. [NASA visualization and physical interpretation](https://svs.gsfc.nasa.gov/13326/)

The numbers encode apparent dimensions and brightness. Mass, spin, orbital speed, physical separation and temperature are unspecified. The solution is inspired by the images expected from a spherical, nonrotating object. The shadow is a capture silhouette. The curves, stellar deflection, visible apparent size, adapted colour palette and observer position are chosen for composition.

| Approach | Assessment |
| --- | --- |
| Analytic remap | Stable, bounded fragment work with continuous camera translation. Selected for sky bending and the lensed image coordinates. |
| Shader ray bending | The softened radial remap is the selected real-time approximation. Its near-shadow correction on Standard and High is artistic. |
| Precomputed geodesic lookup | A candidate for a more physical solution when later milestones need arbitrary orbital viewpoints or higher-order images. This approach requires dedicated sampling and filtering near the critical curve. [Bruneton’s precomputed beam tracer](https://arxiv.org/abs/2010.08735) |
| Bounded ray integration | A future reference or compute experiment. Fixed integration budgets near the critical curve introduce steep accuracy and cost tradeoffs. This milestone performs no per-pixel integration. |
| Hybrid procedural textures and analytical geometry | Selected for emission. A three-channel filament atlas amortizes seeded detail, with analytic emission envelopes and silhouettes. |

Low uses a 1024 × 512 star atlas and one filament channel. Standard introduces a 2048 × 1024 atlas, cloud detail and stronger near-shadow deflection. High uses denser stars, additional filament structure and an inline halo. All three preserve the geometry, silhouette, scale and colour families. The renderer has one depth-tested opaque draw after scene architecture, three mipmapped textures, one geometry, no framebuffer allocation, and no temporal accumulation. Ordinary architecture writes depth first. Transparent glazing remains an independent foreground layer. Photography uses the same scene and shader.

Approximate combined celestial atlas cost including mipmaps is 3.7 MiB Low and 11.7 MiB Standard or High. Memory estimates exclude the main framebuffer and WebGL driver overhead.
