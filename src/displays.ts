import * as T from 'three'
import { jumpAt, crest, road, wrap } from './circuit.ts'
import { sites, type SkyChain } from './skychain.ts'

function drones(art: T.Material) {
  const tow = new T.Group()
  const shell = new T.MeshStandardMaterial({ color: 0x273443, roughness: 0.29, metalness: 0.65 })
  const gold = new T.MeshStandardMaterial({ color: 0xffb723, roughness: 0.27, metalness: 0.42 })
  const cyan = new T.MeshBasicMaterial({ color: 0x64ffff })
  const red = new T.MeshBasicMaterial({ color: 0xff4141 })
  const cloth = new T.PlaneGeometry(4, 2, 40, 4)
  tow.add(new T.Mesh(cloth, art))
  const rig = new T.Group()
  tow.add(rig)
  const rotors: T.Mesh[] = []
  const cube = new T.BoxGeometry()
  function bar(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const obj = new T.Mesh(cube, m)
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    parent.add(obj)
    return obj
  }
  const fleet = [-1, 0, 1].map((s) => {
    const body = new T.Group()
    rig.add(body)
    const hull = new T.Mesh(new T.SphereGeometry(1, 20, 10), gold)
    hull.scale.set(0.39, 0.139, 0.237)
    body.add(hull)
    bar(body, shell, 0, -0.092, 0, 0.44, 0.139, 0.27)
    bar(body, cyan, 0, -0.092, 0.143, 0.296, 0.037, 0.032)
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        bar(body, shell, x * 0.32, 0, z * 0.175, 0.721, 0.066, 0.068).rotation.y = -x * z * 0.51
        const motor = new T.Mesh(new T.CylinderGeometry(0.097, 0.077, 0.18, 10), shell)
        motor.position.set(0.59 * x, 0, z * 0.33)
        body.add(motor)
        const prop = bar(body, shell, 0.59 * x, 0.117, z * 0.33, 0.61, 0.018, 0.055)
        rotors.push(prop)
        const ring = new T.Mesh(new T.TorusGeometry(0.319, 0.014, 5, 32), gold)
        ring.position.copy(prop.position)
        ring.rotation.x = Math.PI / 2
        body.add(ring)
        bar(body, x < 0 ? red : cyan, 0.59 * x, -0.095, z * 0.33, 0.12, 0.04, 0.112)
      }
    const lines = [-1, 1].map((a) => {
      const x = s ? 1.28 * s + 0.31 * a : 0.43 * a,
        end = s ? 1.27 * s + 0.61 * a : 1.82 * a
      const cord = bar(rig, shell, (x + end) / 2, 1.27, 0, 0.012, Math.hypot(0.54, x - end), 0.012)
      cord.rotation.z = Math.atan2(end - x, 0.54)
      return cord
    })
    return { s, body, lines }
  })
  const captions = ['KEEP GOING', 'GREAT FLOW'].map((text) => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 64
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#101a27'
    ctx.fillRect(0, 0, 512, 64)
    ctx.fillStyle = '#ffd239'
    ctx.font = 'italic 900 46px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 50)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const tag = new T.Mesh(
      new T.PlaneGeometry(2.6, 0.325),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    )
    tag.position.y = -1.17
    tow.add(tag)
    return tag
  })
  return {
    tow,
    update(t: number, hero: boolean, aspect: number, fov: number, wind: number) {
      const u = 2 * t - 1,
        depth = 7 - 2 * Math.sin(t * Math.PI),
        h = depth * Math.tan((fov * Math.PI) / 360)
      const scale = h * Math.min(aspect / 1.24, 1) * (hero ? 0.172 : 0.133)
      tow.position.set(
        (u * 0.52 + 0.48 * u ** 3) * (aspect * h + scale * 3),
        h * (0.616 + 0.022 * Math.cos(t * 6)),
        -depth,
      )
      tow.scale.setScalar(scale)
      tow.rotation.z = 0.034 * Math.sin(t * 11) * wind
      captions[0].visible = !hero
      captions[1].visible = hero
      for (const { s, body, lines } of fleet) {
        body.visible = !!s === hero
        for (const cord of lines) cord.visible = body.visible
        body.position.set(s * 1.28, 1.568 + 0.03 * Math.sin(15 * t + s), 0)
        body.rotation.set(0.31 + 0.14 * Math.sin(t * 8), 0.22 * Math.cos(t * 4), -0.13 * u * wind)
      }
      for (const p of rotors) p.rotation.y = t * 522
      const vertices = cloth.attributes.position
      for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i),
          y = vertices.getY(i)
        vertices.setZ(i, 0.065 * (1 - y) * wind * Math.sin(4 * x + y * 2 - t * 28))
      }
      vertices.needsUpdate = true
    },
  }
}

