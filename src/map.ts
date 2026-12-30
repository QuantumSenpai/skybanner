import { road, wrap, gates, jumps, strips, crest } from './circuit.ts'
import type { Drive } from './drive.ts'
import type { Rivals } from './rivals.ts'
import type { Traffic } from './traffic.ts'

export function minimap(canvas: HTMLCanvasElement, d: Drive, traffic: Traffic, rivals: Rivals) {
  const ctx = canvas.getContext('2d')!
  ctx.resetTransform()
  ctx.clearRect(0, 0, 320, 320)
  ctx.translate(160, 203)
  ctx.save()
  ctx.rotate(d.yaw - d.slip * 0.6 * d.drift)
  ctx.translate(-d.position.x, -d.position.z)
  ctx.beginPath()
  for (let i = -95; i <= 120; i += 2) {
    const p = road[wrap(d.index + i)].p
    ctx.lineTo(p.x, p.z)
  }
  ctx.strokeStyle = '#111929'
  ctx.lineWidth = 27
  ctx.stroke()
  ctx.strokeStyle = '#ebf1f3'
  ctx.lineWidth = 19
  ctx.stroke()
  ctx.strokeStyle = '#7a8894'
  ctx.lineWidth = 11
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.fillRect(-17, -6, 34, 12)
  ctx.fillStyle = '#171c22'
  for (let i = -2; i < 2; i++) ctx.fillRect(i * 8, i % 2 ? -6 : 0, 8, 6)
  for (const jump of jumps) {
    const gap = wrap(jump - d.index)
    if (gap > 104) continue
    const r = road[jump]
    ctx.beginPath()
    ctx.moveTo(r.p.x + 12 * r.f.x, r.p.z + 12 * r.f.z)
    for (const side of [-1, 1])
      ctx.lineTo(r.p.x - 9 * r.f.x + side * 11 * r.right.x, r.p.z - 9 * r.f.z + side * 11 * r.right.z)
    ctx.closePath()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#112036'
    ctx.stroke()
    ctx.fillStyle = '#ff9d33'
    ctx.fill()
  }
  ctx.fillStyle = '#ffa87a'
  for (const c of traffic.cars) {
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
  function path(a: number, b: number, color: string, width: number) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    for (let j = a; j <= b; j++) c.lineTo(road[wrap(j)].p.x, road[wrap(j)].p.z)
    c.stroke()
  }
  path(0, road.length, '#010811', 53)
  path(0, road.length, '#82909c', 25)
  path(1000, 1400, '#4c9adb', 32)
  function dot(i: number, r: number, color: string, label = '') {
    const p = road[i].p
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
  for (const i of strips) dot(i, 24, '#46eaff', '»')
  for (const i of [...jumps, crest]) dot(i, 25, '#ffa35c', '▲')
  gates.forEach((i, j) => dot(i, 25, j < d.nextGate ? '#ffcd17' : 'white', String(j + 1)))
  dot(d.index, 24, '#13181f')
  dot(d.index, 17, '#ff345b')
}
