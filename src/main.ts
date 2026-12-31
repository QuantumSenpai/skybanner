import { progress } from './boot.ts'
import { Launch } from './skills.ts'
import { Controls, setupFullscreen } from './controls.ts'
import { AutoResolution } from './resolution.ts'
import { lens, weather, wetRoad, wetness } from './weather.ts'
import { artwork } from './art.ts'
import { displays, startLights } from './displays.ts'
import { Run, clock, type EventName } from './run.ts'
import { windowTicks } from './skychain.ts'
import type { garage } from './garage.ts'
import { road, wrap, gates, jumps } from './circuit.ts'
import { createSound, loadSounds } from './audio.ts'
import { minimap, fullMap } from './map.ts'
import { Effects } from './effects.ts'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { Drive, dt, models, tune } from './drive.ts'
import { RaceTime } from './raceTime.ts'
import { Rivals } from './rivals.ts'
import { Traffic } from './traffic.ts'
import { Car } from './car.ts'
import { fleetWeather, trafficModel, tram } from './fleet.ts'
import { Chase } from './camera.ts'
import { buildWorld } from './world.ts'

progress(1, 'Building Kolkata…')
const physics = R.init()
const get = (id: string) => document.getElementById(id)!
const action = get('action') as HTMLButtonElement
const speed = get('speed'),
  time = get('time'),
  gate = get('gate'),
  countdown = get('countdown')
const input = new Controls()
const coarse = matchMedia('(pointer: coarse), (hover: none) and (any-pointer: coarse)')
let touch = coarse.matches,
  manual = false
function showControls(on: boolean) {
  if (!on) input.clear()
  touch = on
  document.body.classList.toggle('touch', on)
  get('touch').textContent = 'Touch · ' + (on ? 'On' : 'Off')
  get('touch').setAttribute('aria-pressed', String(on))
}
showControls(touch)
get('touch').onclick = () => {
  manual = true
  showControls(!touch)
}
coarse.onchange = () => {
  if (!manual) showControls(coarse.matches)
}
window.addEventListener('pointerdown', (event) => {
  if (!manual && !touch && event.pointerType === 'touch') showControls(true)
})
setupFullscreen()
const scene = new T.Scene()
const chase = new Chase()
const renderer = new T.WebGLRenderer({
  canvas: get('game'),
  antialias: true,
  powerPreference: 'high-performance',
})
const resolution = new AutoResolution()
let quality = touch ? 'Auto' : 'High'
let high = quality === 'High'
renderer.shadowMap.enabled = high
get('quality').textContent = 'Graphics · ' + quality
renderer.shadowMap.type = T.PCFShadowMap
const map = get('map') as HTMLCanvasElement,
  edges = get('edges')
let audio: ReturnType<typeof createSound> | undefined
const radio = new Audio('/sky-fm.mp3')
radio.preload = 'none'
radio.loop = true
radio.volume = 0.46
let music = true,
  sfx = true
get('music').onclick = () => {
  music = !music
  get('music').textContent = 'Sky FM · ' + (music ? 'On' : 'Off')
}
get('sfx').onclick = () => {
  sfx = !sfx
  get('sfx').textContent = 'SFX · ' + (sfx ? 'On' : 'Off')
}
let sound = true
get('sound').onclick = () => {
  sound = !sound
  get('sound').textContent = 'Master · ' + (sound ? 'On' : 'Off')
}
const eventSelect = get('event') as HTMLSelectElement
const ambient = get('ambient').querySelector('input')!
const conditions = get('light') as HTMLButtonElement
let light = 0,
  selectedLight = 0
