import { SkyChain } from '../src/skychain.ts'
import { Traffic } from '../src/traffic.ts'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Drive, tune, dt } from '../src/drive.ts'
import { inLanding, offsetAt, road, wrap } from '../src/circuit.ts'

await R.init()
assert.ok(
  road.every((r) => Math.abs(r.right.length() - 1) < 1e-6),
  'consistent road width at elevation',
)
const d = new Drive()
const t = new Traffic(d.world)
let hits = 0,
  misses = 0
const chain = new SkyChain()
const flights = new Set()
d.onEvent = (e) => {
  chain.event(e, d.driftDistance)
  if (e === 'nearMiss') misses++
}
let air = 0,
  landing = 0
let input = 0,
  worst = 0,
  maxCompression = 0,
  peak = 0,
  impacts = 0
let release = 0,
  sliding = 0
for (let j = 0; j < 10800 && !d.finished; j++) {
  const r = road[d.index]
  const x = d.position.clone().sub(r.p).dot(r.right)
  const look = 9 + d.speed * 0.44
  // Skim the first taxi, then target the occupied outer lane to exercise contact.
  const line = d.index < 95 ? -3.25 : d.index < 175 ? r.lanes[5] : 0
  const target = road[wrap(d.index + Math.round(look / 2))].at(line)
  const diff = target.sub(d.position)
  const angle = Math.sin(d.yaw - Math.atan2(-diff.x, -diff.z))
  const curvature = (2 * angle) / look
  const steering = (curvature * tune.wheelbase * (1 + d.speed * d.speed * 0.0063)) / tune.maxSteer
  let limit = 68
  for (let n = 0; n < 84; n += 3) {
    const curve = Math.abs(road[wrap(d.index + n)].curve)
    limit = Math.min(limit, Math.sqrt(17 / curve + 4 * n * 10))
  }
  // A test driver tapping the same digital inputs as a keyboard player.
  if (j % 2 === 0) input = Math.abs(steering) > 0.14 ? Math.sign(steering) : 0
  if (d.index > 180) limit = Math.min(37, limit)
  if (
    !sliding &&
    j > release + 88 &&
    d.index > 200 &&
    d.speed > 26 &&
    !d.airborne &&
    d.speed < limit + 2 &&
    Math.abs(x) < 2 &&
    Math.abs(steering) < 0.67
  )
    sliding = Math.sign(steering) || 1
  if (
    sliding &&
    ((d.driftDistance >= 16 && d.drift > 0.4) ||
      d.airborne ||
      d.offRoad ||
      d.driftTime > 1 ||
      d.speed < 21 ||
      d.impact)
  ) {
    sliding = 0
    release = j
  }
  const slide = !!sliding
  if (slide) input = d.drift > 0.8 && j % 3 ? 0 : sliding
  t.before(d)
  d.step(d.speed < limit, !slide && d.drift < 0.1 && d.speed > limit + 1, input, slide)
  t.after(d)
  for (const car of t.cars) {
    const angle = car.yaw - road[car.index].yaw
    const extent = car.width / 2 + (Math.abs(Math.sin(angle)) * car.length) / 2
    assert.ok(Math.abs(offsetAt(car.position, car.index)) - extent > 3.9, 'clear corridor after impact')
    assert.ok(!inLanding(car.index), 'traffic stopped before launch zone')
  }
  chain.step(d.ticks, d.index, d.impact)
  if (chain.flight) flights.add(chain.flight)
  if (d.impact > 1) hits++
  if (Math.abs(x) > r.half + 1) impacts++
  worst = Math.max(worst, Math.abs(x))
  peak = Math.max(peak, d.speed * 3.6)
  air = Math.max(air, d.airborne)
  landing = Math.max(landing, d.landing)
  if (d.index < 1250 || d.index > 1340)
    maxCompression = Math.max(maxCompression, ...d.suspension.map(Math.abs))
}
console.log({
  takeover: chain.percent,
  flights,
  hits,
  misses,
  gate: d.nextGate,
  air,
  landing,
  worst,
  maxCompression,
  peak,
  impacts,
  lap: d.ticks * dt,
})
assert.ok(d.finished && d.nextGate === 8 && misses > 0 && hits > 0)
assert.equal(chain.percent, 100)
assert.deepEqual([...flights], [2, 4])
d.world.free()
