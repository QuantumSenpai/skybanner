# Driver-view checks · 31 December 2026 IST

**Live performance NOT MEASURED.** No browser or GPU runs. Vite produced 47 files, 8,447,041 bytes. Five JS chunks total 5,197,976 bytes (1,894,687 gzip level 6). Main and drive still exceed 500 kB. All 38 public files match dist byte for byte. The loader resolved the six revised GLBs with matching revision keys using local bytes. [Vehicle totals](ASSET_MANIFEST.md) include both LODs.

### Decoded profiles

Downward rays 2 cm off centre at 17%, 39%, 52%, 77% and 96% of nominal length from the nose. Heights in cm. Near samples use body and glass, including the old dark roof skins. Far samples use the baked body colours. Wheels, wings and decorative trim excluded. Outer samples at 17.5%, 50% and 80% of length measured from the nose use x = 80.4 cm (Pulse 74.7 cm).

| Rival | 100630e near | Revised near | Revised far | Outer near before → after |
|---|---|---|---|---|
| Comet | 97 108 123 104 91 | 68 119 121 82 80 | 68 119 121 82 80 | 93 94 97 → 83 76 95 |
| Pulse | 102 134 134 134 96 | 84 113 136 132 98 | 84 113 136 132 98 | 98 103 102 → 89 90 98 |
| Iris | 100 117 128 105 94 | 74 118 128 113 84 | 74 118 128 114 84 | 96 98 100 → 86 82 92 |

Full near bounds in metres (width × height × length, including mirrors and trim) are Comet 2.12 × 1.25 × 4.64, Pulse 2.00 × 1.40 × 3.85, Iris 2.12 × 1.28 × 4.64, taxi 2.17 × 1.74 × 4.63, auto 1.72 × 1.77 × 2.89 and bus 2.79 × 3.06 × 8.55. Rival footprints remain 1.83 × 4.62 and 1.71 × 3.83 for Pulse. Both LODs meet the 3 mm tyre height tolerance. Pivot positions differ by at most 11.5 mm across LODs.

### Static scene checks

- Mock textures and canvas, actual Three scene graph. World instanced meshes stayed at 786, instances rose from 49,598 to 51,723, materials fell from 78 to 77. Removed one overlay per visible road section per colour pass. Single-pass blended glazing and flame cones. Additional geometry also participates in existing shadow and reflection passes. No extra targets. The High shadow box spans 68 × 68 m, down from 84 × 84 m. The 64 px cube still takes six views per update, with the existing 36-frame interval and movement gate plus sky invalidation. The 512 × 288 planar target refreshes every other frame on High during wet racing. Low racing skips that pass.
- UV continuity across all 23 sections. Three cycles through six skies (24 selections) restored the same dry lighting and road state. Eight fleet wet/dry cycles restored shared material IDs and values. Afternoon sky peak and direct light aligned within 0.01 rad. Static rays cleared opaque roadside casters from the four grid roofs and three start-straight samples. These checks exclude traffic occlusion and the GPU shader result.

### Simulated motion, separate from observed frames

Projected Astra R mesh at 1280 × 720, level road, zero acceleration. At 0 / 36 / 67 m/s, width changed from 332 / 253 / 202 px to 355 / 305 / 272 px. Horizon y changed from 271 / 287 / 298 to 274 / 283 / 290 px. All 135 approach samples for ramps and crest were in the frustum across three modes and three laptop aspects. Occlusion needs manual review.

Synthetic steps at 60 Hz, sampled at 30, 60 and 120 render updates/s. Matched samples of FOV, distance, camera y, roll and thrust channels agreed within 1e-9. First nonzero tick at 17 ms, first possible displayed change at 33 ms on 30 Hz. Reproduced the old isolated FOV 90% times of 417 ms (Shift) and 500 ms (burst). Reanimate easing.ts analysed 61 samples each for Shift and burst.

