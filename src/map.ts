import { road, wrap, gates, jumps, strips, crest, offsetAt, rampOffset, stripOffset } from './circuit.ts'
import type { Drive } from './drive.ts'
import type { Rivals } from './rivals.ts'
import type { Traffic } from './traffic.ts'

function track(ctx: CanvasRenderingContext2D, start: number, end: number, color: string, padding = 0) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (const side of [-1, 1]) {
    for (let j = start; j <= end; j++) {
      const r = road[wrap(side < 0 ? j : end - j + start)]
      const x = side * (r.half + padding)
      ctx.lineTo(r.p.x + r.right.x * x, r.p.z + r.right.z * x)
    }
  }
  ctx.fill()
}

export function minimap(canvas: HTMLCanvasElement, d: Drive, traffic: Traffic, rivals: Rivals) {
  const ctx = canvas.getContext('2d')!
  ctx.resetTransform()
  ctx.clearRect(0, 0, 320, 320)
  ctx.translate(160, 203)
  ctx.save()
  ctx.rotate(d.yaw - d.slip * 0.6 * d.drift)
  ctx.translate(-d.position.x, -d.position.z)
  track(ctx, d.index - 95, d.index + 120, '#111929', 4)
  track(ctx, d.index - 95, d.index + 120, '#ebf1f3')
  track(ctx, d.index - 95, d.index + 120, '#7a8894', -2.5)
  ctx.fillStyle = '#fff'
  ctx.fillRect(-17, -6, 34, 12)
  ctx.fillStyle = '#171c22'
  for (let i = -2; i < 2; i++) ctx.fillRect(i * 8, i % 2 ? -6 : 0, 8, 6)
  for (const jump of jumps) {
    const gap = wrap(jump - d.index)
    if (gap > 104) continue
    const r = road[jump]
    const p = r.at(rampOffset(jump))
    ctx.beginPath()
    ctx.moveTo(p.x + 12 * r.f.x, p.z + 12 * r.f.z)
    for (const side of [-1, 1])
      ctx.lineTo(p.x - 9 * r.f.x + side * 11 * r.right.x, p.z - 9 * r.f.z + side * 11 * r.right.z)
    ctx.closePath()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#112036'
    ctx.stroke()
    ctx.fillStyle = '#ff9d33'
    ctx.fill()
  }
  ctx.fillStyle = '#ffa87a'
  for (const c of traffic.cars) {
    if (!c.body.isEnabled()) continue
    ctx.beginPath()
    ctx.arc(c.position.x, c.position.z, 5, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const c of rivals.cars) {
    if (!c.body.isEnabled()) continue
    ctx.fillStyle = '#' + c.color.toString(16).padStart(6, '0')
    ctx.beginPath()
    ctx.arc(c.position.x, c.position.z, 9, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  ctx.rotate(-d.slip * 0.6 * d.drift)
  ctx.beginPath()
  ctx.moveTo(0, -23)
  ctx.lineTo(17, 18)
  ctx.lineTo(0, 10)
  ctx.lineTo(-17, 18)
  ctx.closePath()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#162335'
  ctx.stroke()
  ctx.fillStyle = '#ffcc10'
  ctx.fill()
}

import { sites, type SkyChain } from './skychain.ts'

export function fullMap(canvas: HTMLCanvasElement, d: Drive, chain: SkyChain) {
  const c = canvas.getContext('2d')!
  c.resetTransform()
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.translate(138, 1136)
  c.lineCap = 'round'
  track(c, 0, road.length, '#010811', 13)
  track(c, 0, road.length, '#82909c')
  track(c, 1000, 1400, '#4c9adb')
  function dot(i: number, r: number, color: string, label = '', offset = 0) {
    const p = road[i].at(offset)
    c.fillStyle = color
    c.beginPath()
    c.arc(p.x, p.z, r, 0, 7)
    c.fill()
    if (label) {
      c.font = 'bold 31px sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#102033'
      c.fillText(label, p.x, p.z + 11)
    }
  }
  for (const s of sites) dot(s.index, 8, chain.lit.has(s.zone) ? '#ffcd17' : '#192b3f')
  for (const i of strips) dot(i, 24, '#46eaff', '»', stripOffset(i))
  for (const i of [...jumps, crest]) dot(i, 25, '#ffa35c', '▲', i === crest ? 0 : rampOffset(i))
  gates.forEach((i, j) => dot(i, 25, j < d.nextGate ? '#ffcd17' : 'white', String(j + 1)))
  dot(d.index, 24, '#13181f', '', offsetAt(d.position, d.index))
  dot(d.index, 17, '#ff345b', '', offsetAt(d.position, d.index))
}
