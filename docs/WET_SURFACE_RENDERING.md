# Wet asphalt

[Road detail](screenshots/milestone-11.1/road.png) · [Shader](../src/game/worlds/anomaly/WetStreet.tsx)

The asphalt projects in metres on the Y=0 plane. Diffuse samples at two scales supply aggregate colour. A shifted repair patch, broken white edges, a three-scale noise mask and small-scale grain vary the response. The directional half vector of each nearby light gives a highlight even on Low. The pavement is separate, with concrete modules, drain strips and inset grilles. Doorsteps use diffuse finishes so they remain comparatively dry.

| Quality | Maps | Reflection |
| --- | --- | --- |
| Low | 512² colour | Local highlights and analytic sky tint, one scene pass |
| Standard | 1024² colour, GL normal and roughness | 512 × 288 planar view |
| High | Same detailed maps | 1024 × 576 planar view, three displaced taps and expanding rain rings |

The Three.js Reflector uses the active scene, a clipped mirrored camera and an unmultisampled target. Rough patches distort that projection more strongly. Grazing angles and pooled water increase its weight. This captures actual doors and signs that a fixed environment map cannot follow. Screen-space reflections would lose off-screen light sources. A second pass costs geometry throughput, so Low skips it. This comparison is a design evaluation. Only the selected paths have frame measurements.

The target colour attachment alone uses approximately 1.13 / 4.5 MiB at RGBA16F, plus depth and driver storage. On exit dispose the target, material and plane. The surface library owns the map lifetimes. The road is flat, with shader ripples and approximate light visibility. It does not simulate run-off or fully occluded light transport.
