import R from '@dimforge/rapier3d-compat'
import { Vector3, MathUtils } from 'three'
import { Nitro } from './nitro.ts'
import { Skills } from './skills.ts'
import type { Motorist } from './traffic.ts'
import {
  leap,
  jumps,
  inLanding,
  offsetAt,
  ramps,
  works,
  worksOffset,
  gates,
  nearest,
  ribbon,
  road,
  wrap,
  count,
} from './circuit.ts'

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
  steerRate: 14,
  fastSteerRate: 9,
  returnRate: 15,
  steeringFalloff: 0.0063,
  burstFalloff: 0.0041,
  stuckTicks: 120,
  recoveryCooldown: 90,
  wreckTicks: 42,
  severeImpact: 13,
  slideTicks: 9,
  jumpDownforce: 0.00235,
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
  field: Motorist[] = []
  onRecover?: () => void
  surfaceGrip = 1
  wreck = 0
  stuck = 0
  recoveryUntil = 0
  private slideUntil = 0
  private disturbed = 0
  private landingLoad = 0
  private downforce = 0
  heave = 0
  private rebound = 0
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
  thrust: 'none' | 'shift' | 'burst' | 'assist' = 'none'
  acceleration = 0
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
  movingBackward = false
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
  continuous = false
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
      (i) => road[i].at(-road[i].barrier),
      (i) => road[i].at(road[i].barrier),
    )
    for (const part of ramps) {
      const base = floor.vertices.length / 3
      floor.vertices = Float32Array.from([...floor.vertices, ...part.vertices])
      floor.indices = Uint32Array.from([...floor.indices, ...part.indices.map((i) => i + base)])
    }
    for (const i of works) {
      const r = road[i],
        p = r.at(worksOffset(i), 0.67)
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
      const edge = (i: number, h: number) => road[i].at(side * road[i].barrier, h)
      // Both guardrail meshes must face traffic for Rapier's internal edge correction.
      const wall = ribbon(
        (i) => edge(i, side < 0 ? 1.35 : -0.2),
        (i) => edge(i, side < 0 ? -0.2 : 1.35),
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
  restart(continuous = false) {
    this.continuous = continuous
    this.skills = new Skills()
    this.travel = this.nextGate = this.ticks = this.index = 0
    this.finished = false
    this.progress = this.furthest = 0
    this.onNewRoad = true
    this.charge = tune.initialCharge
    this.recover(true)
  }
  private resetPoint() {
    for (let back = 0; back < count; back++) {
      const i = wrap(this.index - back)
      if (inLanding(i)) continue
      for (const lane of [2, 3, 1, 4, 0, 5]) {
        const x = road[i].lanes[lane]
        if (
          this.field.some((car) => {
            if (!car.body.isEnabled()) return false
            const gap = 2 * (wrap(car.index - i + count / 2) - count / 2)
            if (gap > 12 || gap < -12 - car.speed * 1.2) return false
            return (
              Math.abs(offsetAt(car.position, car.index) - x) <
              2 + car.width / 2 + (Math.abs(Math.sin(car.yaw - road[car.index].yaw)) * car.length) / 2
            )
          })
        )
          continue
        this.index = i
        this.progress -= back
        this.onNewRoad = this.progress >= this.furthest
        return x
      }
    }
    throw Error('No clear recovery lane')
  }
  recover(grid = false) {
    const x = grid ? road[this.index].lanes[2] : this.resetPoint()
    this.recoveryUntil = grid ? 0 : this.ticks + tune.recoveryCooldown
    this.stuck = this.wreck = this.disturbed = this.slideUntil = 0
    this.heave = this.rebound = this.landingLoad = 0
    this.offRoad = this.braking = false
    this.skills.recover()
    this.thrust = 'none'
    this.acceleration = 0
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
    this.position.copy(r.at(x, tune.height))
    this.previous.copy(this.position)
    this.previousYaw = this.yaw = r.yaw
    this.body.setTranslation(this.position, true)
    this.body.setRotation({ x: 0, y: Math.sin(r.yaw / 2), z: 0, w: Math.cos(r.yaw / 2) }, true)
    this.body.setLinvel(zero, true)
    this.body.setAngvel(zero, true)
    this.throttle = this.speed = this.steering = this.steerAngle = this.roll = this.pitch = this.shift = 0
    this.gear = 1
    this.movingBackward = false
    this.bank = r.bank
    this.grade = (road[wrap(this.index + 1)].p.y - road[wrap(this.index - 1)].p.y) / 4
    this.braking = false
    this.suspension.fill(0)
    if (!grid) this.onRecover?.()
  }
  step(gas: boolean, stop: boolean, turn: number, space = false, shift = false, touch = false) {
    if (this.finished) return
    this.ticks++
    if (this.wreck) {
      gas = space = shift = false
      stop = true
      turn = 0
    }
    if (this.skills.burst && this.skills.autoThrottle && !stop) gas = true
    const t = tune,
      p = this.position,
      v = this.body.linvel(),
      omega = this.body.angvel().y
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    const forward = -s * v.x - c * v.z,
      lateral = c * v.x - s * v.z,
      speed = Math.abs(forward)
    this.movingBackward = forward < -0.05
    this.travel += forward * dt
    const r = road[this.index]
    const offset = offsetAt(p, this.index)
    const off = Math.abs(offset) > r.half
    const steeringAway = turn * offset < 0 && Math.abs(offset) > r.half - 0.15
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
    this.landingLoad = Math.max(this.landingLoad * 0.88, Math.min(1, this.landing / 11))
    this.disturbed = Math.max(0, this.disturbed - dt)
    const response = MathUtils.lerp(t.steerRate, t.fastSteerRate, MathUtils.smoothstep(speed, 14, 70))
    // Keep small taps precise but unwind sustained lock quickly on release or reversal.
    const unwind = MathUtils.smoothstep(Math.abs(this.steering), 0.25, 0.8)
    const rate = turn ? response + (turn * this.steering < 0 ? 24 * unwind : 0) : t.returnRate + 10 * unwind
    const sensitivity = touch ? 1.7 : 1
    this.steering = damp(this.steering, turn, rate * sensitivity, dt)
    this.throttle = damp(this.throttle, gas && !stop ? 1 : 0, gas ? 10 : 20, dt)
    this.braking = (stop && forward > 0.1) || (gas && forward < -0.1)
    if (speed > (t.shiftAt[this.gear - 1] ?? Infinity)) {
      this.gear++
      this.shift = 0.11
    }
    if (this.gear > 1 && speed < t.shiftAt[this.gear - 2] - 3) this.gear--
    this.shift = Math.max(0, this.shift - dt)
    if (!shift) this.empty = false
    if (stop || this.movingBackward) this.skills.burst = 0
    const burst = this.skills.burst > 0,
      free = burst ? gas : this.skills.assist > 0
    // Budget lateral grip for the bend ahead, without steering for the driver.
    const grip =
      this.spec.grip *
      this.surfaceGrip *
      (off ? (steeringAway ? 1 : 0.59) : burst ? 1.6 : 1) *
      (1 - 0.18 * this.landingLoad - this.disturbed * 0.6)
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
    const canSlide =
      (space || this.ticks < this.slideUntil) &&
      !stop &&
      !off &&
      grounded === 4 &&
      !this.lockout &&
      forward > 0
    if (!this.direction && space && canSlide && forward >= t.driftMin && Math.abs(turn) > 0.18) {
      this.direction = -Math.sign(turn)
      this.slideUntil = this.ticks + t.slideTicks
      this.driftTime = this.driftDistance = 0
      this.onEvent?.('driftStart', this)
    }
    if (this.direction && this.steering * this.direction > 0.48) this.direction = -this.direction
    const release =
      this.direction &&
      !space &&
      this.ticks >= this.slideUntil &&
      !stop &&
      !off &&
      grounded === 4 &&
      forward >= t.driftMin &&
      this.onNewRoad
    const exit = release && this.driftDistance >= 10
    if (!release && (!canSlide || forward < t.driftMin * 0.75)) this.endDrift('driftCancel')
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
    if (stop) accel = clamp(-forward / dt, -t.brake * this.surfaceGrip, t.brake)
    else if (gas && forward < -0.01) accel = Math.min(t.brake, -forward / dt)
    else accel -= clamp(forward / dt, -drag, drag)
    if (!gas && !stop && !this.boosting && speed < 0.03) accel = -forward / dt
    // Reduce steering lock with speed, then saturate at tire grip.
    this.steerAngle =
      (-this.steering * t.maxSteer) / (1 + speed * speed * (burst ? t.burstFalloff : t.steeringFalloff))
    const yawTarget = clamp(
      (forward * Math.tan(this.steerAngle)) / t.wheelbase,
      -grip / (speed + 1),
      grip / (speed + 1),
    )
    const yawResponse = turn * omega > 0 && turn * yawTarget < 0 ? 24 : 12
    let yawRate = damp(omega, yawTarget, yawResponse * sensitivity, dt)
    // A nose pinned to a rail has no forward speed to generate steering torque.
    if (steeringAway && gas && !stop && this.speed < 6 && turn * Math.sin(this.yaw - r.yaw) > 0.1)
      yawRate = damp(omega, -turn * 2.4, 16, dt)
    let side = clamp(-lateral * t.lateralGrip - yawRate * forward * 0.82, -grip * 1.3, grip * 1.3)
    let longitudinal = accel
    if (this.drift > 0 && forward > 1) {
      // Reduce rear grip while the front tires keep turning the velocity vector.
      const rearGrip = 1 - this.drift
      const into = this.ticks < this.slideUntil ? 0.7 : -this.direction * this.steering
      const target = this.direction * t.driftTarget * clamp(0.12 + 0.88 * into, 0, 1) * this.drift
      const turnRate = yawTarget * (1 - 0.08 * this.drift)
      const correction = clamp((target - slip) * 7, -1.85, 1.85)
      yawRate = damp(omega, turnRate + correction, 14, dt)
      if (Math.abs(slip) > t.driftLimit) yawRate = turnRate - Math.sign(slip) * 1.5
      this.steerAngle += this.drift * (slip * 0.69 + this.steering * 0.02)
      // Spend tire force perpendicular to travel, avoiding propulsion from lateral slip.
      const normal = clamp(-turnRate * velocity - lateral * t.lateralGrip * rearGrip ** 3, -grip, grip)
      const thrust = accel - Math.abs(slip) * (0.75 + 1.3 * Math.abs(this.steering))
      longitudinal = (thrust * forward - normal * lateral) / velocity
      side = (thrust * lateral + normal * forward) / velocity
    }
    const impulse = t.mass * dt
    const ax = -s * longitudinal + c * side,
      az = -c * longitudinal - s * side
    if (!grounded) {
      if (this.airborne === dt) {
        const jump = jumps.find((j) => Math.abs(j - this.index) < 6)
        const extra = Math.max(0, speed ** 2 - (jump === leap ? 70 : 54) ** 2)
        this.downforce = jump ? extra * (jump === leap ? 0.0015 : t.jumpDownforce) : 0
      }
      // Tyres cannot accelerate in flight. Drag continues between nitro pulses.
      const thrust =
        (this.boosting || free) && !stop && forward > 0
          ? clamp((limit - forward) * 1.2, 0, 9)
          : -forward * Math.abs(forward) * 0.00038
      this.body.applyImpulse(
        { x: -s * impulse * thrust, y: -impulse * this.downforce, z: -c * impulse * thrust },
        true,
      )
    }
    if (grounded) {
      this.body.applyImpulse({ x: ax * impulse, y: vertical * impulse, z: az * impulse }, true)
      this.body.applyTorqueImpulse(
        { x: 0, y: (yawRate - omega) * this.body.principalInertia().y, z: 0 },
        true,
      )
    }
    const load = grounded ? 1 : 0
    this.acceleration = load * accel
    this.roll = damp(this.roll, clamp(load * side * 0.0037, -0.085, 0.085), 8, dt)
    this.pitch =
      damp(this.pitch, clamp(load * accel * 0.0045, -0.07, 0.065), 9, dt) -
      Math.min(0.04, this.landing * 0.005)
    this.rebound -= Math.min(1.8, this.landing * 0.17)
    this.rebound += (-220 * this.heave - 19 * this.rebound) * dt
    this.heave = clamp(this.heave + this.rebound * dt, -0.085, 0.035)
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
    const sideOffset = offsetAt(p, this.index)
    // A fast side impact or jump can carry a body over the thin guardrail.
    if (Math.abs(sideOffset) > section.barrier - 0.25) {
      const inward = Math.sign(sideOffset)
      p.addScaledVector(section.right, inward * (section.barrier - 1.03) - sideOffset)
      p.y = Math.max(p.y, section.p.y + section.bank * (section.barrier - 1.03) * inward + t.height)
      const outward = inward * Math.max(0, inward * (vel.x * section.right.x + vel.z * section.right.z))
      vel.x -= section.right.x * outward
      vel.z -= section.right.z * outward
      this.body.setTranslation(p, true)
      this.body.setLinvel(vel, true)
    }
    this.slip =
      this.speed > 1 && !this.movingBackward
        ? Math.atan2(
            vel.x * Math.cos(this.yaw) - vel.z * Math.sin(this.yaw),
            -vel.x * Math.sin(this.yaw) - vel.z * Math.cos(this.yaw),
          )
        : 0
    const advance = wrap(this.index - before)
    this.progress += advance > count / 2 ? advance - count : advance
    const fresh = this.progress - this.furthest
    this.onNewRoad = fresh >= 0
    this.furthest = Math.max(this.progress, this.furthest)
    const impact = Math.hypot(vel.x - v.x - (grounded ? ax * dt : 0), vel.z - v.z - (grounded ? az * dt : 0))
    this.impact = impact > 0.28 ? impact : 0
    let severity = 0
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
          const wall = this.walls.has(other.handle)
          const car = wall ? undefined : this.field.find((c) => c.body.handle === other.parent()?.handle)
          const normal = manifold.normal()
          const dx = v.x + ax * dt - (car?.expected.x ?? 0)
          const dz = v.z + az * dt - (car?.expected.z ?? 0)
          const closing = Math.max(0, (flipped ? -1 : 1) * (dx * normal.x + dz * normal.z))
          const ratio = car ? car.body.mass() / (t.mass + car.body.mass()) : 1
          const hit = impact * 0.55 + closing * ratio * 0.45
          if (hit < severity) return
          severity = hit
          const cos = Math.cos(this.yaw),
            sin = Math.sin(this.yaw)
          this.contactPoint.set(
            p.x + point.x * cos + point.z * sin,
            p.y + point.y,
            p.z - point.x * sin + point.z * cos,
          )
          this.normal.copy(normal).multiplyScalar(flipped ? 1 : -1)
          this.contact = wall ? (this.index >= 1000 && this.index < 1400 ? 'steel' : 'concrete') : 'vehicle'
          if (wall) this.scrape = Math.min(1, Math.abs(vel.x * this.normal.z - vel.z * this.normal.x) / 36)
        })
      })
    }
    this.shock = impact > 1 && !this.quiet ? Math.min(1, (severity || impact) / 12) : 0
    this.quiet = impact > 1 ? 14 : Math.max(0, this.quiet - 1)
    if (this.shock && this.contact) {
      const lateralHit = this.normal.x * c - this.normal.z * s
      this.roll -= lateralHit * this.shock * 0.115
      this.pitch -= (this.normal.x * s + this.normal.z * c) * this.shock * 0.098
      if (severity >= 4) {
        this.disturbed = Math.min(0.32, severity * 0.025)
        const loss = Math.min(0.24, severity * 0.012)
        vel.x *= 1 - loss
        vel.z *= 1 - loss
        this.body.setLinvel(vel, true)
        this.speed = Math.hypot(vel.x, vel.z)
      }
      if (severity >= t.severeImpact) {
        this.wreck = t.wreckTicks
        this.nitro(false)
        this.stages = new Nitro()
        this.boost = 0
      }
      if (impact > 6 || this.wreck) this.skills.burst = 0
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
      } else if (release) {
        this.endDrift(
          Math.abs(sideOffset) <= section.half && this.onNewRoad ? 'driftComplete' : 'driftCancel',
        )
      } else if (
        !off &&
        Math.abs(sideOffset) <= section.half &&
        angle > 0.14 &&
        angle <= t.driftLimit &&
        forward >= t.driftMin &&
        vel.x * r.f.x + vel.z * r.f.z > this.speed * 0.7 &&
        this.onNewRoad
      ) {
        this.driftTime += dt
        this.driftDistance += fresh * 2
        if (fresh > 0 && !this.boosting && !burst && !free)
          this.recharge(
            fresh * 2 * 0.0045 * clamp(angle / t.driftTarget, 0.3, 1) * clamp(this.speed / 32, 0.5, 1.2),
          )
      }
    }
    this.skills.step(this, before, fresh, sideOffset, space, turn)
    if (
      exit &&
      this.onNewRoad &&
      Math.abs(sideOffset) <= section.half &&
      !this.impact &&
      !burst &&
      !this.skills.assist &&
      !this.boosting
    ) {
      this.skills.assist = Math.max(this.skills.assist, 24)
      this.exitUntil = this.ticks + 24
    }
    if (this.empty) {
      this.nitro(false)
      this.stages.step(false)
    }
    const distance = wrap(gates[this.nextGate] - before)
    if (advance < count / 2 && distance > 0 && distance <= advance) {
      this.nextGate++
      if (this.continuous && this.nextGate === gates.length) this.nextGate = 0
      this.finished = this.nextGate === gates.length
      if (this.finished) {
        this.endDrift('driftComplete')
        this.nitro(false)
      }
    }
    this.thrust = 'none'
    if (!stop && !this.finished && !this.wreck && forward >= 0) {
      if (this.boosting) this.thrust = 'shift'
      else if (free && burst && this.skills.burst) this.thrust = 'burst'
      else if (free && !burst && this.skills.assist) this.thrust = 'assist'
    }
    const along = vel.x * section.f.x + vel.z * section.f.z
    const facing = -s * section.f.x - c * section.f.z
    const obstructed = this.contact || this.offRoad || facing < 0.25 || this.speed < 0.75
    const trying = gas && !stop && !this.airborne && !this.drift && this.ticks >= this.recoveryUntil
    this.stuck = trying && obstructed && along < 0.85 ? this.stuck + 1 : 0
    const wrecked = this.wreck > 0 && --this.wreck === 0
    if (!this.finished && (wrecked || this.stuck >= t.stuckTicks || p.y < r.p.y - 2)) this.recover()
  }
}
