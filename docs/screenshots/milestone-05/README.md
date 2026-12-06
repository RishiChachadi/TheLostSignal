# Reality Is Listening

These captures come from the production browser walkthrough on the native Intel HD Graphics 4400 renderer.

| Stage | Capture | What to look for |
| --- | --- | --- |
| Original staircase | [Vertical helix](original-staircase.png) | The original helical stair rising on the right while observation prevents transformation |
| Transformed staircase | [Horizontal helix](transformed-staircase.png) | The exact same staircase reoriented horizontally across the chasm from the identical viewpoint |
| Unlocked exit | [Bulkhead unsealed](unlocked-exit.png) | The pale phosphor green lock indicator and `Open Exit` prompt |
| Open passage | [Transitional corridor](open-passage.png) | The swung bulkhead revealing the concrete passage and dark reflective water threshold |
| Archive entry | [Anomaly 001](archive-entry.png) | `ANOMALY 001` recorded alongside `TRANSMISSION: 001` in the HTML archive |

Reproduce the screenshots and short frame samples after a production build on the Intel laptop.

```sh
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 RECEIVER_CAPTURE=1 npm run test:e2e
```
