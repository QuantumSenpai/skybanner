<p align="center">
  <img src="docs/skybanner.svg" width="100%" alt="Skybanner — Take over the city. Kolkata Circuit, 4.52 km." />
</p>

<p align="center">
  <a href="#start-the-engine"><b>PLAY LOCALLY</b></a> &nbsp; / &nbsp;
  <a href="#take-over-the-city"><b>RACE GUIDE</b></a> &nbsp; / &nbsp;
  <a href="#controls"><b>CONTROLS</b></a> &nbsp; / &nbsp;
  <a href="#under-the-hood"><b>DEVELOPMENT</b></a>
</p>

**Skybanner** is a browser racing game set on a fictional Kolkata street circuit. You have one lap to clear eight checkpoints on six one-way lanes. Drift through a bend or slip past a taxi and the next set of billboards lights up with your artwork.

![The gold Astra R approaching the steel towers of Howrah Bridge at sunset](docs/howrah.jpg)

## Start the engine

Use **Node.js 26**, npm and a desktop browser with WebGL 2.

```sh
git clone https://github.com/QuantumSenpai/skybanner.git
cd skybanner
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [localhost:5173](http://localhost:5173/). Choose **Start race** to run the default Kolkata poster, or open **Garage** to pick the Astra R, Kairo 6 or Vandal 8. Drag to rotate the car, choose a paint colour and type your number plate.

<p align="center">
  <img src="docs/garage.jpg" width="49%" alt="The Kairo 6 in the garage with the paint and plate controls" />
  <img src="docs/flyby.jpg" width="49%" alt="A SkyDrone carries the Kolkata banner over the bridge during a two-link streak" />
</p>

## Take over the city

**Claim a zone.** Hold a drift for at least 15 metres and release it cleanly, or make a close pass without contact. Each one claims 10% of the city until all ten zones carry your design.

**Keep the chain alive.** Land the next move within five seconds. At ×2 a SkyDrone flies your banner over the road. At ×4 a pair of drones takes over. A crash breaks the streak, but you keep the zones you earned.

**Race the three rivals.** Your position appears next to race time. The pink, blue and violet markers on the minimap are competitors. City Takeover is scored separately.

**Time your nitro.** Hold Shift to progress from blue to amber to pink. Release when the amber RELEASE cue appears, then press Shift again within 0.27 seconds. A perfect input jumps to stage III and saves 35% fuel for the first 0.8 seconds. Release Space after 10 clean metres of drift for a short kick. A 15 m drift still earns a city claim.

**Try the Howrah jump.** At 2.31 km, line up with the left ramp above 170 km/h. Steer just after takeoff for a 360. Tap <kbd>Space</kbd> just before landing for extra nitro and Skyburst charge. The other three ramps are marked on the map. Stay in the centre or right lanes to bypass them. The crest after Howrah spans the whole road.

> **Bring your own banner** · Choose a PNG, JPEG or WebP up to 10 MB. A 2:1 image fills the board. Optional QR artwork appears on the setup and results screens. Both files stay in your browser and clear on reload.

## Controls

| Keys | Action |
| :--- | :--- |
| <kbd>W</kbd> <kbd>S</kbd> or ↑ ↓ | Accelerate / brake to a stop |
| <kbd>A</kbd> <kbd>D</kbd> or ← → | Steer |
| <kbd>Space</kbd> + steering | Drift above 36 km/h. Release to bank it |
| <kbd>Shift</kbd> | Hold for nitro |
| <kbd>Q</kbd> | Activate Skyburst at full charge. Hold the throttle for thrust, lift to coast, brake or tap Q again to cancel |
| <kbd>R</kbd> | Recover in a clear lane. Holding the throttle while stuck also recovers after two seconds |
| <kbd>C</kbd> / <kbd>V</kbd> | Cycle chase cameras / toggle cinema view |
| <kbd>M</kbd> / <kbd>Esc</kbd> | Open the circuit map / pause or resume |
| <kbd>Enter</kbd> | Shorten the countdown or skip the finish shot |

## Under the hood

[Three.js](src/world.ts) renders the city. [Rapier](src/drive.ts) runs the driving simulation at 60 Hz. The [road geometry](src/circuit.ts) also supplies the points for the animated circuit above.

| Command | Purpose |
| :--- | :--- |
| `npm test` | Run all eight suites, including road, recovery, traffic, handling and race checks |
| `npm run build` | Type-check the project and build the static game in `dist/` |
| `npm run preview` | Serve the production build locally |

[Engineering notes](HANDOVER.md) · [MIT license](LICENSE) · [Art, sound and dependency credits](CREDITS.md)
