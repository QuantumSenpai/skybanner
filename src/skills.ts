import { jumps, crest, rampHalf, rampOffset, stripOffset, strips } from './circuit.ts'
import type { Drive } from './drive.ts'

export class Launch {
  remaining = 180
  private pressed = false
  private edge = 180
  perfect = false
  step(gas: boolean) {
    if (!this.remaining) return
    if (gas && !this.pressed) this.edge = this.remaining
    this.pressed = gas
    if (!--this.remaining) this.perfect = gas && this.edge <= 13
  }
  skip() {
    this.remaining = Math.min(this.remaining, 60)
  }
}

export class Skills {
  landings = 0
  energy = 0
  burst = 0
  autoThrottle = false
  assist = 0
  spin = 0
  private flipStart = -Infinity
  message = ''
  until = 0
  private used = new Set<number>()
  private jumping = 0
  private trick = 0
  private lastTap = -1000
  private pressed = false
  private dirty = false
  private combo = 0
  private special = false
  recover() {
    this.flipStart = -Infinity
    this.jumping = this.assist = this.burst = this.spin = this.trick = this.combo = this.until = 0
    this.lastTap = -1000
    this.pressed = this.special = false
  }
  flip(d: Drive) {
    if (d.finished || d.wreck || d.ticks - this.flipStart < 48) return
    this.flipStart = d.ticks
  }
  flipProgress(tick: number) {
    const t = (tick - this.flipStart) / 48
    return t > 0 && t < 1 ? t : 0
  }
  activate(autoThrottle = false) {
    if (this.energy < 100 || this.burst) return false
    this.autoThrottle = autoThrottle
    this.energy = 0
    this.assist = 0
    this.burst = 270
    return true
  }
  private say(d: Drive, msg: string) {
    this.message = msg
    this.until = d.ticks + 78
  }
  private earn(amount: number) {
    if (!this.burst) this.energy = Math.min(100, this.energy + amount)
  }
  flow(d: Drive, combo: number) {
    if (combo > this.combo) {
      this.earn(25)
      if (combo > 1) d.recharge(0.025)
      if (this.energy === 100) this.say(d, 'SKYBURST READY')
    }
    this.combo = combo
  }
  step(d: Drive, before: number, fresh: number, offset: number, space: boolean, turn: number) {
    if (this.burst) this.burst--
    if (this.assist) this.assist--
    if (space && !this.pressed) this.lastTap = d.ticks
    this.pressed = space
    if (d.impact >= 1) {
      this.assist = 0
      this.dirty = true
    }
    if (fresh > 0 && !d.movingBackward && !d.impact && d.speed > 7 && before !== d.index && !d.airborne) {
      for (const i of strips)
        if (i === d.index && !this.used.has(i) && Math.abs(offset - stripOffset(i)) < 1.91) {
          this.used.add(i)
          if (!this.burst) {
            this.assist = 49
            this.say(d, 'BOOST STRIP')
          }
        }
    }
    if (d.airborne > 0) {
      if (!this.jumping && d.airborne < 0.024 && d.onNewRoad && d.speed > 23 && !d.movingBackward) {
        const zone =
          Math.abs(d.index - crest) < 8
            ? crest
            : Math.abs(offset - rampOffset(d.index)) <= rampHalf &&
              jumps.find((j) => Math.abs(d.index - j) < 6)
        if (zone && !this.used.has(zone)) {
          this.jumping = zone
          this.used.add(zone)
          this.trick = 0
          this.special = d.ticks - this.lastTap < 15
          this.dirty = false
        }
      }
      if (this.jumping) {
        if (d.airborne < 0.22 && turn && this.jumping !== crest && d.speed > 47 && !this.trick)
          this.trick = Math.sign(turn)
        const t = Math.min(1, d.airborne / 0.82)
        this.spin = -this.trick * Math.PI * 2 * t * t * (3 - 2 * t)
        if (d.airborne > 0.2)
          this.say(d, this.trick ? 'SKY  360' : 'AIRTIME  ' + d.airborne.toFixed(1) + ' S')
      }
    } else if (this.jumping) {
      if (
        !this.dirty &&
        !d.impact &&
        d.landing > 2 &&
        d.landing < 16 &&
        !d.offRoad &&
        Math.abs(d.slip) < 0.16 &&
        d.onNewRoad &&
        !d.movingBackward
      ) {
        this.landings++
        const timed = d.ticks - this.lastTap <= 12 || this.special
        this.say(d, timed ? 'PERFECT FLOW' : 'PERFECT LANDING')
        d.recharge(timed ? 0.24 : 0.13)
        this.earn(timed ? 35 : 20)
        if (timed && !this.burst) this.assist = 31
      }
      this.jumping = this.spin = this.trick = 0
    }
  }
}
