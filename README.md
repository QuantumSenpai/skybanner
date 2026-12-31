<p align="center">
  <img src="docs/skybanner.svg" width="100%" alt="Skybanner — Take over the city. Kolkata Circuit, 4.52 km." />
</p>

<p align="center">
  <a href="#start-the-engine"><b>PLAY LOCALLY</b></a> &nbsp; / &nbsp;
  <a href="#take-over-the-city"><b>RACE GUIDE</b></a> &nbsp; / &nbsp;
  <a href="#controls"><b>CONTROLS</b></a> &nbsp; / &nbsp;
  <a href="#under-the-hood"><b>DEVELOPMENT</b></a>
</p>

**SkyBanner** is a touch and keyboard racing game on a fictional 4.52 km Kolkata street circuit. Six one-way lanes weave past yellow taxis, trams, Bengali shop signs and riverfront cranes before crossing the Howrah Bridge trusses. Slip past a taxi or finish a clean drift to put your own banner on the next stretch of road.

The screenshots below show earlier builds. They predate the new vehicle bodies, road materials and chase framing.

![The gold Astra R approaching the steel towers of Howrah Bridge at sunset](docs/howrah.jpg)

## Start the engine

Use **Node.js 26**, npm and a browser with WebGL 2.

```sh
# From the project root, install only on a fresh checkout.
npm ci
npm run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite, usually [localhost:5173](http://localhost:5173/). Choose **Start race** to run the default Kolkata poster, or open **Garage** to pick the Astra R, Kairo 6 or Vandal 8. Drag to rotate the car, choose a paint colour and type your number plate.

<p align="center">
  <img src="docs/garage.jpg" width="49%" alt="The Kairo 6 in the garage with the paint and plate controls" />
  <img src="docs/flyby.jpg" width="49%" alt="A SkyDrone carries the Kolkata banner over the bridge during a two-link streak" />
</p>

## Choose a mode

| Mode | Goal |
| --- | --- |
| **Circuit Race** | Beat three rivals through eight checkpoints. City takeover is a separate score. |
| City Cruise | Drive as many circuits as you like. Toggle traffic before starting. No countdown, rivals or race clock. |
| Time Attack | Run one solo lap on an empty road. Compare your cumulative time at each gate with your best for this car and weather. Manual or automatic recovery invalidates the attempt. |
| Kolkata Takeover | Claim ten zones. Clean landings also count here. Keep driving past the line until the city reaches 100%. |
| Monsoon Run | Race the full field in locked Monsoon Fury with wet grip and reduced visibility. |

Choose a car, paint, plate, weather and graphics quality on the grid. Use Tab to move through controls, arrow keys to change the mode, and Enter to activate buttons. The timed modes use simulation time from green. Enter skips the opening camera sequence. Replays and reduced motion shorten the countdown.

## Take over the city

**Claim a zone.** Hold a drift for at least 15 metres and release it cleanly, or make a close pass without contact. Each one claims 10% of the city until all ten zones carry your design.

**Keep the chain alive.** Land the next move within five seconds. At ×2 a SkyDrone flies your banner over the road. At ×4 a pair of drones takes over. A crash breaks the streak, but you keep the zones you earned.

**Race the three rivals.** Look for Comet’s wide wing and twin light strips, Pulse’s upright tail and C-shaped lamps, and Iris’s sloping roof and four round lamps. A green +1 means you just gained a place. Your position appears next to race time. The pink, blue and violet markers on the minimap are competitors. City Takeover is scored separately.

**Time your nitro.** Hold Shift to progress from blue to amber to pink. Release when the amber RELEASE cue appears, then press Shift again within 0.27 seconds. A perfect input jumps to stage III and saves 35% fuel for the first 0.8 seconds. Release Space after 10 clean metres of drift for a short kick. A 15 m drift still earns a city claim.

**Try the Howrah jump.** At 2.31 km, line up with the left ramp above 170 km/h. Steer just after takeoff for a 360. Tap <kbd>Space</kbd> just before landing for extra nitro and Skyburst charge. The other three ramps are marked on the map. Stay in the centre or right lanes to bypass them. The crest after Howrah spans the whole road.

> **Bring your own banner** · Choose a PNG, JPEG or WebP up to 10 MB. A 2:1 image fills the board. Optional QR artwork appears on the setup and results screens. Both files stay in your browser and clear on reload.

## Controls

Phones and tablets start with touch controls and **Auto** graphics. Auto adjusts 3D resolution to frame rate and keeps the controls sharp. Choose **High** for shadows and reflections or **Low** for a fixed lower resolution. On a touchscreen laptop, touch the screen to bring up the buttons. Use **Touch** in the main or pause menu to override detection. Keyboard controls stay active.

Steer with your left thumb. Slide off the arrows to straighten up. Hold **Gas** with your right thumb and slide to **Drift** or **Nitro** to keep accelerating. If you meet a barrier, hold Gas and steer away. Hold **Brake** to slow down or double-tap it within 320 ms for a 360° barrel roll. The flip is visual and leaves collisions and scoring unchanged.

**Skyburst** is the special move above the arrows. Charge it with clean passes, completed drifts of at least 15 m or clean landings. When the button turns gold, tap once for automatic thrust. Tap again or brake to cancel. Tap the map to see the route.

Use **Fullscreen** in the menu or the corners icon during play. If the browser blocks fullscreen, try adding the game to your home screen. The game fits portrait and landscape.

| Keys | Action |
| :--- | :--- |
| <kbd>W</kbd> <kbd>S</kbd> or ↑ ↓ | Accelerate / brake to a stop. Double-tap S or ↓ to flip |
| <kbd>A</kbd> <kbd>D</kbd> or ← → | Steer |
| <kbd>Space</kbd> + steering | Drift above 36 km/h. Release to bank it |
| <kbd>Shift</kbd> | Hold for nitro |
| <kbd>Q</kbd> | Activate Skyburst at full charge. Hold the throttle for thrust, lift to coast, brake or tap Q again to cancel |
| <kbd>R</kbd> | Recover in a clear lane. Holding the throttle while stuck also recovers after two seconds |
| <kbd>C</kbd> / <kbd>V</kbd> | Cycle chase cameras / toggle cinema view |
| <kbd>M</kbd> / <kbd>Esc</kbd> | Open the circuit map / pause or resume |
| <kbd>Enter</kbd> | Shorten the countdown or skip the finish shot |

Escape closes the map or garage, pauses driving, resumes a paused run or returns from results. The pause screen offers **Restart** and **Main menu**. Switching away during play pauses the game.

## Privacy and limits

Images and plate text remain in the current page and clear on reload. No accounts, analytics, upload service or external runtime assets. The only persistent game data is the fastest valid Time Attack split set for each car and weather in browser local storage. Clearing site data removes it. Different ports have separate records. A blocked store still allows play.

WebGL 2 required. Fullscreen depends on browser support. No online leaderboard or ghost. Scanning a dense QR from video depends on size and compression. Use the larger results preview. See [known limitations](KNOWN_ISSUES.md).

## Submission and judge walkthrough

Run `npm test` followed by `npm run build`. Serve the contents of `dist/` at the HTTP or HTTPS site root, keeping the folder structure and `licenses.txt`. Use JS compression and serve GLB files as `model/gltf-binary`. No backend or remote game assets are needed. Opening the HTML directly from disk will not work.

1. Start in Afternoon on High. Show the paint, plate and rotating view in Garage. Use the default Kolkata artwork or select a local 2:1 image.
2. Start the race and press W on the final pulse. Show the rivals, yellow taxis and the tram to the left. Keep space for a pass and watch the position beside the clock.
3. On a bend, steer with Space held for 15 m, then release. Follow with another clean drift or close pass within five seconds to send a SkyDrone over the road.
4. Use Shift on a straight. Open M to point out the four optional left ramps. Take the Howrah ramp near 2.31 km or stay central to bypass it. Try Q at full charge.
5. Clear all eight gates. Show race position, time and City Takeover on the results screen.

## Under the hood

TypeScript and Vite build the game. Web Audio mixes the local effects. [Three.js](src/world.ts) renders the city. [Rapier](src/drive.ts) runs the driving simulation at 60 Hz. The [road geometry](src/circuit.ts) also supplies the points for the animated circuit above.

| Command | Purpose |
| :--- | :--- |
| `npm test` | Run all ten sequential suites, including road, recovery, traffic, handling and race checks |
| `npm run build` | Type-check the project and build the static game in `dist/` |
| `node_modules/.bin/vite preview --host 127.0.0.1` | Serve the production build locally |

The original game and vehicle models are MIT licensed. Poly Haven provides the surfaces and sky images. Sound credits include domasx2, looneybits, qubodup, Kenney and OpenAI Sound. Preserve [the bundled notices](public/licenses.txt).

[Engineering notes](HANDOVER.md) · [MIT license](LICENSE) · [Art, sound and dependency credits](CREDITS.md)
