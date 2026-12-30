# SkyBanner production progress

## Stage 0 · baseline at 31 December 2026 IST

Started 30 Dec at 23:56:55 IST. Local tag `pre-upgrade` points to `677841f659d19ace6d66b4bec82bc05fdc1aa3da` on main, two commits beyond the observed origin/main. Clean checkout before audit. No previous tag. Stage 0 records are in the commit titled `chore: establish verified SkyBanner baseline and asset audit`. No remote updates.

- Seven Node suites and strict TypeScript/Vite build passed. Full browser laps with both traffic and rivals cleared all eight gates. [Benchmark](PERFORMANCE.md) separates the browser and simulation numbers.
- [Handover](HANDOVER.md) covers controls and rules. [Issues](KNOWN_ISSUES.md) tracks limits. [Manifest](ASSET_MANIFEST.md) separates shipped files, prospective downloads and rejections. Raw sources are ignored.
- Approval required before Stage 1. No later stage is authorized. Check Asia/Kolkata immediately before proceeding. Feature freeze 31 Dec 18:00 IST. Release target 23:59 IST. After freeze restrict work to fixes, verification, asset/licence corrections, documentation and release preparation.

## What the code already does

| Stage | Existing implementation and remaining scope |
|---|---|
| 1 | Catmull-Rom loop, 2,260 samples, eight gates, two lanes each way, four suspension probes, speed-dependent steering, eligible same-tick slide entry, countersteer, exit assist, contacts and manual recovery. Six same-direction lanes, protected corridors and landings, brake-only S, safe stuck recovery and impact tuning remain |
| 2 | Three selectable player bodies, procedural traffic and three physical rivals. Rivals aim through bends, brake, avoid traffic, adjust pace and rank by progress. Finish order and catch-up need human review. No GLB pipeline or full NPC set |
| 3 | Local loops, transients, procedural layers, dynamics compressor and separate master, music and SFX switches. No full RPM/load library or independent volume sliders |
| 4 | Chase FOV 65/85/95 at 16:9, timed nitro, pooled effects, 80 ms freeze and slowdowns already exist. No dynamic debris obstacle system |
| 5 | Optional jumps at 438, 1336, 2312 and 3158 m, crest at 2556 m, visual yaw spin and single-use landing rewards. No roll or parkour routes |
| 6 | Live lobby, favicon, garage, race HUD, map, pause, results and replay. Local art and QR pickers fit images. No crop editor or drag/drop |
| 7 | Kolkata landmarks, waterfront, transit, six weather presets, wet mirror, car probe and BC1 grass with fallback. Reflections approximate slopes |
| 8 | Responsive layout and garage pointer interaction. Keyboard driving only. REAL MOBILE HARDWARE VALIDATION PENDING. |

## Stage 1 acceptance handoff

Keep the original cars, circuit and gate ledger, exactly one world step per tick, the 15 m claim and the separate 10 m exit award. Preserve local image limits and QR privacy. No new car models or audio overhaul. Compare full, drift and aggressive laps plus all ramp speeds, crest, bypasses, recovery, weather, map, replay and benchmark against Stage 0.

- Width touches circuit ribbons, world markings and structures, collision offsets, works, ramp edges fixed at −8.6/−4.1 m, strips, displays, grid, rival lines, traffic, recovery, map strokes and camera bounds. Check the wrap seam and bridge on both presets.
- Keep all seven test files. Replace the positive reverse assertion in drive.mjs when brake-only behavior ships. Reposition hard-coded traffic contact/pass fixtures and upgrade.mjs jump/strip fixtures for the new lanes. Recalibrate live.mjs steering only with evidence. Retain lap, hit, near-miss, flyby, 100% claim, boost, rival and landing assertions. Document each changed expectation.
- Add deterministic road, traffic, drift, braking, contact, suspension and recovery tests before acceptance. Include occupied recovery, gate preservation, idle, pause, countdown and suspension cases. Re-run the full protocol before committing.