| Trigger | Peak and settling value | Time to 90% | Time to remove 90% on release |
|---|---|---|---|
| Acceleration +7.7 m/s² or braking −13 m/s² | +10.8 or −16 cm camera travel | 217 ms | 217 ms at zero acceleration |
| Shift held | +3.5° | 150 ms | 233 ms |
| Powered Q | +7.37° at 100 ms, +3.1° sustained within 10% by 533 ms | 67 ms to 90% of peak | 233 ms from steady, 183 ms on peak cancel |
| Free assist | +0.55°, no burst cue | 233 ms | 233 ms |
| Drift at 0.35 rad slip | 1.34° roll | 300 ms | 300 ms |
| Landing at 10 m/s | 11 cm compression on first tick | 17 ms | 183 ms from peak |

Only powered Q overshot its sustained value (137.4% relative to the one-second endpoint). Exhaust and edge cue start on the first powered tick. Brake, lift or cancellation cuts the powered cue. Pause held samples unchanged for 300 ms. Wreck, restart, recovery and finish clear transient offsets. Numeric checks do not measure input-to-screen latency.

# Earlier candidate · 31 December 2026 IST

Static production output only. Vite emitted 47 files totalling 8,344,738 bytes, including 38 byte-identical public files. Five JS chunks total 5,193,201 bytes raw and 1,894,054 bytes compressed separately with gzip level 6. Vite still warns about the 586 kB main and 4.60 MB drive chunks. Rapier embeds its WebAssembly. Serve compressed JS at the site root.

Changes limit queued drone flights to two, reuse banner and plate textures, skip stationary wheel matrix uploads, reuse tram vectors and skip inactive vehicle updates. The fixed simulation step and existing reflection budgets remain. No new browser, frame rate, load time, memory, thermal or recording measurements. The owner handles browser acceptance. Earlier measurements and procedures below apply to their labelled revisions only.

# Production measurements · Stage 2

31 December 2026 IST · Apple M5, 16 GB, macOS 27.2.1, Chrome for Testing 159.0.8154.6 headless, ANGLE Metal, 1280×720 DPR 1, High, Afternoon, Astra R, default poster, Digital, SFX on. Node 26.9.0 and Vite 8.4.6 preview on loopback. One browser, one context and one page at a time. No capture during frame measurements. Per-frame Three.js totals include secondary passes. Calculation rules are in the Stage 0 section.

| Measure | Stage 0 High A | Stage 1 High A | Stage 2 launch |
|---|---:|---:|---:|
| Intervals | 6,357 | 5,651 | 179 |
| Mean FPS | 60.02 | 60.02 | 60.53 |
| P95 / P5 FPS | 63.69 / 56.50 | 64.10 / 56.18 | 64.10 / 56.82 |
| 1% low FPS | 45.94 | 45.22 | 44.64 |
| P95 / P99 / worst ms | 17.7 / 21.1 / 29.9 | 17.8 / 21.0 / 36.6 | 17.6 / 22.4 / 22.4 |
| Mean draw calls | 495 | 424 | 394 |
| Mean triangles | 330,103 | 322,841 | 377,368 |
| JS heap MiB first / last / peak | 47.8 / 53.1 / 66.7 | 52.3 / 64.9 / 66.0 | 49.39 / 56.03 / 60.09 |
| Load event cold / warm ms | 89.3 / 24.8 | 90.4 / 24.5 | 92.9 / 28.4 |
| Interactive cold / warm ms | 1,741.9 / 510.4 | 1,734.1 / 506.9 | 1,747.2 / 546.3 |
| First positive tick cold / warm ms | 4,907.6 / 3,591.7 | 4,881.7 / 3,595.4 | 4,872.2 / 3,633.0 |
| Cold bytes at ready / post-GO | 3,016,634 / 3,841,308 | 3,018,602 / 3,843,276 | 3,946,251 / 4,770,925 |
| JS gzip bytes | 1,864,358 | 1,866,352 | 1,891,932 |
| Production bytes | 7,428,381 | 7,433,323 | 8,423,492 |

**Scope.** Prior frame figures are whole laps. Stage 2 is the first 180 driving ticks only, using the same centre-seeking keyboard controller and timing method with music off. No intervals above 33.33 ms. Peak 1,030 calls and 691,806 triangles. Dense grid geometry and a short window prevent a sustained FPS comparison. The final build prewarms the reflection sprite with the hero lights hidden. The program count held at 109 through launch, previously 108 to 109 at about tick 66. Temporary response instrumentation for counters was confined to the QA browser. A separate 64-frame silent VP8 clip and screenshots used the preceding steering-corrected build. Console and HTTP checks were clean. Swap usage stayed at 872.19 MiB and the observed swap-out counter did not rise. No thermal warning was recorded. Actual temperature NOT MEASURED.

