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
