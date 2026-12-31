import * as T from 'three'
import { road, transitOffset } from './circuit.ts'

export function frontage(station: boolean, style: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const c = canvas.getContext('2d')!
  const signs = [
    ['চা ঘর', 'CHA GHAR', '#155b52'],
    ['মিষ্টি', 'MISTI SWEETS', '#ac3031'],
    ['বইপাড়া', 'BOOK HOUSE', '#245382'],
    ['ফুল বাজার', 'FLOWER MARKET', '#b73d65'],
    ['হাওড়া', 'HOWRAH STATION', '#243356'],
  ]
  const [bn, en, color] = signs[style]
  c.fillStyle = ['#d3b480', '#c9917a', '#8aa6a5', '#b8af95', '#994936'][style]
  c.fillRect(0, 0, 768, 768)
  c.fillStyle = '#642e2333'
  for (let j = 0; j < 76; j++) {
    c.fillRect(0, j * 10, 768, 1)
    for (let x = (j % 2) * 10; x < 768; x += 20) c.fillRect(x, j * 10, 1, 10)
  }
  function arch(x: number, y: number, r: number, h: number) {
    c.beginPath()
    c.arc(x, y, r, Math.PI, 2 * Math.PI)
    c.lineTo(x + r, y + h)
    c.lineTo(x - r, y + h)
    c.closePath()
    const glass = c.createLinearGradient(0, y - r, 0, y + h)
    glass.addColorStop(0, '#101c1e')
    glass.addColorStop(0.55, '#53636a')
    glass.addColorStop(0.58, '#1d3034')
    glass.addColorStop(1, '#101b22')
    c.fillStyle = glass
    c.shadowColor = '#2c1b14a8'
    c.shadowBlur = 12
    c.shadowOffsetY = 10
    c.fill()
    c.strokeStyle = '#fee2b0'
    c.lineWidth = 12
    c.stroke()
    c.shadowColor = 'transparent'
    c.save()
    c.clip()
    c.lineWidth = 31
    c.strokeStyle = '#0d192bc9'
    c.stroke()
    c.restore()
    c.fillStyle = '#282e2c'
    c.fillRect(x - 2, y - r, 4, h + r)
    c.fillRect(x - r, y, 2 * r, 5)
    for (let n = 0; n < 5; n++) c.fillRect(x - r, y + 15 + n * 15, 2 * r, 2)
  }
  for (let n = 0; n < 4; n++) {
    arch(96 + n * 192, 134, 54, 110)
    if (!station) {
      const x = 96 + n * 192
      arch(x, 350, 54, 98)
      if ((style + n) % 3 === 1) {
        c.fillStyle = ['#325951', '#70443b', '#3a535d', '#406454'][style]
        c.fillRect(x - 49, 351, 98, 94)
        c.fillStyle = '#11232b99'
        for (let y = 355; y < 445; y += 8) c.fillRect(x - 45, y, 90, 4)
        c.fillRect(x - 3, 351, 6, 94)
      }
    }
  }
  if (station) {
    for (let n = 0; n < 3; n++) arch(128 + n * 256, 566, 102, 213)
  } else {
    c.fillStyle = '#273947'
    c.fillRect(0, 582, 768, 186)
    for (let n = 0; n < 4; n++) {
      const x = 192 * n
      c.fillStyle = '#82776b'
      c.fillRect(x, 590, 14, 178)
      if (style === 3) {
        for (let j = 0; j < 12; j++) {
          c.fillStyle = ['#f79b16', '#ffe690', '#d94142'][j % 3]
          c.fillRect(x + 19 + j * 14, 607, 10, 47 + 31 * Math.sin(j * 0.58) ** 2)
        }
      } else if ((n + style) % 3 === 0) {
        for (let y = 604; y < 768; y += 6) {
          c.fillStyle = '#656968'
          c.fillRect(x + 14, y, 178, 4)
        }
      } else {
        const shop = c.createLinearGradient(0, 609, 0, 765)
        shop.addColorStop(0, '#1e2121')
        shop.addColorStop(0.3, '#b9986c')
        shop.addColorStop(1, '#191b1b')
        c.fillStyle = shop
        c.fillRect(x + 21, 612, 159, 145)
        for (let j = 0; j < 56; j++) {
          c.fillStyle = ['#413227', '#7d5c42', '#a48857', '#553932'][(j * 7 + n + style) % 4]
          c.fillRect(x + 22 + 11 * (j % 14), 653 + ~~(j / 14) * 23, 9, 12 + (j % 7))
        }
        c.fillStyle = '#101817'
        for (let j = 0; j < 4; j++) c.fillRect(x + 17 + j * 55, 606, 5, 162)
        c.fillRect(x + 16, 722, 170, 46)
        c.fillStyle = '#ffe0a0'
        c.fillRect(x + 39, 627, 110, 4)
      }
    }
  }
  const y = station ? 287 : 485
  c.fillStyle = color
  c.fillRect(0, y, 768, 109)
  c.fillStyle = '#fff7db'
  c.textAlign = 'center'
  c.font = 'bold 58px sans-serif'
  c.fillText(bn, 180, y + 71, 300)
  c.font = 'bold 53px sans-serif'
  c.fillText(en, 540, y + 72, 392)
  for (const h of [0, 259, y, y + 109]) c.fillRect(0, h, 768, 10)
  for (const h of [0, 259, y + 109]) {
    const shade = c.createLinearGradient(0, h, 0, h + 67)
    shade.addColorStop(0, '#13191ecc')
    shade.addColorStop(1, '#140e0600')
    c.fillStyle = shade
    c.fillRect(0, h + 9, 768, 58)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const lit = document.createElement('canvas')
  lit.width = lit.height = 768
  const windows = lit.getContext('2d')!
  windows.fillStyle = '#ffdc9a'
  for (let i = 0; i < 4; i++) if ((i + style) % 3) windows.fillRect(51 + i * 192, 124, 90, 109)
  windows.fillStyle = '#b69760'
  windows.fillRect(0, y, 768, 105)
  const emissiveMap = new T.CanvasTexture(lit)
  emissiveMap.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map, emissiveMap })
}

