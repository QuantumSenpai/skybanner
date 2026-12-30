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
