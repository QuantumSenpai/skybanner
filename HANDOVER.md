# Skybanner engineering notes

## Run and play

Use Node 26. On a new machine run `npm ci`, then `npm run dev -- --host 127.0.0.1`. Open the port printed by Vite, normally http://127.0.0.1:5173/. Run `npm test` and `npm run build`. Preview the static build with `node_modules/.bin/vite preview --host 127.0.0.1`. Serve dist/ over HTTP at the site root.

- Open Garage to switch between Astra R, Kairo 6 and Vandal 8. Drag or use the angle slider to inspect the car. Choose a preset or custom paint colour and enter up to 10 letters, numbers, spaces or hyphens for the plate. Done and Escape keep the changes for this page session. The results screen returns to the grid via Garage & artwork.
- Choose a local banner and optional QR, or start with the Kolkata poster. The × buttons clear individual selections. Race again retains them. Garage & artwork returns to the grid. A page reload clears images.
- WASD or arrows drive, brake and reverse. Above 36 km/h, hold Space while steering. Countersteer to change direction or release to straighten and bank the drift. Shift boosts, R recovers, Escape pauses. C cycles near, far and low cameras. V toggles cinema with reduced HUD. Focus loss pauses.
- Start Race plays a three-second introduction. Enter skips to the last second. Replay and reduced motion use the shorter countdown. Press W or Up in the last 13 ticks and hold through green for Perfect Launch. Driving and the clock start together after the countdown.
- Cycle Afternoon, Sunset, Night, Rain, Monsoon Fury and Dust squall at start, pause or finish. Choose Digital or Analog, and High or Low. Master gates Sky FM and SFX independently. M or a minimap click opens the circuit with gates, stunts, strips and takeover zones. M or Escape closes it and restores the prior play or pause state. Losing window focus keeps the game paused.
- Each clean pass or completed 15 m slide claims 10% up to 100%. Earn the next link within five seconds. ×2 dispatches a SkyDrone and ×4 earns the larger twin-drone flyby. The finish shows time and actual takeover.
- Press Q at full charge for up to 4.5 seconds of SKYBURST. Hold W to apply thrust. Release W to coast, brake or press Q again to cancel. A hard impact also cancels the boost. Speed adapts to steering input and upcoming curvature. Each new link contributes 25 charge outside burst. Linked actions grant extra nitro. Hit chevrons on fresh forward progress for a one-use boost. Free acceleration and normal Shift nitro cannot stack with SKYBURST.
- Four optional left ramps are at 438 m, 1336 m, 2312 m (Howrah) and 3158 m. Use the centre or right to bypass them. Approach straight above 170 km/h and steer in the first 0.22 s of flight for a 360. Shift works in the air. A clean forward landing earns 13% nitro and 20 charge. Tap Space just before takeoff or touchdown for Perfect Flow, 24% nitro, 35 charge and half a second of momentum. Each ramp and the later crest can pay once per race.
- Finishing freezes the clock and starts a 3.65 s side tracking shot. Enter or Escape skips it. Reduced motion goes straight to results.

## Implementation map