**Loading.** Original responses, no hooks in the game bundle. Default music, 20 Mbps each way via CDP, no added latency. Final cold timing uses main-BVVr5lEn.js immediately before matching hidden headlights in shader preparation. Warm timing uses the same tab after cold on main-DPhSf60B.js before the launch grip and sprite corrections. Click to GO was 3,031.3 / 3,016.4 ms cold / warm. Click to first positive HUD tick was 3,090.9 / 3,033.6 ms. Stage 2 bytes include HTTP headers through 520 ms after control. The GLBs contributed 899,000 body bytes. The first all-at-once cold attempt took 5,407.6 ms to control. Staggered loads reached 5,131.3 ms. Overlapping city shader preparation with grid downloads reached 4,932.6 ms and the later cold observation above. Variability exceeds the observed 9.5 ms difference from Stage 1. No speedup inferred.

**Final output.** main-CU6VmFmH.js including Three.js, GLTFLoader and the decoder is 581,443 B raw and 163,490 B gzip. drive-QisnLgtb.js including Rapier is 4,600,089 / 1,725,150 B. Other JS contributes 3,292 B gzip. Totals are 5,187,819 B raw and 1,891,932 B using Node gzipSync per file. The 51 production files include all public assets byte-for-byte. Existing Vite large chunk warning remains.

**NOT MEASURED** · Full-lap Stage 2 browser timing or total transfer through finish, Low, recorded FPS, true cold/warm loads of the final shader-only revision, separate GPU memory, prolonged thermal behavior, remote hosting or mobile. The requested single-job thermal protocol favours the short checks. Stage 1 sustained and recorded measurements follow.

# Production measurements · Stage 1

31 Dec 2026 IST. Reproduce from the local commit titled `feat: upgrade six-lane racing, traffic flow and arcade handling`. The measured production files are `main-CFK1mwxX.js` and `drive-BEAxpjDh.js`. Baseline and percentile definitions appear below. The earlier pre-fix High and Low data had complete 5,635-tick laps. High B was interrupted. The full-lap and network numbers below cover the bend correction before the final impact fix. The final build uses `main-DVqOiKqL.js` and the same drive chunk. Final artifact sizes and the targeted regression are listed separately. The full-lap measurements were retained at the user's request to avoid repeating completed work on an overheating Mac.

## Full laps

macOS 27.2.1 (26B131), Apple M5 CPU and GPU, Chrome 159.0.8154.113 headless via Playwright, ANGLE Metal, 1280×720 at DPR 1, High 1280×720 and Low 1152×648. Node 26.9.0 and Vite 8.4.6 production preview on loopback. Same keyboard controller, centre line, rendering counters and timing window as Stage 0. Fresh High A and Low. High B used Race again after Low. Unthrottled gameplay with Astra R, Digital, Afternoon, default poster, 12 ambient vehicles, three rivals, SFX on and music off. Sampling and keyboard automation applied in the test browser only.

| Run | Intervals | Avg FPS | P95 FPS | P5 FPS | 1% low FPS | Avg ms | P95 ms | P99 ms | Worst ms | >16.67 / >33.33 / >50 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| High A |5651|60.02|64.10|56.18|45.22|16.66|17.8|21.0|36.6|2818 / 1 / 0|
| Low |5650|60.01|63.29|56.82|52.63|16.66|17.6|18.0|31.9|2841 / 0 / 0|
| High B |5651|59.99|63.69|56.82|45.64|16.67|17.6|20.9|38.8|2922 / 1 / 0|
| High recorded |5636|59.81|63.29|56.82|37.06|16.72|17.6|20.2|178.3|2861 / 3 / 3|

| Run | Calls mean / peak | Triangles mean / peak | JS heap MiB first / last / peak |
|---|---|---|---|
| High A |424 / 1364|322841 / 963134|52.3 / 64.9 / 66.0|
| Low |263 / 365|168233 / 215352|49.2 / 49.1 / 64.4|
| High B |424 / 1364|322856 / 963134|54.4 / 58.2 / 67.1|
| High recorded |424 / 1322|322776 / 955316|40.0 / 52.0 / 66.1|

