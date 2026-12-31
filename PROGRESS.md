# SkyBanner production progress

## Driver-view pass · 31 December 2026 IST

Started on clean main at `100630e9dc12c0e965ce02a0b39b5dcbfa6441e2`, before the 18:00 IST freeze. That checkout added four modes since 88ecec2 but left the vehicle GLBs unchanged. No evidence of a cache fault. The owner's P1 report concerns consistency between cars and a lack of visible change in the chase view.

Applied [REA](https://github.com/morluto/rea) to the supplied static findings and local evidence. The [creator's breakdown](https://andersonmancini.dev/projects/endurance-racing) describes WebGPU weather and reflections. SkyBanner uses its existing WebGL lighting and planar target. The saved sunset preview informs material contrast only. No source art or reference code was reused.

| Study and evidence | What it establishes | Inference and build | Check and readiness |
|---|---|---|---|
| Earlier grid, pass and race JPEGs plus fleet generator | Similar roofs and a shared cross-section despite different colours | Change the profiles first. Give each rival its own cabin, wheel arches, tail cavities and lamps. Rebuild taxi, auto and bus. | Decoded profiles, wheels, loader and both LODs checked. Judge the pass in motion. |
| Earlier gallery and grid, translucent glass and one contact plane | Pale cabin highlights and weak contact under tyres | Separate paint, glass and rubber. Add wheel contact to each existing shadow draw and align sky and sun. | Wet/dry material IDs and lighting restored. Check sorting, shadows and light roofs by eye. |
| Earlier chase road and repeated shop groups, eight wear bands for six lanes | Dark uniform pavement and repeated awnings | Map paired wear paths to lanes, vary pooled water, storefront depth and crowns, separate steel highlights from cool shade. | Road seams and static scene counts checked. Check legibility and shimmer in motion. |
| Saved drive.webm samples show cuts and no reliable thrust timing. Source used one damped boost input. | A measured input delay cannot be inferred from the clip. | Separate speed, acceleration, active thrust, drift and landing in Chase. | [Reanimate](https://github.com/NiazMorshed2007/reanimate) numeric series and fixed-tick regressions passed. Check feel on the straight. |

Applied [Craft Anything](https://github.com/storytold/craft-anything) manually through Study → Build → Check → Ready. Corrected projected body details, a repeated bridge flange, sign clearance and a render-dependent drift response. All ten sequential suites and production build passed. Ready for owner playtest only. [Measurements](PERFORMANCE.md) include the remaining limits.

## Prior local candidate · 31 December 2026 IST

The working tree was clean on main at 88ecec2. The first clock check was 12:39:27 IST, before the 18:00 feature freeze and 23:59 submission deadline. A source snapshot was preserved. No playtest issue entries or new screenshots accompanied the approval. Prior production grid, pass, garage and vehicle evidence informed the review.

- Added City Cruise, Time Attack, Kolkata Takeover and Monsoon Run using the original 60 Hz six-lane circuit. Kept Circuit Race as default and preserved player handling. Added sector records, a bridge introduction, finish statistics and menu access from pause.
- Addressed the QR overlap, transient sky switch, steering hubs, signed tyre travel, LOD oscillation, scheduled audio overlap and uncertain preview provenance. Four preview edits are excluded. No new downloads. Deferred the optional ghost pending visual and frame-cost checks.
- Ten sequential Node suites and the production build passed. No new browser measurements. Manual acceptance remains open. The following entries document prior revisions.

## Stage 2 · 31 December 2026 IST

Approved on main from 3ccf684. Recovered the original directive and checked the clean tree at 12:09 IST. The freeze is 18:00 IST and submission closes at 23:59 IST. The local change is titled `feat: ship original vehicle GLBs and improve rival racing`. No remote operation, deployment or change to pre-upgrade.

- Completed the original GLB fleet, hero finish, rival lines, pass feedback and finish ordering. Corrected bus doors, exposed the auto front wheel and reduced first-second rival yaw error from about 36° to 2.7° in a centre-line fixture. No changes to player controls, gates, weather grip, traffic placement protections or reward logic.
- Nine suites, TypeScript and production build passed. Reviewed all eleven designs from five angles/distances under three lighting presets and checked production racing footage. The controlled cold check fell from 5.408 s to 4.872 s before the last reflection shader correction. The final short launch check saw zero new programs. See [scope and limits](PERFORMANCE.md).
- The browser observed no runtime HTTP requests outside loopback and zero requests from either local image selection. The previous QR overlap, audio provenance and human playtest items remain open. Stage 3 audio is pending explicit approval. No new asset downloads required for Stage 2.

## Stage 1 · 31 December 2026 IST

Resumed on main at 00:55 IST, before the 18:00 freeze. The Stage 0 documentation commit was `fbba774`. Stage 1 was explicitly authorized. No changes to the baseline tag, dependencies, media or asset licences. No push. No later stage started.

- Reused the 4.52 km route and original cars. The road now has six same-direction lanes. All 2,260 sections were checked for continuity, lane surface hits and left and right Rapier barriers. Both bypass lines and all five launch sites are covered in [performance and QA](PERFORMANCE.md).
- Reproduced a compact leaving the inside lane on the tight left turn. At fixture tick 3,130 and sample 1,718 its offset was −4.70 m against −11.14 m requested. It was travelling at 18.74 m/s, angled about 15.5° away from the local tangent, with no stun. The nearest other vehicle was a bus 84 m away. Local curvature around 1,704 required more lateral acceleration than the 7 m/s² cap. The original 3.84 m clearance already failed. Yaw made the usable space smaller.
- Ambient drivers now anticipate bends using the inside radius, start at a suitable speed and steer using curvature at their offset. With vehicle length projected onto the lateral axis, minimum clearance was 4.87 m per side in the camera sweep. All 231 observed relocations were outside the sampled view at both ends. Closest longitudinal spacing in that sweep was 30 m. A separate seam fixture verifies the adjacent lane is rejected when blocked and accepted once clear.
- The player now brakes to rest. The chassis responds to grip, slip, load and impact. Automatic recovery waits for 120 consecutive stuck ticks. R checks occupancy and retains timing, gates and earned zones. See [handover](HANDOVER.md) for controls and tuning.
- The aggressive browser lap exposed a second issue. A struck sedan lost braking and steering authority near the first ramp. Preserving braking, limiting ambient spin and correcting the skid kept the same car clear in the final production segment and full simulation. The live test now checks yaw-adjusted clearance and launch occupancy after the hit.
- Eight suites and the production build passed. Automated browser checks included clean, drift and aggressive races, weather, map, garage, results, replay, braking, recovery and stunts. Banner and QR selection each generated zero HTTP requests. Ten comparisons and a VP8 lap were reviewed locally. The comparison captures precede the impact correction. Stage 1 ends here pending separate authorization.

### Intentional test changes

All seven existing suites remain. `tests/drive.mjs` checks a stationary first gear after braking, a right-wall wreck against the local boundary and its subsequent recovery. It moves the car back over visited road explicitly for the anti-farming check because the brake no longer drives backwards. `tests/live.mjs` aims at an early pass and contact, then steers into deliberate drifts. Centre-following no longer produces automatic near misses. It still requires a finish, eight gates, a hit, a clean pass, both flybys and full takeover. Existing contact, stunt and strip fixtures still reach the intended surfaces. `tests/stage1.mjs` adds the geometry, handling, landing, mass, spacing, visibility, occupancy and recovery cases.

## Stage 0 · baseline at 31 December 2026 IST

Started 30 Dec at 23:56:55 IST. Local tag `pre-upgrade` points to `677841f659d19ace6d66b4bec82bc05fdc1aa3da` on main, two commits beyond the observed origin/main. Clean checkout before audit. No previous tag. Stage 0 records are in the commit titled `chore: establish verified SkyBanner baseline and asset audit`. No remote updates.

- Seven Node suites and strict TypeScript/Vite build passed. Full browser laps with both traffic and rivals cleared all eight gates. [Benchmark](PERFORMANCE.md) separates the browser and simulation numbers.
- [Handover](HANDOVER.md) covers controls and rules. [Issues](KNOWN_ISSUES.md) tracks limits. [Manifest](ASSET_MANIFEST.md) separates shipped files, prospective downloads and rejections. Raw sources are ignored.
- Stage 1 was approved after this baseline. No later stage is authorized. Check Asia/Kolkata immediately before proceeding. Feature freeze 31 Dec 18:00 IST. Release target 23:59 IST. After freeze restrict work to fixes, verification, asset/licence corrections, documentation and release preparation.

## Systems at the Stage 0 baseline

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

## Original Stage 1 acceptance handoff

Keep the original cars, circuit and gate ledger, exactly one world step per tick, the 15 m claim and the separate 10 m exit award. Preserve local image limits and QR privacy. No new car models or audio overhaul. Compare full, drift and aggressive laps plus all ramp speeds, crest, bypasses, recovery, weather, map, replay and benchmark against Stage 0.

- Width touches circuit ribbons, world markings and structures, collision offsets, works, ramp edges fixed at −8.6/−4.1 m, strips, displays, grid, rival lines, traffic, recovery, map strokes and camera bounds. Check the wrap seam and bridge on both presets.
- Keep all seven test files. Replace the positive reverse assertion in drive.mjs when brake-only behavior ships. Reposition hard-coded traffic contact/pass fixtures and upgrade.mjs jump/strip fixtures for the new lanes. Recalibrate live.mjs steering only with evidence. Retain lap, hit, near-miss, flyby, 100% claim, boost, rival and landing assertions. Document each changed expectation.
- Add deterministic road, traffic, drift, braking, contact, suspension and recovery tests before acceptance. Include occupied recovery, gate preservation, idle, pause, countdown and suspension cases. Re-run the full protocol before committing.