- **src/boot.ts, src/main.ts, index.html, src/style.css** gate Start on the first render and manage the countdown, camera, speed, minimap and nitro. Frame elapsed time is capped at 100 ms. Each 60 Hz tick runs Traffic.before → Rivals.before → Drive.step (one Rapier step) → Traffic.after → Rivals.after → SkyChain.step → Skills.flow → audio and effects → RaceTime and finish checks. Drive.onEvent forwards event-time distance and keeps the near-miss cue. Only a new race or return to the grid replaces the chain. Resume preserves it. The HUD resets synchronously on restart. Close vehicles directly behind the hypercar are hidden if they would clip into the camera.
- **src/art.ts** checks signatures, MIME when supplied, 10 MiB, 8192 px per side and 32 MP before creating a bitmap. PNG, JPEG and WebP are fitted without cropping into a 2048×1024 canvas with neutral backing. It holds the previous valid choice on failure, guards async replacements by version, revokes object URLs, closes bitmaps and disposes replaced textures. QR uses a separate white 768×768 canvas with any margin supplied in the image, only on setup and results. Nothing decodes the QR, persists files or sends images. The original poster is drawn locally.
- **src/skychain.ts, src/displays.ts** define 10 independent groups of five sites distributed along the circuit. A qualifying event activates the nearest unlit group with a board at least four samples ahead, wrapping at the end. Each group counts once. There are billboards, LED panels and paired road decals, with ramp exclusions. The free grid preview never counts. All reuse one artwork material. On the last stretch some newly lit placements can be behind the finish. This percentage measures zones, never impressions.
- Combo begins at ×1. Gaps through 300 ticks qualify. Each threshold crossing queues one 210 or 285 tick flyby. Quadcopters with spinning rotors, suspension cables, a flexing banner and a short message fly on camera-relative paths. Active ad trims respond to SKYBURST. No slow motion. A drift collision or horizontal impact of at least 1 m/s breaks the chain once per contact and suppresses same-tick rewards. Recovery clears the combo and pending inputs. Earned flights, zones and nitro survive crashes and recovery.
- **src/drive.ts, src/traffic.ts** retain four probes, the physical chassis, steering and gates. Zero restitution, limited spin and lower contact friction preserve tangential speed. Rapier contact positions and normals drive steel, concrete and vehicle effects. Continuous contact latches the initial impact. Traffic diverts around the stunt lane. Only new forward samples count toward drift distance, so 15 m first registers at 16 m. Clean passes use 0.04–1.25 m clearance above 18 m/s and over 6 m/s closing speed, granting 14 nitro points once per encounter.
- **src/circuit.ts, src/skills.ts** use 2260 samples at 2 m each. Use wrap and road[i].at(offset,height), negative left. The optional ramp meshes and Rapier triangles share geometry at indices 219, 668, 1156 and 1579, with a landing slope at 1174–1230. Crest 1278 remains. Flight and landing are physical. The 360 rotates the render model while keeping the collider aligned for stable control. Strips at 79, 494, 1051, 1518 and 2132 and all jumps share a per-race redemption ledger. Recovery cancels active assists, burst and spins while retaining unused charge and spent sites. A restart resets all of them.
- **src/garage.ts** contains the turntable and controls. The models share a chassis, wheels and collider. Each has its own acceleration, grip, top speed parameter and audio pitch. The last strong contact leaves a cosmetic scuff on the paint until restart.
- **src/car.ts, src/camera.ts, src/effects.ts** implement a curved original pearl-gold hypercar, glass and cabin, detailed rims and brakes, active wing, vents, carbon trim, LED lighting, brake illumination, suspension, vapour and boost flames. The moving lobby and launch showcase the selected vehicle in a continuous orbit. SKYBURST keeps the road in view and adds animated cyan highlights, aero movement, a wave and trails. Pooled skid segments, spray, smoke and contact particles follow the car. Traffic models also have updated profiles and lights.
- **src/world.ts, src/kolkata.ts** expand the steel bridge with towers at 1080 and 1320, overhead bracing, service walkways and lights. Riverfront steps, animated water, boat wakes, ferries, cargo, tugs, wooden boats, container yards and cranes join the station at 1410–1509, Bengali and English shops, wires, tram, metro and taxis. Three marked works barriers narrow the right side at 304, 894 and 1918. Signals animate for scenery. Traffic AI does not obey junction lights.
- **src/weather.ts, src/world.ts, src/main.ts** use locally bundled CC0 surface maps, wind-driven alpha foliage, bark, palms and flowering trees. Rain and Monsoon Fury add mist, spray and moving lens droplets. Storm flashes precede thunder. Dust squall adds warm airborne debris. Weather changes rendering and audio. High updates a 64 px cubemap after movement, at least 36 frames apart. Low uses a sky environment and reduces detail and resolution. A 512×288 mirrored view for wet pavement refreshes every two frames on High. Low limits this pass to the lobby. These raster effects approximate reflections without ray tracing. The local plane can misalign on slopes.
- **src/audio.ts, public/sky-fm.mp3, public/licenses.txt** retain the locally edited original Sky FM loop made with OpenAI Sound. Web Audio mixes local engine and tyre loops, recorded revs, exhaust and pass-bys, ignition, metal and glass samples from public/sfx with procedural wind, weather, road, rotor, countdown and boost layers. The source URLs, changes and licenses are in public/licenses.txt. Audio starts on user gesture. The license file lists the Poly Haven CC0 maps and local sources. No new runtime dependency or backend.

## Stage 0 · 31 December 2026

Gameplay at `677841f` is the local pre-upgrade reference. See [progress](PROGRESS.md), [measured runs](PERFORMANCE.md), [assets](ASSET_MANIFEST.md) and [open issues](KNOWN_ISSUES.md). The older verification sections below describe individual builds. There are now seven npm suites. The live test runs traffic without rivals. Browser laps exercise both.

The grid has 16 ambient vehicles in both directions and three independent rivals. Half-width ranges from 6.00 to 9.84 m. S still reverses. R resets to a quarter half-width left of centre. Falling below the road also recovers. There is no stalled-car timer. Weather affects presentation and audio. Drive uses car, shoulder and burst grip without a weather multiplier. Supply QR artwork with its own quiet zone.

