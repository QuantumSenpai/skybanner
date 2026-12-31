import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Drive, tune, models } from '../src/drive.ts'
import { road, leap, strips, jumps, offsetAt } from '../src/circuit.ts'
import { Launch } from '../src/skills.ts'
import { Controls } from '../src/controls.ts'
import { AutoResolution } from '../src/resolution.ts'

const resolution = new AutoResolution()
const initial = resolution.ratio(844, 390, 3)
assert.equal(resolution.ratio(390, 844, 3), initial)
for (let i = 0; i < 60; i++) resolution.sample(1 / 35)
assert.ok(resolution.ratio(844, 390, 3) < initial)
for (let i = 0; i < 400; i++) resolution.sample(1 / 60)
assert.equal(resolution.ratio(844, 390, 3), initial)
assert.equal(resolution.ratio(844, 390, 1), 1)

await R.init()
const d = new Drive()
function place(index, offset, speed, angle = 0) {
  d.index = index
  d.recover()
  const r = road[index]
  d.position.copy(r.at(offset, 0.59))
  d.body.setTranslation(d.position, true)
  d.yaw = r.yaw - angle
  d.body.setRotation({ x: 0, y: Math.sin(d.yaw / 2), z: 0, w: Math.cos(d.yaw / 2) }, true)
  d.body.setLinvel({ x: -Math.sin(d.yaw) * speed, y: 0, z: -Math.cos(d.yaw) * speed }, true)
}

for (const side of [-1, 1]) {
  for (const touch of [false, true]) {
    d.restart()
    place(0, 0, 60)
    for (let i = 0; i < 18; i++) {
      d.step(true, false, side, false, false, touch)
      if (touch && !i) assert.ok(side * d.steering > 0.23, 'touch responds on the first tick at speed')
    }
    for (let i = 0; i < (touch ? 3 : 5); i++) d.step(true, false, -side, false, false, touch)
    assert.ok(side * d.body.angvel().y > 0, 'countersteering reverses yaw within three touch or five keyboard ticks')
  }
  for (const index of [0, 1040]) {
    d.restart()
    place(index, side * (road[index].barrier - 2.39), 38, side * 0.1)
    let hit = 0
    for (let i = 0; i < 80; i++) {
      const away = hit && d.ticks >= hit + 18
      d.step(true, false, away ? -side : side)
      if (!hit && d.contact) hit = d.ticks
      const gap = road[d.index].barrier - side * offsetAt(d.position, d.index)
      assert.ok(gap > 0.85, 'neither guardrail can swallow the side of the car')
      if (hit && d.ticks === hit + 18 + 36) break
    }
    assert.ok(hit && !d.offRoad && d.speed > 30 && !d.wreck, 'steer off either rail within 0.6 s')
  }
  d.restart()
  place(0, side * (road[0].barrier - 2.26), 0, side * Math.PI / 2)
  for (let i = 0; i < 100; i++) d.step(true, false, -side)
  assert.ok(d.speed > 5 && !d.offRoad && !d.wreck, 'steer out of a nose-first stop')
}
for (const [index, angle, material] of [
  [0, 0.18, 'concrete'],
  [1040, 0.18, 'steel'],
  [0, 1.5, 'concrete'],
]) {
  d.restart()
  place(index, road[index].half - 1, 36, angle)
  let contacts = 0,
    shocks = 0,
    scrape = 0
  for (let j = 0; j < 45; j++) {
    d.step(false, false, 0)
    if (d.shock) shocks++
    if (d.contact) {
      contacts++
      assert.equal(d.contact, material)
      assert.ok(d.contactPoint.distanceTo(d.position) < 2.7)
      assert.ok(Math.abs(d.normal.length() - 1) < 0.01)
      scrape = Math.max(scrape, d.scrape)
    }
  }
  assert.ok(contacts > 0)
  assert.equal(shocks, 1)
  if (angle < 1) assert.ok(d.speed > 28 && scrape > 0.6, 'glancing contact slides')
  else assert.ok(d.speed < 3, 'frontal impact stops')
}
for (const edge of [180, 14, 13, 1]) {
  const launch = new Launch()
  while (launch.remaining) launch.step(launch.remaining <= edge)
  assert.equal(launch.perfect, edge <= 13)
}
const skip = new Launch()
skip.skip()
assert.equal(skip.remaining, 60)