conditions.onclick = () => {
  selectedLight = (selectedLight + 1) % weather.length
  setLight(selectedLight)
}
function setLight(value: number) {
  car.sampled = -999
  light = value
  fleetWeather(fleet, wetRoad(light))
  drive.surfaceGrip = light === 4 ? 0.88 : wetRoad(light) ? 0.94 : light === 5 ? 0.96 : 1
  get('light').textContent = weather[light]
  dirty = true
}
get('quality').onclick = () => {
  quality = high ? 'Low' : quality === 'Low' ? 'Auto' : 'High'
  high = quality === 'High'
  get('quality').textContent = 'Graphics · ' + quality
  renderer.shadowMap.enabled = high
  resize()
}
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.02
let dirty = true
function resize() {
  dirty = true
  const ratio = quality === 'Auto'
    ? resolution.ratio(innerWidth, innerHeight, devicePixelRatio)
    : Math.min(devicePixelRatio, 1.5, (high ? 1920 : 1152) / Math.max(innerWidth, innerHeight))
  renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio)
  chase.camera.aspect = innerWidth / innerHeight
}
resize()
window.addEventListener('resize', resize)
const surfaces = new Promise<void>((resolve) => {
  T.DefaultLoadingManager.onProgress = (_, loaded, total) =>
    progress(3, `Loading surfaces · ${loaded} / ${total}`)
  T.DefaultLoadingManager.onLoad = resolve
})
const world = buildWorld(scene, renderer)
loadSounds(true)
progress(2, 'Preparing cars and physics…')
const droplets = lens(get('lens') as HTMLCanvasElement)
let frames = 0,
  lobbyTime = 0
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const updateDisplays = displays(
  scene,
  chase.camera,
  artwork(() => {
    dirty = true
    lobbyTime = 0
  }),
)
const lights = startLights(scene)
let run = new Run('race', true, 0, 0)
const combo = get('chain'),
  percent = get('percent')
const timer = combo.querySelector('div')!,
  zones = get('zones').querySelector('div')!
const car = new Car()
scene.add(car.root)
car.configure(0, (get('garage').querySelector('input[type=color]') as HTMLInputElement).value, '')
let shop: ReturnType<typeof garage> | undefined
const opener = get('openGarage') as HTMLButtonElement
opener.querySelector('strong')!.textContent = models[0].name
opener.onclick = async () => {
  opener.disabled = true
  try {
    if (!shop) {
      const { garage } = await import('./garage.ts')
      if (mode !== 'start') return
      shop = garage(car, scene, chase.camera)
    }
    shop.open()
  } catch (error) {
    console.error(error)
    opener.querySelector('strong')!.textContent = 'Unavailable · retry'
  } finally {
    opener.disabled = false
  }
}
const headlights = new T.SpotLight(0xffefcf, 0, 58, 0.49, 0.57, 1.15)
headlights.position.set(0, 0.85, -2)
headlights.target.position.set(0, 0, -14)
car.root.add(headlights, headlights.target)
const effects = new Effects(scene, car)
const charge = get('charge'),
  nitro = get('nitro'),
  stage = nitro.querySelector('small')!,
  position = get('position'),
  drift = get('cue'),
  bridgeCredit = get('bridgeCredit'),
  lines = get('lines')
const rayCount = touch ? 18 : 36
for (let i = 0; i < rayCount; i++) {
  const streak = document.createElement('span')
  streak.style.transform = 'rotate(' + (i * (360 / rayCount) + Math.random() * 5) + 'deg)'
  streak.style.animationDelay = -Math.random() * 0.45 + 's'
  lines.append(streak)
}
await physics
const drive = new Drive()
const traffic = new Traffic(drive.world)
const rivals = new Rivals(drive, traffic)
const raceTime = new RaceTime()
const field = drive.field
const shadow = car.shadow.material as T.Material
const fleet = new T.Group()
scene.add(fleet)
const cars: Awaited<ReturnType<typeof trafficModel>>[] = []
async function loadCars(near: boolean) {
  await Promise.all(
    field.map(async (c, i) => {
      if (c.position.distanceToSquared(drive.position) < 100 ** 2 !== near) return
      cars[i] = await trafficModel(c, i - traffic.cars.length, shadow)
      fleet.add(cars[i].root)
    }),
  )
}
const [updateTram] = await Promise.all([
  tram(fleet, shadow),
  loadCars(true),
  renderer.compileAsync(scene, chase.camera),
])
let nearUntil = 0
drive.onEvent = (e, d) => {
  run.event(e, d.driftDistance)
  if (e === 'nearMiss') nearUntil = drive.ticks + 55
}
let impactFlash = 0
let finishTime = 0,
  finishSide = 1,
  finishOffset = 0
