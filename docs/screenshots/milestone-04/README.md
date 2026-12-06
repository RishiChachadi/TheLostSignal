# The Lost Transmission

These captures come from the production browser walkthrough on the native Intel renderer.

| State | Capture | What to look for |
| --- | --- | --- |
| Idle | [Receiver approach](idle.png) | The in-world instrument and normal E prompt |
| Operating | [Tuning](tuning.png) | The existing receiver face in focus with native keyboard and touch controls below |
| Partial reception | [Carrier detected](partial.png) | A visible oscillation and some coherence while reception is still unqualified |
| Recovered | [Transmission 001](recovered.png) | The integrated CRT record, lock indicator and archive confirmation |
| Persisted | [Room CRT after recovery](persisted.png) | Transmission 001 preserved on the physical CRT and lock LED after leaving the console |
| Touch | [Portrait controls](touch.png) | Compact scope framing and reachable sliders and exit button |

The workflow exercises approach, physical dial dragging, keyboard tuning, gain overload, audio enable and mute, release of the audio context, touch input, recovery and archive persistence. The [technical plan](../../TECHNICAL_PLAN.md#milestone-04-signal-model) explains the detector and its simplifications.

Reproduce the screenshots and short frame samples after a production build on the Intel laptop.

```sh
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 RECEIVER_CAPTURE=1 npm run test:e2e
```
