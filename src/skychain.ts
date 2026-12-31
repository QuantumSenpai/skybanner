import { count } from './circuit.ts'
import type { DrivingEvent } from './drive.ts'

export const sites = Array.from({ length: 50 }, (_, j) => ({
  index: Math.round(40 + (j * count) / 50),
  zone: j % 10,
  side: j % 2 ? -1 : 1,
}))
export const windowTicks = 300

export class SkyChain {
  lit = new Set<number>()
  combo = 0
  expires = 0
  flight = 0
  launched = 0
  message = ''
  until = 0
  private queue: number[] = []
  private rewards = 0
  private collision = false
  private contact = false
  get percent() {
    return this.lit.size * 10
  }

  event(e: DrivingEvent, metres: number) {
    if (e === 'nearMiss' || (e === 'driftComplete' && metres >= 15)) this.rewards++
    if (e === 'driftCollision') this.collision = true
    if (e === 'driftCancel') this.rewards = 0
  }

  landing() {
    this.rewards++
  }
  recover() {
    this.combo = this.expires = this.rewards = this.until = 0
    this.contact = this.collision = false
  }

  step(tick: number, index: number, impact: number) {
    if (tick > this.expires) this.combo = 0
    const hit = this.collision || impact >= 1
    if (hit && !this.contact && this.combo) {
      this.combo = 0
      this.message = 'CHAIN BROKEN'
      this.until = tick + 60
    }
    this.contact = hit
    this.collision = false
    for (let n = 0; !hit && n < this.rewards; n++) {
      this.combo++
      this.expires = tick + windowTicks
      // Each zone repeats around the circuit. Pick its closest readable placement ahead.
      const next =
        sites.find((s) => s.index >= index + 4 && !this.lit.has(s.zone)) ??
        sites.find((s) => !this.lit.has(s.zone))
      if (next) this.lit.add(next.zone)
      if ((this.combo === 2 || this.combo === 4) && this.queue.length < 2) this.queue.push(this.combo)
      this.message =
        this.combo === 4
          ? 'HERO FLYBY'
          : this.combo === 2
            ? 'BANNER AIRBORNE'
            : this.percent === 100
              ? 'CITY OWNED'
              : '+10% CITY'
      this.until = tick + 72
    }
    this.rewards = 0
    if (tick - this.launched >= this.duration) this.flight = 0
    if (!this.flight && this.queue.length) {
      this.flight = this.queue.shift()!
      this.launched = tick
    }
  }

  get duration() {
    return this.flight === 4 ? 285 : 210
  }
}