The first two Chrome recording attempts closed early and were excluded. The Chrome executable was then unavailable. Recording, load, transfer and further browser QA used the cached Google Chrome for Testing 159.0.8154.6 with the same GPU and viewport. VP8 captured the game tab with HUD and no audio at a requested 720p60 and 5 Mbps. The complete file was 65,733,559 B. Intervals of 114.6, 131.3 and 178.3 ms occurred near samples 39, 57 and 398. Countdown peaked at 111.8 ms. Different patch versions and possible first-use work limit comparison. No drop in graphics quality was used to compensate.

All three unrecorded runs reached P1 from P4 through all eight gates in 5,635 ticks (93.917 simulation seconds), peaking at 231.8 km/h. Eight ticks registered an impact, with no wreck or recovery. The wider clear centre gave this driver 0% takeover. Stage 0 reached 100%. The same inputs now encounter fewer close passes. The separate gameplay laps below address this change. Do not use the centre-line times as collision-free laps or infer a GPU speedup from a shorter race.

P95 frame times in ms on High A / Low were 17.8 / 17.6 city, 17.9 / 17.6 bridge, 17.7 / 17.5 river exit, 17.9 / 17.5 above 55 m/s and 18.0 / 17.8 finish shot. Countdown worst was 18.4 / 22.8 ms. The High B replay countdown peaked at 17.8 ms. The city had the slowest High A interval. The bridge had the slowest High B interval. Neither run isolates a cause. The recorded file contains 6,025 VP8 packets over 104.863 s including countdown and results, roughly 57.5 packets/s. Encoded frame drops are NOT MEASURED because there was no encoder drop counter.

## Loading and transfer

Same 20 Mbps CDP limit in both directions, zero extra latency, default sound and music, unmodified response bytes, new context then same-tab navigation. Pair 1 observed GO and pair 2 also waited for the first positive HUD tick with W held. Values in ms.

| Timing | Cold | Warm |
|---|---:|---:|
| Load event, pairs 1 / 2 |90.2 / 90.4|21.9 / 24.5|
| Navigation to interactive |1734.8 / 1734.1|489.9 / 506.9|
| Start click to GO |3046.6 / 3047.8|3016.2 / 3017.2|
| Start click to first positive tick |3104.2|3035.6|
| Navigation to first positive tick |4881.7|3595.4|

Cold readiness transferred 3,018,616 / 3,018,602 B including HTTP headers. Warm readiness took 5,075 B in each run. The separate cold transfer trace recorded 3,018,602 B at ready and 3,843,276 B at GO and through the eight-gate finish. A debugger hook supplied keyboard guidance without replacing the response. Other checks ran concurrently during this byte trace. No frame statistics are taken from it. Texture, model, SFX and music response bodies were 512,209 / 0 / 574,817 / 824,204 B. Warm through the short post-GO checks was 5,456 B. Warm full-lap transfer and real hosting latency are NOT MEASURED.

Measured build JS was 5,096,570 B raw and 1,866,327 B gzip, dist 7,433,223 B. Final build JS is 5,096,670 B raw and 1,866,352 B gzip, dist 7,433,323 B. The drive chunk including Rapier contributes 4,581,505 B raw / 1,720,494 B gzip. The main chunk including Three.js contributes 508,888 / 142,570 B. The remaining entry, boot and garage chunks contribute 3,288 B gzip. Node gzipSync per file. No dependency or media changes.

## Scenario samples and limitations

The extra gameplay and staged tests initially overlapped and caused severe resource pressure on the 16 GB host. These are functional checks. The following short samples describe that session only. Never launch parallel QA sessions. Lobby P95 was 17.6 ms. The garage sample included a 2,056.1 ms stall and is unusable for an isolated comparison. The staged event sequence recorded a 36 m drift, Shift, SKYBURST, Howrah jump with Perfect Flow, taxi impact and eight vehicles spaced 12 m apart in alternating lanes. P95 in ms was 59.2 / 160.4 / 22.7 / 22.8 / 29.1 / 17.5 on High and 17.8 / 17.5 / 17.6 / 17.7 / 17.5 / 17.6 on Low. These spans include staged resets. Flybys were confirmed on the drift lap. Isolated flyby timing is NOT MEASURED because the centre driver earned no chain.

