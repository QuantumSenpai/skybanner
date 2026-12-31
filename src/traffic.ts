import R from '@dimforge/rapier3d-compat'
import { Frustum, MathUtils, Matrix4, Sphere, Vector3, type PerspectiveCamera } from 'three'
import { inLanding, launchZones, offsetAt, road, count, wrap, nearest } from './circuit.ts'
import { Drive, dt } from './drive.ts'

const { clamp, damp } = MathUtils
export const gap = (a: number, b: number) => 2 * (wrap(a - b + count / 2) - count / 2)
const sizes = {
  taxi: [4.43, 1.77, 1.59, 1480],
  compact: [3.83, 1.71, 1.48, 1170],
  sedan: [4.62, 1.83, 1.46, 1510],
  suv: [4.76, 1.93, 1.79, 1860],
  auto: [2.69, 1.32, 1.76, 640],
  truck: [5.1, 1.98, 2.32, 2150],
  bus: [8.35, 2.39, 3.01, 4900],
}
type Kind = keyof typeof sizes
const fleet: Kind[] = [
  'taxi',
  'compact',
  'sedan',
  'suv',
  'truck',
  'taxi',
  'bus',
  'compact',
  'sedan',
  'suv',
  'taxi',
  'auto',
]
const grid = [35, 81, 128, 346, 401, 459, 522, 573, 803, 875, 952, 1034]
const lanes = [1, 5, 4, 0, 4, 1, 5, 0, 4, 0, 5, 1]
const bend = road.map((_, i) => road[wrap(i + 1)].f.dot(road[wrap(i - 1)].right) / 4)
const cornerSpeed = road.map((_, i) => {
  let limit = Infinity
  for (let n = 0; n <= 30; n++) {
    const j = wrap(i + n)
    const radius = 1 / Math.abs(bend[j]) - road[j].half
    limit = Math.min(limit, 5 * radius + 16 * n)
  }
  return Math.sqrt(limit)
})
const nextLaunch = road.map((_, i) => {
  const zone = launchZones.find((z) => z.start >= i)
  return 2 * ((zone?.start ?? launchZones[0].start + count) - i)
})
export class Motorist {
  body: R.RigidBody
  kind: Kind
  length: number
  width: number
  height: number
  lane: number
  private laneClock = 0
  ambient: boolean
  cruise: number
  index = 0
  yaw = 0
  lastYaw = 0
  position = new Vector3()
  last = new Vector3()
  expected = new Vector3()
  speed = 0
  braking = false
  steering = 0
  stunned = 0
  lean = 0
  pitch = 0
  travel = 0
  passed = false
  near = false
  previousGap = Infinity
  constructor(world: R.World, id: number, kind?: Kind) {
    this.ambient = kind === undefined
    this.kind = kind ?? fleet[id]
    const [l, w, h, mass] = sizes[this.kind]
    this.length = l
    this.width = w
    this.height = h
    this.lane = lanes[id]
    this.cruise = (this.kind === 'bus' ? 12 : 15) + ((id * 7) % 9)
    this.body = world.createRigidBody(
      R.RigidBodyDesc.dynamic().enabledRotations(false, true, false).setCcdEnabled(true),
    )
    world.createCollider(
      R.ColliderDesc.roundCuboid(w / 2 - 0.1, 0.36, l / 2 - 0.1, 0.095)
        .setMass(mass)
        .setFriction(0.14)
        .setRestitution(0.012),
      this.body,
    )
  }
  place(index: number, stationary = false) {
    this.index = wrap(index)
    const r = road[this.index]
    this.position.copy(r.at(r.lanes[this.lane], 0.62))
    this.last.copy(this.position)
    this.lastYaw = this.yaw = r.yaw
    this.speed = stationary ? 0 : Math.min(this.cruise, cornerSpeed[this.index])
    this.body.setTranslation(this.position, true)
    this.body.setRotation({ x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }, true)
    this.body.setLinvel({ x: r.f.x * this.speed, y: 0, z: r.f.z * this.speed }, true)
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    this.stunned = this.steering = this.lean = this.pitch = this.travel = 0
    this.passed = this.near = this.braking = false
    this.laneClock = 0
    this.previousGap = Infinity
  }
  steer(cars: Motorist[], drive: Drive) {
    const r = road[this.index],
      p = this.position,
      v = this.body.linvel()
    const offset = offsetAt(p, this.index)
    const side = v.x * r.right.x + v.z * r.right.z
    const forward = v.x * r.f.x + v.z * r.f.z
    const room = nextLaunch[this.index] - 14 - this.length / 2
    const ahead = gap(drive.index, this.index)
    const approach = Math.max(0, room - ahead) / clamp(drive.speed, 24, 60)
    let target = Math.min(this.cruise, cornerSpeed[this.index], Math.max(0, room / (7 + approach)))
    let pass = false
    for (const other of cars) {
      if (other === this || !other.body.isEnabled()) continue
      const distance = gap(other.index, this.index)
      if (distance <= 0 || distance > 90) continue
      const clear = distance - (other.length + this.length) / 2
      const x = offsetAt(other.position, other.index)
      const sharesLane =
        other.lane === this.lane || Math.abs(x - offset) < (this.width + other.width) / 2 + 0.7
      if (other.ambient && clear < 45) {
        target = Math.min(target, Math.max(0, other.speed + (clear - 30) * 0.45))
      }
      if (sharesLane) {
        target = Math.min(target, Math.max(0, other.speed + (clear - 6 - forward * 1.1) * 0.65))
        if (clear < 34 && this.cruise > other.speed + 1) pass = true
      }
    }
    const playerSide = offsetAt(drive.position, drive.index)
    if (ahead > 0 && ahead < 58 && Math.abs(playerSide - offset) < 2.6) {
      target = Math.min(target, Math.max(0, (ahead - 9) * 0.7 + drive.speed * 0.35))
      pass = true
    }
    const adjacent = this.lane ^ 1
    if (this.laneClock) this.laneClock--
    else if (
      pass &&
      room > 85 &&
      !this.stunned &&
      Math.abs(ahead) > 12 &&
      (Math.abs(playerSide - r.lanes[adjacent]) > 3 ||
        ahead > 32 ||
        ahead < -Math.max(40, drive.speed * 2)) &&
      cars.every(
        (other) =>
          other === this ||
          !other.body.isEnabled() ||
          Math.abs(gap(other.index, this.index)) > 38 ||
          (other.lane !== adjacent &&
            Math.abs(offsetAt(other.position, other.index) - r.lanes[adjacent]) > 3),
      )
    ) {
      this.lane = adjacent
      this.laneClock = 240
    }
    const strength = clamp(1 - this.stunned, 0.04, 1)
    const acceleration = clamp((target - forward) * 2, -9, 3.8 * strength)
    this.braking = acceleration < -1 || this.stunned > 0.4
    const curvature = bend[this.index] / (1 - bend[this.index] * offset)
    const grip = this.stunned ? 16 : 7
    const lateral = clamp(
      (r.lanes[this.lane] - offset) * 5 - side * 4.5 + curvature * forward ** 2,
      -grip,
      grip,
    )
    this.follow(offset, forward, side, acceleration, lateral, v)
  }
  protected follow(
    offset: number,
    forward: number,
    side: number,
    acceleration: number,
    lateral: number,
    v: R.Vector,
  ) {
    const r = road[this.index],
      p = this.position
    const strength = clamp(1 - this.stunned, 0.04, 1)
    const course = r.yaw - Math.atan2(side, Math.max(7, forward))
    const delta = Math.atan2(Math.sin(course - this.yaw), Math.cos(course - this.yaw))
    const spin = damp(
      this.body.angvel().y,
      clamp(delta * 5 - r.curve * forward, -1.6, 1.6),
      2 + strength * 9,
      dt,
    )
    this.body.setAngvel({ x: 0, y: clamp(spin, -3, 3), z: 0 }, true)
    const height = r.p.y + r.bank * offset + 0.62
    const vy = clamp(v.y + ((height - p.y) * 220 - v.y * 24 + 9.81) * dt, -5, 3)
    this.expected.set(
      v.x + (r.f.x * acceleration + r.right.x * lateral) * dt,
      vy,
      v.z + (r.f.z * acceleration + r.right.z * lateral) * dt,
    )
    this.body.setLinvel(this.expected, true)
    const turn = (-lateral * this.length * 0.62) / Math.max(40, forward ** 2)
    this.steering = damp(this.steering, clamp(turn, -0.48, 0.48), 10, dt)
    this.pitch = damp(this.pitch, acceleration * 0.005, 7, dt)
    this.lean = damp(this.lean, lateral * 0.004, 6, dt)
    this.stunned = Math.max(0, this.stunned - dt)
  }
  update(d: Drive) {
    this.last.copy(this.position)
    this.lastYaw = this.yaw
    this.position.copy(this.body.translation())
    this.index = nearest(this.position, this.index)
    const q = this.body.rotation(),
      v = this.body.linvel(),
      r = road[this.index]
    this.yaw = 2 * Math.atan2(q.y, q.w)
    if (Math.abs(this.yaw - this.lastYaw) > Math.PI) this.lastYaw += Math.sign(this.yaw) * 2 * Math.PI
    this.speed = Math.hypot(v.x, v.z)
    this.travel -= (v.x * Math.sin(this.yaw) + v.z * Math.cos(this.yaw)) * dt
    const dx = v.x - this.expected.x,
      dz = v.z - this.expected.z
    const impact = Math.hypot(dx, dz)
    if (impact > 0.42) {
      this.stunned = clamp(impact * 0.11, 0.35, 1.35)
      if (this.ambient) this.body.setAngvel({ x: 0, y: clamp(this.body.angvel().y, -0.8, 0.8), z: 0 }, true)
      this.lean = clamp((dx * r.right.x + dz * r.right.z) * 0.014, -0.19, 0.19)
      this.pitch = clamp((dx * r.f.x + dz * r.f.z) * 0.008, -0.11, 0.11)
      if (impact > 9) {
        const limit = 0.78 * Math.min(1, 1500 / this.body.mass())
        this.body.setLinvel({ x: v.x, y: clamp(v.y, -1, limit), z: v.z }, true)
      }
      this.near = false
      this.passed = true
    }
    const x = this.position.x - d.position.x,
      z = this.position.z - d.position.z
    const along = x * r.f.x + z * r.f.z
    const margin = Math.abs(x * r.right.x + z * r.right.z) - this.width * 0.5 - 0.97
    if (
      !this.passed &&
      this.previousGap > 0 &&
      along <= 0 &&
      this.previousGap < 4 &&
      d.speed > 18 &&
      !d.movingBackward &&
      !d.wreck &&
      !d.offRoad &&
      !d.airborne &&
      d.onNewRoad &&
      d.speed - this.speed > 6 &&
      margin > 0.04 &&
      margin < 1.25 &&
      Math.abs(gap(this.index, d.index)) < 8 &&
      !d.impact
    )
      this.near = true
    if (this.near) {
      if (d.impact || !d.onNewRoad || along > 1) this.near = false
      else if (along < -(this.length / 2 + 2.5)) {
        d.recharge(0.14)
        d.onEvent?.('nearMiss', d)
        this.passed = true
        this.near = false
      }
    }
    this.previousGap = along
  }
}
export class Traffic {
  cars: Motorist[]
  private frustum = new Frustum()
  private projection = new Matrix4()
  private bounds = new Sphere()
  constructor(world: R.World) {
    this.cars = fleet.map((_, i) => new Motorist(world, i))
    this.reset()
  }
  reset(enabled = true) {
    this.cars.forEach((car, i) => {
      car.body.setEnabled(enabled)
      if (!enabled) return
      car.lane = lanes[i]
      car.place(grid[i])
    })
  }
  before(d: Drive) {
    if (!d.field.length) d.field = this.cars
    for (const c of this.cars) c.steer(d.field, d)
  }
  private visible(point: Vector3, d: Drive, camera?: PerspectiveCamera) {
    if (point.distanceToSquared(d.position) < Math.max(200, d.speed * 2.5) ** 2) return true
    if (!camera) return false
    this.bounds.center.copy(point)
    this.bounds.radius = 26
    return this.frustum.intersectsSphere(this.bounds)
  }
  after(d: Drive, camera?: PerspectiveCamera) {
    for (const c of this.cars) c.update(d)
    if (d.airborne || d.finished) return
    const car = this.cars[d.ticks % this.cars.length]
    const distance = gap(car.index, d.index)
    if (distance > -230 && distance < 1500 && nextLaunch[car.index] > 95) return
    if (camera)
      this.frustum.setFromProjectionMatrix(
        this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
    if (this.visible(car.position, d, camera)) return
    for (let n = 430; n < 960; n += 13) {
      const i = wrap(d.index + n)
      if (inLanding(i) || nextLaunch[i] < 250 || this.visible(road[i].p, d, camera)) continue
      if (
        d.field.some((other) => other !== car && other.body.isEnabled() && Math.abs(gap(other.index, i)) < 76)
      )
        continue
      car.place(i)
      break
    }
  }
}
