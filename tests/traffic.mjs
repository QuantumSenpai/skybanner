import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Drive } from '../src/drive.ts'
import { Traffic } from '../src/traffic.ts'
import { road } from '../src/circuit.ts'
await R.init()
const d = new Drive(),
  traffic = new Traffic(d.world)
const car = traffic.cars[0]
let misses = 0
d.onEvent = (e) => {
  if (e === 'nearMiss') misses++
}
function tick() {
  traffic.before(d)
  d.step(true, false, 0)
  traffic.after(d)
}
function setup(x) {
  d.restart()
  traffic.reset()
  car.place(8)
  const pos = road[0].at(x, 0.59)
  d.position.copy(pos)
  d.body.setTranslation(pos, true)
  d.body.setLinvel({ x: 0, y: 0, z: -38 }, true)
}
setup(-5.55)
let force = 0,
  maxSpeed = 0,
  spin = 0
for (let i = 0; i < 85; i++) {
  tick()
  force = Math.max(force, d.impact)
  maxSpeed = Math.max(maxSpeed, car.speed)
  spin = Math.max(spin, Math.abs(car.body.angvel().y))
}
console.log({ force, maxSpeed, spin, misses })
assert.ok(force > 3 && maxSpeed > 18 && spin > 0.2 && !misses)
setup(-4)
for (let i = 0; i < 100; i++) tick()
console.log('pass', misses, d.charge)
assert.equal(misses, 1)
assert.ok(d.charge > 0.45)
traffic.reset()
d.restart()
for (let i = 0; i < 3600; i++) {
  traffic.before(d)
  d.step(false, false, 0)
  traffic.after(d)
  for (const c of traffic.cars) assert.ok(Math.abs(c.position.y - road[c.index].p.y) < 2)
}
console.log(
  'flow speeds',
  traffic.cars.map((c) => Math.round(c.speed)),
)
d.world.free()
