# The Lost Signal · Private HP Omen playtest

## Launch on Windows

1. Extract the entire ZIP to one folder and double-click **Start-The-Lost-Signal.cmd**. Keep its console open while playing. The launcher uses Windows PowerShell and serves the bundled game only at `http://127.0.0.1:4173/`. Node.js and development tools are unnecessary.
2. Open that URL in current Chrome or Edge if it opens in a different browser. Keep using the same address and browser profile to retain local progress across playtests. Close the console to shut down the local server.
3. If port 4173 is in use, close the earlier server and relaunch. If the browser offers the HTML archive instead of the scene, check that hardware acceleration is enabled and restart the browser.

## Confirm the renderer before timing

Plug in the Omen. Record the power and graphics mode, Windows build, browser version, GPU driver, CPU model and any known GPU power limit. Use a 1920 × 1080 display mode at 100% Windows scale and 100% browser zoom. Select 60 Hz for the target run and record the refresh rate. Press F11. Under **Settings**, turn on **Show debug information** and choose **High**. Check that the HUD reports a 1920 × 1080 drawing buffer. Low and Standard can render below that resolution at the same viewport size.

Set Windows **Settings → System → Display → Graphics** to **High performance** for the browser, then exit all browser windows and reopen if the game reports integrated graphics. The engine's adapter preference is a browser hint. Check the actual renderer in the benchmark output. It must identify the **NVIDIA GeForce RTX 5060 Laptop GPU**. The renderer alone is sufficient to identify the active device, while `chrome://gpu` or `edge://gpu` also shows the browser's acceleration status. [Windows graphics preferences](https://support.microsoft.com/en-us/windows/hardware/display-graphics/optimizations-for-windowed-games-in-windows-11)

## Record the run

Use a fresh private browser window for repeatable comparisons. Play through the normal route from The Receiver or use a separate profile with Cold Storage already unlocked. For a repeatable fresh test that opens directly at the Cold Storage arrival, run the following in the browser's developer console in a fresh InPrivate or Incognito window, then reload. The command seeds this test profile's local save.

```js
localStorage.setItem('lost-signal:world-progress:v1', JSON.stringify({
  version: 1, currentWorldId: 'cold-storage', currentSpawnId: 'arrival',
  unlockedWorlds: ['receiver', 'memory-tide', 'cold-storage'],
  worldDiscoveries: {}, returnSpawns: { receiver: 'passage-return' },
}))
location.reload()
```

1. Open Developer Tools in a separate window to preserve the 1080p viewport. In **Sources → Snippets**, paste the bundled `benchmark.js` into a new snippet and run it once. Return to the game and warm it up for 30 seconds after changing presets.
2. Run `signalBenchmark.scene()` in the console to verify the renderer and resolution. Start a sample with `signalBenchmark.sample('High hero terrace', 30, 8).then(console.log)`. Focus the game and Resume before the eight-second countdown expires. Keep the game visible during the sample.
3. Repeat at Low, Standard and High in the same order and with the same route. Use these sections for each preset.

| Section | Procedure |
| --- | --- |
| Hero terrace | Start at the west end of the upper terrace just past the restoration room. Face east-southeast so the windows, railing and pointed ridge are in view. Hold for 30 s. |
| Panorama | From the same spot, turn south towards the outpost and conifers. Hold for 30 s. |
| Traverse | Inspect the frozen reel and run restoration, cross the archive to the vault, return to the terrace, then walk down and back up the stairs. Repeat the walking route for 60 s. |
| Seated observation | Approach the bench below the stairs and select **Sit on Observation Bench**. Hold the default view for 30 s. Stand with E. |
| Transitions | Return through the arrival tunnel to Memory Tide and back ten times. Time each leg from threshold activation to restored movement, and check the debug geometry and texture counts after each leg settles. Include one Receiver ↔ Memory Tide round trip. |
| Sustained | Play for five minutes with terrace, stairs, exterior and archive in the loop. Use a 300 s sample. |

Use distinct labels in each sample. `signalBenchmark.download()` saves the frame pacing, render counters, renderer, drawing-buffer sizes and local resource timing as JSON. Frame times come from browser presentation callbacks. Record loading time, any visible stutter, the suitability of the three comparison views, and screenshots from **Photography** if helpful. Share the JSON privately with the build ID from `BUILD-COMMIT.txt`. Discard samples marked interrupted or taken with a pause overlay visible. A High p95 near 16.7 ms supports the 60 FPS target at 60 Hz. Confirm a sustainable result on a second sustained run before changing budgets.

## Package on the development machine

Run `npm run build` from the verified revision, then run `bash scripts/omen/package.sh /tmp/TheLostSignal-M11.5-Windows.zip`. The ZIP includes only the production output, localhost launcher, benchmark helper, build ID and these instructions.

## M11.5 chapter review

Use the normal journey through The Receiver and Memory Tide. In Cold Storage, restore the reel and inspect the tape or desk, or sit at the overlook. Walk into the east departure tunnel. Follow the residential street through the shops and station to the sealed dial. Walk back to Cold Storage through the same passage.

At 1080p High, collect a sustained five-minute benchmark that includes streets, window observation, the station curve and the crossing. Log frame pacing, render counts and time from each tunnel activation to regained walking control. Repeat the two-way tunnel travel ten times. Inspect the family daylight and listener from two angles, check the three turns both ways for comfort, try reduced motion and take a photo in a rotated section. Compare sound when walking, observing, pausing, reading the Archive and reversing the route. Keep recordings, captures and measurements private.