| Bridge weather | High FPS / P95 / worst ms | Low FPS / P95 / worst ms |
|---|---|---|
| Afternoon |59.99 / 17.6 / 20.4|59.99 / 17.8 / 19.0|
| Sunset |59.96 / 17.4 / 25.1|60.01 / 17.7 / 18.2|
| Night |60.08 / 17.1 / 21.5|59.98 / 18.0 / 18.7|
| Rain |60.04 / 17.6 / 18.8|59.99 / 17.5 / 18.0|
| Monsoon Fury |59.94 / 18.6 / 22.1|60.04 / 17.7 / 17.8|
| Dust squall |60.00 / 17.7 / 20.4|59.99 / 17.5 / 18.2|

## Gameplay verification

Three automated keyboard routes retained the full field, clocks and rewards. No position overrides. The clean driver used early Shift and a left pass for P1 in 91.250 s, 10% and no impact, recovery or off-road ticks. The drift route finished P4 in 123.583 s with 52 measured slides, both drone thresholds, 100% by tick 1,989 and no recovery. The aggressive route finished P1 in 99.533 s after a wreck. That last run exposed a struck sedan entering protected space for 533 ticks.

The final change preserves braking under impact, stabilizes ambient yaw and corrects lateral skid. The same aggressive inputs in simulation now finished P2 in 102.850 s, with one wreck, one recovery and zero protected-area incursions. A single-page check of the new production bundle at 704×396 Low, with rendering throttled to roughly 12 callbacks/s, confirmed the tick 626 crash, one recovery, minimum centre clearance 4.568 m and no incursions through tick 1,421 and gate one. The 60 Hz physics was unchanged. Final full-lap timing, repeat recording, GPU memory, long-session heap behavior, human runs, OBS, other engines and hardware are NOT MEASURED. The thermal limit precluded another stress run.

## Jump and bypass checks

Stage each approach 40 m before the lip at 25 / 55 / 90 m/s, holding throttle with full SKYBURST activated on the last case. This brackets a maximum-speed entry. Curvature, slope, available grip and airborne drag determine actual speed at wheel separation. Values are from the deterministic 60 Hz simulation. Angles use the vertical and horizontal components of launch velocity. Distances are measured along the 2 m circuit samples.

| Lip in metres | Launch speed m/s | Angle ° | Air seconds | Touchdown m after lip | Reserved m after lip |
|---|---|---|---|---|---|
|438|32.7 / 56.0 / 82.5|3.3 / 4.5 / 4.8|0.82 / 1.28 / 1.08|30 / 74 / 92|128|
|1336|32.8 / 56.0 / 84.2|3.5 / 4.7 / 5.1|0.82 / 1.18 / 1.00|30 / 70 / 90|128|
|2312|29.7 / 52.8 / 86.0|8.9 / 9.2 / 9.3|1.23 / 1.73 / 2.12|36 / 90 / 184|216|
|3158|32.5 / 55.8 / 83.0|2.8 / 4.1 / 4.4|0.78 / 1.08 / 0.88|28 / 66 / 80|128|
|2556 crest|grounded / 56.3 / 89.7|– / 2.5 / 3.1|0 / 0.77 / 1.22|– / 50 / 116|152|

The suite also covers 35 and 68 m/s plus Shift at 86 m/s. Higher-speed downforce shortens some flights. Both centre and right bypasses clear all four ramps at the three approach speeds. The low-speed crest remains grounded. Steer after the crest to follow the bend.

In the staged browser matrix, 15 approaches and eight medium-speed bypasses passed. The longest Howrah landing was 186 m in the browser. An independent brake fixture reached 89.92 m/s with SKYBURST and stopped using Down without reverse, wreck or recovery. A pinned car recovered after exactly 120 ticks. Six manual resets, idle, pause and countdown checks passed.

# Production baseline · Stage 0

Gameplay commit `677841f659d19ace6d66b4bec82bc05fdc1aa3da`, 31 Dec 2026 IST. No earlier run used this full protocol. Keep the two older short-sample comparisons in HANDOVER.md separate.

## Environment and repeat procedure