// Both lines run outside the guardrails. Hide the turnaround beyond the visible district.
export function metro(scene: T.Scene) {
  const train = new T.Group()
  const shell = new T.MeshStandardMaterial({ color: 0xe5e8e4 })
  const stripe = new T.MeshLambertMaterial({ color: 0x1c61a1 })
  const glass = new T.MeshStandardMaterial({ color: 0x183549, metalness: 0.53 })
  const cube = new T.BoxGeometry()
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = new T.Mesh(cube, mat)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    train.add(m)
    return m
  }
  box(shell, 0, 1.87, 0, 2.84, 2.98, 14.5)
  box(glass, 0, 2.12, 0, 2.88, 1.15, 14.56)
  box(stripe, 0, 0.95, 0, 2.91, 0.36, 14.63)
  box(glass, 0, 0.29, 0, 2.35, 0.55, 13.35)
  box(shell, 0, 3.42, 0, 3, 0.23, 14.8)
  for (let i = -7; i <= 7; i += 2) box(shell, 0, 2.13, i, 2.96, 1.2, 0.17)
  for (const s of [-1, 1]) {
    box(shell, 0, 1.77, s * 5, 2.99, 2.64, 1.24)
    box(glass, 0, 2.05, s * 5, 3.02, 1.1, 0.93)
    box(shell, 0, 1, s * 7.35, 0.48, 0.48, 0.12)
  }
  const cars = Array.from({ length: 4 }, () => train.clone())
  scene.add(...cars)
  return (time: number, p: T.Vector3) => {
    const start = 1710,
      end = 1980
    const phase = 6.7
    const head = start + ((time * phase + 25) % (end - start + 52))
    cars.forEach((car, j) => {
      const i = head - j * 7.6,
        n = Math.floor(i)
      car.visible = i >= start && i < end && road[n].p.distanceToSquared(p) < 280 ** 2
      if (!car.visible) return
      const r = road[n],
        next = road[n + 1]
      const x = transitOffset(true),
        y = 8.1
      car.position.lerpVectors(r.at(x, y), next.at(x, y), i - n)
      car.rotation.set((next.p.y - r.p.y) / 2, r.yaw, 0, 'YXZ')
    })
  }
}

