# Residential drizzle

[District source](../src/game/worlds/anomaly/District.tsx) · [Sound](../src/game/worlds/anomaly/ambience.ts)

One line batch holds 820, 1,950 or 3,700 world-space streaks on Low, Standard or High. The vertex shader wraps a 10 m fall at 5.4–7.2 m/s, tilts the 16 cm strokes, varies intensity with time and depth, and fades close to the camera. The rain field covers the open central strip, inside ±2.03 m, so sheltered margins stay clear. This conservative mask also leaves uncovered portions of the margins and side lanes dry. Revisit the mask for streets with different setbacks. High adds ripple normals in the puddle mask.

Reduced motion at scene entry removes streaks and freezes ripple time. There is no camera movement effect. Hidden tabs stop the frame loop. M begins an optional Web Audio graph after a gesture. A four-second noise buffer feeds rain bands, narrow metal impacts, moving footfalls and occasional distant tones. A low oscillator supplies electrical hum. The awning mix increases toward the road edge. Blur, lock release, visibility change and scene teardown close audio. The preview starts silent and leaves game settings untouched.