- macOS 27.2.1 (26B131), Apple M5 CPU and GPU, Chrome 159.0.8154.113 headless via Playwright, ANGLE Metal, 1280×720 CSS pixels, DPR 1. High renders 1280×720, Low 1152×648. Vite 8.4.6 production preview over loopback, Node 26.9.0. No CPU throttle. No gameplay quality overrides beyond the UI.
- Run `npm test`, `npm run build` then `node_modules/.bin/vite preview --host 127.0.0.1`. Start fresh Chrome contexts. Use default Astra R, poster, Digital, Afternoon, SFX on, music off for frame tests. High A and Low are fresh loads. High B is Race again after Low, switching to High, with assets resident. Gameplay unthrottled. The separate High capture uses a fresh context with MediaRecorder VP8, isolated browser tab including HUD, 720p60 requested, 5 Mbps, no audio track. No desktop capture or OBS.
- Temporary local browser instrumentation only. Apply the centre-following controller from tests/live.mjs at the start of each driving tick via synthetic keyboard transitions. Clear input state between races. Follow at offset zero, max 68 m/s, alternate steering decisions every two ticks. Leave traffic and all three rivals active. No position, time, reward or physics overrides on the measured laps. A stopped replay from a stale test input was discarded before rerunning. No human keyboard laps.
- Reset Three.js info once per animation frame with autoReset off to include secondary passes. Sample performance.now after render, first positive driving tick through the first finish-camera frame. Exclude countdown and results. FPS = interval count / elapsed seconds. Nearest-rank frame-time percentiles and instantaneous FPS percentiles are computed separately. 1% low = 1000 / mean of slowest ceil(1%) intervals in ms. Counts strictly exceed each threshold. Timer quantization around 16.67 ms matters. These are rendered callbacks, not display or encoder delivery statistics.

## Full laps

| Run | Intervals | Avg FPS | P95 FPS | P5 FPS | 1% low FPS | Avg ms | P95 ms | P99 ms | Worst ms | >16.67 / >33.33 / >50 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| High A |6357|60.02|63.69|56.50|45.94|16.66|17.7|21.1|29.9|3309 / 0 / 0|
| Low |6357|60.01|63.29|57.14|53.73|16.66|17.5|17.9|31.5|3263 / 0 / 0|
| High B |6359|60.00|64.10|56.50|46.07|16.67|17.7|21.0|29.1|3266 / 0 / 0|
| High recorded |6358|60.02|63.69|56.50|47.81|16.66|17.7|20.3|28.3|3292 / 0 / 0|

| Run | Calls mean / peak | Triangles mean | JS heap MiB first / last / peak |
|---|---|---:|---|
| High A |495 / 1450|330103|47.8 / 53.1 / 66.7|
| Low |305 / 401|172466|53.9 / 55.0 / 64.9|
| High B |495 / 1450|330094|51.4 / 42.6 / 68.4|
| High recorded |495 / 1450|330099|45.4 / 58.7 / 66.9|

All four crossed eight gates in 6,284 ticks (104.733 s simulation, about 106 s of wall-clock driving with time effects), fourth to first, both flyby thresholds and 100% by tick 2,361. Peak 229.6 km/h in the unrecorded runs. Recording generated at least 74,576,075 bytes through results. The final test/build check overlapped part of the recorded run. Heap snapshots are GC-sensitive and cannot establish a leak trend.

High A had 159 frames at or above 900 calls versus zero on Low. Peak triangles 971,894 vs 215,790. Inspect the High reflection and shadow passes before changing fidelity. No isolated GPU timing established causation.

## Scenario checks

For comparable laps use the longest continuous matching span. Values are High A / Low P95 ms. City indices 301–599 gave 18.0 / 17.5, bridge 1000–1399 gave 17.5 / 17.6, river exit 1350–1499 gave 17.8 / 17.6, speed over 55 m/s gave 17.5 / 17.6 and flying banner 17.5 / 17.5. Normal countdown worst intervals were 140.2 / 113.0 ms. Finish shot P95 was 17.7 / 17.7. The High B shortened countdown peaked at 18 ms.

