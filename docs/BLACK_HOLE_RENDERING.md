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

## M12.1A framing and emission

The fixed scene location is now (9, 29, −147) with a 23.8-unit apparent shadow radius. The higher focal position and larger apparent diameter are art direction. The larger angular extent is a property of those scene-space parameters, so camera motion still reveals parallax with the hall and glazing. The physical inspiration remains the lensing of the front and back of the disk and the azimuthal emission bias motivated by Doppler beaming. The angular scale, thin critical curve, falloff and near-shadow remap are authored approximations. The coordinate inputs describe a scene composition, without inferring a gravitational mass or evaluating full general-relativistic trajectories.

The emission atlas now packs three bands of seeded detail at 512 × 256. Logarithmic phase offsets and several radial frequencies produce a sheared texture with broken fine structure. The disk clock remains slow and freezes for reduced motion. The seeded star field uses a varying acceptance rate along a broad galactic band and a brightness-dependent atlas footprint. The sky remap is weaker outside the lensed shadow. Shader branches skip disk samples outside visible emission and background reads in the fully dark shadow. There is one celestial draw with the same texture count and no added render target. The widened filament atlas adds approximately 0.33 MiB including mipmaps.

## M12.2 disk extent

The old facing > 0.82 early-out restricted rays to a cone of about 35°. At the close review pose the 85.6-unit centre distance yields a cutoff near 2.51 shadow radii on the impact plane, inside the luminous direct annulus. This cut across both ends before the radial smoothstep could reach zero. The sky sphere covers the entire view, and the repeating azimuth, clamped radial mipmapped atlas supplies detail. There is no alpha-tested quad edge.

The shader now derives the cone from the six-radius support of the stellar deflection. Emission still has a tighter 3.4-radius branch. The direct annulus fades smoothly from 1.56 to 3.18 in its own elliptical coordinates. Centre, shadow radius, drift and resource costs in draws and textures are unchanged. The effect remains an artistic approximation without general-relativistic ray tracing.

## M12.3 · Exterior sightlines

The promenade and the last hall use the unchanged M12.2 renderer and the same world-space centre, radius, taper, disk clock and star atlases. The visitor changes position and direction along the semicircle. The seated target is the same centre used in the observatory. The walk never scales the lens in response to a viewpoint. Its apparent size and the architecture suspended beside it are deliberately fictional. No survival conditions follow from this image.
