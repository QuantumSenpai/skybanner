import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Frustum, Matrix4, Sphere } from 'three'
import { Chase } from '../src/camera.ts'
import {
  road,
  count,
  gates,
  wrap,
  offsetAt,
  jumps,
  crest,
  inLanding,
  rampOffset,
  rampHalf,
  shoulder,
  works,
  worksOffset,
} from '../src/circuit.ts'
import { Drive, dt, tune } from '../src/drive.ts'
import { gap, Traffic, Motorist } from '../src/traffic.ts'

assert.equal(count, 2260)
assert.equal(new Set(gates).size, 8)
assert.equal(gates.at(-1), 0)
assert.equal(gap(1, count - 2), 6)
assert.equal(gap(count - 2, 1), -6)
for (const [i, r] of road.entries()) {
  const next = road[wrap(i + 1)]
  assert.ok(r.half >= 11.5 && r.half <= 14 && Math.abs(next.half - r.half) < 0.046)
  assert.equal(r.lanes.length, 6)
  assert.equal(r.barrier, r.half + shoulder)
  for (const [lane, x] of r.lanes.entries()) {
    assert.ok(Math.abs(x) + 1.2 < r.half)
    if (lane) assert.ok(x - r.lanes[lane - 1] > 3.8)
  }
  for (const side of [-1, 1]) {
    const edge = r.at(side * r.barrier)
    assert.ok(
      next
        .at(side * next.barrier)
        .sub(edge)
        .dot(r.f) > 0,
      'forward edges including the bridge and seam',
    )
  }
  if (works.includes(i)) assert.ok(worksOffset(i) - 1.05 > r.half)
  if (jumps.some((j) => i >= j - 15 && i <= j)) {
    assert.ok(rampOffset(i) - rampHalf > -r.half && rampOffset(i) + rampHalf < r.lanes[2] - 1)
  }
}
await R.init()
const d = new Drive()
const guards = [...d.walls].slice(-2).map((handle) => d.world.getCollider(handle))
for (const [i, r] of road.entries()) {
  for (const x of r.lanes) {
    const height = d.surface.castRay(new R.Ray(r.at(x, 4), { x: 0, y: -1, z: 0 }), 4.1, true)
    assert.ok(height >= 1.65 && height <= 4.01, 'lane surface ' + i)
  }
  for (const [k, wall] of guards.entries()) {
    const side = 2 * k - 1
    const next = road[wrap(i + 1)]
    const mid = r.at(side * r.barrier, 0.55).lerp(next.at(side * next.barrier, 0.55), 0.5)
    const dir = r.right.clone().multiplyScalar(side)
    const hit = wall.castRay(new R.Ray(mid.addScaledVector(dir, -2), dir), 3, true)
    assert.ok(Math.abs(hit - 2) < 0.002, 'barrier ' + i)
  }
}
const velocity = (v) => {
  const r = road[d.index]
  d.body.setLinvel({ x: r.f.x * v, y: 0, z: r.f.z * v }, true)
}
const place = (x) => {
  d.position.copy(road[d.index].at(x, tune.height))
  d.body.setTranslation(d.position, true)
}
for (const j of [...jumps, crest]) {
  for (const v of [25, 35, 55, 68, 86, 90]) {
    d.restart()
    d.index = j - 20
    d.recover(true)
    d.progress = d.furthest = d.index
    place(j === crest ? 0 : rampOffset(d.index))
    velocity(v)
    if (v === 90) {
      d.skills.energy = 100
      d.skills.activate()
    }
    let air = 0,
      spin = 0
    for (let n = 0; n < 300; n++) {
      d.step(true, false, d.airborne > 0.04 ? 1 : 0, d.index === j - 1, v === 86)
      air = Math.max(air, d.airborne)
      spin = Math.max(spin, Math.abs(d.skills.spin))
      assert.ok(
        !d.wreck && !d.stuck && !d.recoveryUntil && Number.isFinite(d.heave + d.pitch + d.roll + d.speed),
      )
      if (d.landing || d.index > j + 110 || (j === crest && v === 25 && d.index >= j + 20)) break
    }
    if (j === crest && v === 25) assert.ok(!air && d.index >= j + 20 && !d.offRoad)
    else {
      assert.ok(air > 0.25 && d.landing > 0 && inLanding(d.index), 'protected touchdown ' + j + ' at ' + v)
      assert.ok(Math.abs(offsetAt(d.position, d.index)) < road[d.index].half)
      assert.ok(d.heave < 0 && d.heave >= -0.085)
      if (j !== crest && v >= 55) assert.ok(spin > 6.2)
    }
  }
}
for (const j of jumps) {
  for (const v of [25, 55, 90]) {
    for (const x of [0, road[j].lanes[4]]) {
      d.restart()
      d.index = j - 20
      d.recover(true)
      place(x)
      velocity(v)
      for (let n = 0; n < 200 && d.index < j + 20; n++) {
        d.step(true, false, 0)
        assert.ok(!d.impact && !d.wreck && !d.offRoad && !d.skills.jumping && !d.recoveryUntil)
      }
      assert.ok(d.index >= j + 20 && !d.skills.energy, 'clear bypass ' + j)
    }
  }
}
let previousAngle = Infinity
for (const v of [12, 36, 66, 88]) {
  d.restart()
  velocity(v)
  d.step(true, false, 1)
  assert.ok(d.steerAngle < 0 && Math.abs(d.steerAngle) < previousAngle)
  previousAngle = Math.abs(d.steerAngle)
  d.restart()
  velocity(v)
  d.step(true, false, 1, true)
  assert.ok(d.drift > 0 && d.direction === -1)
  for (let i = 0; i < 30; i++) d.step(false, false, 0)
  assert.ok(Math.abs(d.slip) < 0.1 && !d.skills.assist)
  d.restart()
  velocity(v)
  for (let i = 0; i < 680; i++) {
    d.step(false, true, 0)
    assert.ok(!d.stuck && d.speed <= v + 0.1 && Number.isFinite(d.yaw + d.steering))
  }
  assert.ok(!d.movingBackward && d.speed < 0.01)
}
d.restart()
velocity(35)
for (let n = 0; n < 25; n++) d.step(true, false, 1, true)
assert.ok(d.drift && !d.stuck)
d.recover()
assert.ok(!d.direction && !d.skills.assist && !d.driftDistance)
for (let n = 0; n < 60; n++) d.step(false, false, 1, n % 2 === 0)
assert.ok(!d.drift && !d.skills.assist)
const brakingSpeed = (grip) => {
  d.restart()
  d.surfaceGrip = grip
  velocity(42)
  for (let n = 0; n < 60; n++) d.step(false, true, 0)
  assert.ok(d.pitch < 0 && !d.stuck)
  return d.speed
}
assert.ok(brakingSpeed(0.88) > brakingSpeed(1))
d.restart()
let recoveries = 0
d.onRecover = () => recoveries++
for (let i = 0; i < 300; i++) d.step(false, false, 0)
assert.equal(recoveries, 0)
place(road[0].barrier - 2.27)
d.yaw = -Math.PI / 2
d.body.setRotation({ x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, true)
for (let i = 0; i < 119; i++) d.step(true, false, 0)
assert.equal(d.stuck, 119)
assert.equal(recoveries, 0)
d.step(true, false, 0)
assert.equal(recoveries, 1)
assert.equal(d.stuck, 0)
assert.equal(d.recoveryUntil, d.ticks + 90)
assert.equal(d.yaw, road[d.index].yaw)
assert.ok(!d.skills.assist && !d.drift && !d.nextGate)
const fleet = new Traffic(d.world)
d.field = fleet.cars
d.index = d.progress = d.furthest = jumps[1] + 20
d.nextGate = 2
fleet.cars[0].lane = 2
fleet.cars[0].place(jumps[1] - 19)
const charge = d.charge
d.recover()
assert.ok(!inLanding(d.index) && d.progress < d.furthest && !d.onNewRoad)
assert.ok(d.position.distanceTo(fleet.cars[0].position) > 3.5)
assert.equal(d.nextGate, 2)
assert.equal(d.charge, charge)
assert.ok(!d.driftDistance && !d.skills.burst)
d.restart()
fleet.reset()
const taxi = fleet.cars[0],
  blocker = fleet.cars[1]
taxi.lane = 1
taxi.place(count - 10)
blocker.lane = 0
blocker.place(count - 6)
place(road[0].lanes[1])
taxi.steer(fleet.cars, d)
assert.equal(taxi.lane, 1, 'occupied adjacent lane across seam')
blocker.place(81)
taxi.steer(fleet.cars, d)
assert.equal(taxi.lane, 0, 'clear adjacent lane')
taxi.lane = 2
taxi.place(count - 4)
d.recover()
assert.ok(offsetAt(d.position, d.index) > 0 && d.progress === 0 && !d.ticks)
d.world.free()

function hit(kind, v) {
  const driver = new Drive(),
    car = new Motorist(driver.world, 0, kind)
  car.lane = 2
  car.place(12)
  car.cruise = 13
  driver.field = [car]
  car.body.setLinvel({ x: 0, y: 0, z: -13 }, true)
  driver.body.setLinvel({ x: 0, y: 0, z: -v }, true)
  for (let i = 0; i < 300 && !driver.shock; i++) {
    car.steer([car], driver)
    driver.step(true, false, 0)
    car.update(driver)
  }
  assert.equal(driver.contact, 'vehicle')
  assert.ok(!car.near && car.passed)
  const result = [driver.speed, driver.wreck, car.speed]
  if (driver.wreck) {
    for (let i = 0; i < tune.wreckTicks; i++) driver.step(true, false, 0)
    assert.ok(!driver.wreck && !driver.boosting && driver.speed < 1)
  }
  driver.world.free()
  return result
}
const compact = hit('compact', 32),
  bus = hit('bus', 32)
assert.ok(compact[0] > bus[0] && !compact[1] && bus[1] && compact[2] > bus[2])
assert.ok(!hit('bus', 18)[1] && hit('compact', 60)[1])

const player = new Drive(),
  traffic = new Traffic(player.world),
  chase = new Chase()
const camera = chase.camera,
  frustum = new Frustum(),
  matrix = new Matrix4()
camera.aspect = 16 / 9
camera.updateProjectionMatrix()
const sphere = new Sphere(undefined, 5)
const visible = (p) => {
  sphere.center.copy(p)
  return frustum.intersectsSphere(sphere)
}
let recycled = 0
for (let n = 0; n < count * 3; n++) {
  player.index = Math.floor(n / 3)
  player.position.copy(road[player.index].at(0, 0.59))
  player.speed = 40
  player.yaw = road[player.index].yaw
  player.ticks = n
  player.body.setEnabled(false)
  chase.mode = Math.floor(n / 800) % 3
  chase.update(player, 1, dt, false, !n)
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  traffic.before(player)
  const candidate = traffic.cars[n % traffic.cars.length]
  const old = candidate.position.clone()
  player.world.step()
  traffic.after(player, camera)
  if (candidate.position.distanceTo(old) > 5) {
    assert.ok(!visible(old) && !visible(candidate.position))
    assert.ok(gap(candidate.index, player.index) >= 860)
    for (const other of traffic.cars)
      if (other !== candidate) assert.ok(Math.abs(gap(candidate.index, other.index)) >= 76)
    recycled++
  }
  for (const c of traffic.cars) {
    assert.ok(!inLanding(c.index))
    assert.ok(road[c.index].f.dot(c.body.linvel()) > -0.1)
    const angle = c.yaw - road[c.index].yaw
    const edge =
      Math.abs(offsetAt(c.position, c.index)) - c.width / 2 - (Math.abs(Math.sin(angle)) * c.length) / 2
    assert.ok(edge > 3.9, 'continuous central drift corridor')
    for (const other of traffic.cars)
      if (other !== c && c.lane === other.lane) assert.ok(Math.abs(gap(c.index, other.index)) >= 18)
  }
}
assert.ok(recycled > 5)
player.world.free()
console.log('Six lanes, reserved landings, handling, recovery, mass response and camera-safe traffic passed')
