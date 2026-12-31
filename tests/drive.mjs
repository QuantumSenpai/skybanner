import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Run } from '../src/run.ts'
import { Drive, tune, dt } from '../src/drive.ts'
import { road, wrap, offsetAt } from '../src/circuit.ts'

await R.init()
assert.ok(
  road.every((r) => Math.abs(r.right.length() - 1) < 1e-6),
  'consistent road width at elevation',
)
const d = new Drive()
while (d.speed * 3.6 < 100 && d.ticks < 600) d.step(true, false, 0)
console.log('0–100 km/h', d.ticks * dt)
assert.ok(Math.abs(d.ticks * dt - 4.2) < 0.25)
for (let i = 0; i < 150; i++) d.step(false, true, 0)
assert.ok(d.speed < 0.01 && !d.movingBackward && d.gear === 1)
d.restart()
for (let i = 0; i < 240; i++) d.step(true, false, i > 120 && i < 200 ? 1 : 0)
const wall = road[d.index].barrier
const offset = offsetAt(d.position, d.index)
assert.ok(offset > wall - 3 && offset < wall && d.speed < 2 && d.wreck, 'right barrier')
for (let i = 0; i < 5; i++) d.step(true, false, 0)
assert.ok(!d.wreck && Math.abs(offsetAt(d.position, d.index)) < 3)
d.recover()
assert.ok(d.speed === 0 && Math.abs(d.position.x) < 3)
d.index = 2259
d.recover()
for (let i = 0; i < 100; i++) d.step(true, false, 0)
assert.ok(d.index < 20 && d.nextGate === 0 && !d.finished, 'finish shortcut')

d.restart()
Object.defineProperty(globalThis, 'localStorage', { value: undefined })
const solo = new Run('attack', false, 0, 0)
d.onRecover = () => solo.recover()
let air = 0,
  landing = 0
let input = 0,
  worst = 0,
  maxCompression = 0,
  peak = 0,
  impacts = 0
for (let j = 0; j < 10800 && !d.finished; j++) {
  const r = road[d.index]
  const x = d.position.clone().sub(r.p).dot(r.right)
  const look = 9 + d.speed * 0.44
  const target = road[wrap(d.index + Math.round(look / 2))].at(-1)
  const diff = target.sub(d.position)
  const angle = Math.sin(d.yaw - Math.atan2(-diff.x, -diff.z))
  const curvature = (2 * angle) / look
  const steering = (curvature * tune.wheelbase * (1 + d.speed * d.speed * 0.005)) / tune.maxSteer
  let limit = 68
  for (let n = 0; n < 84; n += 3) {
    const curve = Math.abs(road[wrap(d.index + n)].curve)
    limit = Math.min(limit, Math.sqrt(17 / curve + 4 * n * 10))
  }
  // A test driver tapping the same digital inputs as a keyboard player.
  if (j % 6 === 0) input = Math.abs(steering) > 0.35 ? Math.sign(steering) : 0
  d.step(d.speed < limit, d.speed > limit + 1, input)
  solo.step(d)
  if (Math.abs(x) > r.half + 1) impacts++
  worst = Math.max(worst, Math.abs(x))
  peak = Math.max(peak, d.speed * 3.6)
  air = Math.max(air, d.airborne)
  landing = Math.max(landing, d.landing)
  if (d.index < 1250 || d.index > 1340)
    maxCompression = Math.max(maxCompression, ...d.suspension.map(Math.abs))
}
console.log({ air, landing, worst, maxCompression, peak, impacts, lap: d.ticks * dt })
assert.ok(d.finished && d.nextGate === 8)
assert.equal(solo.invalid, false)
assert.equal(solo.splits.length, 8)
assert.ok(solo.splits.every((t, i) => t > (solo.splits[i - 1] ?? 0)))
assert.ok(d.ticks - solo.splits[7] >= 0 && d.ticks - solo.splits[7] < 1)
assert.ok(air > 0.25 && air < 1.6 && landing > 2)
assert.ok(!impacts && maxCompression < 0.15 && peak > 225)
assert.ok(d.ticks * dt > 80 && d.ticks * dt < 120)
d.restart()
assert.equal(d.nextGate, 0)
assert.equal(d.ticks, 0)
d.world.free()

const car = new Drive()
const events = []
car.onEvent = (e) => events.push(e)
function run(n, turn = 0, space = false, shift = false) {
  for (let i = 0; i < n; i++) car.step(true, false, turn, space, shift)
}
for (const direction of [-1, 1]) {
  car.restart()
  for (let i = 0; i < 60; i++) car.step(false, false, direction, true)
  run(60, 0, true)
  assert.equal(car.drift, 0)
  run(156)
  run(36, direction, true)
  const peakAngle = (-direction * car.slip * 180) / Math.PI
  assert.ok(peakAngle > 18 && peakAngle < 35)
  assert.ok(car.charge > tune.initialCharge && car.driftTime > 0 && car.driftDistance > 0)
  run(17, -direction, true)
  const reduced = (-direction * car.slip * 180) / Math.PI
  console.log('drift / countersteer degrees', peakAngle.toFixed(1), reduced.toFixed(1))
  assert.ok(reduced < peakAngle)
  run(16, -direction, true)
  assert.ok(direction * car.slip > 0.12, 'opposite drift without releasing Space')
  run(28)
  assert.ok(!car.drift && Math.abs(car.slip) < 0.08)
}
car.restart()
run(216)
run(25, 1, true)
run(16, 1, true, true)
assert.ok(car.boosting && car.drift && Math.abs(car.slip) < tune.driftLimit)
car.recover()
assert.ok(!car.boosting && !car.drift && !car.slip)
car.restart()
run(216)
run(100, 1, true)
assert.ok(events.includes('driftCollision'))
const afterCrash = car.charge
run(90, 1, true)
assert.equal(car.charge, afterCrash)
car.restart()
run(240)
for (let i = 0; i < 950; i++) car.step(false, true, 0, true, true)
assert.ok(car.index > 0 && car.speed < 0.01)
car.progress -= car.index
car.index = 0
assert.ok(!car.boosting && !car.drift)
car.recover()
run(180)
run(40, 1, true)
assert.equal(car.charge, tune.initialCharge, 'no recharge on repeated road')
car.restart()
run(30, 0, false, true)
assert.ok(car.speed > 6)
run(1)
assert.ok(!car.boosting && car.charge > 0 && car.charge < tune.initialCharge)
car.restart()
car.index = 1100
car.recover()
car.recharge(1)
const f = road[car.index].f
car.body.setLinvel({ x: f.x * tune.topSpeed, y: 0, z: f.z * tune.topSpeed }, true)
run(209, 0, false, true)
assert.ok(car.boosting)
run(1, 0, false, true)
console.log('full boost seconds / km/h', car.ticks * dt, car.speed * 3.6)
assert.ok(car.speed * 3.6 > 305 && car.speed * 3.6 < 311 && !car.boosting && !car.charge)
const boosted = car.speed
run(30)
assert.ok(car.speed > tune.topSpeed && car.speed < boosted)
assert.ok(['driftStart', 'driftComplete', 'nitroStart', 'nitroStop'].every((e) => events.includes(e)))
car.world.free()
