import type R from '@dimforge/rapier3d-compat'
import { MathUtils, type Vector3 } from 'three'
import { count, offsetAt, road, wrap } from './circuit.ts'
import type { Drive } from './drive.ts'
import { gap, Motorist, type Traffic } from './traffic.ts'

const { clamp } = MathUtils
function metres(c: Drive | Rival) {
  const r = road[c.index]
  return c.progress * 2 + (c.position.x - r.p.x) * r.f.x + (c.position.z - r.p.z) * r.f.z
}

const seam = road[0].p.clone().lerp(road[count - 1].p, 0.5)
const normal = road[0].p.clone().sub(road[count - 1].p)
function crossing(from: Vector3, to: Vector3, tick: number) {
  const start = (from.x - seam.x) * normal.x + (from.z - seam.z) * normal.z
  const end = (to.x - seam.x) * normal.x + (to.z - seam.z) * normal.z
  return tick - 1 + clamp(-start / (end - start), 0, 1)
}

const paint = [0xff365b, 0x12cfee, 0xad67ff]

class Rival extends Motorist {
  progress = 0
  ahead = true
  finishTick = Infinity
  get finished() {
    return this.finishTick < Infinity
  }
  line = 0
  grid: number
  color: number
  pace: number
  constructor(world: R.World, id: number) {
    super(world, 0, id === 1 ? 'compact' : 'sedan')
    this.grid = 3 + 4 * id
    this.lane = [3, 1, 4][id]
    this.color = paint[id]
    this.pace = 47 + 3 * id
    this.reset()
  }
  reset() {
    this.progress = this.grid
    this.ahead = true
    this.finishTick = Infinity
    this.line = road[this.grid].lanes[this.lane]
    this.body.setEnabled(true)
    this.place(this.grid, true)
  }
  race(d: Drive, cars: (Motorist | Drive)[]) {
    if (this.finished && this.position.distanceToSquared(d.position) > 350 ** 2) {
      this.body.setEnabled(false)
      return
    }
    const r = road[this.index],
      v = this.body.linvel()
    const offset = offsetAt(this.position, this.index)
    const forward = v.x * r.f.x + v.z * r.f.z
    const side = v.x * r.right.x + v.z * r.right.z
    const pace = 1 + clamp((d.progress - this.progress) / 1350, -0.05, 0.05)
    let target = this.pace * pace
    for (let n = 0; n <= 72; n += 4) {
      const bend = Math.abs(road[wrap(this.index + n)].curve)
      target = Math.min(target, Math.sqrt(14 * (1 / bend - 3.2) + 40 * n))
    }
    const apex = road[wrap(this.index + 9)].curve
    const entry = road[wrap(this.index + 32)].curve
    const ideal = clamp((apex - entry * 0.6) * 145 + (this.lane - 2.5) * 0.72, -2.8, 2.8)
    let best = Infinity
    let line = ideal
    for (const path of [ideal, -3.2, 0, 3.2]) {
      let cost = Math.abs(path - ideal) + Math.abs(path - this.line) * 0.65
      for (const other of cars) {
        if (other === this || !other.body.isEnabled()) continue
        const dist = gap(other.index, this.index)
        if (dist < -10 || dist > 65) continue
        const x = offsetAt(other.position, other.index)
        const margin = other instanceof Motorist ? 2.4 : 2.65
        const length = other instanceof Motorist ? other.length : 4.8
        const clear = dist - (this.length + length) / 2
        if (clear < 10 + Math.max(0, forward - other.speed) * 1.35)
          cost += Math.max(0, margin - Math.abs(path - x)) * 12
        if (Math.abs(dist) < 9 && (offset - x) * (path - x) < 0) cost += 40
      }
      if (cost < best) {
        line = path
        best = cost
      }
    }
    this.line = line
    for (const other of cars) {
      if (other === this || !other.body.isEnabled()) continue
      const dist = gap(other.index, this.index)
      if (dist <= 0 || dist > 68) continue
      const x = offsetAt(other.position, other.index)
      if (Math.abs(x - offset) >= 2.3) continue
      const room = dist - (this.length + (other instanceof Motorist ? other.length : 4.8)) / 2
      if (Math.abs(x - line) < 2.3 || room < 4 + Math.max(0, forward - other.speed) * 0.85)
        target = Math.min(target, Math.max(0, other.speed + (room - 4) * 0.8))
    }
    const strength = clamp(1 - this.stunned, 0.08, 1)
    const acceleration = clamp((target - forward) * 3, -14, (7.4 - forward * 0.055) * pace) * strength
    const turn = r.curve / (1 - r.curve * offset)
    const grip = Math.min(16, 0.036 * forward ** 2)
    const lateral = clamp((line - offset) * 9 - side * 5.6 + turn * forward ** 2, -grip, grip) * strength
    this.braking = acceleration < -1
    this.follow(offset, forward, side, acceleration, lateral, v)
  }
}

export class Rivals {
  cars: Rival[]
  private field: (Motorist | Drive)[]
  rank = 4
  passUntil = 0
  placesGained = 0
  finishTick = Infinity
  constructor(d: Drive, traffic: Traffic) {
    this.cars = paint.map((_, i) => new Rival(d.world, i))
    d.field = [...traffic.cars, ...this.cars]
    this.field = [...d.field, d]
  }
  reset() {
    this.rank = 4
    this.passUntil = this.placesGained = 0
    this.finishTick = Infinity
    for (const car of this.cars) car.reset()
  }
  before(d: Drive) {
    for (const car of this.cars) if (car.body.isEnabled()) car.race(d, this.field)
  }
  after(d: Drive) {
    if (this.finishTick < Infinity) return
    if (d.finished) this.finishTick = crossing(d.previous, d.position, d.ticks)
    let rank = 1
    const distance = metres(d)
    for (const car of this.cars) {
      if (!car.body.isEnabled()) {
        rank++
        continue
      }
      const previous = car.index
      car.update(d)
      car.progress += gap(car.index, previous) / 2
      if (!car.finished && car.progress >= count) car.finishTick = crossing(car.last, car.position, d.ticks)
      const lead = metres(car) - distance
      car.ahead = car.finished
        ? car.finishTick < this.finishTick
        : !d.finished && lead > (car.ahead ? -0.5 : 0.5)
      if (car.ahead) rank++
    }
    if (rank > this.rank) this.passUntil = 0
    if (rank < this.rank && !d.movingBackward && d.speed > 5) {
      this.placesGained = this.rank - rank + (this.passUntil > d.ticks ? this.placesGained : 0)
      this.passUntil = d.ticks + 72
    }
    this.rank = rank
  }
}
