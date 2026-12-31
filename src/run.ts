import { count, crossing, gates } from './circuit.ts'
import type { Drive, DrivingEvent } from './drive.ts'
import { SkyChain } from './skychain.ts'

export type EventName = 'race' | 'cruise' | 'attack' | 'takeover' | 'monsoon'

export function clock(ticks: number) {
  const ms = Math.round((ticks * 1000) / 60)
  const minutes = String(Math.floor(ms / 60000)).padStart(2, '0')
  const seconds = String(Math.floor(ms / 1000) % 60).padStart(2, '0')
  return minutes + ':' + seconds + '.' + String(ms % 1000).padStart(3, '0')
}

export class Run {
  name: EventName
  racing: boolean
  ambient: boolean
  continuous: boolean
  chain = new SkyChain()
  peak = 0
  passes = 0
  drift = 0
  landings = 0
  creditUntil = 0
  private nextBridge = 1000
  splits: number[] = []
  best: number[] = []
  invalid = false
  record = false
  saved = true
  private key: string
  private progress = 0

  constructor(name: EventName, traffic: boolean, model: number, weather: number) {
    this.name = name
    this.racing = name === 'race' || name === 'monsoon'
    this.ambient = name !== 'attack' && (name !== 'cruise' || traffic)
    this.continuous = name === 'cruise' || name === 'takeover'
    this.key = 'skybanner.lap.v1.' + model + '.' + weather
    if (name !== 'attack') return
    try {
      const times = JSON.parse(localStorage.getItem(this.key) ?? 'null')
      if (
        Array.isArray(times) &&
        times.length === gates.length &&
        times.every((t, i) => Number.isFinite(t) && t > (times[i - 1] ?? 0) && t < 1e10)
      )
        this.best = times
    } catch {
      // A blocked store or a malformed record must never prevent a start.
    }
  }

  event(e: DrivingEvent, metres: number) {
    this.chain.event(e, metres)
    if (e === 'nearMiss') this.passes++
    if (e === 'driftComplete') this.drift += metres
  }

  recover() {
    this.chain.recover()
    if (this.name === 'attack') this.invalid = true
  }

  step(d: Drive) {
    if (d.progress >= this.nextBridge) {
      this.creditUntil = d.ticks + 150
      this.nextBridge += count
    }
    if (this.name === 'takeover' && d.skills.landings > this.landings) this.chain.landing()
    this.landings = d.skills.landings
    this.peak = Math.max(this.peak, d.speed)
    this.chain.step(d.ticks, d.index, d.impact)
    if (this.name === 'takeover' && this.chain.percent === 100) d.finished = true
    if (this.continuous) return

    // Even at 324 km/h a tick covers only 1.5 m. Reject jumps and wrong-lap crossings.
    const i = this.splits.length
    if (
      this.name === 'attack' &&
      (Math.abs(d.progress - this.progress) > 2 ||
        (d.nextGate > i && (d.nextGate !== i + 1 || d.progress < (gates[i] || count))))
    )
      this.invalid = true
    this.progress = d.progress
    if (d.nextGate <= i) return
    const tick = crossing(d.previous, d.position, d.ticks, gates[i])
    this.splits.push(tick)
    if (this.name !== 'attack' || !d.finished || this.invalid || this.splits.length !== gates.length) return
    if (tick >= (this.best.at(-1) ?? Infinity)) return
    try {
      localStorage.setItem(this.key, JSON.stringify(this.splits))
      this.record = true
    } catch {
      this.saved = false
    }
  }

  get split() {
    if (this.invalid) return 'Lap invalid · Esc to restart'
    const i = this.splits.length - 1
    if (i < 0) return this.best.length ? 'PB ' + clock(this.best[7]) : 'Set a personal best'
    const sector = this.splits[i] - (this.splits[i - 1] ?? 0)
    let text = 'S' + (i + 1) + '  ' + clock(sector)
    if (this.best.length) {
      const delta = (this.splits[i] - this.best[i]) / 60
      text += '  ·  ' + (delta >= 0 ? '+' : '') + delta.toFixed(3) + ' s vs PB'
    }
    return text
  }

  results() {
    const lines = [
      Math.round(this.peak * 3.6) + ' km/h peak  ·  ' + this.drift + ' m clean drift',
      'Clean passes ' + this.passes + '  ·  Clean landings ' + this.landings,
    ]
    if (this.name === 'attack') {
      if (this.invalid) lines.push('Invalid lap · No time saved')
      else {
        const sectors = this.splits.map((t, i) => t - (this.splits[i - 1] ?? 0))
        const fastest = Math.min(...sectors)
        lines.push('Fastest S' + (sectors.indexOf(fastest) + 1) + '  ' + clock(fastest))
        if (!this.saved) lines.push('Storage unavailable · No time saved')
        else {
          const result = this.record ? 'New personal best' : 'PB ' + clock(this.best[7])
          lines.push(this.best.length ? result + '  ·  ' + this.split : result)
        }
      }
    }
    return lines.join('\n')
  }
}