## Phase A verification · 30 December 2026

The chase camera uses 65° at rest, 85° at speed and 95° at full boost on a 16:9 display. Shift still works as a continuous hold. Release in the amber window and press again within 16 physics ticks to get stage III at reduced drain for 48 ticks. Clean drift releases at 10 m grant 24 ticks of assist. The 15 m claim rule is unchanged. Strong contacts freeze the simulation for 80 ms before a short slowdown. Reduced motion skips both time effects.

Three dynamic rivals share the traffic physics world. They aim toward bend apexes, adjust their line for traffic and use a pace correction capped at 5% in either direction. The scripted driver completed a lap in 104.73 simulation seconds and moved from fourth to first. Separate runs verified all three rivals can finish. Browser checks covered nitro timing, recovery, restart, camera switching, portrait and desktop HUD, garage, banner and QR uploads and weather.

The same local M5 and 1280×720 Chrome setup as Phase 1 gave a median 680 ms to ready in five fresh launches (672–777 ms). Short recorded driving samples averaged 60 fps with p95 intervals of 17.6 ms on High and 17.3 ms on Low. Average draws rose to 513 and 338 respectively. A 30-second High game-tab capture with the HUD and SFX averaged 60 fps, p95 17.5 ms and worst 26.7 ms. The straight-ahead input eventually reached a barrier. Full-lap OBS performance, other GPUs, cross-browser compatibility and subjective race balance still need testing.

## Phase 1 performance · 30 December 2026

Local production builds against 097a6f7, Apple M5, Chrome headless with ANGLE Metal, 1280×720. Five pairs of fresh browser launches alternated build order. Median time until both Start was enabled and a frame callback followed the first WebGL draw was 786 ms before (753–879) and 687 ms after (683–826). This includes local transfer and initialization. Intercepting the JS bundle inflated startup time, so renderer instrumentation was restricted to driving comparisons.

During 6.5 seconds of W from 3.5 seconds after Start, a VP8 MediaRecorder captured the game canvas at 60 fps with audio off. Three.js counters were reset once per animation frame to include reflections and shadows. Heap readings are single JS snapshots and vary with garbage collection.

| Metric | High before → after | Low before → after |
| --- | --- | --- |
| Average fps | 60 → 60 | 60 → 60 |
| p95 frame interval (ms) | 17.2 → 17.5 | 17.5 → 17.5 |
| Average draw calls | 571 → 462 | 413 → 311 |
| Peak draw calls | 1,507 → 1,115 | 442 → 337 |
| Mean triangles | 301,442 → 294,250 | 162,756 → 157,916 |
| JS heap (MiB) | 57 → 52 | 57 → 50 |
| Renderer geometries | 289 → 215 | 289 → 211 |
| Renderer textures | 58 → 58 | 58 → 58 |

A separate 30-second High test captured the isolated game tab including HUD at 720p60 with SFX enabled and music off. Holding W included contact and slow travel. Both builds averaged 60 fps with a 17.6 ms p95. The worst interval went from 23.1 to 26.8 ms, with one interval above 25 ms after the change. These measure animation callbacks, not encoded frame delivery. OBS, full laps under recording, dedicated GPU memory and production network timings remain unverified.

The garage module loads on first use. Alternate car shells, weather skies and radio already load on demand. Cars are procedural, so meshoptimizer indexes baked geometry in memory. Only Leafy Grass uses native BC1 KTX2, with JPEG and solid-color fallbacks. To check these paths, block the KTX2 request in the browser, then both grass files, and verify the race still starts.

## Garage build verification · 29 December 2026

- All five npm test suites passed. The default automated traffic lap completed eight gates in 129.83 s. All three cars passed steering, lift and brake tests in SKYBURST. Each added ramp produced a full spin and a clean landing reward at 55 m/s on a straight approach. Different angles and speeds can still send the car wide.
- The production build passed TypeScript and Vite with the large chunk warning. JS is 5032.81 kB minified and 1859.32 kB gzip. Two local Chrome launches reached the enabled race button in roughly 0.8 s. This excludes remote download latency.
- Local Chrome checks covered model selection, colour, plate, portrait layout, keyboard driving, drift rewards, replay, map, pause and recovery. Staged dev runs covered flybys, Q, the finish shot and results. An isolated browser SFX capture was auditioned with music off. None of the test hooks ship in the game.
- Short 1280×720 samples on this Mac averaged 60 FPS on High in the six conditions. Low Monsoon Fury showed a stall in the first pass. After reducing low-quality weather overhead and skipping the racing mirror on Low, a separate 300-frame Low Monsoon Fury run averaged 60 FPS with p95 16.7 ms and no interval above 25 ms. These are local samples and do not establish full-lap performance.

