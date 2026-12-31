import * as T from 'three'
import { dt, tune, type Drive } from './drive.ts'
import type { Chase } from './camera.ts'
import type { Car } from './car.ts'

const triangle = [0, 1, 2, 2, 1, 3]
const capacity = 980
const smokeCount = 64
function softDisc() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#ffff')
  g.addColorStop(0.5, '#ffffff66')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(canvas)
}

export class Effects {
  private sparks = new T.InstancedMesh(
    new T.BoxGeometry(0.026, 0.026, 0.18),
    new T.MeshBasicMaterial({ color: 0xffb42a }),
    22,
  )
  private direction = new T.Vector3()
  private sparkAge = 1
  private origin = new T.Vector3()
  private sparkObject = new T.Object3D()
  private marks = new T.BufferGeometry()
  private points = new T.BufferAttribute(new Float32Array(capacity * 6 * 3), 3).setUsage(T.DynamicDrawUsage)
  private born = new Int32Array(capacity).fill(-1)
  private last = [new T.Vector3(), new T.Vector3()]
  private contact = new T.Vector3()
  private connected = false
  private cursor = 0
  private puff = 0
  private smoke: T.Sprite[] = []
  private wave = new T.Mesh(
    new T.RingGeometry(0.91, 1, 80),
    new T.MeshBasicMaterial({
      color: 0x44eaff,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  private flameColors: T.Color[] = []
  private flames = new T.Group()
  constructor(scene: T.Scene, car: Car) {
    this.sparks.visible = false
    this.sparks.frustumCulled = false
    this.wave.rotation.x = -Math.PI / 2
    this.wave.visible = false
    scene.add(this.sparks, this.wave)
    this.marks.setAttribute('position', this.points)
    const skid = new T.Mesh(
      this.marks,
      new T.MeshBasicMaterial({
        color: 0x14151a,
        transparent: true,
        opacity: 0.57,
        side: T.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -3,
      }),
    )
    skid.frustumCulled = false
    scene.add(skid)
    const map = softDisc()
    for (let i = 0; i < smokeCount; i++) {
      const p = new T.Sprite(new T.SpriteMaterial({ map, color: 0xe8eef2, depthWrite: false }))
      p.visible = false
      this.smoke.push(p)
      scene.add(p)
    }
    const cone = new T.ConeGeometry(1, 1, 10, 1, true)
    cone.translate(0, 0.5, 0).rotateX(Math.PI / 2)
    for (const x of [-0.69, -0.536, 0.536, 0.69]) {
      const nozzle = new T.Group()
      nozzle.position.set(x, 0.242, 2.437)
      for (const [color, radius, length, opacity] of [
        [0x166bff, 0.094, 1, 0.55],
        [0x38adff, 0.057, 0.69, 0.76],
        [0xdcffff, 0.043, 0.38, 1],
      ]) {
        const jet = new T.Mesh(
          cone,
          new T.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            blending: T.AdditiveBlending,
            depthWrite: false,
            side: T.DoubleSide,
          }),
        )
        jet.material.forceSinglePass = true
        jet.scale.set(radius * 0.73, radius * 0.73, length)
        if (radius > 0.05) this.flameColors.push(jet.material.color)
        nozzle.add(jet)
      }
      const glow = new T.Sprite(
        new T.SpriteMaterial({ map, color: 0x207dff, depthWrite: false, blending: T.AdditiveBlending }),
      )
      glow.scale.set(0.39, 0.39, 1)
      this.flameColors.push(glow.material.color)
      nozzle.add(glow)
      this.flames.add(nozzle)
    }
    car.body.add(this.flames)
  }
  reset() {
    this.sparkAge = 1
    this.sparks.visible = false
    this.connected = false
    this.born.fill(-1)
    this.points.array.fill(0)
    this.points.needsUpdate = true
    for (const p of this.smoke) p.visible = false
    this.wave.visible = false
    this.flames.visible = false
  }
  step(d: Drive, high: boolean, wet = 0) {
    const grit = d.contact === 'concrete'
    if ((d.contact && d.shock > 0.12) || (d.scrape > 0.17 && this.sparkAge > 0.12) || d.landing > 5) {
      this.sparkAge = 0
      this.sparks.material.color.setHex(grit ? 0xbbaa93 : wet && d.landing ? 0xcdeeff : 0xff8d13)
      if (d.contact) this.origin.copy(d.contactPoint)
      else this.origin.copy(d.position).y -= 0.48
      this.direction.copy(d.normal).multiplyScalar(3)
      this.direction.x += Math.sin(d.yaw) * 6
      this.direction.z += Math.cos(d.yaw) * 6
      if (grit) {
        const p = this.smoke[this.puff++ % smokeCount]
        p.visible = true
        p.position.copy(this.origin)
        p.scale.setScalar(0.65)
        p.material.opacity = 0.56
        p.material.color.setHex(0xbcafa1)
      }
    }
    if (!d.airborne && d.ticks % (high ? 6 : 12) === 0) {
      const p = this.smoke[this.puff++ % smokeCount],
        x = d.ticks % 24 < 12 ? 0.61 : -0.61
      p.visible = true
      p.position.set(
        d.position.x + Math.cos(d.yaw) * x + Math.sin(d.yaw) * 2.53,
        d.position.y - 0.345,
        d.position.z - Math.sin(d.yaw) * x + Math.cos(d.yaw) * 2.53,
      )
      p.scale.setScalar(0.128)
      p.material.opacity = d.speed < 4 ? 0.19 : 0.085
      p.material.color.setHex(0xc6ceda)
    }
    this.sparkAge += dt
    this.sparks.visible = this.sparkAge < 0.36
    if (this.sparks.visible) {
      const a = this.sparkAge,
        o = this.sparkObject
      this.sparks.count = high ? 22 : 8
      for (let i = 0; i < this.sparks.count; i++) {
        o.position.copy(this.origin).addScaledVector(this.direction, a)
        o.position.x += a * Math.sin(i * 7) * 8
        o.position.z += a * Math.cos(i * 7) * 8
        o.position.y += a * (i % 6) - a * a * 7
        o.rotation.set(-0.1 * i, d.yaw + i * 0.045, 0)
        o.scale.setScalar(1 - a / 0.36)
        o.updateMatrix()
        this.sparks.setMatrixAt(i, o.matrix)
      }
      this.sparks.instanceMatrix.needsUpdate = true
    }
    for (let i = 0; i < capacity; i++) {
      if (this.born[i] < 0 || d.ticks - this.born[i] < 630) continue
      this.points.array.fill(0, i * 18, i * 18 + 18)
      this.points.needsUpdate = true
      this.born[i] = -1
    }
    for (const p of this.smoke) {
      if (!p.visible) continue
      p.position.y += dt * 0.92
      p.scale.addScalar(dt * 2.7)
      p.material.opacity *= 0.945
      if (p.material.opacity < 0.025) p.visible = false
    }
    const amount = Math.min(1, ((Math.abs(d.slip) / tune.driftTarget) * d.speed) / 30)
    const dust = d.offRoad && d.speed > 9
    const spray = wet && d.speed > 10
    if (d.airborne || (!spray && !dust && (!d.drift || amount < 0.16)) || d.movingBackward) {
      this.connected = false
      return
    }
    const c = Math.cos(d.yaw),
      s = Math.sin(d.yaw)
    for (let wheel = 0; wheel < 2; wheel++) {
      const x = (wheel - 0.5) * tune.track,
        z = tune.wheelbase / 2
      const q = this.contact.set(d.position.x + c * x + s * z, d.position.y, d.position.z - s * x + c * z)
      const o = d.probe.origin
      o.x = q.x
      o.y = q.y
      o.z = q.z
      const depth = d.surface.castRay(d.probe, tune.height + 0.22, true)
      if (depth < 0) {
        this.connected = false
        return
      }
      q.y += 0.022 - depth
      const prev = this.last[wheel]
      if (!dust && !wet && this.connected && q.distanceToSquared(prev) < 4) {
        let index = this.cursor * 6
        for (const k of triangle) {
          const a = k < 2 ? prev : q,
            side = k % 2 ? 0.117 : -0.117
          this.points.setXYZ(index++, a.x + c * side, a.y + d.bank * side, a.z - s * side)
        }
        this.born[this.cursor] = d.ticks
        this.cursor = (this.cursor + 1) % capacity
        this.points.needsUpdate = true
      }
      prev.copy(q)
      if (d.ticks % (high ? 2 : 4) === 0 || d.landing > 2) {
        const p = this.smoke[this.puff++ % smokeCount]
        p.visible = true
        p.position.copy(q)
        p.position.y += 0.11
        p.scale.setScalar(0.34 + Math.random() * 0.25)
        p.material.color.setHex(spray ? 0xbfd7e5 : dust ? 0xdfac74 : 0xe8eef2)
        p.material.opacity = spray
          ? Math.min(0.76, wet * (0.14 + d.speed * 0.004) + d.landing * 0.08 + amount * 0.24)
          : dust
            ? 0.44
            : 0.14 + amount * 0.61
      }
    }
    this.connected = !dust && !wet
  }
  render(d: Drive, view: Chase) {
    const age = view.burstTicks
    this.wave.visible = !view.reduced && view.surge > 0 && age < 30
    if (this.wave.visible) {
      this.wave.position.copy(d.position).y -= 0.38
      this.wave.scale.setScalar(1 + age * 0.34)
      this.wave.material.opacity = (1 - age / 30) * 0.85
    }
    const flame =
      view.surge || (d.thrust === 'shift' ? 0.47 + 0.08 * d.stages.stage : d.thrust === 'assist' ? 0.32 : 0)
    this.flames.visible = flame > 0
    if (!this.flames.visible) return
    const tint = view.surge
      ? 0x12faff
      : d.stages.stage === 3
        ? 0xff26c9
        : d.stages.stage === 2
          ? 0xff870c
          : 0x168eff
    for (const color of this.flameColors) color.setHex(tint)
    this.flames.children.forEach((jet, i) => {
      const power =
        flame * (0.82 + 0.12 * Math.sin(d.ticks * 1.13 + i * 3) + 0.06 * Math.sin(d.ticks * 0.75 + i))
      jet.scale.set(Math.sqrt(power), Math.sqrt(power), power * (0.93 + view.surge * 1.24))
    })
  }
}
