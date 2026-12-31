# Touch controls and fullscreen

Phone and tablet layouts, simultaneous touch input, moving between fullscreen and windowed play, and performance on real devices still need owner testing. The double-brake flip moves the visible car only. Traffic and barriers still collide with its normal driving position.

# Driver-view update · 31 December 2026 IST

**P1 · Owner acceptance pending.** The last revision looked too similar in motion and the vehicle styles felt mismatched. Check the first five seconds of Afternoon, rear silhouettes and glazing at both LODs, contact on grades, storefront clearance, wet reflections, burst release and reduced motion. Offline checks cannot confirm GPU shader compilation, visual balance or frame pacing. Mirrors and trim can extend beyond the unchanged collision boxes. The wet reflection still uses one local plane and fades on the approach to grade changes.

## Prior candidate · 31 December 2026 IST

- **P0** No confirmed crash, missing production file, broken gate or privacy failure in the checks run. Browser startup and deployment still need manual confirmation. Four sound edits with unresolved preview provenance are excluded from both packages.
- **P1** The QR thumbnail now stays in its own button, and generated QR previews include white space. The selected sky waits for its image before replacing the last one. Verify laptop layouts, QR scanning, cold weather changes, vehicle contact, LOD transitions, the opening cut, wet balance and the revised audio mix manually. First-use shader costs and sustained performance remain unmeasured on this candidate.
- **P2** No ghost. Local times depend on browser storage and are specific to the current origin, car and weather. Reduced motion skips the main camera sequence. Traffic interiors, contact shadows and reflections remain approximate. Single-use rewards reset on restart. Desktop keyboard only.

Earlier issue entries below are historical. The previous QR layout and black-sky reports have code fixes pending visual confirmation. Earlier peak readings for the excluded recordings no longer describe the candidate.

# Stage 2 follow-up · 31 December 2026 IST

- Medium · A cold load at 20 Mbps on loopback had little margin under five seconds. Host all files at the site root with compression for JS. Check the actual host before a timed demo. The first load on the final shader-only revision and real hosting latency are NOT MEASURED.
- Low · Close inspection shows simplified seat silhouettes, model-specific hard LOD transitions, approximate contact shadows and a rigid tram body over segmented rails. The tram is scenery beyond the barriers. The sports cars retain their sedan and compact collision footprints.
- Low · During a dense grid launch, triangle submissions exceed the Stage 1 whole-lap mean. The short sample does not establish sustained performance. Full browser laps, recording benchmarks, Low frame times, memory soak, headset listening and human race balance were not repeated. Reuse the earlier evidence and do not run concurrent browser jobs.
- Historical issues below apply where unresolved, especially the optional QR preview overlap. The finish screen provides the second QR view.

# Stage 1 follow-up · 31 December 2026 IST

- The six-lane road, same-direction fleet and occupancy-aware recovery replace the Stage 0 road and reset behavior below. The centre is intentionally clear of ambient traffic. Three rivals still race through it. A centre-line benchmark earned 0% takeover, so test how quickly new players discover drifts and close passes. No reward thresholds changed.
- Landing and corridor clearance describe ordinary ambient driving and recycling. A crash can push a car off its line. The exclusions do not remove competitors. Angled or very fast takeoffs can carry the player wide, particularly on the first ramp. Full throttle at low speed can cross the broad crest without leaving the ground.
- High had an isolated frame over 33.33 ms on both unrecorded laps. The separate High recording had three stalls over 100 ms. Parallel browser QA later overloaded the host. Treat the affected garage and event timings as diagnostic only. Keep future QA sequential. The existing large JS chunk warning remains. Measurements are local to one M5. See [performance](PERFORMANCE.md) for the browser split, transfer conditions and limits.
- The QR layout, sky loading, audio provenance, reflections and human playtesting items below remain outside this handling upgrade. No new creative assets were added. No mobile hardware or human driving claims.

# Stage 0 findings · 677841f

No gameplay or interface repairs were authorized for the baseline. Recheck these at the next relevant approval.

| Severity | Reproduction and observation | Workaround or follow-up |
|---|---|---|
| Medium | At 1280×720 choose a square QR on the grid. The right edge of Garage covers part of the QR including its margin. Desktop CSS places #qr absolutely relative to the setup controls. Artwork fitting also guarantees no quiet zone on a square input. | Include a white margin in the source. The results view separates QR and Garage. Verify scanning after layout repair. |
| Medium | Changing from Afternoon to Sunset on a busy browser run showed a black sky in a bridge capture before the new sky settled. The isolated repeat was clear after 1.05 s. The background switches to a lazily loaded texture. | Allow loading to settle. Check cold preset transitions on slower networks. |
| Medium | Start the first race or open Garage. Intervals above 50 ms appeared during countdown and first garage use. No such interval in the four measured driving spans. | Profile loading and first-use shaders separately. See [timings](PERFORMANCE.md). |
| Medium | Inspect the initial road, traffic and offset ramps. Four marked lanes, oncoming traffic, fixed lateral ramp edges, distance-based recycling and unprotected landing ranges constrain passing. Recovery clears nearby ambient cars without checking rival occupancy. | Use R if trapped. Stage 1 needs circulation, landing and occupancy tests. Visible recycling and recovery overlap were not proven in these laps. |
| Medium | Decode pass.mp3 and pop.mp3 to float. Peaks exceed unity. The tyre loop endpoints differ by 0.131. | Check gain, provenance and loop seams in isolation before Stage 3. Audible clipping is unconfirmed. |
| Low | The automated driver reaches full takeover in 39.35 simulation seconds. Repeated shop fronts, planar wet reflections and simplified vehicle glass and lights are visible at racing distance. | Human balance and art review before tuning. Keep current reward rules. |

The short SFX-only Web Audio capture after the dynamics compressor measured −19.8 dB mean and −6.7 dB peak with FFmpeg volumedetect. Starter, rising engine note, pulse, rushing boost, tyre sound and an abrupt drop on recovery were audible. The tab video had silent audio in headless Chrome. The separate mix recording is a different run. No speaker, full music mix or long-loop assessment.

NOT MEASURED — human keyboard laps, cross-browser and real mobile hardware, QR scanning from a stream, OBS, repeated-upload memory soak and sustained heat or battery effects. This audit used local test images. It did not verify every malformed file permutation. No raw asset download or mesh-level analysis was performed for rejected listings.