// One instanced hull assembly per vessel, including railings and cabin details.
export function harbour(scene: T.Scene) {
  const hull = new T.BoxGeometry(),
    o = new T.Object3D(),
    color = new T.Color()
  const surface = new T.MeshStandardMaterial({ metalness: 0.21, roughness: 0.52 })
  const wake = new T.MeshBasicMaterial({
    color: 0xe2ffff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  const craft = [428, 542, 669, 751, 826, 1026, 1117, 1210, 1351].map((index, k) => {
    const ship = new T.Group(),
      r = road[index],
      kind = k % 4,
      cargo = kind === 1,
      small = kind === 3
    const batch = new T.InstancedMesh(hull, surface, 170)
    let n = 0
    function add(tint: number, x: number, y: number, z: number, w: number, h: number, l: number, yaw = 0) {
      o.position.set(x, y, z)
      o.scale.set(w, h, l)
      o.rotation.set(0, yaw, 0)
      o.updateMatrix()
      batch.setMatrixAt(n, o.matrix)
      batch.setColorAt(n++, color.setHex(tint))
    }
    const len = cargo ? 39 : small ? 7 : 14,
      width = cargo ? 8 : small ? 1.72 : 4
    for (let j = 0; j < 24; j++) {
      const f = (j / 23) * 2 - 1
      const w = width * (1 - 0.81 * Math.abs(f) ** (f > 0 ? 4 : 8))
      add(small ? 0x754129 : 0x1b3343, 0, 0.66, len * f, w * 1.96, 1.8, len * 0.096)
      add(small ? 0xd59648 : 0xc96946, 0, 1.59, len * f, w * 2, 0.24, len * 0.096)
    }
    for (const s of [-1, 1]) {
      add(0xe1deca, s * width * 0.91, 2.56, 0, 0.081, 0.077, len * 1.21)
      for (let j = -6; j <= 6; j++) add(0xd8d0b1, s * width * 0.91, 2.12, j * len * 0.1, 0.065, 0.94, 0.065)
      const foam = new T.Mesh(hull, wake)
      foam.scale.set(0.46, 0.04, len * 1.9)
      foam.position.set(s * width * 1.37, 0.19, -len * 1.36)
      foam.rotation.y = -s * 0.21
      ship.add(foam)
    }
    if (!small) {
      const z = cargo ? -21 : 0
      for (let j = 0; j < (cargo ? 4 : kind === 0 ? 2 : 1); j++) {
        const y = 3 + j * 2.47
        add(0xfbead4, 0, y, z, 6.15, 2.56, 12)
        add(0x254e6d, 0, y + 1.2, z, 6.48, 0.23, 12.5)
        for (let a = -5; a <= 5; a += 2) add(0x143546, 0, y + 0.36, z + a, 6.24, 1.13, 1.6)
        add(0x153547, 0, y + 0.34, z, 5.95, 1, 12.18)
      }
      add(0x96452d, 0, 6, z - 6, 1.66, 8, 1.8)
      add(0xe6dec3, 0, 9, z + 4, 0.167, 15, 0.16)
      add(0xe6dec3, 0, 14, z + 4, 5, 0.151, 0.22)
      if (cargo)
        for (let j = 0; j < 7; j++)
          for (let s = -1; s <= 1; s++)
            add(
              [0xa6482e, 0x30758e, 0xc68821][(j + s + 1) % 3],
              s * 3,
              4.12,
              -10 + j * 5.83,
              2.88,
              4.86,
              5.68,
            )
    }
    batch.count = n
    ship.add(batch)
    const lamp = new T.Mesh(
      new T.SphereGeometry(0.21, 7, 6),
      new T.MeshBasicMaterial({ color: k % 2 ? 0xff5c34 : 0x70ffab }),
    )
    lamp.position.set(0, small ? 2.57 : 16.5, cargo ? -17 : 4)
    ship.add(lamp)
    ship.rotation.y = r.yaw + Math.PI
    ship.scale.setScalar(small ? 0.68 : 1)
    const center = r.at((index > 1000 && k % 2 ? 1 : -1) * (cargo ? 96 : 46)).setY(-2.25)
    scene.add(ship)
    return { ship, center, r }
  })
  return (time: number, p: T.Vector3, wind: number) => {
    for (const { ship, center, r } of craft) {
      ship.visible = p.distanceToSquared(center) < 370 ** 2
      ship.position.copy(center).addScaledVector(r.f, 32 - ((time * 2 + center.x) % 64))
      ship.position.y += Math.sin(time * 1.67 + center.x) * 0.04 * wind
      ship.rotation.z = 0.012 * wind * Math.sin(time + center.z)
    }
  }
}
