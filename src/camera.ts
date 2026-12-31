import * as T from 'three'
import { road, wrap, nearest, offsetAt } from './circuit.ts'
import { dt, type Drive } from './drive.ts'

export const cameraTune = {
  distance: 5.45,
  height: 2.01,
  fov: 62,
  extraFov: 11,
  lead: 0.067,
  inertia: 9,
}
export class Chase {
  bridgeIntro = false
  camera = new T.PerspectiveCamera(51, 1, 0.08, 750)
  mode = 0
  cinema = false
  distance = 6.32
  elevation = 2.16
  pitch = 0.157
  roll = 0
  baseDistance = cameraTune.distance
  heading = 0
  pull = 0
  thrustFov = 0
  burstTicks = 0
  kick = 0
  surge = 0
  compression = 0
  reduced = false
  height = 0
  slope = 0
  look = 0
  shake = 0
  position = new T.Vector3()
  reset() {
    this.pull = this.thrustFov = this.burstTicks = this.kick = 0
    this.surge = this.compression = this.shake = this.roll = 0
  }
  step(d: Drive, reduced: boolean) {
    this.reduced = reduced
    if (d.finished || d.wreck) {
      this.reset()
      return
    }
    const powered = d.thrust === 'burst' && d.skills.burst > 0
    if (!d.skills.burst) this.burstTicks = 0
    else if (powered || this.burstTicks) this.burstTicks++
    const phase = this.burstTicks / 6
    this.kick = reduced ? 0 : powered ? phase * Math.exp(1 - phase) : this.kick * Math.exp(-16 * dt)
    if (this.kick < 0.001) this.kick = 0
    this.surge = powered ? 0.62 + this.kick * 0.38 : 0
    const shift = d.thrust === 'shift'
    const target = powered ? 3.1 : shift ? 3.5 : d.thrust === 'assist' ? 0.55 : 0
    const rate = powered ? 32 : shift ? 16 : 10
    this.thrustFov = T.MathUtils.damp(this.thrustFov, target, rate, dt)
    if (!target && this.thrustFov < 0.005) this.thrustFov = 0
    this.pull = T.MathUtils.damp(this.pull, T.MathUtils.clamp(d.acceleration * 0.014, -0.16, 0.14), 11, dt)
    this.roll = reduced
      ? 0
      : T.MathUtils.damp(this.roll, T.MathUtils.clamp(d.slip, -0.45, 0.45) * d.drift * 0.067, 8, dt)
    this.compression = d.landing ? Math.min(0.135, d.landing * 0.011) : this.compression * Math.exp(-13 * dt)
  }
  update(d: Drive, alpha: number, delta: number, menu: boolean, snap: boolean, clock = 0, ready = 0) {
    const cam = this.camera,
      t = cameraTune
    const p = this.position.lerpVectors(d.previous, d.position, alpha)
    const yaw = T.MathUtils.lerp(d.previousYaw, d.yaw, alpha)
    const speed = Math.min(d.speed / 67, 1)
    const damp = (v: number, to: number, k: number) => (snap ? to : T.MathUtils.damp(v, to, k, delta))
    const ahead = road[wrap(d.index + Math.round(6 + speed * 15))]
    const follow = yaw - T.MathUtils.clamp(d.slip, -0.48, 0.48) * 0.9 * Math.min(1, d.drift * 3)
    const bend = Math.sin(ahead.yaw - follow)
    this.heading =
      follow +
      damp(Math.atan2(Math.sin(this.heading - follow), Math.cos(this.heading - follow)), 0, t.inertia)
    this.height = damp(this.height, p.y, 14)
    this.slope = damp(this.slope, d.grade, 6)
    this.look = damp(this.look, T.MathUtils.clamp(bend, -0.38, 0.38) * t.lead * speed, 5)
    const mode = this.cinema ? 2 : this.mode
    const framing = T.MathUtils.smoothstep(speed, 0, 1)
    this.baseDistance = damp(this.baseDistance, mode === 1 ? 7.6 : mode === 2 ? 5.95 : t.distance, 6)
    this.distance =
      this.baseDistance +
      framing * 0.22 +
      (this.reduced ? 0 : this.pull + 0.028 * this.thrustFov + 0.14 * this.kick)
    this.elevation = damp(this.elevation, mode === 1 ? 3.04 : mode === 2 ? 1.56 : t.height, 6)
    this.pitch = damp(this.pitch, mode === 1 ? 0.201 : mode === 2 ? 0.087 : 0.143, 6)
    const aspect = cam.aspect
    if (cam.view?.enabled) cam.clearViewOffset()
    const fov = menu
      ? 42
      : t.fov + t.extraFov * framing + (this.reduced ? 0 : this.thrustFov + 4.4 * this.kick)
    cam.fov =
      (2 *
        Math.atan(
          Math.tan((fov * Math.PI) / 360) *
            (menu ? Math.min(1.8, 1.77 / aspect) : T.MathUtils.clamp(16 / 9 / aspect, 0.85, 1.22)),
        ) *
        180) /
      Math.PI
    cam.updateProjectionMatrix()
    this.bridgeIntro = !menu && ready > 130
    if (this.bridgeIntro) {
      cam.position.lerpVectors(road[1026].p, road[1034].p, (181 - ready) / 51)
      cam.position.y += 4.3
      const target = road[1080].p
      cam.lookAt(target.x, target.y + 6, target.z)
      return
    }
    if (menu) {
      const portrait = aspect < 1
      const angle = portrait ? -0.42 + 0.09 * Math.sin(clock * 0.23) : -0.73 + 0.21 * Math.sin(clock * 0.23)
      const radius = portrait ? 8.1 : 7.41 + 0.23 * Math.cos(clock * 0.26)
      cam.position.set(
        p.x + Math.sin(angle) * radius,
        p.y + 0.64 + 0.27 * Math.cos(clock * 0.34),
        p.z + Math.cos(angle) * radius,
      )
      cam.lookAt(p.x, p.y + 0.11, p.z)
      if (portrait) {
        cam.fov = Math.max(cam.fov, T.MathUtils.radToDeg(2 * Math.atan(0.354 / aspect)))
        cam.setViewOffset(aspect, 1, -0.061 * aspect, -0.159, aspect, 1)
      } else cam.setViewOffset(aspect, 1, -0.195 * aspect, 0, aspect, 1)
      return
    }
    const dist = this.distance
    const x = Math.sin(this.heading) * dist,
      z = Math.cos(this.heading) * dist
    const r = road[d.index],
      offset = (p.x - r.p.x) * r.right.x + (p.z - r.p.z) * r.right.z
    const span = x * r.right.x + z * r.right.z
    const fraction = T.MathUtils.clamp(
      (r.barrier - 0.35 - Math.sign(span) * offset) / Math.max(0.01, Math.abs(span)),
      0.48,
      1,
    )
    cam.position.set(
      p.x + x * fraction,
      this.height + this.elevation - 0.59 - this.slope * dist + (1 - fraction) * 1.7,
      p.z + z * fraction,
    )
    if (d.airborne > 0.05) {
      const air = T.MathUtils.smoothstep(d.airborne, 0.05, 0.62)
      cam.position.y += air * 0.49
      if (!this.reduced)
        cam.position.addScaledVector(road[d.index].right, Math.sin(d.airborne * 2.4) * air * 0.61)
    }
    this.shake = snap || this.reduced ? 0 : Math.max(d.shock, this.shake * Math.exp(-14 * delta))
    cam.position.x += this.shake * 0.08 * Math.sin(1.83 * d.ticks)
    cam.position.y += this.shake * 0.109 * Math.cos(1.62 * d.ticks)
    if (!this.reduced) cam.position.y -= this.compression
    cam.rotation.set(
      -this.pitch - Math.min(0.093, d.airborne * 0.09) + this.slope - (1 - fraction) * 0.57,
      this.heading + this.look,
      this.roll,
      'YXZ',
    )
    const section = nearest(cam.position, d.index)
    const eye = offsetAt(cam.position, section)
    const bound = road[section].barrier - 0.38
    cam.position.addScaledVector(road[section].right, T.MathUtils.clamp(eye, -bound, bound) - eye)
    if (ready > 61) {
      const t = T.MathUtils.smoothstep(ready, 61, 130)
      const orbit = -1.34 * t
      const radius = dist - 1.31 * t
      cam.position.x = p.x + Math.sin(this.heading + orbit) * radius
      cam.position.z = p.z + Math.cos(this.heading + orbit) * radius
      cam.position.y = T.MathUtils.lerp(cam.position.y, p.y + 0.32, t)
      cam.rotation.y += orbit
      cam.rotation.x = T.MathUtils.lerp(cam.rotation.x, -0.038, t)
      cam.fov = Math.max(cam.fov - t * 9, T.MathUtils.radToDeg(2 * Math.atan((0.526 * t) / cam.aspect)))
      cam.updateProjectionMatrix()
    }
  }
  finish(root: T.Group, seconds: number, side: number) {
    const cam = this.camera
    const u = T.MathUtils.smootherstep(seconds, 0, 3.2)
    const angle = root.rotation.y + side * (0.32 + 2.11 * u)
    const distance = 6.14 - 0.73 * Math.sin(u * Math.PI)
    cam.position.set(
      root.position.x + distance * Math.sin(angle),
      root.position.y + 1.37 - 0.59 * Math.sin(u * Math.PI),
      root.position.z + distance * Math.cos(angle),
    )
    cam.lookAt(root.position.x, root.position.y + 0.63, root.position.z)
    // Leave space for the time and results on the left as the car coasts to a stop.
    if (cam.aspect > 1.14) cam.setViewOffset(cam.aspect, 1, -0.135 * cam.aspect * u, 0, cam.aspect, 1)
    cam.fov = T.MathUtils.radToDeg(
      2 * Math.atan((Math.tan(T.MathUtils.degToRad((41 - 4 * u) / 2)) * 1.73) / cam.aspect),
    )
    cam.updateProjectionMatrix()
  }
}
