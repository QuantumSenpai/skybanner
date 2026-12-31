# SkyBanner asset register · 31 Dec 2026

Stage 0 reviewed the local files at `677841f` and source pages. No new creative files were imported. Paths below are relative to the repository. Keep downloads in ignored `assets-src/`. Neither that directory nor `refs/` existed or had tracked files. Reference captures in `docs/` stay outside the build. No GLBs, external vehicle textures or original recording packs were present. Preserve [shipped notices](public/licenses.txt) and [credits](CREDITS.md).

## Stage 2 · production vehicles

All eleven assets are original, unbranded SkyBanner models by the project under [MIT](LICENSE). No third-party creative source or download. Paths below are within public/models. The local authoring files in ignored assets-src/models include wheels.py, rims.blend, wheels.json, fleet.mjs and the intermediate GLBs. Blender 5.3 authored the radial wheel meshes. Custom panel and cabin meshes were assembled offline and processed using glTF Transform 4.5.1 and meshoptimizer 1.1.1. Only the processed files are needed to build or play.

| Model | File | Near triangles | Far triangles | GLB body bytes | Near / far draws |
|---|---|---:|---:|---:|---:|
| Sedan | `traffic/sedan.glb` | 11,044 | 1,180 | 74,384 | 7 / 4 |
| Hatchback | `traffic/compact.glb` | 11,052 | 1,180 | 74,848 | 7 / 4 |
| SUV | `traffic/suv.glb` | 11,116 | 1,244 | 75,444 | 7 / 4 |
| Kolkata yellow taxi | `traffic/taxi.glb` | 15,376 | 2,736 | 97,928 | 7 / 4 |
| City bus | `traffic/bus.glb` | 13,916 | 2,228 | 100,880 | 7 / 4 |
| Truck | `traffic/truck.glb` | 10,284 | 1,564 | 77,320 | 7 / 4 |
| Auto-rickshaw | `traffic/auto.glb` | 9,952 | 1,492 | 71,040 | 7 / 4 |
| Tram car | `traffic/tram.glb` | 16,804 | 2,784 | 102,060 | 7 / 4 |
| Comet | `rivals/comet.glb` | 17,696 | 2,296 | 107,540 | 7 / 4 |
| Pulse | `rivals/pulse.glb` | 17,284 | 2,220 | 101,820 | 7 / 4 |
| Iris | `rivals/iris.glb` | 18,804 | 2,764 | 113,264 | 7 / 4 |

Totals include every wheel per model. Draws are counted from the runtime hierarchy for a fully visible single colour pass, including one instanced wheel draw and one shared-map contact shadow. Near uses five shell primitives and far uses two. Scene shadow and reflection passes are extra. The two tram cars reuse one file. The eleven files occupy 996,528 bytes in production (+97,528 from 100630e).

The source GLBs passed glTF Validator with zero errors. Reordering, 14-bit positions, 8-bit normals, vertex colours and required EXT_meshopt_compression plus KHR_mesh_quantization reduce transfer. The final files were decoded with both glTF Transform and the game's Three.js decoder. tests/stage2.mjs checks budgets, wheel hierarchy, contact height, brake materials and decreasing LOD counts. Clear coat uses KHR_materials_clearcoat. No new image textures need KTX2. Existing surface textures are unchanged. The final sound inventory is below.

The driver-view revision rebuilds Comet, Pulse, Iris, taxi, auto and bus from the original local fleet generator and wheel library. It also changes procedural player details, street textures and road shading. No imported reference assets or new licences. The other five GLBs are byte-identical to 100630e.

## READY TO USE · current release inventory

These are existing runtime files. Provenance gaps below must stay visible. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) requires no credit. Preserve voluntary credits and all software, font and CC BY notices.

