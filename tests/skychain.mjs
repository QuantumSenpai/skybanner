import assert from 'node:assert/strict'
import { SkyChain, sites } from '../src/skychain.ts'
import { Drive } from '../src/drive.ts'
import R from '@dimforge/rapier3d-compat'

let chain = new SkyChain()
function pass(tick, index = 20) {
  chain.event('nearMiss', 0)
  chain.step(tick, index, 0)
}
chain.event('driftStart', 0)
chain.event('driftComplete', 14.99)
chain.step(1, 0, 0)
assert.equal(chain.percent, 0)
chain.event('driftComplete', 15)
chain.step(2, 37, 0)
assert.deepEqual([...chain.lit], [sites[1].zone])
pass(302)
assert.equal(chain.flight, 2)
assert.equal(chain.combo, 2)
pass(303)
pass(304)
assert.equal(chain.combo, 4)
assert.equal(chain.flight, 2)
chain.event('driftComplete', 36)
chain.event('driftCollision', 36)
chain.step(305, 30, 5)
chain.step(306, 30, 2)
assert.equal(chain.combo, 0)
assert.equal(chain.until, 365)
assert.equal(chain.percent, 40)
chain.step(512, 40, 0)
assert.equal(chain.flight, 4)
chain.recover()
assert.equal(chain.flight, 4)
assert.equal(chain.percent, 40)
pass(800)
chain.step(1101, 0, 0)
assert.equal(chain.combo, 0)
pass(1102)
pass(1103)
assert.equal(chain.flight, 2)
for (let i = 0; i < 11; i++) pass(1104 + i, 2259)
assert.equal(chain.percent, 100)
chain = new SkyChain()
assert.deepEqual([chain.combo, chain.flight, chain.percent], [0, 0, 0])

await R.init()
const d = new Drive()
d.onEvent = (e, car) => chain.event(e, car.driftDistance)
function drive(frames, slide = false) {
  for (let i = 0; i < frames; i++) {
    d.step(true, false, +slide, slide)
    chain.step(d.ticks, d.index, d.impact)
  }
}
drive(216)
drive(56, true)
assert.ok(d.driftDistance >= 15)
assert.equal(chain.percent, 0)
drive(2)
assert.equal(chain.percent, 10)
const charge = d.charge
drive(100)
assert.equal(chain.combo, 0)
assert.equal(d.charge, charge)
assert.equal(chain.percent, 10)
d.world.free()
console.log('SkyChain thresholds, flights, zones, impact, recovery and live slide passed')