Separate staged runs used the same renderer and actual physics with preset positions, velocities and burst energy. P95 ms High / Low for the 28 m drift and exit was 18.1 / 18.6, nitro 17.6 / 18.2, burst 17.2 / 18.3 (317.9 km/h peak), Howrah approach through landing 17.5 / 18.0 (55 m/s approach, 1.73 s airborne, Perfect Flow), and taxi collision 17.4 / 17.9. Full laps include the 16-car fleet and three rivals. NOT MEASURED — no separate forced traffic jam or sustained drift lap.

The first staged pass overlapped a separate Chrome network run and showed a 193.9 ms High Monsoon frame and a 263.4 ms garage frame. Repeated in isolation, High lobby/garage P95 were 18.7/17.6 ms over 2.2 s, worst 19.8/77.3 ms. The garage interval includes initial use. On the bridge, start each preset at sample 1048 and 38 m/s, wait 1.05 s, capture a still and measure the following 1.8 s. Traffic phase and chain state vary. Short samples are diagnostic only.

| Weather | High FPS / P95 ms / worst ms | Low FPS / P95 ms / worst ms |
|---|---|---|
| Afternoon |59.99 / 17.5 / 20.2|59.96 / 17.4 / 17.7|
| Sunset |59.98 / 17.9 / 20.2|59.98 / 17.6 / 20.4|
| Night |60.01 / 17.9 / 20.0|59.96 / 17.8 / 19.1|
| Rain |60.00 / 18.7 / 20.2|60.07 / 17.5 / 18.1|
| Monsoon Fury |59.97 / 18.6 / 20.8|60.03 / 17.5 / 18.9|
| Dust squall |59.98 / 17.8 / 21.4|59.97 / 17.5 / 17.8|

## Loading and bytes

Unmodified preview, High, Afternoon, default audio, no capture. Chrome DevTools Protocol limited each direction to 2,500,000 bytes/s (20 Mbps), zero added latency. New context then same-tab navigation. No route interception. One pair measured load, enabled Start with loader closed, click and GO. A second pair also observed the first positive HUD race tick with W held. Navigation load event occurs well before game readiness.

| Timing in ms | Cold | Warm |
|---|---:|---:|
| Load event end, pair 1 / 2 |89.7 / 89.3|29.0 / 24.8|
| Navigation to interactive, pair 1 / 2 |1744.1 / 1741.9|596.5 / 510.4|
| Click to GO, pair 1 / 2 |3033.5 / 3048.4|3011.8 / 3009.2|
| Click to first positive tick, pair 2 |3116.3|3027.2|
| Navigation to first positive tick, pair 2 |4907.6|3591.7|

Cold reached control with only 92.4 ms to spare in the timed run. NOT MEASURED — real WAN latency, throughput variance and remote hosting. No guarantee of five seconds outside this setup.

- Sum local HTTP Network.loadingFinished encodedDataLength, including headers. Both pairs transferred 3,016,634 B cold and 5,075 B warm at readiness. A separate 20 Mbps full browser lap with default music, original JS response and a one-time debugger hook for keyboard guidance confirmed 3,841,308 B cold at GO and through results. Warm through GO plus 2.5 s was 829,876 B in pair 1 and through GO plus 0.6 s was 5,329 B in pair 2. Radio caching differed. NOT MEASURED — no warm full-lap byte trace.
- Cold Resource Timing body bytes included 512,209 textures, zero models, 574,817 SFX and 824,204 Sky FM. On disk all textures and fallback variants total 835,733 B. Final dist totals 7,428,381 B across all files, up 322 B for credits alone from the tagged build.
- JS totals 5,091,728 B minified across five chunks, 1,864,358 B using Node 26 gzipSync per file. Vite reports approximately 1,882,330 B gzip in aggregate (different compressor). Its drive chunk is 4,578,063 B raw and 1,735.16 kB gzip, main 507,388 B and 143.91 kB. The remaining three are loader, entry and lazy garage. Vite warns at 500 kB.
- In-memory Vite module rendered lengths before final minification attribute about 4.38 MB to Dimforge, 1.00 MB to Three.js and 0.19 MB to app and loader code. The embedded WebAssembly base64 literal alone is 4,109,472 characters and 1,613,840 B gzipped independently. Standalone compression sizes are not additive.
- NOT MEASURED — dedicated GPU memory, driver timings, encoded frame drops, long-run memory growth, human or headed desktop performance, other browsers and mobile hardware.
