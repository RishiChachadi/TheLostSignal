# Directional gravity

Open `/?preview=anomaly&gravity=lab` on the development server. W climbs through the bend and S returns. Space jumps. R resets the pose and clears jump velocity. Two orange obstacles flank the approach. A low ceiling on the upper landing limits jump height. Run `node scripts/anomaly/gravity-lab.mjs` for two round trips with landings and reset in native Chrome.

## One continuous collision chart

The route is a straight approach, a circular quarter turn around X and a straight climb. Use the original player solver in intrinsic metres. X is east, h is distance along the surface normal, and decreasing z measures forward distance along the floor. This keeps the street chart identical to world coordinates before the bend. Discrete rotated rooms would require boundary transfers, duplicate corner contacts and rules for crossing seams in the air.

For bend start B and radius R, let a be (B − z) / R clamped to [0, π/2]. The end E is B − πR/2. On the arc the position is (x, R − (R − h) cos a, B − (R − h) sin a). After the arc it is (x, R + E − z, B − R + h). The world basis is the X rotation by a applied to east, up and north. Gravity points along negative local up. On the final leg W increases world Y and a jump moves towards positive world Z.

All floors, obstacle intervals, ceiling heights and the entire 0.54 × 1.8 × 0.54 m player volume live in the chart. Their world images curve together. A normal jump follows the same radial coordinate as the ceiling test. The solver transports the local lateral, normal and forward velocity components across each step. Input sets tangential speed each frame. There is no free-flight tangential inertia. At height h the path radius is R − h, so the world speed along the offset arc scales by (R − h) / R. Speed is defined at the floor. Keep all occupied heights well below R. This model assumes a single path with no intersecting branches or independent moving bodies.

ViewFrame evaluates the eye on the physical curve, then applies local yaw and pitch under a separately interpolated quaternion. It snaps to the physical frame on shortcuts and straight sections. Reduced motion disables orientation lag and narrows peripheral motion with a soft mask as the turn peaks. Nothing drives yaw, bob or field of view. Reversing travel retraces the frame.

For future crossing work, reuse the chart for a bounded approach and transfer the complete local basis and velocity at a named anchor. Arbitrary field changes, intersecting surfaces and general rigid bodies need a different solver.
