# Receiver vertical slice preview

WORLD 00 is ready for an owner playtest from a clean save. Start by giving testers the normal controls and allow the room to guide them. The console, anomaly, south passage and optional artifacts can be played in one visit.

## Prepare a private copy

Use the supported Node.js version in the README. Build the production output and serve it locally for a final check.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

For an authorized private handoff, provide the complete `dist/` directory to the owner or use the approved private access method. Serve it over HTTP with its relative paths intact and retain both third-party notice files. This milestone prepares the local output. Hosting, account permissions and recipient selection belong to the eventual private preview.

Use a new browser profile or **Settings → Reset Progress** for each fresh walk. **Reset Position** only moves the player. Use the production output for reviews involving other people. The development server is the owner-only preview for the pending letter.

## Production checks

The build contains procedural runtime art, the favicon, application bundles and dependency notices. The production browser test scans those files for the draft letter and reserved record, checks that stale development discovery IDs produce no archive entry, and monitors the entry-to-archive flow for off-origin requests. Progress and settings use browser-local storage. The app adds no visitor tracking.

## Owner playtest

- Ask a first-time desktop player to enter without coaching. Note what makes them follow the cables, recognize the console as operable and understand the tuning feedback.
- Start a new save on a physical phone or tablet. Check landscape, simultaneous thumbstick and drag look, tuning at a comfortable zoom, and whether the artifact panel and archive remain easy to leave.
- Repeat once muted and once with optional sound on laptop speakers and headphones. Note whether any important cue is missed and whether footsteps, paper or water mask the radio.
- Let the visitor locate and interpret the staircase change and find the south passage in their own time. Record any point where they stop progressing. Ask which personal artifact they noticed first.
- Check the production build on the intended private origin and representative browsers before sending access. Browser simulation covers the flow, and owner playtesting supplies the discoverability and comfort evidence.

[Walkthrough and benchmark results](screenshots/milestone-07/README.md) · [Publication status](PERSONAL_CONTENT.md) · [World architecture proposal](WORLD_ARCHITECTURE.md)
