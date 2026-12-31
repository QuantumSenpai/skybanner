import * as T from 'three'
import type { Car } from './car.ts'
import { models } from './drive.ts'

export function garage(car: Car, race: T.Scene, camera: T.PerspectiveCamera) {
  const dialog = document.querySelector<HTMLDialogElement>('#garage')!
  const stage = new T.Scene()
  stage.background = new T.Color(0x0a1119)
  const wall = new T.TextureLoader().load('/surfaces/concrete_wall_004.jpg')
  wall.colorSpace = T.SRGBColorSpace
  wall.wrapS = wall.wrapT = T.RepeatWrapping
  wall.repeat.set(5, 5)
  const floor = new T.Mesh(
    new T.CircleGeometry(16, 96),
    new T.MeshStandardMaterial({ map: wall, color: 0x414f5a, roughness: 0.46 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.012
  stage.add(floor)
  const ring = (r: number, width: number, h: number, color: number) => {
    const band = new T.Mesh(
      new T.RingGeometry(r, r + width, 128),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    )
    band.rotation.x = Math.PI / 2
    band.position.y = h
    stage.add(band)
  }
  ring(3.14, 0.022, 0, 0xc3ebff)
  ring(3.22, 0.075, 0, 0x263139)
  ring(3.73, 0.009, 0, 0x546b77)
  ring(2.7, 0.45, 4.2, 0xffffff)
  const panels = new T.MeshStandardMaterial({ color: 0x64727e, map: wall })
  const bar = new T.BoxGeometry()
  const strip = new T.MeshBasicMaterial({ color: 0xd0f5ff })
  for (let i = 0; i < 24; i++) {
    const bay = new T.Group()
    bay.rotation.y = (i * Math.PI) / 12
    const panel = new T.Mesh(bar, panels)
    panel.position.set(0, 3, -9)
    panel.scale.set(2.32, 6, 0.11)
    const light = new T.Mesh(bar, strip)
    light.position.set(-1.17, 1.9, -8.88)
    light.scale.set(0.038, 2.6, 0.085)
    light.rotation.z = -0.35
    bay.add(panel, light)
    stage.add(bay)
  }
  stage.add(new T.HemisphereLight(0xe6f3ff, 0x675959, 1.1))
  for (const s of [-1, 1]) {
    const light = new T.PointLight(s > 0 ? 0xffe9d2 : 0xaedbff, 76, 14)
    light.position.set(s * 2.8, 3.1, s * 2)
    stage.add(light)
  }
  const plate = dialog.querySelector<HTMLInputElement>('#plate')!
  const paint = dialog.querySelector('input[type=color]') as HTMLInputElement
  const rotate = dialog.querySelector('input[type=range]') as HTMLInputElement
  const fleet = dialog.querySelector('#fleet')!
  const colors = dialog.querySelector('#colors')!
  const stats = dialog.querySelectorAll('meter')
  const opener = document.querySelector<HTMLButtonElement>('#openGarage')!
  let angle = 0,
    target = 0,
    model = 0
  function apply() {
    car.configure(model, paint.value, plate.value.trim())
    const spec = models[model]
    opener.querySelector('strong')!.textContent = spec.name
    dialog.querySelector('#spec')!.textContent = spec.type + '   /   ' + spec.engine
    for (const [i, value] of [Math.round(spec.speed), spec.acceleration, spec.grip].entries()) {
      const stat = stats[i]
      stat.value = value
      stat.previousElementSibling!.textContent = String(value)
    }
    for (const [i, b] of Array.from(fleet.children).entries())
      b.setAttribute('aria-pressed', String(i === model))
    for (const b of colors.children)
      b.setAttribute('aria-pressed', String(b.getAttribute('data-color') === paint.value))
  }
  for (const [i, spec] of models.entries()) {
    const b = document.createElement('button')
    b.textContent = spec.name
    b.onclick = () => {
      model = i
      apply()
    }
    fleet.append(b)
  }
  for (const [name, color] of Object.entries({
    Solar: '#ffac12',
    Pearl: '#ecf1f2',
    Graphite: '#35373d',
    Vermilion: '#ee261c',
    Cobalt: '#195eff',
    Jade: '#009c76',
  })) {
    const b = document.createElement('button')
    b.style.backgroundColor = color
    b.dataset.color = color
    b.setAttribute('aria-label', name)
    b.onclick = () => {
      paint.value = color
      apply()
    }
    colors.append(b)
  }
  paint.oninput = apply
  plate.oninput = () => {
    plate.value = plate.value
      .toUpperCase()
      .replace(/[^A-Z0-9 -]/g, '')
      .slice(0, 10)
    apply()
  }
  rotate.oninput = () => {
    target = +rotate.value
    angle = target + ((((angle - target) % 360) + 540) % 360) - 180
  }
  let lastX = 0
  const drag = dialog.querySelector<HTMLElement>('#turntable')!
  drag.onpointerdown = (e) => {
    lastX = e.clientX
    drag.setPointerCapture(e.pointerId)
  }
  drag.onpointermove = (e) => {
    if (!drag.hasPointerCapture(e.pointerId)) return
    target -= (e.clientX - lastX) * 0.38
    lastX = e.clientX
    rotate.value = String((((target % 360) + 540) % 360) - 180)
  }
  apply()
  function open() {
    dialog.showModal()
    fleet.querySelector<HTMLButtonElement>('[aria-pressed="true"]')!.focus()
    stage.add(car.root)
    car.sampled = -999
    angle = target = -36
    rotate.value = '-36'
  }
  dialog.querySelector('button#done')!.addEventListener('click', () => dialog.close())
  dialog.onclose = () => {
    race.add(car.root)
    opener.focus({ preventScroll: true })
    car.sampled = -999
  }
  return {
    open,
    dialog,
    stage,
    update(delta: number) {
      angle = T.MathUtils.damp(angle, target, 15, delta)
      const a = T.MathUtils.degToRad(angle),
        wide = camera.aspect > 1.14
      car.root.position.set(0, 0, 0)
      car.root.rotation.set(0, 0, 0)
      stage.environment = race.environment
      const distance = 7.55
      const width = wide ? 9.55 : 5.9
      camera.fov = Math.max(
        wide ? 39 : 51,
        T.MathUtils.radToDeg(2 * Math.atan(width / (2 * distance * camera.aspect))),
      )
      camera.updateProjectionMatrix()
      camera.position.set(Math.sin(a) * distance, 1.33, Math.cos(a) * distance)
      camera.lookAt(0, 0.68, 0)
      if (wide) camera.setViewOffset(camera.aspect, 1, -0.17 * camera.aspect, 0, camera.aspect, 1)
      else camera.setViewOffset(camera.aspect, 1, 0, 0.093, camera.aspect, 1)
    },
  }
}
