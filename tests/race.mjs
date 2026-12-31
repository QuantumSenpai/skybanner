import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { road } from '../src/circuit.ts'
import { Drive, dt } from '../src/drive.ts'
import { Chase } from '../src/camera.ts'
import { Traffic } from '../src/traffic.ts'
import { Rivals } from '../src/rivals.ts'
import { RaceTime } from '../src/raceTime.ts'

await R.init()
const d = new Drive()
const chase = new Chase()
chase.camera.aspect = 16 / 9
for (const [speed, expected] of [
  [0, 62],
  [33.5, 67.5],
  [67, 73],
]) {
  d.speed = speed
  chase.update(d, 1, dt, false, true)
  assert.ok(Math.abs(chase.camera.fov - expected) < 0.01)
}

function sample(gas, brake = false, shift = false, reduced = false) {
  d.step(gas, brake, 0, false, shift)
  chase.step(d, reduced)
  chase.update(d, 1, dt, false, false)
}
d.restart()
d.skills.assist = 35
sample(true)
assert.equal(d.thrust, 'assist')
assert.ok(!chase.surge && !chase.kick && !chase.burstTicks)
d.skills.energy = 100
assert.ok(d.skills.activate())
sample(false)
assert.ok(!chase.surge && !chase.burstTicks)
sample(true)
assert.ok(chase.surge > 0.6 && chase.kick > 0)
for (let i = 1; i < 6; i++) sample(true)
const peak = chase.camera.fov
for (let i = 0; i < 30; i++) sample(true)
assert.ok(peak > chase.camera.fov + 3)
sample(false, true)
assert.ok(!chase.surge && !chase.burstTicks && d.thrust === 'none')
d.restart()
chase.reset()
chase.update(d, 1, dt, false, true)
assert.ok(!chase.kick && !chase.pull && !chase.compression && !chase.thrustFov)
assert.ok(Math.abs(chase.camera.fov - 62) < 0.01)
for (let i = 0; i < 9; i++) sample(true, false, true)
assert.ok(chase.thrustFov > 3.14 && !chase.surge)
d.skills.energy = 100
d.skills.activate()
sample(true, false, false, true)
assert.ok(chase.surge && !chase.kick && !chase.roll)
chase.reset()
chase.reduced = false

d.restart()
const shift = () => d.step(true, false, 0, false, true)
for (let i = 1; i <= 48; i++) {
  shift()
  assert.equal(d.stages.stage, i < 18 ? 1 : i < 48 ? 2 : 3)
}
d.step(true, false, 0)
assert.ok(!d.stages.primed)
d.restart()
for (let i = 0; i < 24; i++) shift()
d.step(true, false, 0)
assert.ok(d.stages.primed)
const start = d.charge
shift()
assert.ok(d.stages.perfect && d.stages.stage === 3)
assert.ok(Math.abs(start - d.charge - 0.65 / 210) < 1e-7)
d.recover()
assert.equal(d.stages.stage, 0)
assert.ok(!d.stages.primed)

for (const ticks of [32, 36]) {
  d.restart()
  for (let i = 0; i < 216; i++) d.step(true, false, 0)
  chase.reset()
  for (let i = 0; i < ticks; i++) {
    d.step(true, false, 1, true)
    chase.step(d, false)
  }
  chase.update(d, 1, dt, false, true)
  assert.ok(Math.abs(chase.roll) > 0.01)
  d.step(true, false, 0)
  assert.equal(d.skills.assist, ticks === 36 ? 24 : 0)
}

const clock = new RaceTime()
assert.ok(!clock.trigger({ shock: 0.8, contact: 'concrete', wreck: 0 }))
assert.equal(clock.advance(dt), dt)
assert.ok(clock.trigger({ shock: 1, contact: 'concrete', wreck: 42 }))
assert.equal(clock.advance(0.08), 0)
assert.ok(Math.abs(clock.advance(0.24) - 0.132) < 1e-7)
assert.equal(clock.advance(dt), dt)
clock.trigger({ airborne: 0.3 })
assert.ok(clock.advance(dt) < dt)
clock.reset()
assert.equal(clock.advance(dt), dt)

d.restart()
const traffic = new Traffic(d.world)
const rivals = new Rivals(d, traffic)
assert.equal(rivals.rank, 4)
const finishes = new Set()
for (let tick = 0; tick < 60 * 160 && finishes.size < 3; tick++) {
  traffic.before(d)
  rivals.before(d)
  d.step(false, false, 0)
  traffic.after(d)
  rivals.after(d)
  for (const car of rivals.cars) {
    if (tick < 60) assert.ok(Math.cos(car.yaw - road[car.index].yaw) > 0.98, 'controlled launch')
    if (car.finished) finishes.add(car)
    assert.ok(car.position.distanceTo(car.last) < 2)
  }
}
assert.equal(finishes.size, 3)
assert.equal(rivals.rank, 4)
d.restart()
rivals.reset()
assert.ok(rivals.cars.every((c) => !c.finished && c.body.isEnabled()))
d.progress = 16
d.speed = 25
rivals.after(d)
assert.equal(rivals.rank, 1)
assert.ok(rivals.passUntil > d.ticks)
d.world.free()
console.log('Camera, staged nitro, clean exits, impact timing and three rival laps passed')
