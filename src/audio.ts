import type { Traffic } from './traffic.ts'
import { wetRoad } from './weather.ts'
import type { Drive } from './drive.ts'

const startup = ['engine0.wav', 'start.mp3']
const files = [
  'engine2.wav',
  'engine5.wav',
  'skid.wav',
  'metal_heavy_002.wav',
  'metal_heavy_004.wav',
  'metal_light_002.wav',
  'glass_heavy_001.wav',
]
const samples = new Map<string, AudioBuffer>()
const decoder = new OfflineAudioContext(1, 1, 44100)
export function loadSounds(grid: boolean) {
  for (const file of grid ? startup : files) {
    void fetch('/sfx/' + file)
      .then((r) => r.arrayBuffer())
      .then((data) => decoder.decodeAudioData(data))
      .then((sound) => samples.set(file.split('.')[0], sound))
      .catch(() => console.warn('Sound unavailable', file))
  }
}

export function createSound() {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
  const transients = new Set<AudioScheduledSourceNode>()
  function track(src: AudioScheduledSourceNode) {
    transients.add(src)
    src.onended = () => transients.delete(src)
  }
  function stopTransients() {
    for (const src of transients) src.stop()
    transients.clear()
  }
  function play(name: string, gain: number, rate = 1, delay = 0, output: AudioNode = master) {
    const buffer = samples.get(name)
    if (!buffer) return
    const src = ctx.createBufferSource(),
      volume = ctx.createGain()
    src.buffer = buffer
    src.playbackRate.value = rate
    volume.gain.value = gain
    src.connect(volume).connect(output)
    track(src)
    src.start(ctx.currentTime + delay)
  }
  function loop(name: string) {
    const volume = ctx.createGain()
    volume.gain.value = 0
    volume.connect(master)
    let src: AudioBufferSourceNode | undefined
    return (rate: number, gain: number) => {
      if (!src) {
        const buffer = samples.get(name)
        if (!buffer) return
        src = ctx.createBufferSource()
        src.buffer = buffer
        src.loop = true
        src.connect(volume)
        src.start()
      }
      src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.044)
      volume.gain.setTargetAtTime(gain, ctx.currentTime, 0.032)
    }
  }
  const idle = loop('engine0'),
    mid = loop('engine2'),
    high = loop('engine5'),
    skid = loop('skid')
  let pitch = 1
  function engine(rpm: number, gas: number, shift: number) {
    const t = Math.min(1, rpm / 7800),
      low = Math.max(0, 1 - t * 2.4),
      top = Math.max(0, (t - 0.47) / 0.53)
    const load = (0.23 + 0.39 * gas) * (shift ? 0.59 : 1)
    const hz = (27 + 150 * t) * pitch
    idle(hz / 43, low * load)
    mid(hz / 64, (1 - low - top) * load)
    high(hz / 76, top * load)
    exhaust(hz * 0.5, load * t * (0.045 + gas * 0.1))
  }
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const pan = ctx.createStereoPanner()
  pan.connect(master)
  function voice(tone: boolean, filter: BiquadFilterType, q: number, output: AudioNode = master) {
    const volume = ctx.createGain(),
      eq = ctx.createBiquadFilter()
    eq.type = filter
    eq.Q.value = q
    volume.gain.value = 0
    const src = tone ? ctx.createOscillator() : ctx.createBufferSource()
    if (src instanceof OscillatorNode) src.type = 'sawtooth'
    else {
      src.buffer = noise
      src.loop = true
    }
    src.connect(eq).connect(volume).connect(output)
    src.start()
    return (hz: number, gain: number) => {
      eq.frequency.setTargetAtTime(tone ? hz * 3 : hz, ctx.currentTime, 0.04)
      if (src instanceof OscillatorNode) src.frequency.setTargetAtTime(hz, ctx.currentTime, 0.043)
      volume.gain.setTargetAtTime(gain, ctx.currentTime, 0.04)
    }
  }
  const wind = voice(false, 'lowpass', 0.45),
    jet = voice(false, 'bandpass', 1),
    flyby = voice(false, 'bandpass', 2),
    thump = voice(false, 'lowpass', 1.4)
  const spool = voice(false, 'bandpass', 4),
    road = voice(false, 'highpass', 0.4),
    scrape = voice(false, 'bandpass', 5)
  const rain = voice(false, 'lowpass', 0.2),
    pass = voice(false, 'bandpass', 1, pan),
    rotor = voice(true, 'lowpass', 0.5)
  const air = voice(false, 'lowpass', 0.5),
    exhaust = voice(true, 'lowpass', 0.5)
  let stage = 0,
    hit = 0,
    shift = 0,
    gas = 0,
    thunder = -1
  function pulse(hz: number, end: number, duration: number, level: number, noiseBurst = false) {
    const start = ctx.currentTime
    const src = noiseBurst ? ctx.createBufferSource() : ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const v = ctx.createGain()
    if (src instanceof OscillatorNode) {
      src.frequency.setValueAtTime(hz, start)
      src.frequency.exponentialRampToValueAtTime(end, start + duration)
    } else {
      src.buffer = noise
      src.loop = true
      filter.frequency.setValueAtTime(hz, start)
      filter.frequency.exponentialRampToValueAtTime(end, start + duration)
    }
    v.gain.setValueAtTime(0.001, start)
    v.gain.exponentialRampToValueAtTime(level, start + 0.012)
    v.gain.exponentialRampToValueAtTime(0.001, start + duration)
    src.connect(filter).connect(v).connect(master)
    track(src)
    src.start()
    src.stop(start + duration)
  }
  return {
    resume: (timbre: number) => {
      pitch = timbre
      return ctx.resume()
    },
    skipIntro: stopTransients,
    reset() {
      stopTransients()
      engine(980, 0, 0)
      skid(1, 0)
      stage = shift = gas = hit = 0
      thunder = -1
      wind(200, 0)
      jet(200, 0)
      road(200, 0)
      scrape(200, 0)
      rain(200, 0)
      rotor(60, 0)
      air(200, 0)
      flyby(200, 0)
      pass(200, 0)
      spool(200, 0)
      thump(200, 0)
    },
    finish() {
      engine(2100, 0, 0)
      skid(1, 0)
      jet(300, 0)
      wind(400, 0.12)
      rotor(60, 0)
      thump(110, 0)
      scrape(300, 0)
      flyby(400, 0)
      pass(300, 0)
      pulse(2450, 180, 1.25, 0.53, true)
      master.gain.setTargetAtTime(0, ctx.currentTime + 1.75, 0.32)
    },
    mute() {
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.value = 0
      void ctx.suspend()
    },
    count(n: number) {
      master.gain.setTargetAtTime(0.37, ctx.currentTime, 0.01)
      if (n === 180) {
        play('start', 1.4)
      }
      if (n % 60 === 0) pulse(n ? 490 : 970, n ? 466 : 1150, n ? 0.22 : 0.46, 0.19)
      const rev = Math.max(0, 1 - Math.abs(n - 97) / 36)
      engine(980 + rev * 3300, rev * 0.65, 0)
      skid(1, 0)
    },
    burst() {
      pulse(105, 42, 0.36, 0.26)
      pulse(160, 4300, 0.76, 0.24, true)
    },
    step(
      d: Drive,
      flight: number,
      phase: number,
      light: number,
      traffic: Traffic | undefined,
      streak: number,
    ) {
      const wet = wetRoad(light),
        storm = light === 4
      const stormTick = d.ticks % 822
      if (storm && stormTick === 303) thunder = d.ticks + 79
      if (storm && d.ticks === thunder) pulse(350, 45, 2.74, 1.7, true)
      if (streak) pulse(410 + streak * 45, 620 + streak * 58, 0.21, 0.13)
      if (d.shift > shift) {
        play('metal_heavy_004', 0.15, 0.57)
        if (gas > 0.7) pulse(1700, 125, 0.09, 0.24, true)
      }
      if (d.shock) {
        const impact = ctx.createStereoPanner()
        impact.pan.value = d.contact
          ? Math.tanh(
              (d.contactPoint.x - d.position.x) * Math.cos(d.yaw) -
                (d.contactPoint.z - d.position.z) * Math.sin(d.yaw),
            )
          : 0
        impact.connect(master)
        const rate = 1.08 - d.shock * 0.52 + Math.random() * 0.1
        play(d.contact === 'steel' ? 'metal_heavy_002' : 'metal_heavy_004', 1.6 * d.shock, rate, 0, impact)
        play('metal_light_002', d.shock, rate, 0.065, impact)
        if (d.shock > 0.55) play('glass_heavy_001', 1.4 * d.shock, rate, 0.041, impact)
      }
      if (d.landing > 3) play('metal_heavy_004', Math.min(1, d.landing / 10), 0.47)
      if (gas > 0.72 && d.throttle < gas && d.speed > 22) {
        pulse(1600, 140, 0.21, 0.36, true)
        pulse(124, 48, 0.12, 0.23)
      }
      shift = d.shift
      gas = d.throttle
      spool(800 + d.rpm * 0.34, d.throttle * d.speed * 0.00069)
      rotor(
        71 + 24 * phase,
        flight ? 0.048 * Math.sin(phase * Math.PI) * (1 + 0.3 * Math.sin(d.ticks * 1.43)) : 0,
      )
      road(
        d.offRoad ? 376 : wet ? 2100 : 1200,
        Math.min(0.26, d.speed * (d.offRoad ? 0.004 : wet ? 0.0019 : 0.00063)),
      )
      scrape(d.contact === 'steel' ? 2300 : 470, d.scrape * 0.56)
      rain(storm ? 4200 : 3100, storm ? 0.145 : wet ? 0.092 : 0)
      air(d.index < 960 ? 580 : 192, d.index > 400 && d.index < 1400 ? 0.115 : 0)
      let distance = 25,
        side = 0
      if (traffic)
        for (const c of traffic.cars) {
          const x = c.position.x - d.position.x,
            z = c.position.z - d.position.z
          const r = Math.hypot(x, z)
          if (r < distance) {
            distance = r
            side = x * Math.cos(d.yaw) - z * Math.sin(d.yaw)
          }
        }
      pan.pan.setTargetAtTime(Math.tanh(side * 0.35), ctx.currentTime, 0.078)
      pass(890 - distance * 21, (1 - distance / 25) * 0.235)
      flyby(840 - 595 * phase, flight ? (flight === 4 ? 0.54 : 0.32) * Math.sin(phase * Math.PI) ** 4 : 0)
      master.gain.setTargetAtTime(0.37, ctx.currentTime, 0.03)
      engine(d.rpm, d.throttle, d.shift)
      wind(260 + d.speed * 7, Math.min(0.55, d.speed ** 2 / 7700))
      skid(
        0.81 + 0.004 * d.speed,
        d.airborne
          ? 0
          : Math.min(0.57, d.drift * Math.abs(d.slip) * 1.25 + (d.braking ? d.speed * 0.003 : 0)) *
              (wet ? 0.58 : 1),
      )
      if (stage !== d.stages.stage) {
        stage = d.stages.stage
        if (stage) pulse(250 * stage, 1150 * stage, 0.19, 0.17, true)
      }
      jet(620 + d.boost * (680 + stage * 410), d.boost * (0.15 + stage * 0.035))
      hit = Math.max(hit * 0.82, Math.min(2, d.shock * 1.8), d.landing * 0.11)
      thump(230 + hit * 180, hit)
    },
  }
}
