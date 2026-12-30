import R from '@dimforge/rapier3d-compat'
import { Vector3, MathUtils } from 'three'
import { Nitro } from './nitro.ts'
import { Skills } from './skills.ts'
import { ramps, works, gates, nearest, ribbon, road, wrap, count } from './circuit.ts'

export const dt = 1 / 60
export const tune = {
  mass: 1650,
  height: 0.59,
  wheelbase: 2.85,
  track: 1.64,
  radius: 0.357,
  topSpeed: 240 / 3.6,
  acceleration: 7.7,
  brake: 13,
  reverse: 10,
  steerRate: 12,
  maxSteer: 0.54,
  cornerGrip: 23,
  lateralGrip: 11,
  spring: 390,
  damper: 36,
  driftMin: 36 / 3.6,
  driftTarget: (22 * Math.PI) / 180,
  driftLimit: (32 * Math.PI) / 180,
  gripReturn: 0.36,
  nitroSpeed: 310 / 3.6,
  nitroAcceleration: 17,
  nitroDuration: 3.5,
  initialCharge: 0.32,
  shiftAt: [17, 30, 43, 54, 62],
}
const { clamp, damp } = MathUtils
const zero = new Vector3()
export type DrivingEvent =
  'driftStart' | 'driftComplete' | 'driftCollision' | 'driftCancel' | 'nitroStart' | 'nitroStop' | 'nearMiss'
export const models = [
  {
    name: 'Astra R',
    type: 'Mid-engine hypercar',
    engine: 'V10',
    pitch: 1,
    acceleration: tune.acceleration,
    grip: tune.cornerGrip,
    speed: tune.topSpeed * 3.6,
  },
  {
    name: 'Kairo 6',
    type: 'Street coupé',
    engine: 'I6 Turbo',
    pitch: 1.16,
    acceleration: 8.3,
    grip: 25,
    speed: 228,
  },
  {
    name: 'Vandal 8',
    type: 'American fastback',
    engine: 'V8',
    pitch: 0.78,
    acceleration: 9,
    grip: 21,
    speed: 248,
  },
]

