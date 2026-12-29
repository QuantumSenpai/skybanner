import { CatmullRomCurve3, Vector3, MathUtils } from 'three'

const route = [
  [0, 0],
  [0, -180],
  [18, -300],
  [134, -420],
  [165, -535],
  [135, -692],
  [200, -810],
  [430, -895],
  [605, -855],
  [735, -905],
  [888, -925],
  [1030, -820],
  [1060, -655],
  [1060, -350],
  [1060, -145],
  [1000, 16],
  [842, 92],
  [685, 42],
  [546, 90],
  [575, 237],
  [510, 320],
  [355, 333],
  [270, 244],
  [138, 273],
  [26, 207],
  [0, 120],
]
const curve = new CatmullRomCurve3(
  route.map(([x, z]) => new Vector3(x, 0, z)),
  true,
)
curve.arcLengthDivisions = 5000
const scale = 4520 / curve.getLength()
export const count = 2260
export const wrap = (i: number) => ((i % count) + count) % count
const path = curve.getSpacedPoints(count).map((v) => v.multiplyScalar(scale))
export const crest = 1278
const smooth = MathUtils.smoothstep
export const road = path.slice(0, count).map((point, i) => {
  // Keep the source path planar so elevation cannot shrink the next road cross-section.
  const p = point.clone()
  const dir = (d: number) =>
    path[wrap(i + d)]
      .clone()
      .sub(path[wrap(i - d)])
      .normalize()
  const f = dir(1)
  const right = new Vector3(-f.z, 0, f.x)
  const curve =
    path[wrap(i + 18)]
      .clone()
      .add(path[wrap(i - 18)])
      .addScaledVector(p, -2)
      .dot(right) / 1296
  const t = i / count
  const bridge = smooth(t, 0.43, 0.52) - smooth(t, 0.635, 0.72)
  const half = 7.3 + 1.3 * Math.cos(2 * Math.PI * 3 * t) + 1.4 * bridge
  const bank = MathUtils.clamp(curve * 6, -0.055, 0.055)
  p.y = 10 * bridge + 1.6 * Math.sin(t * 8 * Math.PI) * (1 - bridge) + 1.4 * (1 - Math.cos(t * 12 * Math.PI))
  // A shallow, full-width launch crest on the straight before the return bend.
  const rise = (i - crest + 18) / 18
  if (rise > 0 && i <= crest) p.y += 1.12 * rise * rise
  else if (i > crest && i < crest + 18) p.y += 1.12 * (1 - smooth(i, crest, crest + 18))
  const at = (offset = 0, height = 0) =>
    new Vector3(p.x + right.x * offset, p.y + bank * offset + height, p.z + right.z * offset)
  return { p, f, right, at, half, curve, bank, yaw: Math.atan2(-f.x, -f.z), bridge }
})
export function nearest(p: { x: number; z: number }, from: number) {
  let best = from,
    min = Infinity
  for (let j = from - 12; j <= from + 12; j++) {
    const i = wrap(j),
      q = road[i].p
    const d = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
    if (d < min) {
      min = d
      best = i
    }
  }
  return best
}
export const gates = Array.from({ length: 8 }, (_, i) => Math.round((count * (i + 1)) / 8) % count)

// Shared vertices across the lap seam, including the last pair of triangles.
export function ribbon(a: (i: number) => Vector3, b: (i: number) => Vector3) {
  const vertices = new Float32Array(count * 6),
    indices = new Uint32Array(count * 6)
  for (let i = 0; i < count; i++) {
    a(i).toArray(vertices, 6 * i)
    b(i).toArray(vertices, 6 * i + 3)
    const l = 2 * i,
      n = 2 * wrap(i + 1)
    indices.set([l, l + 1, n, n, l + 1, n + 1], 6 * i)
  }
  return { vertices, indices }
}

// Shared road frames for rendering, simulation and route map.
export const works = [304, 894, 1918]
export const strips = [79, 494, 1051, 1518, 2132]
export const leap = 1156
export const jumps = [219, 668, leap, 1579]
export const jumpAt = (i: number) =>
  jumps.find((j) => i >= j - 30 && (i <= j || (j === leap && i >= j + 18 && i <= j + 74)))
export const stripSide = (i: number) => (i === 494 || i === 1518 ? 1 : -1)
export function rampHeight(i: number, jump: number) {
  const j = i - jump
  if (jump !== leap) return j >= -15 && j <= 0 ? 1.55 * ((j + 15) / 15) ** 2 : 0
  if (j >= -15 && j <= 0) return 2.34 * ((j + 15) / 15) ** 2
  if (j < 18 || j > 74) return 0
  return j < 37 ? 1.58 * MathUtils.smoothstep(j, 18, 37) : 1.58 * (1 - MathUtils.smoothstep(j, 37, 74))
}
function rampMesh(jump: number, start: number, end: number) {
  const vertices: number[] = [],
    indices: number[] = []
  for (let i = start; i <= end; i++) {
    const r = road[i],
      n = vertices.length / 3
    for (const x of [-8.6, -4.1]) vertices.push(...r.at(x, rampHeight(i, jump)).toArray())
    if (i < end) indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  return { start, vertices: new Float32Array(vertices), indices: new Uint32Array(indices) }
}
export const ramps = [...jumps.map((j) => rampMesh(j, j - 15, j)), rampMesh(leap, leap + 18, leap + 74)]
