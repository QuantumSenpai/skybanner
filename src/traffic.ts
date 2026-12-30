import R from '@dimforge/rapier3d-compat'
import { MathUtils, Vector3 } from 'three'
import { jumps, leap, road, count, wrap, nearest } from './circuit.ts'
import { Drive, dt } from './drive.ts'

const { clamp, damp } = MathUtils
export const gap = (a: number, b: number) => 2 * (wrap(a - b + count / 2) - count / 2)
const sizes = {
  taxi: [4.43, 1.77, 1.59, 1480],
  compact: [3.83, 1.71, 1.48, 1170],
  sedan: [4.62, 1.83, 1.46, 1510],
  suv: [4.76, 1.93, 1.79, 1860],
  van: [5.1, 1.98, 2.32, 2150],
  bus: [8.35, 2.39, 3.01, 4900],
}
type Kind = keyof typeof sizes
const fleet: Kind[] = [
  'taxi',
  'compact',
  'sedan',
  'suv',
  'van',
  'taxi',
  'bus',
  'compact',
  'sedan',
  'suv',
  'taxi',
  'van',
  'compact',
  'sedan',
  'taxi',
  'suv',
]
export class Motorist {
  body: R.RigidBody
  kind: Kind
  length: number
  width: number
  height: number
  lane: number
  sign: number
  cruise: number
  index = 0
  yaw = 0
  lastYaw = 0
  position = new Vector3()
  last = new Vector3()
  expected = new Vector3()
  speed = 0
  braking = false
  stunned = 0
  lean = 0
  pitch = 0
  travel = 0
  passed = false
  near = false
  previousGap = Infinity
  blocked = 0
  constructor(world: R.World, id: number, kind = fleet[id]) {
    this.kind = kind
    const [l, w, h, mass] = sizes[this.kind]
    this.length = l
    this.width = w
    this.height = h
    this.sign = id % 4 < 2 ? 1 : -1
    this.lane = -this.sign * (id % 2 === 0 ? 0.77 : 0.3)
    this.cruise = (id % 2 === 0 ? 12 : 18) + ((id * 7) % 6)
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
    this.position.copy(r.at(this.lane * r.half, 0.62))
    this.last.copy(this.position)
    this.lastYaw = this.yaw = r.yaw + (this.sign < 0 ? Math.PI : 0)
    this.speed = stationary ? 0 : this.cruise
    this.body.setTranslation(this.position, true)
    this.body.setRotation({ x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }, true)
    this.body.setLinvel({ x: r.f.x * this.sign * this.speed, y: 0, z: r.f.z * this.sign * this.speed }, true)
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    this.stunned = this.lean = this.pitch = this.blocked = this.travel = 0
    this.passed = this.near = this.braking = false
    this.previousGap = Infinity
  }
  steer(cars: Motorist[], drive: Drive) {
    const r = road[this.index],
      p = this.position,
      v = this.body.linvel()
    const offset = (p.x - r.p.x) * r.right.x + (p.z - r.p.z) * r.right.z
    const side = v.x * r.right.x + v.z * r.right.z
    const forward = (v.x * r.f.x + v.z * r.f.z) * this.sign
    let target = this.cruise
    for (const other of cars) {
      if (other === this || other.lane !== this.lane) continue
      const m = gap(other.index, this.index) * this.sign - (other.length + this.length) / 2
      if (m > 0 && m < 48) target = Math.min(target, Math.max(0, (m - 4) * 0.66 + other.speed * 0.27))
    }
    const ahead = gap(drive.index, this.index) * this.sign
    const playerSide = (drive.position.x - r.p.x) * r.right.x + (drive.position.z - r.p.z) * r.right.z
    if (ahead > 0 && ahead < 32 && Math.abs(playerSide - offset) < 2.1)
      target = Math.min(target, Math.max(0, (ahead - 6) * 0.76))
    const strength = clamp(1 - this.stunned, 0.04, 1)
    const acceleration = clamp((target - forward) * 2, -9, 3.8) * strength
    this.braking = acceleration < -1 || this.stunned > 0.4
    // Give a trapped driver room to separate from oncoming traffic at walking speed.
    const pinned = ahead < 12 && drive.speed < 7 && this.speed < 7
    const avoid =
      this.sign < 0 &&
      ahead > 0 &&
      ahead < 56 &&
      this.lane < 0.5 &&
      Math.abs(playerSide) < (pinned ? 2.1 : 1.5)
    const clearance = pinned ? Math.min(1.65, r.half * 0.47 - this.width) : 0.83
    const bypass =
      this.lane < -0.5 && jumps.some((j) => this.index > j - 62 && this.index < j + (j === leap ? 90 : 36))
    const lateral =
      clamp(
        ((bypass ? -0.34 : this.lane) * r.half + (avoid ? clearance : 0) - offset) * 6 -
          side * 4 +
          r.curve * forward ** 2,
        -12,
        12,
      ) * strength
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
    const course = r.yaw + (this.sign < 0 ? Math.PI : 0) - Math.atan2(side * this.sign, Math.max(7, forward))
    const delta = Math.atan2(Math.sin(course - this.yaw), Math.cos(course - this.yaw))
    const spin = damp(
      this.body.angvel().y,
      clamp(delta * 5 - r.curve * forward * this.sign, -1.6, 1.6),
      2 + strength * 9,
      dt,
    )
    this.body.setAngvel({ x: 0, y: clamp(spin, -3, 3), z: 0 }, true)
    const height = r.p.y + r.bank * offset + 0.62
    const vy = clamp(v.y + ((height - p.y) * 220 - v.y * 24 + 9.81) * dt, -5, 3)
    this.expected.set(
      v.x + (r.f.x * acceleration * this.sign + r.right.x * lateral) * dt,
      vy,
      v.z + (r.f.z * acceleration * this.sign + r.right.z * lateral) * dt,
    )
    this.body.setLinvel(this.expected, true)
    this.pitch = damp(this.pitch, acceleration * 0.005, 7, dt)
    this.lean = damp(this.lean, lateral * this.sign * 0.004, 6, dt)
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
    this.travel += this.speed * dt
    const dx = v.x - this.expected.x,
      dz = v.z - this.expected.z
    const impact = Math.hypot(dx, dz)
    if (impact > 0.42) {
      this.stunned = clamp(impact * 0.11, 0.35, 1.35)
      this.lean = clamp((dx * r.right.x + dz * r.right.z) * 0.014, -0.19, 0.19)
      this.pitch = clamp((dx * r.f.x + dz * r.f.z) * 0.008, -0.11, 0.11)
      if (impact > 9) this.body.setLinvel({ x: v.x, y: Math.min(0.78, impact * 0.043), z: v.z }, true)
      this.near = false
      this.passed = true
    }
    this.blocked = this.speed < 1 ? this.blocked + dt : 0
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
      !d.reverse &&
      d.onNewRoad &&
      d.speed - this.sign * this.speed > 6 &&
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
  constructor(world: R.World) {
    this.cars = fleet.map((_, i) => new Motorist(world, i))
    this.reset()
  }
  reset() {
    this.cars.forEach((c, i) =>
      c.place([21, 47, 68, 107, 140, 182, 209, 242, -48, -95, 165, 203, -155, 236, 260, 285][i]),
    )
  }
  clearRecovery(d: Drive) {
    for (const c of this.cars) {
      if (c.position.distanceToSquared(d.position) > 100) continue
      for (let j = 0; j < 8; j++) {
        const next = wrap(d.index + 235 + j * 12)
        if (this.cars.every((o) => o.lane !== c.lane || Math.abs(gap(o.index, next)) > 18)) {
          c.place(next)
          break
        }
      }
    }
  }
  before(d: Drive) {
    for (const c of this.cars) c.steer(this.cars, d)
  }
  after(d: Drive) {
    for (const c of this.cars) c.update(d)
    for (const c of this.cars) {
      const m = gap(c.index, d.index)
      if (m >= -125 && m < 650 && !(c.blocked > 4 && (m < -25 || (Math.abs(m) < 18 && d.speed < 2)))) continue
      const sign = m >= 650 && c.sign > 0 ? -1 : 1
      for (let j = 0; j < 6; j++) {
        const next = wrap(d.index + sign * (sign === 1 ? 235 + j * 15 : 35 + j * 6))
        if (this.cars.every((o) => o.lane !== c.lane || Math.abs(gap(o.index, next)) > 28)) {
          c.place(next)
          break
        }
      }
    }
  }
}