- [Project source](https://github.com/QuantumSenpai/skybanner/tree/677841f) under [MIT](LICENSE) supplies procedural vehicles, liveries, drones, Kolkata, signage, poster, effects, synthesized layers and `public/favicon.svg`. This describes the baseline. The new GLBs are listed above. `public/sky-fm.mp3` is identified in project records as an original OpenAI Sound track looped with FFmpeg. No upstream file or provider receipt in Git. Preserve it unchanged.
- Three.js, meshoptimizer and ktx-parse retain MIT text. Rapier retains Apache 2.0. The locally built Barlow families retain OFL 1.1. No new dependencies.
- [Poly Haven licence](https://polyhaven.com/license) and [texture](https://api.polyhaven.com/assets?t=textures) and [sky](https://api.polyhaven.com/assets?t=hdris) catalogues checked. All below are CC0. Runtime basenames under `public/surfaces/` are reduced JPGs unless noted. Source identifiers link to the originals. Exact upstream download filenames were not preserved in Git.

| Source | Creator | Runtime and use |
|---|---|---|
| [Asphalt Track](https://polyhaven.com/a/asphalt_track) | Dimitrios Savva | asphalt_track_{ao,diff,nor_gl,rough}.jpg, road |
| [Bark Willow](https://polyhaven.com/a/bark_willow) | Dimitrios Savva, Dario Barresi | bark_willow_{diff,nor_gl}.jpg, trunks |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | leafy_grass_diff.jpg and flipped BC1 sRGB .ktx2 with nine mips, ground |
| [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva, Rico Cilliers | weathered_brown_planks_diff.jpg, waterfront |
| [Worn Cracked Plaster](https://polyhaven.com/a/worn_cracked_plaster) | Amal Kumar | worn_cracked_plaster.jpg, masonry |
| [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004) | Charlotte Baglioni, Dario Barresi | concrete_wall_004.jpg, garage |
| Qwantani [Late Afternoon](https://polyhaven.com/a/qwantani_late_afternoon_puresky), [Sunset](https://polyhaven.com/a/qwantani_sunset_puresky), [Night](https://polyhaven.com/a/qwantani_night_puresky) | Greg Zaal, Jarod Guest | qwantani_{late_afternoon,sunset,night}_puresky.jpg, skies |
| [Kloofendal Overcast](https://polyhaven.com/a/kloofendal_overcast_puresky) | Greg Zaal | kloofendal_overcast_puresky.jpg, cloud cover |

### Current recordings

[OpenGameArt mirror](https://huggingface.co/datasets/harpreetsahota/grand-theft-gpu-assets/tree/main/audio-opengameart) and [Kenney mirror](https://github.com/Boyquotes/kenney-impact-sounds-for-godot) are documented intermediaries. Publisher licences checked independently. No raw source checksums to authenticate the exact cuts.

| Source and author | Licence | Original → public/sfx and work done |
|---|---|---|
| [Racing car engine sound loops](https://opengameart.org/content/racing-car-engine-sound-loops), domasx2 | CC0 | loop_{0,2,5}.wav → engine{0,2,5}.wav by index. Pitch edits of one startup excerpt. No measured RPM or load pairing |
| [Car engine start 01](https://opengameart.org/content/car-engine-start-01), looneybits | CC0 | generic_car_startengine.wav or generic_car_startengine_1.wav, variant unresolved → start.mp3 mono |
| [Car tire squeal skid loop](https://opengameart.org/content/car-tire-squeal-skid-loop), qubodup | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | tires_squal_loop.wav → skid.wav mono resample. Retain title, author, source, licence and edit disclosure |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds), Kenney | CC0 | glass_heavy_001.wav, metal_heavy_{002,004}.wav, metal_light_002.wav converted to mono. Raw extensions unconfirmed |

Local FFmpeg float decode. All mono. KiB approximates Web Audio buffer memory at the game's 44.1 kHz float32 decode rate, excluding overhead. Δ is the absolute first to last sample difference for loops. It does not certify a seamless loop.

| File | Bytes | kHz | Seconds | KiB | Absolute peak | Loop Δ |
|---|---:|---:|---:|---:|---:|---:|
| engine0.wav |76332|44.1|0.864|149|0.718|0.009|
| engine2.wav |60322|44.1|0.683|118|0.709|0.008|
| engine5.wav |55648|44.1|0.630|109|0.709|0.016|
| skid.wav |192078|32|3.000|517|0.821|0.131|
| glass_heavy_001.wav |37916|44.1|0.429|74|0.895|—|
| metal_heavy_002.wav |10168|44.1|0.114|20|0.872|—|
| metal_heavy_004.wav |11624|44.1|0.131|23|0.863|—|
| metal_light_002.wav |20618|44.1|0.233|40|0.854|—|
| start.mp3 |24473|44.1|1.647|284|0.369|—|

The skid loop seam and revised mix need a listening pass. Source-file equivalence for the earlier preview edits was unresolved, so the release omits pass.mp3, rev.mp3, pop.mp3 and exhaust.wav. The game uses the existing engine loops and procedural Web Audio accents. No new recording or music was acquired.

## REQUIRES USER DOWNLOAD · optional Stage 3 originals

Use the login link on each Freesound page if pursuing recorded replacements. No credentials, purchases or uploads needed for this audit. Each title is the creator's WAV name. Preserve the actual download name including any host prefix. All three pages explicitly display CC0. Vehicle names identify field recordings only. Do not use badges, replica models or brand names in the game.

| Priority and use | Exact title, author and direct page | Format and source size | Destination and processing |
|---|---|---|---|
| P1 engine | [Car Engine Contact Recording-Mini Cooper S 2019.wav](https://freesound.org/people/TheLittleCrow/sounds/669618/) by TheLittleCrow | 48 kHz 24-bit stereo WAV, 108 s, 29.7 MB | `assets-src/sfx/engine/` separate chassis L from engine R, compare phase, identify stable ranges and cut crossfaded loops |
| P1 shifts | [Car Engine Contact Recording-Mini Cooper S 2019_Gear Shift.wav](https://freesound.org/people/TheLittleCrow/sounds/669623/) by TheLittleCrow | 48 kHz 24-bit stereo WAV, 54 s, 14.8 MB | `assets-src/sfx/engine/` isolate left-channel shifts, preserve attacks and trim tails. Check for duplication with previous take |
| P2 wind | [Wind Whipping By.wav](https://freesound.org/people/FunWithSound/sounds/361487/) by FunWithSound | 44.1 kHz 16-bit stereo WAV, 27.679 s, 4.7 MB | `assets-src/sfx/wind/` car-window field recording. Screen loud gusts for overload, remove rumble and test short loop at speed |

None auditioned or approved to ship. Whole-file stereo float buffers at native rate would cost approximately 39.6, 19.8 and 9.3 MiB respectively. Before any conversion check clipping, background speech or music, noise, usable RPM and load, channel phase and loop seams. Measure final compressed bytes and decoded memory. Never ship full takes.

## REQUIRES PROCESSING

- P1 impacts and tyre. Reuse current cuts first. For fresh masters use [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) (CC0, pack download, size not listed, `assets-src/sfx/impacts/`) and [qubodup's tires_squal_loop.wav](https://opengameart.org/content/car-tire-squeal-skid-loop) (CC BY 3.0, 864 KB listed, `assets-src/sfx/tyres/`). Public download links, no user action required. Match peaks, select distinct metal/glass hits, crossfade tyre ends and keep attribution.
- P2 exhaust and traffic. [Performance Cars](https://muted.io/performance-cars/) by muted.io, 68 field recordings, CC0, 96 kHz 24-bit stereo WAV. [Manual pack page](https://ko-fi.com/s/b9f48b3cd4). Archive filename and size not publicly confirmed. No specific download requested. If obtained, retain in `assets-src/sfx/exhaust/`, separate pass-bys and transients, verify provenance and cut lower-rate samples with headroom.

## LICENCE UNVERIFIED

- The muted.io pack is CC0. No separate licence or source-file mapping was found for the exact lower-quality preview edits excluded from this candidate. Verify equivalence or replace with verified originals before new uses.
- [Free Low Poly Vehicles Pack](https://sketchfab.com/3d-models/free-low-poly-vehicles-pack-cb7640039e7a40679a53be705ebff50e) by RgsDev has differing description and licence metadata. Exclude until reconciled.

## REJECTED

- [Generic Sport Coupé Car](https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882) by MMC Works lists 114.1k triangles and embedded FBX textures. Over both budgets as supplied. Texture provenance and branding not cleared.
- [Car Kit](https://kenney.nl/assets/car-kit) by Kenney is CC0. Its simplified shapes do not establish the required close-up body, lights and interior detail. No production recommendation.
- Exclude branded replicas, restricted and unknown licences. No raw models accepted, so draw calls, topology, UVs, normals, tangents, wheels, pivots, glass, hierarchy, scale, orientation, textures, compression and memory are unverified for these listings.

## NO SUITABLE ASSET FOUND

- Stage 3 P1. No verified matched six-loop set of low, medium and high on/off load takes. The contact recordings are audition candidates. Also unresolved are clean wet tyres, suspension, road bed, barricade variations, distinct three-stage boost and drone sources. No unverified substitutes selected.