export class Drive {
  spec = models[0]
  onEvent?: (event: DrivingEvent, drive: Drive) => void
  skills = new Skills()
  charge = tune.initialCharge
  offRoad = false
  airborne = 0
  landing = 0
  impact = 0
  contactPoint = new Vector3()
  normal = new Vector3()
  contact = ''
  scrape = 0
  shock = 0
  private quiet = 0
  private walls = new Set<number>()
  boosting = false
  boost = 0
  private empty = false
  drift = 0
  slip = 0
  driftTime = 0
  driftDistance = 0
  private direction = 0
  progress = 0
  stages = new Nitro()
  exitUntil = 0
  private furthest = 0
  onNewRoad = true
  private lockout = 0
  recharge(amount: number) {
    this.charge = clamp(this.charge + amount, 0, 1)
  }
  private nitro(active: boolean) {
    if (active === this.boosting) return
    this.boosting = active
    this.onEvent?.(active ? 'nitroStart' : 'nitroStop', this)
  }
  private endDrift(reason: 'driftComplete' | 'driftCollision' | 'driftCancel') {
    if (this.direction) this.onEvent?.(reason, this)
    this.direction = 0
  }
  world = new R.World({ x: 0, y: -9.81, z: 0 })
  body = this.world.createRigidBody(
    R.RigidBodyDesc.dynamic().enabledRotations(false, true, false).setCcdEnabled(true),
  )
  surface: R.Collider
  probe = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
  previous = new Vector3()
  position = new Vector3()
  yaw = 0
  previousYaw = 0
  speed = 0
  travel = 0
  throttle = 0
  steering = 0
  steerAngle = 0
  braking = false
  get rpm() {
    const prev = tune.shiftAt[this.gear - 2] ?? 0
    const ratio = clamp((this.speed - prev) / ((tune.shiftAt[this.gear - 1] ?? 85) - prev), 0, 1)
    return (this.gear === 1 ? 950 + ratio * 6440 : 4370 + ratio * 3100) + this.throttle * 350
  }
  gear = 1
  reverse = false
  shift = 0
  roll = 0
  pitch = 0
  grade = 0
  bank = 0
  suspension = [0, 0, 0, 0]
  index = 0
  nextGate = 0
  ticks = 0
  finished = false
  constructor() {
    this.world.timestep = dt
    this.world.createCollider(
      R.ColliderDesc.roundCuboid(0.865, 0.3, 2.17, 0.075)
        .setMass(tune.mass)
        .setFriction(0.115)
        .setRestitution(0),
      this.body,
    )
    const floor = ribbon(
      (i) => road[i].at(-road[i].half - 3),
      (i) => road[i].at(road[i].half + 3),
    )
    for (const part of ramps) {
      const base = floor.vertices.length / 3
      floor.vertices = Float32Array.from([...floor.vertices, ...part.vertices])
      floor.indices = Uint32Array.from([...floor.indices, ...part.indices.map((i) => i + base)])
    }
    for (const i of works) {
      const r = road[i],
        p = r.at(r.half + 0.56, 0.67)
      const obstacle = this.world.createCollider(
        R.ColliderDesc.cuboid(1.05, 0.67, 3)
          .setTranslation(p.x, p.y, p.z)
          .setRotation({ x: 0, y: Math.sin(r.yaw / 2), z: 0, w: Math.cos(r.yaw / 2) })
          .setFriction(0.17),
      )
      this.walls.add(obstacle.handle)
    }
    this.surface = this.world.createCollider(
      R.ColliderDesc.trimesh(floor.vertices, floor.indices, R.TriMeshFlags.FIX_INTERNAL_EDGES),
    )
    for (const side of [-1, 1]) {
      const edge = (i: number, h: number) => road[i].at(side * (road[i].half + 2.4), h)
      const wall = ribbon(
        (i) => edge(i, -0.2),
        (i) => edge(i, 1.35),
      )
      const guard = this.world.createCollider(
        R.ColliderDesc.trimesh(wall.vertices, wall.indices, R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(
          0.055,
        ),
      )
      this.walls.add(guard.handle)
    }
    this.restart()
  }
  restart() {
    this.skills = new Skills()
    this.travel = this.nextGate = this.ticks = this.index = 0
    this.finished = false
    this.progress = this.furthest = 0
    this.onNewRoad = true
    this.charge = tune.initialCharge
    this.recover()
  }
  recover() {
    this.skills.recover()
    this.airborne = this.landing = 0
    this.impact = this.quiet = this.scrape = this.shock = 0
    this.contact = ''
    this.endDrift('driftCancel')
    this.nitro(false)
    this.drift = this.slip = this.driftTime = this.driftDistance = this.boost = this.lockout = 0
    this.empty = false
    this.stages = new Nitro()
    this.exitUntil = 0
    const r = road[this.index]
    this.position.copy(r.at(-r.half * 0.25, tune.height))
    this.previous.copy(this.position)
    this.previousYaw = this.yaw = r.yaw
    this.body.setTranslation(this.position, true)
    this.body.setRotation({ x: 0, y: Math.sin(r.yaw / 2), z: 0, w: Math.cos(r.yaw / 2) }, true)
    this.body.setLinvel(zero, true)
    this.body.setAngvel(zero, true)
    this.throttle = this.speed = this.steering = this.steerAngle = this.roll = this.pitch = this.shift = 0
    this.gear = 1
    this.reverse = false
    this.bank = r.bank
    this.grade = (road[wrap(this.index + 1)].p.y - road[wrap(this.index - 1)].p.y) / 4
    this.braking = false
    this.suspension.fill(0)
  }
  step(gas: boolean, stop: boolean, turn: number, space = false, shift = false) {
    if (this.finished) return
    this.ticks++
    const t = tune,
      p = this.position,
      v = this.body.linvel(),
      omega = this.body.angvel().y
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    const forward = -s * v.x - c * v.z,
      lateral = c * v.x - s * v.z,
      speed = Math.abs(forward)
    this.reverse = forward < 0
    this.travel += forward * dt
    const r = road[this.index]
    const off = Math.abs((p.x - r.p.x) * r.right.x + (p.z - r.p.z) * r.right.z) > r.half
    this.offRoad = off
    let grounded = 0,
      compression = 0
    for (let i = 0; i < 4; i++) {
      const x = ((i % 2) - 0.5) * t.track,
        z = (i < 2 ? -0.5 : 0.5) * t.wheelbase
      const o = this.probe.origin
      o.x = p.x + c * x + s * z
      o.z = p.z - s * x + c * z
      o.y = p.y
      const d = this.surface.castRay(this.probe, t.height + 0.28, true)
      this.suspension[i] = d < 0 ? -0.28 : t.height - d
      if (d >= 0) {
        grounded++
        compression += t.height - d
      }
    }
    this.landing = grounded && this.airborne > 0.1 ? Math.max(0, -v.y) : 0
    this.airborne = grounded ? 0 : this.airborne + dt
    const [fl, fr, rl, rr] = this.suspension
    const grade =
        grounded === 4
          ? (fl + fr - rl - rr) / (2 * t.wheelbase)
          : clamp(v.y / Math.max(10, speed), -0.105, 0.105),
      bank = (fr + rr - fl - rl) / (2 * t.track)
    const vertical = grounded
      ? clamp(
          9.81 + (t.spring * compression) / grounded + t.damper * (grade * forward + bank * lateral - v.y),
          0,
          48,
        )
      : 0
    this.grade = damp(this.grade, grade, 18, dt)
    this.bank = damp(this.bank, bank, 18, dt)
    this.steering = damp(this.steering, turn, turn ? t.steerRate : 13, dt)
    this.throttle = damp(this.throttle, gas && !stop ? 1 : 0, gas ? 10 : 20, dt)
    this.braking = (stop && forward > 0.1) || (gas && forward < -0.1)
    if (speed > (t.shiftAt[this.gear - 1] ?? Infinity)) {
      this.gear++
      this.shift = 0.11
    }
    if (this.gear > 1 && speed < t.shiftAt[this.gear - 2] - 3) this.gear--
    this.shift = Math.max(0, this.shift - dt)
    if (!shift) this.empty = false
    if (stop || this.reverse) this.skills.burst = 0
    const burst = this.skills.burst > 0,
      free = burst ? gas : this.skills.assist > 0
    // Budget lateral grip for the bend ahead, without steering for the driver.
    const grip = this.spec.grip * (off ? 0.59 : burst ? 1.6 : 1)
    let limit = t.nitroSpeed
    if (burst) {
      const curvature = Math.max(
        Math.abs(r.curve),
        Math.abs(road[wrap(this.index + 17)].curve),
        Math.abs(road[wrap(this.index + 34)].curve),
      )
      limit = Math.min(90 - 24 * Math.abs(this.steering), Math.sqrt((0.88 * grip) / curvature))
    }
    this.nitro(!burst && !free && shift && !stop && forward >= -0.01 && !this.empty && this.charge > 0)
    this.stages.step(this.boosting, !shift && !stop && !burst && !free && !this.empty)
    if (this.boosting) {
      this.charge = Math.max(0, this.charge - (dt * this.stages.drain) / t.nitroDuration)
      if (this.charge < 1e-8) {
        this.charge = 0
        this.empty = true
      }
    }
    this.boost = damp(this.boost, this.boosting || free ? 1 : 0, this.boosting ? 14 : 9, dt)
    this.lockout = Math.max(0, this.lockout - dt)
    const canSlide = space && !stop && grounded === 4 && !this.lockout && forward > 0
    if (!this.direction && canSlide && !off && forward >= t.driftMin && Math.abs(turn) > 0.18) {
      this.direction = -Math.sign(turn)
      this.driftTime = this.driftDistance = 0
      this.onEvent?.('driftStart', this)
    }
    if (this.direction && this.steering * this.direction > 0.48) this.direction = -this.direction
    const exit =
      this.direction &&
      !space &&
      !stop &&
      !off &&
      grounded === 4 &&
      forward >= t.driftMin &&
      this.driftDistance >= 10 &&
      this.onNewRoad
    if (!canSlide || forward < t.driftMin * 0.75) this.endDrift('driftComplete')
    this.drift = clamp(this.drift + dt * (this.direction ? 9 : -1 / t.gripReturn), 0, 1)
    const slip = forward > 1 ? Math.atan2(lateral, forward) : 0
    const velocity = this.drift ? Math.hypot(forward, lateral) : speed
    const ratio = (velocity * 3.6) / this.spec.speed
    const drag = 0.32 + ratio * ratio * 2.6 + (off ? 1.5 + speed * 0.16 : 0)
    let accel = this.throttle * this.spec.acceleration * (1 - 0.62 * ratio ** 2) * (this.shift ? 0.65 : 1)
    if ((this.boosting || free) && !stop && forward >= 0) {
      const power =
        (burst ? 23 : t.nitroAcceleration * (free ? 1 : this.stages.power)) *
        clamp((limit - velocity) / 14, burst ? -0.82 : 0, 1)
      accel = MathUtils.lerp(accel, power + drag, this.boost)
    }
    if (stop) accel = forward > 0 ? -Math.min(t.brake, forward / dt) : -4.5 * (1 - speed / t.reverse)
    else if (gas && forward < 0) accel = Math.min(t.brake, -forward / dt)
    if (!this.braking) accel -= clamp(forward / dt, -drag, drag)
    if (!gas && !stop && !this.boosting && speed < 0.03) accel = -forward / dt
    // Reduce steering lock with speed, then saturate at tire grip.
    this.steerAngle = (-this.steering * t.maxSteer) / (1 + speed * speed * (burst ? 0.0041 : 0.0063))
    const yawTarget = clamp(
      (forward * Math.tan(this.steerAngle)) / t.wheelbase,
      -grip / (speed + 1),
      grip / (speed + 1),
    )
    let yawRate = damp(omega, yawTarget, grounded ? 12 : 1, dt)
    let side = clamp(-lateral * t.lateralGrip - yawRate * forward * 0.82, -grip * 1.3, grip * 1.3)
    let longitudinal = accel
    if (this.drift > 0 && forward > 1) {
      // Reduce rear grip while the front tires keep turning the velocity vector.
      const rearGrip = 1 - this.drift
      const into = -this.direction * this.steering
      const target = this.direction * t.driftTarget * clamp(0.12 + 0.88 * into, 0, 1) * this.drift
      const turnRate = yawTarget * (1 - 0.08 * this.drift)
      const correction = clamp((target - slip) * 7, -1.85, 1.85)
      yawRate = damp(omega, turnRate + correction, 14, dt)
      if (Math.abs(slip) > t.driftLimit) yawRate = turnRate - Math.sign(slip) * 1.5
      this.steerAngle += this.drift * (slip * 0.69 + this.steering * 0.02)
      // Spend tire force perpendicular to travel, avoiding propulsion from lateral slip.
      const normal = clamp(-turnRate * velocity - lateral * t.lateralGrip * rearGrip ** 3, -grip, grip)
      const thrust = accel - 1.2 * Math.abs(slip)
      longitudinal = (thrust * forward - normal * lateral) / velocity
      side = (thrust * lateral + normal * forward) / velocity
    }
    const impulse = t.mass * dt
    const ax = -s * longitudinal + c * side,
      az = -c * longitudinal - s * side
    if (!grounded) {
      // Tyres cannot accelerate in flight. Drag continues between nitro pulses.
      const thrust =
        (this.boosting || free) && !stop && forward > 0
          ? clamp((limit - forward) * 1.2, 0, 9)
          : -forward * Math.abs(forward) * 0.00038
      this.body.applyImpulse({ x: -s * impulse * thrust, y: 0, z: -c * impulse * thrust }, true)
    }
    if (grounded) {
      this.body.applyImpulse({ x: ax * impulse, y: vertical * impulse, z: az * impulse }, true)
      this.body.applyTorqueImpulse(
        { x: 0, y: (yawRate - omega) * this.body.principalInertia().y, z: 0 },
        true,
      )
    }
    this.roll = damp(this.roll, clamp(side * 0.003, -0.08, 0.08), 7, dt)
    this.pitch = damp(this.pitch, accel * 0.0037, 8, dt) - Math.min(0.032, this.landing * 0.004)
    this.previous.copy(p)
    this.previousYaw = this.yaw
    this.world.step()
    const q = this.body.rotation()
    this.yaw = 2 * Math.atan2(q.y, q.w)
    if (Math.abs(this.yaw - this.previousYaw) > Math.PI) this.previousYaw += Math.sign(this.yaw) * Math.PI * 2
    p.copy(this.body.translation())
    const vel = this.body.linvel()
    this.speed = Math.hypot(vel.x, vel.z)
    const before = this.index
    this.index = nearest(p, before)
    const section = road[this.index]
    const sideOffset = (p.x - section.p.x) * section.right.x + (p.z - section.p.z) * section.right.z
    // A fast side impact or jump can carry a body over the thin guardrail.
    if (Math.abs(sideOffset) > section.half + 2.15) {
      const inward = Math.sign(sideOffset)
      p.addScaledVector(section.right, inward * (section.half + 1.37) - sideOffset)
      p.y = Math.max(p.y, section.p.y + section.bank * (section.half + 1.37) * inward + t.height)
      const outward = inward * Math.max(0, inward * (vel.x * section.right.x + vel.z * section.right.z))
      vel.x -= section.right.x * outward
      vel.z -= section.right.z * outward
      this.body.setTranslation(p, true)
      this.body.setLinvel(vel, true)
    }
    this.slip =
      this.speed > 1 && !this.reverse
        ? Math.atan2(
            vel.x * Math.cos(this.yaw) - vel.z * Math.sin(this.yaw),
            -vel.x * Math.sin(this.yaw) - vel.z * Math.cos(this.yaw),
          )
        : 0
    const advance = wrap(this.index - before)
    // Only previously untraveled circuit distance can earn charge, even after reversing.
    this.progress += advance > count / 2 ? advance - count : advance
    const fresh = this.progress - this.furthest
    this.onNewRoad = fresh >= 0
    this.furthest = Math.max(this.progress, this.furthest)
    const impact = Math.hypot(vel.x - v.x - (grounded ? ax * dt : 0), vel.z - v.z - (grounded ? az * dt : 0))
    this.impact = impact > 0.28 ? impact : 0
    this.contact = ''
    this.scrape = 0
    if (impact > 0.28 || Math.abs(sideOffset) > section.half - 0.25) {
      const hull = this.body.collider(0)
      this.world.contactPairsWith(hull, (other) => {
        if (other.handle === this.surface.handle) return
        this.world.contactPair(hull, other, (manifold, flipped) => {
          if (!manifold.numContacts()) return
          // Rapier can discard solver contacts before the post-step query. Transform the hull-local point.
          const point = flipped ? manifold.localContactPoint2(0) : manifold.localContactPoint1(0)
          if (!point) return
          const cos = Math.cos(this.yaw),
            sin = Math.sin(this.yaw)
          this.contactPoint.set(
            p.x + point.x * cos + point.z * sin,
            p.y + point.y,
            p.z - point.x * sin + point.z * cos,
          )
          this.normal.copy(manifold.normal()).multiplyScalar(flipped ? 1 : -1)
          const wall = this.walls.has(other.handle)
          this.contact = wall ? (this.index >= 1000 && this.index < 1400 ? 'steel' : 'concrete') : 'vehicle'
          if (wall) this.scrape = Math.min(1, Math.abs(vel.x * this.normal.z - vel.z * this.normal.x) / 36)
        })
      })
    }
    this.shock = impact > 1 && !this.quiet ? Math.min(1, impact / 12) : 0
    this.quiet = impact > 1 ? 14 : Math.max(0, this.quiet - 1)
    if (this.shock && this.contact) {
      const lateralHit = this.normal.x * c - this.normal.z * s
      this.roll -= lateralHit * this.shock * 0.115
      this.pitch -= (this.normal.x * s + this.normal.z * c) * this.shock * 0.098
      if (impact > 6) this.skills.burst = 0
    }
    if (impact > 2) {
      const spin = this.body.angvel().y
      this.body.setAngvel({ x: 0, y: clamp(spin, -1.42, 1.42), z: 0 }, true)
    }
    if (this.direction) {
      const angle = this.slip * this.direction
      if (impact > 0.28) {
        this.endDrift('driftCollision')
        this.lockout = 0.6
      } else if (
        !off &&
        angle > 0.14 &&
        angle <= t.driftLimit &&
        forward >= t.driftMin &&
        vel.x * r.f.x + vel.z * r.f.z > this.speed * 0.7 &&
        this.onNewRoad
      ) {
        this.driftTime += dt
        this.driftDistance += fresh * 2
        if (fresh > 0 && !this.boosting)
          this.recharge(
            fresh * 2 * 0.0045 * clamp(angle / t.driftTarget, 0.3, 1) * clamp(this.speed / 32, 0.5, 1.2),
          )
      }
    }
    this.skills.step(this, before, fresh, sideOffset, space, turn)
    if (exit && !this.impact && !this.skills.burst && !this.boosting) {
      this.skills.assist = Math.max(this.skills.assist, 24)
      this.exitUntil = this.ticks + 24
    }
    if (this.empty) {
      this.nitro(false)
      this.stages.step(false)
    }
    const distance = wrap(gates[this.nextGate] - before)
    if (advance < count / 2 && distance > 0 && distance <= advance) {
      this.finished = ++this.nextGate === gates.length
      if (this.finished) {
        this.endDrift('driftComplete')
        this.nitro(false)
      }
    }
    if (p.y < r.p.y - 2) this.recover()
  }
}