let mode = 'start',
  launch = new Launch(),
  snap = true,
  acc = 0,
  last = performance.now()
const goals = {
  race: 'Drift 15 m or skim past traffic to claim the city.\nChain within 5 s for SkyDrones at ×2 and ×4.',
  cruise: 'Explore Kolkata at your pace. No clock or rivals.\nPause to restart or return to the main menu.',
  attack:
    'Solo lap · Beat your splits across eight gates.\nRecovery invalidates the lap. Best per car and weather.',
  takeover:
    'Claim all ten zones. Drift 15 m, pass close or land clean.\nChain within 5 s for SkyDrones at ×2 and ×4.',
  monsoon: 'Race three rivals through Monsoon Fury.\nBrake early for wet turns and low visibility.',
}
function selectEvent() {
  const name = eventSelect.value as EventName
  get('ambient').hidden = name !== 'cruise'
  get('goal').textContent = goals[name]
  action.textContent = name === 'race' ? 'Start race' : name === 'cruise' ? 'Cruise' : 'Start'
  setLight(name === 'monsoon' ? 4 : selectedLight)
  start('start')
}
function screen(next: string) {
  document.body.dataset.mode = mode = next
  dirty = true
  input.clear()
  drive.stuck = 0
  conditions.disabled = run.name === 'monsoon' || (run.name === 'attack' && next !== 'start')
  conditions.title = conditions.disabled ? 'Conditions locked for this event' : 'Change conditions'
  if (next === 'finishCam') {
    effects.reset()
    const r = road[drive.index]
    finishOffset = (drive.position.x - r.p.x) * r.right.x + (drive.position.z - r.p.z) * r.right.z
    finishSide = finishOffset > 0 ? -1 : 1
    if (sound && sfx) audio?.finish()
    return
  }
  if (next === 'playing') {
    if (sound && music)
      void radio.play().catch((error) => {
        if (error.name === 'AbortError') return
        music = false
        get('music').textContent = 'Sky FM · Off'
      })
    if (sound && sfx && window.AudioContext) {
      audio ??= createSound()
      void audio.resume(drive.spec.pitch)
    }
    return
  }
  radio.pause()
  audio?.mute()
  const finished = next === 'finished'
  const rank = run.racing ? 'P' + rivals.rank + ' / 4  ·  ' : ''
  get('total').textContent = finished ? rank + 'City takeover ' + run.chain.percent + '%' : ''
  get('stats').textContent = finished ? run.results() : ''
  if (next === 'start') {
    get('tag').textContent = 'TAKE OVER THE CITY'
    get('result').textContent = ''
    return
  }
  const title = eventSelect.selectedOptions[0].text
  get('tag').textContent = title.toUpperCase() + (finished ? ' · COMPLETE' : ' · PAUSED')
  get('result').textContent =
    run.name === 'cruise' ? '' : clock(finished ? (run.splits.at(-1) ?? drive.ticks) : drive.ticks)
  action.textContent = finished ? 'Play again' : 'Resume'
  action.focus({ preventScroll: true })
}
function start(next = 'playing') {
  run = new Run(eventSelect.value as EventName, ambient.checked, car.model, light)
  acc = 0
  impactFlash = 0
  drive.spec = models[car.model]
  drive.restart(run.continuous)
  traffic.reset(run.ambient)
  rivals.reset(run.racing)
  raceTime.reset()
  chase.reset()
  nearUntil = 0
  effects.reset()
  launch = new Launch()
  car.sampled = -999
  if (run.continuous) launch.remaining = 0
  else if (mode !== 'start' || reducedMotion.matches) launch.skip()
  snap = true
  chase.cinema = false
  document.body.classList.remove('cinema', 'intro')
  time.parentElement!.hidden = run.name === 'cruise'
  mapTick = -Infinity
  gate.parentElement!.hidden = run.continuous
  get('timerLabel').textContent = run.racing ? 'Race time' : eventSelect.selectedOptions[0].text
  get('delta').textContent = ''
  screen(next)
  if (next === 'playing') updateHUD()
  if (next === 'start') lobbyTime = 0
  audio?.reset()
  if (next === 'playing' && sound && sfx && launch.remaining) audio?.count(launch.remaining)
}
action.onclick = () => (mode === 'paused' ? screen('playing') : start())
get('restart').onclick = () => start()
function menu() {
  selectEvent()
  eventSelect.focus({ preventScroll: true })
}
get('edit').onclick = menu
eventSelect.onchange = ambient.onchange = selectEvent
progress(3, 'Loading surfaces…')
await Promise.all([surfaces, world.grassReady])
T.DefaultLoadingManager.onProgress = undefined
T.DefaultLoadingManager.onLoad = () => {
  dirty = true
  car.sampled = -999
}
const distant = loadCars(false)
if (high) {
  car.root.visible = false
  renderer.setRenderTarget(car.probe.renderTarget as T.WebGLCubeRenderTarget)
  renderer.compile(car.flares[0], chase.camera, scene)
  renderer.setRenderTarget(null)
  car.root.visible = true
}
const atlas = get('atlas') as HTMLDialogElement
let resumeMap = false
function toggleMap() {
  if (atlas.open) {
    atlas.close()
    if (resumeMap) {
      map.blur()
      screen('playing')
    }
  } else if (mode === 'playing' || mode === 'paused') {
    resumeMap = mode === 'playing'
    if (resumeMap) screen('paused')
    fullMap(get('route') as HTMLCanvasElement, drive, run.chain)
    atlas.showModal()
  }
}
map.onclick = toggleMap
atlas.oncancel = (e) => {
  e.preventDefault()
  toggleMap()
}
get('closeMap').onclick = toggleMap
get('gauge').onclick = () => {
  get('gauge').textContent = document.body.classList.toggle('dial') ? 'Analog' : 'Digital'
}
const needle = get('needle'),
  rpm = get('rpm'),
  gear = get('gear'),
  bar = get('power'),
  ability = get('ability') as HTMLButtonElement
