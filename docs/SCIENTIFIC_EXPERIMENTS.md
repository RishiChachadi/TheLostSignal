# The Laws of Reality

## Laboratory models

All calculations use simulated seconds. Each frame contributes at most 100 ms of wall time before speed scaling. A longer stall stretches playback. No clock, sample index or integrator silently jumps to the new wall time. Each instrument owns its state independently of rendering quality.

### The Shape of Time

In one selected inertial frame, a clock in uniform motion accumulates τ = t / γ, where γ = (1 − β²)⁻¹ᐟ² and β = v/c lies between 0 and 0.999. Changing the model or rate starts a new comparison. This omits acceleration, reunion and signal travel time. See [OpenStax University Physics, Time dilation](https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_(OpenStax)/University_Physics_III_-_Optics_and_Modern_Physics_(OpenStax)/05%3A__Relativity/5.04%3A_Time_Dilation).

In the separate Schwarzschild model a clock held stationary outside a spherical nonrotating mass accumulates τ = t √(1 − rₛ/r), relative to coordinate time at infinity. The instrument stops at 1.01 rₛ. Holding station near the horizon would require enormous acceleration. Neither the illustrative orbits nor the sky shader determine this rate. See [Hamilton, JILA, Schwarzschild geometry](https://jila.colorado.edu/~ajsh/courses/bh/schwp.html).

### The Nature of Observation

For equally illuminated rectangular slits in the far field let s = sin θ and k = πs/λ. Width a and centre pitch d use micrometres and wavelength λ is converted from nanometres. The coherent two-slit result is sinc²(ka) cos²(kd), with sinc(x) = sin(x)/x and sinc(0) = 1. One slit retains just the envelope. See [MIT interference and diffraction notes](https://www.mit.edu/~ashrstnv/interference.html).

We replace the cosine squared by (1 + V cos(2kd))/(1 + V) for unit peak brightness. For distinguishability D we choose an ideal pure path marker saturating V² + D² ≤ 1, an upper limit on visibility [discussed in these Institute of Physics lecture slides](https://www.iopb.res.in/~iscqi2016/slides/conference/d2/udevi.pdf#page=27). The marker can carry path information without any human observer. This omits environmental noise and absolute light throughput.

Continuous mode is a classical intensity illustration. In event mode, independent draws from the normalized 513-bin distribution on |s| ≤ 0.018 use a seeded linear congruential generator and binary inverse CDF. The vertical coordinate is uniform for display. Storage stops at 32,768 events. No particle trajectories or full quantum dynamics are inferred.

### The Weight of a Difference

Each assembly has two massless rigid rods L = 1.05 m and two 1 kg point masses with g = 9.81 m/s². Absolute angles a,b increase from the downward vertical toward the right. Starting velocities are zero. The second assembly adds the chosen offset to a. With u,v the angular velocities, c = cos(a−b), s = sin(a−b), the rows of the mass matrix are (2,c) and (c,1). The right-hand side is (−2g sin(a)/L − sv², −g sin(b)/L + su²). Solving yields both accelerations. Compare [Neumann's Newtonian derivation](https://www.myphysicslab.com/pendulum/double-pendulum-en.html). Energy in joules relative to both rods down is L²(u² + v²/2 + cuv) + gL(3 − 2 cos a − cos b).

Fixed RK4 at 480 Hz uses reusable stages and linear angle interpolation for display. The last eight simulated seconds of tip positions are sampled at 60 Hz. Separation is Euclidean tip distance after aligning pivots. A close approach does not establish matching velocities. Some low-energy starts remain regular. The model neglects damping, mechanical stops and rod collisions. Chaotic paths lose long-term predictability even at small energy error.

The default pair reached 2.293 m separation within 20 s. Peak absolute energy drift sampled at 60 Hz across both systems for 120 s was 4.40 × 10⁻⁶ J. One-second state errors against 1920 Hz in the Euclidean norm of the numerical radian and radian-per-second components were 1.039 × 10⁻⁵, 4.286 × 10⁻⁷ and 2.064 × 10⁻⁸ at 120, 240 and 480 Hz. The test compares equal elapsed runs at 10, 60 and 144 render Hz.

## Operating notes

Aim at the enamel desk and inspect. The instrument view uses the same camera with a temporary view offset so the panel fits beside the apparatus, or below on a phone. The menu's optional ambience stays active at the controls. Tab traverses the panel, arrows change focused settings, and Step away or Escape restores exploration. The browser may refuse mouse recapture, in which case drag look and Capture mouse remain available.

- **Clocks** — Quick demo selects 0.99c. Velocity also offers 0, 0.6c and 0.8c. Gravity changes to a stationary experiment with r/rₛ from 1.01 through 20. The hands sweep once per elapsed minute on their respective clocks. Both digital faces and the console share the same readout sample.
- **Optics** — Quick demo opens a new 3,800-hit/s exposure. Intensity and Detections clear the plate when changing mode. Choose one or two slits, 380–750 nm, width 5–44 µm, separation 45–240 µm and 100–5,000 hits/s. D applies only to the two-slit case. The illuminated slit assembly exaggerates the openings for readability. The detector is a remote false-colour display. The beam, physical bench and vertical illumination profile are schematic.
- **Pendulums** — Identical clears the initial offset. Quick demo releases the pair at 132° and −30° with B offset by 0.15°, at 2× speed. Reset starts both together at the selected angles. Try a small swing before returning to the demonstration. Playback includes quarter speed. The explanatory panel gives the mechanical energy convention. Toggling trails leaves the circular history intact.

Reset retains the current pause choice. Quick demo resumes. Positions and settings of the experiments stay in memory across a walk to the other chambers. They freeze outside their own room and entrance. Reload starts fresh runs.

## The recorder

Only inspecting the anomalous record adds to the optional Archive. Each preview record has a stable ID in records.ts. Archive data follows the allowlisted worldDiscoveries format and merges discoveries from other visits. The key is lost-signal:singularity-preview:v1. The production journey never sees these IDs. Storage failure retains a session copy.

The 6.5-second fictional overlays have no feedback into the models. The clock overlay carries a pre-start time tag. The optical overlay draws one point beyond its own finite strip. For Chaos the recorder becomes available at 0.1 m tip separation and copies the first tip's recent path into two SVG channels. The actual live curves, sampling probabilities and time standards continue independently.

### Sampling at frame boundaries

When a detector exposure ends exactly at a whole hit, the fractional accumulator can land infinitesimally below the boundary. A tolerance of one billionth of a hit handles that roundoff. Subtracting the full hit retains the signed remainder. Tests cover rates of 100, 1,800, 3,800 and 5,000 hits/s at 10, 30, 60, 120 and 144 render Hz. A paused exposure adds zero hits. A long stall adds at most 100 ms of work.