## Previous build verification · 29 December 2026

- `npm test` passed the four existing suites and tests/upgrade.mjs. Coverage includes contact sliding versus frontal loss, crash latching, countdown timing, forward strip crossing, repeat prevention, stunt inputs and landing rewards, recovery, and 270 ticks of SKYBURST without normal nitro stacking. Leap tests at 35, 55 and 68 m/s yielded 1.37, 1.73 and 2.20 s of flight.
- Automated 0–100 km/h took 4.15 s. Full boost reached 307.5 km/h after 3.5 s. Empty lap 92.97 s versus 92.92 in Phase 2. The final traffic bot reached all eight gates, both reward thresholds and 100% takeover in 133.82 s versus 129.65 previously. It recorded 22 near misses versus 21, 19 impact ticks versus 23 and 0.87 s airborne versus 0.85. Impact ticks are not individual crashes.
- Isolated local Chrome with keyboard driving and staged positions or events covered the moving lobby, front, side and rear car views, bridge introduction, grid lights, launch, drift, wall sparks, recovery, flight and landing, drones, burst, weather, wet brake response, trees, map, gauges, pause, a staged 50% finish and replay. The unmodified production build also passed drift to 10%, pause, Low, map open and close from play and pause, Space after closing, recovery and restart. No browser errors in the completed checks.
- PNG, JPEG, WebP, alpha, wide art, rapid replacement, invalid selections and separate QR preview were exercised again. The last valid image survived errors and replay. No network requests occurred on selection. A test graphic verified the QR slot and results presentation. Scan reliability needs a real stream capture.
- `npm run build` passed TypeScript and Vite. The large chunk warning remains. Main JS including Rapier is 5,018.40 kB minified and 1,853.57 kB gzip, up from roughly 1,837 kB gzip. Surface JPGs are separate.
- Apple M5, headless Chrome, 1280×720 viewport, 1280 internal width on High and 1152 on Low. Short instrumented runs started at 38 m/s with active displays. Each sampled 90 animation frame intervals after 15 warmup frames. Each cell lists rounded mean FPS and p95 milliseconds. No interval exceeded 25 ms in this run. Phase 2 sampled 120 intervals per cell on four presets and reported 54–60 High, 55–60 Low with occasional stalls. These samples do not establish a sustained speedup or full-lap streaming performance.

| Conditions and section | High | Low |
|---|---|---|
| Afternoon, city | 60 / 16.8 | 60 / 16.7 |
| Sunset, river | 60 / 16.8 | 60 / 16.8 |
| Night, station | 60 / 16.8 | 60 / 16.7 |
| Rain, bridge | 60 / 16.7 | 60 / 16.7 |
| Monsoon Fury, river | 60 / 16.8 | 60 / 16.7 |
| Dust squall, trees | 60 / 16.7 | 60 / 16.7 |

## Limits and remaining work

The art remains stylized, especially traffic, foliage, shop repetition and close-up interiors. Reflections, contact shading, light halos, water and wakes use affordable approximations. The full lap was automated. The combined music and effects mix still needs a hardware listening pass.

1. **Human balance pass.** Complete several actual keyboard laps with novice and experienced players. Check the first 30 seconds, 15 m validation, recovery, reverse, contact, landing congestion and visual timing. Check whether the centre-following bot reaches 100% too early. Do not change the 10-zone, 5 s or drift settings based on the bot alone. Traffic can still bunch, clip the camera or disappear when recycled. Avoid changing the spline or hand-tuned steering without evidence.
2. **Streaming and performance.** Record High and Low with OBS over repeated laps. Track average, p95 and worst frame times, dropped frames, GPU memory, repeated uploads, weather switches and restarts. Investigate occasional stalls, initial shader compilation, the large Rapier bundle and city draw counts before adding content. Keep Low readable. Check flybys at speed around arches and in cinema. Inspect late-zone visibility, possible wire overlaps, repeating storefronts, transit entry/exit and far-bank seams. Some boats are only partly visible from the low camera.
3. **Compatibility and creator checks.** Test current Safari, Firefox, Edge and another GPU, keyboard focus loss, portrait and ultrawide framing, complex alpha art, actual QR scanability in a recorded stream, Bengali font coverage, invalid and very large images, music looping and the final audio mix. Bengali signage uses available system fonts. The game targets desktop keyboards. No touch driving, automatic climate or full replay recording is included.