export function displays(scene: T.Scene, camera: T.PerspectiveCamera, art: T.MeshBasicMaterial) {
  const steel = new T.MeshStandardMaterial({ color: 0x202936, metalness: 0.45 })
  const trim = new T.MeshBasicMaterial({ color: 0xffcb22 })
  const blank = document.createElement('canvas')
  blank.width = 512
  blank.height = 256
  const ctx = blank.getContext('2d')!
  ctx.fillStyle = '#172940'
  ctx.fillRect(0, 0, 512, 256)
  ctx.transform(1, 0, -0.25, 1, 0, 0)
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i < 9 ? '#243a51' : '#e89a19'
    ctx.fillRect(56 * i, 0, 28, 256)
  }
  ctx.fillStyle = '#eff5ff'
  ctx.font = '900 75px sans-serif'
  ctx.fillText('SKY BANNER', 76, 147, 395)
  ctx.font = 'bold 24px sans-serif'
  ctx.fillStyle = '#ffce17'
  ctx.fillText('DRIFT   /   NEAR MISS', 82, 190)
  const map = new T.CanvasTexture(blank)
  map.colorSpace = T.SRGBColorSpace
  const idle = new T.MeshBasicMaterial({ map, toneMapped: false })
  const cube = new T.BoxGeometry()
  const panel = new T.PlaneGeometry(2, 1)
  const dots = document.createElement('canvas')
  dots.width = 512
  dots.height = 256
  const pixels = dots.getContext('2d')!
  pixels.fillStyle = '#061123'
  for (let y = 0; y < 256; y += 4) pixels.fillRect(0, y, 512, 1)
  const scan = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(dots),
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  })
  const reveals = Array.from({ length: 10 }, () => {
    const material = art.clone()
    material.transparent = true
    return { material, start: -1 }
  })
  const boards = [{ index: 10, side: 1, zone: -1 }, ...sites].map(({ index, side, zone }) => {
    const grid = zone === -1
    const r = road[index],
      group = new T.Group()
    const bridge = index >= 1000 && index < 1400
    const led = bridge || (!grid && zone % 3 === 1)
    const h = grid ? 4.25 : bridge ? 2.35 : led ? 3 : 4
    group.position.copy(r.at(side * (r.half + (bridge ? 1.68 : led ? 5.5 : 6)), led ? 3.4 : 5.5))
    group.rotation.y = r.yaw - side * (bridge ? 1.05 : 0.53)
    const box = (mat: T.Material, w: number, height: number, d: number, y: number, z: number) => {
      const m = new T.Mesh(cube, mat)
      m.scale.set(w, height, d)
      m.position.set(0, y, z)
      group.add(m)
      return m
    }
    if (!bridge) box(steel, 0.44, 6, 0.38, -3, -0.34)
    box(steel, 2 * h + 0.4, h + 0.42, 0.31, 0, -0.18)
    const rail = box(trim, 2 * h, 0.092, 0.08, -0.5 * h - 0.1, 0)
    const face = new T.Mesh(panel, art)
    const backing = new T.Mesh(panel, idle)
    backing.scale.setScalar(h)
    backing.position.z = -0.012
    group.add(backing)
    face.scale.setScalar(h)
    group.add(face)
    if (led) {
      const matrix = new T.Mesh(panel, scan)
      matrix.position.z = 0.014
      matrix.scale.copy(face.scale)
      group.add(matrix)
      for (const s of [-1, 1]) box(trim, 0.08, h, 0.08, 0, 0).position.x = s * (h + 0.1)
    }
    scene.add(group)
    const paint = new T.Mesh(panel, art)
    const j = wrap(index + 9),
      lane = road[j]
    paint.position.copy(lane.at(lane.lanes[side < 0 ? 1 : 4], 0.046))
    paint.scale.set(lane.half * 0.31, lane.half * 0.31, 1)
    const slope = (road[wrap(j + 1)].p.y - road[wrap(j - 1)].p.y) / 4
    paint.rotation.set(slope - Math.PI / 2, lane.yaw, 0, 'YXZ')
    paint.rotateY(-lane.bank)
    scene.add(paint)
    return { group, face, rail, backing, paint, zone, j }
  })
  const flight = drones(art)
  scene.add(camera)
  camera.add(flight.tow)
  return (chain: SkyChain, ticks: number, wind = 1, pulse = 0, finishing = false) => {
    trim.color.setRGB(1 - pulse, 0.63 + 0.37 * pulse, 0.018 + 2 * pulse)
    reveals.forEach((r, i) => {
      if (!chain.lit.has(i)) {
        r.start = -1
        return
      }
      if (r.start < 0) r.start = ticks
      r.material.map = art.map
      r.material.opacity = T.MathUtils.smoothstep(ticks - r.start, 0, 22)
    })
    for (const { group, face, rail, backing, paint, zone, j } of boards) {
      const active = zone < 0 || chain.lit.has(zone)
      group.visible = group.position.distanceToSquared(camera.position) < 320 ** 2
      if (!group.visible) {
        paint.visible = false
        continue
      }
      const revealing = active && zone >= 0 && reveals[zone].material.opacity < 1
      backing.visible = revealing
      face.material = active ? (revealing ? reveals[zone].material : art) : idle
      paint.material = face.material
      rail.material = active ? trim : steel
      paint.visible = group.visible && active && zone >= 0 && Math.abs(j - crest) > 24 && !jumpAt(j)
    }
    flight.tow.visible = !!chain.flight && !finishing
    if (chain.flight)
      flight.update(
        T.MathUtils.clamp((ticks - chain.launched) / chain.duration, 0, 1),
        chain.flight === 4,
        camera.aspect,
        camera.fov,
        wind,
      )
  }
}