window.addEventListener('keydown', (e) => {
  if (action.disabled || e.repeat || shop?.dialog.open || mode === 'start') return
  if (mode === 'finishCam') {
    if (e.code === 'Enter' || e.code === 'Escape') {
      e.preventDefault()
      screen('finished')
    }
    return
  }
  if (e.code === 'KeyM' || (!atlas.open && e.target === map && ['Enter', 'Space'].includes(e.code))) {
    e.preventDefault()
    toggleMap()
    return
  }
  if (atlas.open) return
  if (e.code === 'Space' && mode === 'playing') e.preventDefault()
  if (e.code === 'Escape') {
    if (mode === 'finished') menu()
    else if (mode === 'playing' || mode === 'paused') screen(mode === 'paused' ? 'playing' : 'paused')
    return
  }
  if (mode !== 'playing') return
  if (e.code === 'Enter' && e.target instanceof HTMLButtonElement) return
  if (['KeyC', 'KeyV', 'Enter', 'KeyQ', 'KeyR'].includes(e.code)) command(e.code)
  else if (input.set(e.code, e.code, e.timeStamp)) flip()
})
function command(code: string, tap = false) {
  if (mode !== 'playing') return
  if (code === 'KeyC' || code === 'KeyV') {
    if (code === 'KeyC') {
      chase.mode = (chase.mode + 1) % 3
      chase.cinema = false
    } else chase.cinema = !chase.cinema
    document.body.classList.toggle('cinema', chase.cinema)
  }
  if (code === 'Enter' && launch.remaining > 60) {
    launch.skip()
    if (sound && sfx) audio?.skipIntro()
  }
  if (code === 'KeyQ' && !launch.remaining && !drive.wreck) {
    if (drive.skills.burst) drive.skills.burst = 0
    else if (!drive.movingBackward && !input.brake && drive.skills.activate(tap) && sound && sfx)
      audio?.burst()
  }
  if (code === 'KeyR' && !launch.remaining) drive.recover()
}
function flip() {
  if (mode === 'playing' && !launch.remaining) drive.skills.flip(drive)
}
input.bind(get('pad'), flip)
get('pause').onclick = () => screen('paused')
get('camera').onclick = () => command('KeyC')
get('recover').onclick = () => command('KeyR')
get('skip').onclick = () => command('Enter')
get('results').onclick = () => screen('finished')
ability.onclick = () => command('KeyQ', touch)
window.addEventListener('keyup', (e) => input.set(e.code, '', e.timeStamp))
document.addEventListener('visibilitychange', () => {
  last = performance.now()
  if (document.hidden) pauseOnBlur()
})
window.addEventListener('blur', pauseOnBlur)
function pauseOnBlur() {
  if (atlas.open) resumeMap = false
  if (mode === 'playing') screen('paused')
  if (mode === 'finishCam') screen('finished')
}
drive.onRecover = () => {
  raceTime.reset()
  chase.reset()
  run.recover()
  nearUntil = impactFlash = 0
  effects.reset()
  input.clear(true)
  for (const car of field) {
    car.near = false
    car.previousGap = Infinity
  }
  snap = true
}
let mapTick = -Infinity
function updateHUD() {
  const { chain } = run
  if (!chase.cinema && (!touch || drive.ticks < mapTick || drive.ticks - mapTick >= 3)) {
    minimap(map, drive, traffic, rivals)
    mapTick = drive.ticks
  }
  if (!run.continuous) {
    const distance = wrap(gates[drive.nextGate] - drive.index) * 2
    get('distance').textContent = distance + ' M'
    get('sector').style.transform = 'scaleX(' + Math.max(0, 1 - distance / 566) + ')'
    gate.textContent = '0' + (drive.nextGate + 1) + ' / 08'
  }
  get('impact').style.opacity = String(reducedMotion.matches ? 0 : impactFlash)
  const powerCue = Math.max(chase.surge, chase.thrustFov * 0.13)
  const rush = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, drive.speed - 30) / 49 + powerCue * 0.55)
  edges.style.opacity = high ? String(rush) : '0'
  speed.textContent = String(Math.round(drive.speed * 3.6))
  if (run.name !== 'cruise') time.textContent = clock(drive.ticks)
  if (run.name === 'attack') {
    const delta = get('delta')
    const split = run.split
    if (delta.textContent !== split) delta.textContent = split
  }
  charge.style.transform = 'scaleX(' + drive.charge + ')'
  const boost = drive.stages
  nitro.dataset.stage = String(boost.stage)
  stage.textContent = boost.primed
    ? (touch ? 'TAP BOOST' : 'TAP SHIFT')
    : boost.pulse
      ? 'II · RELEASE'
      : boost.perfect
        ? 'III · PERFECT'
        : ['BOOST', 'I · BOOST', 'II · SURGE', 'III · MAX'][boost.stage]
  const passed = drive.ticks < rivals.passUntil
  position.textContent = run.racing
    ? (passed ? '+' + rivals.placesGained + '  P' : 'POS  ') + rivals.rank + ' / 4'
    : ''
  position.classList.toggle('passed', passed)
  lines.classList.toggle('running', rush > 0)
  lines.style.opacity = String(rush * (0.34 + powerCue * 0.66))
  percent.textContent = chain.percent + '%'
  zones.style.width = chain.percent + '%'
  combo.hidden = !chain.combo
  combo.firstElementChild!.textContent = 'SKY BANNER  ×' + chain.combo
  timer.style.transform = 'scaleX(' + Math.max(0, (chain.expires - drive.ticks) / windowTicks) + ')'
  bridgeCredit.toggleAttribute('hidden', drive.ticks >= run.creditUntil)
  drift.textContent =
    drive.ticks < nearUntil
      ? 'CLEAN PASS  +14% BOOST'
      : drive.drift && drive.driftDistance > 0 && drive.ticks >= chain.until
        ? 'DRIFT  ' + Math.round(drive.driftDistance) + ' M'
        : drive.ticks < chain.until
          ? chain.message
          : ''
  if (drive.ticks < drive.exitUntil && drive.skills.assist && drive.ticks >= chain.until)
    drift.textContent = 'CLEAN EXIT'
  gear.textContent = String(drive.gear)
  rpm.style.strokeDashoffset = String(1 - drive.rpm / 8000)
  needle.style.transform = 'rotate(' + Math.min(226, drive.speed * 3.6 * 0.705) + 'deg)'
  const power = drive.skills.burst ? drive.skills.burst / 2.7 : drive.skills.energy
  bar.style.transform = 'scaleX(' + power / 100 + ')'
  ability.classList.toggle('full', power === 100 || !!drive.skills.burst)
  ability.disabled = !drive.skills.burst && power < 100
  ability.querySelector('b')!.textContent = drive.skills.burst
    ? (touch ? 'CANCEL' : 'Q · CANCEL')
    : power === 100
      ? (touch ? 'TAP!' : 'READY')
      : Math.round(power) + '%'
  get('skip').hidden = launch.remaining <= 60
  const ready = launch.remaining
  document.body.classList.toggle('intro', ready > 107)
  if (ready > 0 && ready < 61) drift.textContent = ready <= 13 ? (touch ? 'GAS!' : 'PULSE  /  W') : 'ACCELERATE ON PULSE'
  countdown.textContent =
    ready > 107
      ? ''
      : ready
        ? String(Math.ceil(ready / 60))
        : !run.continuous && drive.ticks < 44
          ? 'GO!'
          : ''
  if (drive.ticks < drive.skills.until) drift.textContent = drive.skills.message
  if (!ready && drive.ticks < 44 && launch.perfect) drift.textContent = 'PERFECT LAUNCH'
  if (drive.wreck) drift.textContent = 'WRECKED'
  if (!drift.textContent && drive.speed > 12) {
    const jump = jumps.find((i) => i - drive.index > 14 && i - drive.index < 64)
    if (jump) drift.textContent = '↖  LEFT RAMP   /   ' + (jump - drive.index) * 2 + ' M'
  }
}
function frame(now: number) {
  if (quality === 'Auto' && mode === 'start' && !dirty && now - last < 32) {
    requestAnimationFrame(frame)
    return
  }
  const elapsed = T.MathUtils.clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (document.hidden) return requestAnimationFrame(frame)
  if (mode !== 'playing' && mode !== 'start' && mode !== 'finishCam' && !dirty) {
    requestAnimationFrame(frame)
    return
  }
  dirty = false
  if (quality === 'Auto' && mode === 'playing' && !launch.remaining && resolution.sample(elapsed)) resize()
  const { chain } = run
  if (mode === 'playing') acc += raceTime.advance(elapsed)
  const stepped = acc >= dt
  while (acc >= dt) {
    acc -= dt
    if (mode !== 'playing') continue
    const turn = input.sampleTurn()
    if (launch.remaining) {
      launch.step(input.gas)
      if (launch.perfect) drive.skills.assist = 35
      if (sound && sfx) audio?.count(launch.remaining)
      continue
    }
    if (run.ambient) traffic.before(drive)
    if (run.racing) rivals.before(drive, run.name === 'monsoon' ? drive.surfaceGrip : 1)
    drive.step(input.gas, input.brake, turn, input.drift, input.nitro, touch)
    if (run.ambient) traffic.after(drive, chase.camera)
    if (run.racing) rivals.after(drive)
    if (drive.shock) car.markImpact(drive)
    impactFlash = Math.max(drive.shock, impactFlash * 0.84)
    const lastCombo = chain.combo
    run.step(drive)
    drive.skills.flow(drive, chain.combo)
    if (sound && sfx)
      audio?.step(
        drive,
        chain.flight,
        chain.flight ? (drive.ticks - chain.launched) / chain.duration : 0,
        light,
        run.ambient ? traffic : undefined,
        chain.combo !== lastCombo ? chain.combo : 0,
      )
    chase.step(drive, reducedMotion.matches)
    effects.step(drive, high, wetness(light))
    if (run.name !== 'attack' && !reducedMotion.matches && !drive.finished && raceTime.trigger(drive)) {
      acc = dt * 0.999
      break
    }
    if (drive.finished) {
      finishTime = 0
      screen(reducedMotion.matches || run.continuous ? 'finished' : 'finishCam')
      break
    }
  }
  if (mode === 'playing' && stepped) updateHUD()
  const alpha = mode === 'playing' || mode === 'paused' ? acc / dt : 1
  if (mode === 'start' && !shop?.dialog.open && !reducedMotion.matches) lobbyTime += elapsed
  const wet = wetRoad(light)
  car.update(drive, alpha, input.drift || input.brake, wet, chase.surge)
  if (shop?.dialog.open) {
    shop.update(elapsed)
    car.reflect(renderer, shop.stage, frames++, high, false)
    renderer.render(shop.stage, chase.camera)
    requestAnimationFrame(frame)
    return
  }
  const finishing = mode === 'finishCam' || (mode === 'finished' && finishTime > 0)
  if (mode === 'finishCam') {
    finishTime += elapsed
    if (finishTime >= 3.65) screen('finished')
  }
  if (finishing) {
    const travel = Math.min(19, drive.speed * 0.48) * (1 - Math.exp(-1.05 * finishTime))
    const i = Math.floor(travel / 2)
    const a = road[wrap(drive.index + i)],
      b = road[wrap(drive.index + i + 1)]
    car.root.position.lerpVectors(a.at(finishOffset), b.at(finishOffset), travel / 2 - i)
    car.root.rotation.y = a.yaw
    for (const w of car.wheels) w.rotation.x -= travel / tune.radius
  }
  if (!finishing) effects.render(drive, chase)
  chase.update(
    drive,
    alpha,
    mode === 'paused' ? 0 : elapsed,
    mode === 'start',
    snap,
    lobbyTime,
    launch.remaining ? launch.remaining + 1 - alpha : 0,
  )
  if (finishing) chase.finish(car.root, finishTime, finishSide)
  const bridge = chase.bridgeIntro
  lights(launch.remaining, mode === 'start' || run.continuous)
  snap = false
  const x = Math.sin(chase.heading),
    z = Math.cos(chase.heading)
  for (const [i, c] of cars.entries()) {
    if (!c) continue
    if (finishing || bridge || !field[i].body.isEnabled()) {
      c.root.visible = false
      continue
    }
    c.update(alpha, chase.camera.position, high)
    const dx = c.root.position.x - car.root.position.x,
      dz = c.root.position.z - car.root.position.z
    const behind = dx * x + dz * z
    // A rear-end collision can put the chase camera inside the other vehicle.
    c.root.visible =
      mode === 'start' ||
      behind < 2 ||
      behind > chase.distance + field[i].length / 2 ||
      Math.abs(dx * z - dz * x) > field[i].width / 2 + 0.52
  }
  headlights.intensity = light === 2 ? 115 : light ? 53 : 0
  const lobby = mode === 'start'
  const tick = Math.max(0, drive.ticks - 1 + alpha)
  const visualTime = lobby ? lobbyTime : tick / 60 + (finishing ? finishTime : 0)
  updateTram(visualTime, chase.camera.position, high)
  world.update(
    bridge ? chase.camera.position : car.root.position,
    visualTime,
    high,
    light,
    lobby,
    bridge ? 1030 : drive.index,
  )
  droplets(visualTime, light, drive.speed, high)
  updateDisplays(chain, tick, light >= 4 ? 1.6 : 1, chase.surge, finishing)
  if (!bridge) car.reflect(renderer, scene, frames++, high, wet)
  world.reflect(
    renderer,
    scene,
    chase.camera,
    car.root.position.y,
    frames,
    lobby ? 0.89 : high && !bridge ? wetness(light) * 0.91 : 0,
    high,
  )
  document.body.classList.toggle('bursting', chase.surge > 0 && mode === 'playing')
  renderer.render(scene, chase.camera)
  requestAnimationFrame(frame)
}
// Show the real lobby while the remaining vehicles and shaders warm up.
selectEvent()
const startLabel = action.textContent
action.textContent = 'Preparing…'
fleet.visible = false
last = performance.now()
frame(last)
progress(4, 'Preparing shaders…')
const loader = get('loading')
loader.classList.add('reveal')
await new Promise(requestAnimationFrame)
const reveal = Promise.allSettled(get('loadTitle').getAnimations().map((animation) => animation.finished))
loadSounds(false)
await distant
await renderer.compileAsync(fleet, chase.camera, scene)
fleet.visible = true
await reveal
progress(5, 'Ready')
action.textContent = startLabel
action.disabled = false