const input = new Controls()
input.set(1, 'KeyA', 0)
input.set(2, 'KeyW', 10)
input.set(3, 'ShiftLeft', 20)
assert.ok(input.gas && input.nitro && input.turn === -1)
input.set(4, 'KeyD', 21)
assert.equal(input.turn, 1, 'the newest arrow wins while thumbs overlap')
input.set(4, '', 22)
assert.equal(input.turn, -1, 'releasing it resumes the held arrow')
assert.equal(input.sampleTurn(), 1, 'a quick countersteer is registered before returning to the held arrow')
assert.equal(input.sampleTurn(), -1)
input.set(2, '', 30)
assert.ok(input.gas && input.nitro, 'nitro keeps the throttle open')
input.set(3, 'Space', 40, false)
assert.ok(input.gas && input.drift && !input.nitro)
input.set(1, '', 42, false)
assert.ok(input.gas && !input.turn && !input.sampleTurn(), 'sliding off the arrow stops steering')
input.set(1, 'KeyA', 46, false)
input.set('ArrowUp', 'ArrowUp', 50)
input.clear(true)
assert.ok(input.gas && !input.drift && input.turn === -1)
input.clear()
assert.ok(!input.gas && !input.turn)
input.set(1, 'KeyD', 51)
input.set(1, '', 59)
assert.equal(input.sampleTurn(), 1, 'a quick tap between ticks still steers once')
assert.equal(input.sampleTurn(), 0)
input.set(1, 'KeyA', 61)
input.clear()
assert.equal(input.sampleTurn(), 0, 'pause clears pending steering')
for (const id of [1, 'KeyS', 'ArrowDown']) {
  const brake = typeof id === 'number' ? 'KeyS' : id
  assert.equal(input.set(id, brake, 0), false)
  assert.equal(input.set(id, brake, 100), false, 'holding brake cannot flip')
  input.set(id, '', 120)
  assert.equal(input.set(id, brake, 330), false, 'slow taps brake normally')
  input.set(id, '', 370)
  assert.ok(input.set(id, brake, 510) && input.brake)
  input.clear()
}
d.restart()
d.skills.flip(d)
for (let i = 0; i < 24; i++) d.step(false, true, 0)
d.skills.flip(d)
assert.equal(d.skills.flipProgress(d.ticks), 0.5, 'cannot restart mid-roll')
assert.equal(d.skills.flipProgress(d.ticks + 24), 0)
d.recover()
assert.equal(d.skills.flipProgress(d.ticks), 0)

const strip = strips[0]
d.restart()
place(strip - 3, 0, 31)
for (let i = 0; i < 20; i++) d.step(true, false, 0)
assert.equal(d.skills.assist, 0)
d.restart()
place(strip - 3, -road[strip].half * 0.75, 31)
for (let i = 0; i < 20; i++) d.step(true, false, 0)
assert.ok(d.skills.assist > 0 && d.speed > 32)
place(strip - 3, -road[strip].half * 0.75, 31)
for (let i = 0; i < 20; i++) d.step(true, false, 0)
assert.equal(d.skills.assist, 0, 'no repeat reward')

let previous = 0
for (const speed of [35, 55, 68]) {
  d.restart()
  place(leap - 20, -5.85, speed)
  let spin = 0,
    air = 0
  for (let i = 0; i < 280; i++) {
    d.step(true, false, d.airborne > 0.04 ? 1 : 0, speed !== 35 && d.index === leap - 1)
    spin = Math.max(spin, Math.abs(d.skills.spin))
    air = Math.max(air, d.airborne)
    if (d.landing) break
  }
  assert.ok(d.landing > 2 && air > 1 && d.index > previous)
  previous = d.index
  assert.ok(d.charge > tune.initialCharge)
  if (speed >= 55) assert.ok(spin > 6.26)
  assert.equal(d.skills.energy, speed === 35 ? 20 : 35)
  const earned = d.charge
  place(leap - 20, -5.85, speed)
  for (let i = 0; i < 280 && !d.landing; i++) d.step(true, false, 0)
  assert.equal(d.charge, earned, 'landing cannot be farmed')
  console.log('Leap', speed, 'm/s', air.toFixed(2), 's airborne')
}
d.restart()
assert.equal(d.skills.activate(), false)
for (let i = 1; i <= 4; i++) {
  d.skills.flow(d, i)
  d.skills.flow(d, i)
  assert.equal(d.skills.energy, 25 * i)
}
assert.ok(d.skills.activate())
assert.ok(!d.skills.activate())
const tank = d.charge
for (let i = 0; i < 270; i++) d.step(true, false, 0, false, true)
assert.equal(d.charge, tank)
assert.equal(d.skills.burst, 0)
assert.ok(d.speed > 80)
d.restart()
assert.equal(d.skills.energy, 0)
d.skills.energy = 100
assert.ok(d.skills.activate(true))
d.step(false, false, 0)
assert.equal(d.thrust, 'burst', 'one tap supplies thrust without holding Gas')
d.step(false, true, 0)
assert.equal(d.skills.burst, 0)

for (const jump of jumps.filter((i) => i !== leap)) {
  d.restart()
  place(jump - 20, -5.96, 55)
  let air = 0,
    spin = 0
  for (let i = 0; i < 180 && !d.landing; i++) {
    d.step(true, false, d.airborne > 0.04 ? 1 : 0)
    air = Math.max(air, d.airborne)
    spin = Math.max(spin, Math.abs(d.skills.spin))
  }
  assert.ok(air > 1 && spin > 6.26, 'complete spin before landing at ' + jump)
  assert.equal(d.skills.energy, 20, 'clean landing reward at ' + jump)
}
for (const spec of models) {
  d.spec = spec
  d.restart()
  place(10, 0, 58)
  d.skills.energy = 100
  d.skills.activate()
  const yaw = d.yaw
  for (let i = 0; i < 18; i++) d.step(true, false, 1)
  assert.ok(yaw - d.yaw > 0.06, 'steering remains responsive in burst')
  const peak = d.speed
  for (let i = 0; i < 15; i++) d.step(false, false, 0)
  assert.ok(d.speed < peak, 'lifting throttle cuts thrust')
  d.step(false, true, 0)
  assert.equal(d.skills.burst, 0, 'brake cancels burst')
}
d.world.free()
console.log('Contacts, launch, strip crossing, stunts, recovery and SKYBURST passed')