export function startLights(scene: T.Scene) {
  const gantry = new T.Group()
  gantry.position.copy(road[7].p)
  gantry.rotation.y = road[7].yaw
  const steel = new T.MeshStandardMaterial({ color: 0x1b2534, roughness: 0.39, metalness: 0.52 })
  function part(x: number, y: number, w: number, h: number) {
    const obj = new T.Mesh(new T.BoxGeometry(w, h, 0.36), steel)
    obj.position.set(x, y, 0)
    gantry.add(obj)
  }
  for (const s of [-1, 1]) part(11.2 * s, 3.25, 0.26, 6.5)
  part(0, 6.6, 22.7, 0.28)
  part(0, 6.61, 5.35, 1.32)
  const lights = Array.from({ length: 5 }, (_, i) => {
    const led = new T.Mesh(new T.CircleGeometry(0.378, 32), new T.MeshBasicMaterial({ toneMapped: false }))
    led.position.set(i - 2, 6.6, 0.196)
    gantry.add(led)
    return led.material
  })
  scene.add(gantry)
  return (remaining: number, lobby: boolean) => {
    gantry.visible = !lobby
    lights.forEach((m, i) =>
      m.color.setHex(
        remaining === 0
          ? 0x34ff9b
          : remaining < 36
            ? 0xffad16
            : remaining < 156 - i * 22
              ? 0xff1a0d
              : 0x424355,
      ),
    )
  }
}
