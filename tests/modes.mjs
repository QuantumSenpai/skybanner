import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { road, gates, count, wrap } from '../src/circuit.ts'
import { Drive, dt } from '../src/drive.ts'
import { Run, clock } from '../src/run.ts'
import { Traffic } from '../src/traffic.ts'
import { Rivals } from '../src/rivals.ts'
import { Chase } from '../src/camera.ts'

await R.init()
const d = new Drive()
const traffic = new Traffic(d.world)
const rivals = new Rivals(d, traffic)
const records = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key) => records.get(key),
    setItem: (key, value) => records.set(key, value),
  },
})
function start(name, ambient = true) {
  const run = new Run(name, ambient, 0, 0)
  d.restart(run.continuous)
  d.onRecover = () => run.recover()
  traffic.reset(run.ambient)
  rivals.reset(run.racing)
  return run
}
const enabled = () => d.field.filter((c) => c.body.isEnabled()).length
const bridge = start('cruise', false)
for (const [tick, progress, until] of [
  [1, 999, 0],
  [2, 1000, 152],
  [3, 999, 152],
  [4, 1000, 152],
  [5000, count + 1000, 5150],
]) {
  d.ticks = tick
  d.index = wrap(progress)
  d.progress = progress
  bridge.step(d)
  assert.equal(bridge.creditUntil, until, 'Howrah credit appears once per lap')
}
const cruise = start('cruise', false)
assert.equal(cruise.creditUntil, 0)
assert.equal(enabled(), 0)
d.index = d.progress = count - 1
d.nextGate = 7
d.recover()
for (let i = 0; i < 90; i++) {
  d.step(true, false, 0)
  cruise.step(d)
}
assert.ok(!d.finished && d.nextGate === 0 && d.progress > count)
assert.equal(cruise.splits.length, 0)
start('cruise')
assert.equal(enabled(), 12)
const takeover = start('takeover')
for (let i = 1; i <= 10; i++) {
  if (i === 1) d.skills.landings++
  else takeover.event(i % 2 ? 'nearMiss' : 'driftComplete', 16)
  d.ticks++
  takeover.step(d)
  assert.equal(takeover.chain.percent, i * 10)
  if (i === 2) assert.equal(takeover.chain.flight, 2)
  assert.equal(d.finished, i === 10)
}
assert.equal(takeover.passes, 4)
assert.equal(takeover.drift, 80)
assert.match(takeover.results(), /Clean landings 1/)
const race = start('race')
assert.equal(enabled(), 15)
d.skills.landings++
race.step(d)
assert.equal(race.chain.percent, 0)
assert.equal(records.size, 0)

// Use evenly spaced ticks to check split interpolation and saving independently of handling.
function lap(ticks, fault = '') {
  const run = start('attack')
  assert.equal(enabled(), 0)
  if (fault === 'recover') d.recover()
  for (let i = 1; i <= count; i++) {
    if (fault === 'jump' && i < 9) continue
    d.ticks = i * ticks
    d.index = wrap(i)
    d.progress = i
    d.previous.copy(road[i - 1].p)
    d.position.copy(road[d.index].p)
    if (d.index === gates[d.nextGate]) d.nextGate++
    d.finished = d.nextGate === 8
    run.step(d)
  }
  return run
}
assert.equal(clock(216000), '60:00.000')
const first = lap(4)
assert.ok(first.record && first.splits[7] === 4 * count - 0.5)
assert.match(first.results(), /New personal best/)
assert.equal(records.size, 1)
assert.equal(new Run('attack', true, 1, 0).best.length, 0)
assert.equal(new Run('attack', true, 0, 3).best.length, 0)
const slower = lap(5)
assert.ok(!slower.record && slower.split.includes('+37.667 s'))
for (const fault of ['recover', 'jump']) {
  const invalid = lap(3, fault)
  assert.ok(invalid.invalid && !invalid.record)
  assert.match(invalid.results(), /Invalid lap/)
}
assert.deepEqual(lap(3).best, first.splits)
const [key] = records.keys()
records.set(key, '[1,2,3,4,5,4,7,8]')
assert.equal(start('attack').best.length, 0)
localStorage.setItem = () => {
  throw Error('blocked')
}
assert.match(lap(4).results(), /Storage unavailable/)

const storm = start('monsoon')
d.surfaceGrip = 0.88
assert.equal(enabled(), 15)
for (let i = 0; i < 120; i++) {
  traffic.before(d)
  rivals.before(d, d.surfaceGrip)
  d.step(true, false, 0)
  traffic.after(d)
  rivals.after(d)
  storm.step(d)
}
assert.ok(rivals.cars.every((c) => c.speed > 0 && c.progress > c.grid))
assert.ok(d.speed > 0 && !d.finished)
start('race')
const chase = new Chase()
chase.camera.aspect = 16 / 9
for (const remaining of [180, 132, 130, 60, 0]) {
  chase.update(d, 1, dt, false, true, 0, remaining)
  assert.equal(chase.bridgeIntro, remaining > 130)
  assert.ok(chase.camera.position.distanceTo(remaining > 130 ? road[1030].p : d.position) < 12)
}
d.world.free()
console.log('Cruise wrap, field resets, takeover, local splits, invalid laps, wet grid and intro passed')
