import { progress } from './boot.ts'
import { Launch } from './skills.ts'
import { lens, weather, wetRoad } from './weather.ts'
import { artwork } from './art.ts'
import { displays, startLights } from './displays.ts'
import { SkyChain, windowTicks } from './skychain.ts'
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
import { trafficModel, tram } from './fleet.ts'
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
const clock = (ticks: number) => new Date((ticks * 1000) / 60).toISOString().slice(14, 23)
const keys = new Set<string>()
const scene = new T.Scene()
const chase = new Chase()
const renderer = new T.WebGLRenderer({
  canvas: get('game'),
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.shadowMap.enabled = true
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
let light = 0
get('light').onclick = () => {
  car.sampled = -999
  light = (light + 1) % weather.length
  drive.surfaceGrip = light === 4 ? 0.88 : wetRoad(light) ? 0.94 : light === 5 ? 0.96 : 1
  get('light').textContent = weather[light]
  dirty = true
}
let high = true
get('quality').onclick = () => {
  high = !high
  get('quality').textContent = 'Graphics · ' + (high ? 'High' : 'Low')
  renderer.shadowMap.enabled = high
  resize()
}
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.02
let dirty = true
function resize() {
  dirty = true
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, (high ? 1920 : 1152) / innerWidth))
  renderer.setSize(innerWidth, innerHeight, false)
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
let chain = new SkyChain()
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
  drift = get('drift'),
  lines = get('lines')
for (let i = 0; i < 36; i++) {
  const streak = document.createElement('span')
  streak.style.transform = 'rotate(' + (i * 10 + Math.random() * 5) + 'deg)'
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
      if ((c.position.distanceToSquared(drive.position) < 100 ** 2) !== near) return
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
  chain.event(e, d.driftDistance)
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
function screen(next: string) {
  document.body.dataset.mode = mode = next
  dirty = true
  keys.clear()
  drive.stuck = 0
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
  get('total').textContent =
    next === 'finished' ? 'P' + rivals.rank + ' / 4 · City ' + chain.percent + '% taken over' : ''
  if (next === 'start') {
    get('tag').textContent = 'TAKE OVER THE CITY'
    get('result').textContent = ''
    action.textContent = 'Start race'
    return
  }
  get('tag').textContent = next === 'paused' ? 'RACE PAUSED' : 'CIRCUIT COMPLETE'
  get('result').textContent = clock(drive.ticks)
  action.textContent = next === 'paused' ? 'Resume' : 'Race again'
}
function start(next = 'playing') {
  chain = new SkyChain()
  acc = 0
  impactFlash = 0
  drive.spec = models[car.model]
  drive.restart()
  traffic.reset()
  rivals.reset()
  raceTime.reset()
  nearUntil = 0
  effects.reset()
  launch = new Launch()
  car.sampled = -999
  if ((mode !== 'start' || reducedMotion.matches) && next === 'playing') launch.skip()
  snap = true
  if (next === 'playing') updateHUD()
  screen(next)
  if (next === 'start') lobbyTime = 0
  if (next === 'playing' && sound && sfx) {
    audio?.reset()
    audio?.count(launch.remaining)
  }
}
action.onclick = () => (mode === 'paused' ? screen('playing') : start())
get('restart').onclick = () => start()
get('edit').onclick = () => start('start')
progress(3, 'Loading surfaces…')
await Promise.all([surfaces, world.grassReady])
T.DefaultLoadingManager.onProgress = undefined
T.DefaultLoadingManager.onLoad = () => {
  dirty = true
  car.sampled = -999
}
progress(4, 'Preparing shaders…')
const distant = loadCars(false)
car.root.visible = false
renderer.setRenderTarget(car.probe.renderTarget as T.WebGLCubeRenderTarget)
renderer.compile(car.flares[0], chase.camera, scene)
renderer.setRenderTarget(null)
car.root.visible = true
await renderer.compileAsync(fleet, chase.camera, scene)
loadSounds(false)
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
    fullMap(get('route') as HTMLCanvasElement, drive, chain)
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
  ability = get('ability')
window.addEventListener('keydown', (e) => {
  if (action.disabled || e.repeat || shop?.dialog.open) return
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
    if (mode === 'playing' || mode === 'paused') screen(mode === 'paused' ? 'playing' : 'paused')
    return
  }
  if (mode !== 'playing') return
  if (e.code === 'KeyC' || e.code === 'KeyV') {
    if (e.code === 'KeyC') {
      chase.mode = (chase.mode + 1) % 3
      chase.cinema = false
    } else chase.cinema = !chase.cinema
    document.body.classList.toggle('cinema', chase.cinema)
  }
  if (e.code === 'Enter' && launch.remaining) launch.skip()
  if (e.code === 'KeyQ' && !launch.remaining && !drive.wreck) {
    if (drive.skills.burst) drive.skills.burst = 0
    else if (!drive.movingBackward && !held('S', 'Down') && drive.skills.activate() && sound && sfx)
      audio?.burst()
  }
  if (e.code === 'KeyR' && !launch.remaining) drive.recover()
  keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
document.addEventListener('visibilitychange', () => {
  last = performance.now()
  if (document.hidden && mode === 'playing') screen('paused')
})
window.addEventListener('blur', () => {
  if (atlas.open) resumeMap = false
  if (mode === 'playing') screen('paused')
  if (mode === 'finishCam') screen('finished')
})
drive.onRecover = () => {
  raceTime.reset()
  chain.recover()
  nearUntil = impactFlash = 0
  effects.reset()
  keys.delete('Space')
  keys.delete('ShiftLeft')
  keys.delete('ShiftRight')
  for (const car of field) {
    car.near = false
    car.previousGap = Infinity
  }
  snap = true
}
const held = (key: string, arrow: string) => keys.has('Key' + key) || keys.has('Arrow' + arrow)
function updateHUD() {
  if (!chase.cinema) minimap(map, drive, traffic, rivals)
  const distance = wrap(gates[drive.nextGate] - drive.index) * 2
  get('distance').textContent = distance + ' M'
  get('sector').style.transform = 'scaleX(' + Math.max(0, 1 - distance / 566) + ')'
  get('impact').style.opacity = String(reducedMotion.matches ? 0 : impactFlash)
  const rush = Math.min(1, Math.max(0, drive.speed - 30) / 49 + drive.boost * 0.4)
  edges.style.opacity = high ? String(rush) : '0'
  speed.textContent = String(Math.round(drive.speed * 3.6))
  gate.textContent = '0' + (drive.nextGate + 1) + ' / 08'
  time.textContent = clock(drive.ticks)
  charge.style.transform = 'scaleX(' + drive.charge + ')'
  const boost = drive.stages
  nitro.dataset.stage = String(boost.stage)
  stage.textContent = boost.primed
    ? 'TAP SHIFT'
    : boost.pulse
      ? 'II · RELEASE'
      : boost.perfect
        ? 'III · PERFECT'
        : ['NITRO', 'I · NITRO', 'II · SURGE', 'III · MAX'][boost.stage]
  const passed = drive.ticks < rivals.passUntil
  position.textContent = (passed ? '+' + rivals.placesGained + '  P' : 'POS  ') + rivals.rank + ' / 4'
  position.classList.toggle('passed', passed)
  lines.classList.toggle('running', rush > 0)
  lines.style.opacity = String(rush * (0.34 + drive.boost * 0.66))
  percent.textContent = chain.percent + '%'
  zones.style.width = chain.percent + '%'
  combo.hidden = !chain.combo
  combo.firstElementChild!.textContent = 'SKYCHAIN  ×' + chain.combo
  timer.style.transform = 'scaleX(' + Math.max(0, (chain.expires - drive.ticks) / windowTicks) + ')'
  drift.textContent =
    drive.ticks < nearUntil
      ? 'CLEAN PASS  +14% NITRO'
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
  ability.querySelector('b')!.textContent = drive.skills.burst
    ? 'Q · CANCEL'
    : power === 100
      ? 'READY'
      : Math.round(power) + '%'
  get('skip').hidden = launch.remaining <= 60
  const ready = launch.remaining
  document.body.classList.toggle('intro', ready > 107)
  if (ready > 0 && ready < 61) drift.textContent = ready <= 13 ? 'PULSE  /  W' : 'ACCELERATE ON PULSE'
  countdown.textContent =
    ready > 107 ? '' : ready ? String(Math.ceil(ready / 60)) : drive.ticks < 44 ? 'GO!' : ''
  if (drive.ticks < drive.skills.until) drift.textContent = drive.skills.message
  if (!ready && drive.ticks < 44 && launch.perfect) drift.textContent = 'PERFECT LAUNCH'
  if (drive.wreck) drift.textContent = 'WRECKED'
  if (!drift.textContent && drive.speed > 12) {
    const jump = jumps.find((i) => i - drive.index > 14 && i - drive.index < 64)
    if (jump) drift.textContent = '↖  LEFT RAMP   /   ' + (jump - drive.index) * 2 + ' M'
  }
}
function frame(now: number) {
  const elapsed = T.MathUtils.clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (document.hidden) return requestAnimationFrame(frame)
  if (mode !== 'playing' && mode !== 'start' && mode !== 'finishCam' && !dirty) {
    requestAnimationFrame(frame)
    return
  }
  dirty = false
  acc += mode === 'playing' ? raceTime.advance(elapsed) : elapsed
  const stepped = acc >= dt
  while (acc >= dt) {
    acc -= dt
    if (mode !== 'playing') continue
    if (launch.remaining) {
      launch.step(held('W', 'Up'))
      if (launch.perfect) drive.skills.assist = 35
      if (sound && sfx) audio?.count(launch.remaining)
      continue
    }
    traffic.before(drive)
    rivals.before(drive)
    drive.step(
      held('W', 'Up'),
      held('S', 'Down'),
      +held('D', 'Right') - +held('A', 'Left'),
      keys.has('Space'),
      keys.has('ShiftLeft') || keys.has('ShiftRight'),
    )
    traffic.after(drive, chase.camera)
    rivals.after(drive)
    if (drive.shock) car.markImpact(drive)
    impactFlash = Math.max(drive.shock, impactFlash * 0.84)
    const lastCombo = chain.combo
    chain.step(drive.ticks, drive.index, drive.impact)
    drive.skills.flow(drive, chain.combo)
    if (sound && sfx)
      audio?.step(
        drive,
        chain.flight,
        chain.flight ? (drive.ticks - chain.launched) / chain.duration : 0,
        light,
        traffic,
        chain.combo !== lastCombo ? chain.combo : 0,
      )
    effects.step(drive, high, wetRoad(light))
    if (!reducedMotion.matches && !drive.finished && raceTime.trigger(drive)) {
      acc = dt * 0.999
      break
    }
    if (drive.finished) {
      finishTime = 0
      screen(reducedMotion.matches ? 'finished' : 'finishCam')
      break
    }
  }
  if (mode === 'playing' && stepped) updateHUD()
  const alpha = mode === 'playing' ? acc / dt : 1
  if (mode === 'start' && !shop?.dialog.open && !reducedMotion.matches) lobbyTime += elapsed
  const wet = wetRoad(light)
  car.update(drive, alpha, keys.has('Space') || held('S', 'Down'), wet, drive.skills.pulse)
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
  if (!finishing) effects.render(drive)
  chase.update(
    drive,
    alpha,
    elapsed,
    mode === 'start',
    snap,
    lobbyTime,
    launch.remaining ? launch.remaining + 1 - alpha : 0,
  )
  if (finishing) chase.finish(car.root, finishTime, finishSide)
  lights(launch.remaining, mode === 'start')
  snap = false
  const x = Math.sin(chase.heading),
    z = Math.cos(chase.heading)
  for (const [i, c] of cars.entries()) {
    if (!c) continue
    if (i >= traffic.cars.length && !field[i].body.isEnabled()) {
      c.root.visible = false
      continue
    }
    c.update(alpha, chase.camera.position, high)
    const dx = c.root.position.x - car.root.position.x,
      dz = c.root.position.z - car.root.position.z
    const behind = dx * x + dz * z
    // A rear-end collision can put the chase camera inside the other vehicle.
    c.root.visible =
      !finishing &&
      (mode === 'start' ||
        behind < 2 ||
        behind > chase.distance + field[i].length / 2 ||
        Math.abs(dx * z - dz * x) > field[i].width / 2 + 0.52)
  }
  headlights.intensity = light === 2 ? 115 : light ? 53 : 0
  const lobby = mode === 'start'
  const tick = Math.max(0, drive.ticks - 1 + alpha)
  const visualTime = lobby ? lobbyTime : tick / 60 + (finishing ? finishTime : 0)
  updateTram(visualTime, chase.camera.position, high)
  world.update(car.root.position, visualTime, high, light, lobby, drive.index)
  droplets(visualTime, light, drive.speed, high)
  updateDisplays(chain, tick, light >= 4 ? 1.6 : 1, drive.skills.pulse, finishing)
  car.reflect(renderer, scene, frames++, high, wet)
  world.reflect(
    renderer,
    scene,
    chase.camera,
    car.root.position.y,
    frames,
    lobby ? 0.89 : wet && high ? 0.84 : 0,
    high,
  )
  document.body.classList.toggle('bursting', drive.skills.burst > 0 && mode === 'playing')
  renderer.render(scene, chase.camera)
  requestAnimationFrame(frame)
}
last = performance.now()
frame(last)
await distant
progress(5, 'Ready')
await new Promise(requestAnimationFrame)
action.textContent = 'Start race'
action.disabled = false
