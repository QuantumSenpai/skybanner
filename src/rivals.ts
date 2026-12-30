import type R from '@dimforge/rapier3d-compat'
import { MathUtils } from 'three'
import { count, road, wrap } from './circuit.ts'
import type { Drive } from './drive.ts'
import { gap, Motorist, type Traffic } from './traffic.ts'

const { clamp } = MathUtils
function metres(c: Drive | Rival) {
  const r = road[c.index]
  return c.progress * 2 + (c.position.x - r.p.x) * r.f.x + (c.position.z - r.p.z) * r.f.z
}

const paint = [0xff365b, 0x12cfee, 0xad67ff]

class Rival extends Motorist {
  progress = 0
  ahead = true
  finished = false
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
    this.finished = false
    this.body.setEnabled(true)
    this.place(this.grid, true)
  }
  race(d: Drive, cars: Motorist[]) {
    if (this.finished && this.position.distanceToSquared(d.position) > 350 ** 2) {
      this.body.setEnabled(false)
      return
    }
    const r = road[this.index],
      v = this.body.linvel()
    const offset = (this.position.x - r.p.x) * r.right.x + (this.position.z - r.p.z) * r.right.z
    const forward = v.x * r.f.x + v.z * r.f.z
    const side = v.x * r.right.x + v.z * r.right.z
    const pace = 1 + clamp((d.progress - this.progress) / 1350, -0.05, 0.05)
    let target = this.pace * pace
    for (let n = 0; n <= 72; n += 4) {
      const bend = Math.abs(road[wrap(this.index + n)].curve)
      target = Math.min(target, Math.sqrt(14 / bend + 40 * n))
    }
    const apex = road[wrap(this.index + 9)].curve
    const entry = road[wrap(this.index + 32)].curve
    let line = clamp((apex - entry * 0.6) * 145 + (this.lane - 2.5) * 0.72, -2.8, 2.8)
    let nearest = 64
    for (const car of cars) {
      if (car === this || !car.body.isEnabled()) continue
      const distance = gap(car.index, this.index)
      if (distance < -4 || distance >= nearest) continue
      const section = road[car.index]
      const x =
        (car.position.x - section.p.x) * section.right.x + (car.position.z - section.p.z) * section.right.z
      if (Math.abs(x - line) > 2.7 && Math.abs(x - offset) > 2.7) continue
      nearest = distance
      line = clamp(x + (x > 0 ? -3 : 3), -2.9, 2.9)
      if (distance > 0 && distance < 18 && Math.abs(x - offset) < 2.2)
        target = Math.min(target, Math.max(0, car.speed + (distance - 10) * 0.7))
    }
    const lead = gap(d.index, this.index)
    if (lead > 0 && lead < 32) {
      const section = road[d.index]
      const x =
        (d.position.x - section.p.x) * section.right.x + (d.position.z - section.p.z) * section.right.z
      if (Math.abs(x - line) < 2.5) line = clamp(x + (x > 0 ? -3 : 3), -3, 3)
      if (lead < 14 && Math.abs(x - offset) < 2.2) target = Math.min(target, Math.max(0, d.speed + lead - 10))
    }
    const strength = clamp(1 - this.stunned, 0.08, 1)
    const acceleration = clamp((target - forward) * 3, -14, (7.4 - forward * 0.055) * pace) * strength
    const lateral = clamp((line - offset) * 9 - side * 5.6 + r.curve * forward ** 2, -23, 23) * strength
    this.braking = acceleration < -1
    this.follow(offset, forward, side, acceleration, lateral, v)
  }
}

export class Rivals {
  cars: Rival[]
  private field: Motorist[]
  rank = 4
  passUntil = 0
  constructor(d: Drive, traffic: Traffic) {
    this.cars = paint.map((_, i) => new Rival(d.world, i))
    this.field = d.field = [...traffic.cars, ...this.cars]
  }
  reset() {
    this.rank = 4
    this.passUntil = 0
    for (const car of this.cars) car.reset()
  }
  before(d: Drive) {
    for (const car of this.cars) if (car.body.isEnabled()) car.race(d, this.field)
  }
  after(d: Drive) {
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
      if (car.progress >= count) car.finished = true
      const lead = metres(car) - distance
      car.ahead = car.finished || (!d.finished && lead > (car.ahead ? -0.5 : 0.5))
      if (car.ahead) rank++
    }
    if (rank < this.rank && !d.movingBackward && d.speed > 5) this.passUntil = d.ticks + 55
    this.rank = rank
  }
}
