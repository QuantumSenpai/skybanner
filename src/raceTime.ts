import type { Drive } from './drive.ts'

export class RaceTime {
  private freeze = 0
  private slow = 0
  reset() {
    this.freeze = this.slow = 0
  }
  trigger(d: Drive) {
    if (d.contact && d.shock >= 0.55 && (d.contact === 'vehicle' || d.wreck)) {
      this.freeze = 0.08
      this.slow = 0.24
      return true
    }
    if (d.airborne >= 0.3 && d.airborne < 0.3 + 1 / 60) this.slow = 0.34
    return false
  }
  advance(seconds: number) {
    const held = Math.min(seconds, this.freeze)
    this.freeze -= held
    const slowed = Math.min(seconds - held, this.slow)
    this.slow -= slowed
    return seconds - held - slowed * 0.45
  }
}
