import * as T from 'three'
import { compress } from './compress.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tune, type Drive } from './drive.ts'

type Point = [number, number, number]
const metal = (color: number, metalness = 0.3, roughness = 0.37) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
const flat = (color: number) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
const weave = new T.DataTexture(
  new Uint8Array(
    Array.from({ length: 64 }, (_, i) => {
      const c = (Math.floor(i / 16) + Math.floor((i % 8) / 2)) % 2 ? 48 : 26
      return [c, c + 2, c + 4, 255]
    }).flat(),
  ),
  8,
  8,
)
weave.wrapS = weave.wrapT = T.RepeatWrapping
weave.repeat.set(34, 34)
weave.colorSpace = T.SRGBColorSpace
weave.needsUpdate = true
const carbon = new T.MeshPhysicalMaterial({
  map: weave,
  clearcoat: 0.52,
  roughness: 0.37,
  side: T.DoubleSide,
})
const paint = new T.MeshPhysicalMaterial({
    color: 0xffac12,
    metalness: 0.69,
    roughness: 0.224,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    side: T.DoubleSide,
  }),
  crystal = new T.MeshPhysicalMaterial({
    color: 0x17364a,
    metalness: 0.51,
    roughness: 0.085,
    clearcoat: 1,
    transparent: true,
    opacity: 0.79,
    side: T.DoubleSide,
  }),
  electric = flat(0x26353b),
  rotor = metal(0x757376, 0.84, 0.46),
  glass = metal(0x1b3347, 0.72, 0.105),
  black = metal(0x11151a)
const scuff = { value: new T.Vector4() },
  burn = { value: 0 },
  phase = { value: 0 }
paint.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, { burn, phase, scuff })
  shader.vertexShader =
    'varying vec3 localP;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localP=position;')
  shader.fragmentShader =
    'varying vec3 localP;uniform float burn,phase; uniform vec4 scuff;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float ribbon=abs(localP.y-.54-.12*cos(localP.z*2.2+.5));
    float flow=pow(.5+.5*sin(phase-localP.z*8.-abs(localP.x)*3.),4.);
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=burn*vec3(.01,1.05,1.63)*(edge*.72+flow*(.21+2.6*exp(-56.*ribbon)));
    if(scuff.w>0.){
      vec3 delta=localP-scuff.xyz;
      float grit=fract(sin(dot(floor(localP*vec3(63.,310.,52.)), vec3(12.99,78.23,46.6)))*4375.5);
      float wear=1.-smoothstep(.04,.23+scuff.w*.7,length(delta*vec3(1.,1.5,.72))+.28*grit);
      outgoingLight=mix(outgoingLight,vec3(.036+.22*grit),wear*.93);
    }
    #include <opaque_fragment>
  `,
    )
}
const chrome = metal(0xb9c6ce, 0.8, 0.23),
  rubber = metal(0x17181b, 0, 0.88),
  trim = metal(0x313741)
const brake = flat(0xf21819),
  lights = flat(0xff4835),
  white = flat(0xf6ffff)
function mesh(parent: T.Group, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(g, m)
  obj.position.set(x, y, z)
  obj.castShadow = true
  parent.add(obj)
  return obj
}
function box(parent: T.Group, m: T.Material, size: Point, pos: Point) {
  return mesh(parent, new T.BoxGeometry(...size), m, ...pos)
}
function strip(parent: T.Group, m: T.Material, rows: Point[][]) {
  const n = rows[0].length,
    indices = []
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j
      indices.push(a, a + 1, a + n, a + n, a + 1, a + n + 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  mesh(parent, g, m)
}
// Bake static details into one draw per finish.
function bake(group: T.Group) {
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  for (const child of group.children as T.Mesh[]) {
    const m = child.material as T.Material
    if (!batches.has(m)) batches.set(m, [])
    child.updateMatrix()
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
    g.applyMatrix4(child.matrix)
    g.deleteAttribute('uv')
    if (m === carbon) {
      const p = g.attributes.position,
        uv = new Float32Array(p.count * 2)
      for (let i = 0; i < p.count; i++) {
        uv[2 * i] = p.getX(i) + p.getZ(i) * 0.52
        uv[2 * i + 1] = p.getY(i) + p.getZ(i) * 0.72
      }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    batches.get(m)!.push(g)
  }
  group.clear()
  batches.forEach((parts, m) => mesh(group, compress(mergeGeometries(parts)), m))
}
function wheel() {
  const w = new T.Group()
  const disk = (r: number, d: number, x: number, m: T.Material) =>
    (mesh(w, new T.CylinderGeometry(r, r, d, 48), m, x).rotation.z = Math.PI / 2)
  const profile = [
    [0.245, -0.111],
    [0.285, -0.13],
    [0.335, -0.119],
    [0.354, -0.09],
    [0.357, 0],
    [0.354, 0.09],
    [0.335, 0.119],
    [0.285, 0.13],
    [0.245, 0.111],
    [0.245, -0.111],
  ]
  mesh(
    w,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      64,
    ),
    rubber,
  ).rotation.z = Math.PI / 2
  disk(0.222, 0.17, 0, trim)
  disk(0.192, 0.185, 0, rotor)
  disk(0.058, 0.292, 0, black)
  disk(0.032, 0.3, 0, chrome)
  for (const s of [-1, 1]) {
    for (const [r, t, m] of [
      [0.248, 0.012, chrome],
      [0.276, 0.002, trim],
      [0.324, 0.003, rubber],
    ] as const)
      mesh(w, new T.TorusGeometry(r, t, 6, 60), m, 0.129 * s).rotation.y = Math.PI / 2
    for (let j = 0; j < 48; j++) {
      const a = (j * Math.PI) / 24,
        c = Math.cos(a),
        z = Math.sin(a)
      box(w, trim, [0.117, 0.004, 0.009], [s * 0.055, c * 0.354, z * 0.354]).rotation.set(
        a,
        s * 0.42,
        0,
        'XYZ',
      )
      mesh(
        w,
        new T.CylinderGeometry(0.005, 0.005, 0.006, 5),
        black,
        0.094 * s,
        c * (j % 2 ? 0.159 : 0.176),
        z * (j % 2 ? 0.159 : 0.176),
      ).rotation.z = Math.PI / 2
      if (j % 8 === 0) {
        diskBolt(s * 0.148, 0.045 * c, 0.045 * z)
        for (const f of [-1, 1]) {
          const b = a + f * 0.144
          box(
            w,
            chrome,
            [0.022, 0.222, 0.018],
            [s * 0.128, 0.146 * Math.cos(b), 0.146 * Math.sin(b)],
          ).rotation.x = b + f * 0.19
        }
      }
    }
  }
  function diskBolt(x: number, y: number, z: number) {
    mesh(w, new T.CylinderGeometry(0.008, 0.008, 0.008, 6), chrome, x, y, z).rotation.z = Math.PI / 2
  }
  bake(w)
  return w
}

function hypercar() {
  const body = new T.Group()
  const curve = (m: T.Material, r: number, ...points: Point[]) =>
    mesh(
      body,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
        Math.max(12, points.length * 4),
        r,
        7,
      ),
      m,
    )
  const oval = (m: T.Material, x: number, y: number, z: number, a: number, b: number, c: number) => {
    const obj = mesh(body, new T.SphereGeometry(1, 20, 12), m, x, y, z)
    obj.scale.set(a, b, c)
    return obj
  }
  const bulge = (x: number, k: number) => Math.exp(-(x * x) / (k * k))
  for (const s of [-1, 1]) {
    const rows: Point[][] = [],
      lip: Point[][] = []
    for (let i = 0; i <= 160; i++) {
      const z = (i / 80 - 1) * 2.33
      const d = Math.abs(z) - tune.wheelbase / 2
      const flank = bulge(d, 0.57)
      const rear = T.MathUtils.smoothstep(z, -1, 1)
      const taper = bulge(Math.abs(z) - 2.45, 0.35)
      const w = s * (0.913 + 0.094 * flank + 0.023 * rear - 0.087 * taper)
      const deck = 0.631 + 0.142 * rear - 0.19 * bulge(z + 2.46, 0.54) + 0.034 * bulge(z, 0.8)
      const h = 0.726 + 0.087 * rear + 0.15 * flank - 0.128 * taper
      const arch = Math.abs(d) < 0.414 ? 0.356 + Math.sqrt(0.414 ** 2 - d * d) : 0.144
      const scoop = bulge(z - 0.55, 0.46)
      const p = (x: number, y: number): Point => [w * x, y, z - Math.sign(z) * x * x * 0.192 * taper]
      rows.push([
        p(0, deck),
        p(0.24, deck + 0.007),
        p(0.45, deck - 0.027 * flank),
        p(0.59, deck - 0.034 * flank),
        p(0.68, deck + 0.023),
        p(0.77, h - 0.026),
        p(0.85, h),
        p(0.94, h - 0.024),
        p(0.988, h - 0.072),
        p(1, h - 0.114),
        p(0.997, h - (h - arch) * 0.44),
        p(0.985 - 0.125 * scoop, h - (h - arch) * 0.77),
        p(0.971, arch),
      ])
      lip.push([p(0.972, arch + 0.012), p(0.978, arch), p(0.948, arch - 0.018), p(0.695, arch - 0.019)])
    }
    for (const end of [rows[0], rows[rows.length - 1]]) {
      const dir = Math.sign(end[0][2])
      strip(body, paint, [
        end,
        end.map(([x, y, z]) => [x * 0.967, Math.min(y, dir > 0 ? 0.684 : 0.425), z + dir * 0.028]),
      ])
      strip(body, carbon, [
        end.map(([x, y, z]) => [x * 0.969, Math.min(y, dir > 0 ? 0.69 : 0.43), z + dir * 0.025]),
        end.map(([x, , z]) => [x * 0.98, 0.145, z + dir * 0.032]),
      ])
    }
    strip(body, paint, rows)
    strip(body, carbon, lip)
    // Teardrop greenhouse curves around the occupants and flows into the engine cover.
    const canopy: Point[][] = []
    for (let i = 0; i <= 68; i++) {
      const z = (i / 68) * 2.88 - 1.31,
        a = (z - 0.12) / 1.48
      const k = Math.max(0.001, 1 - a * a)
      const y = 0.63 + 0.594 * Math.pow(k, 1.42)
      const w = (0.763 - 0.088 * a) * Math.pow(k, 0.43)
      const row: Point[] = []
      for (let j = 0; j <= 16; j++) {
        const theta = (j * Math.PI) / 32
        row.push([s * w * Math.sin(theta), 0.68 + (y - 0.68) * Math.pow(Math.cos(theta), 0.64), z])
      }
      canopy.push(row)
    }
    strip(body, crystal, canopy)
    strip(
      body,
      paint,
      canopy.slice(27, 45).map((row) => row.slice(0, 9).map(([x, y, z]) => [x, y + 0.009, z])),
    )
    for (const j of [9, 15])
      curve(
        j === 9 ? paint : black,
        0.018,
        ...canopy
          .slice(11, 56)
          .filter((_, i) => i % 3 === 0)
          .map((row) => row[j]),
      )
    curve(
      paint,
      0.05,
      [s * 0.68, 0.752, -0.87],
      [s * 0.566, 1.006, -0.539],
      [s * 0.49, 1.163, -0.14],
      [s * 0.512, 1.151, 0.34],
      [s * 0.588, 0.983, 0.78],
      [s * 0.68, 0.881, 1.49],
    )
    oval(black, s * 0.31, 0.826, 0.322, 0.23, 0.31, 0.13).rotation.x = 0.22
    oval(trim, s * 0.312, 1.059, 0.33, 0.123, 0.098, 0.072)
    curve(black, 0.018, [s * 0.72, 0.757, -0.59], [s * 0.889, 0.873, -0.566], [s * 1.01, 0.883, -0.602])
    oval(paint, s * 1.015, 0.89, -0.598, 0.133, 0.052, 0.091)
    oval(black, s * 1.022, 0.89, -0.544, 0.113, 0.043, 0.046)
    curve(
      carbon,
      0.046,
      [s * 0.969, 0.162, -1.008],
      [s * 0.914, 0.14, 0],
      [s * 0.98, 0.171, 0.82],
      [s * 0.992, 0.24, 1.011],
    )
    curve(
      electric,
      0.008,
      [s * 0.979, 0.174, -1.008],
      [s * 0.923, 0.154, 0],
      [s * 0.984, 0.184, 0.82],
      [s * 0.997, 0.25, 1.011],
    )
    strip(body, carbon, [
      [
        [s * 0.852, 0.304, -0.47],
        [s * 0.912, 0.353, -0.47],
      ],
      [
        [s * 0.861, 0.212, 0.36],
        [s * 0.949, 0.502, 0.38],
      ],
      [
        [s * 0.939, 0.228, 0.874],
        [s * 0.976, 0.728, 0.806],
      ],
      [
        [s * 0.962, 0.284, 0.993],
        [s * 0.984, 0.7, 0.967],
      ],
    ])
    curve(
      paint,
      0.024,
      [s * 0.899, 0.308, -0.3],
      [s * 0.934, 0.51, 0.31],
      [s * 0.982, 0.74, 0.889],
      [s * 0.978, 0.833, 1.169],
    )
    for (let j = 0; j < 5; j++)
      box(body, black, [0.164, 0.023, 0.037], [s * 0.735, 0.858 - j * 0.002, -1.535 + j * 0.057]).rotation.z =
        s * 0.2
    // Swept light blades follow the rounded nose and rear shoulders.
    const front: Point[] = [
      [s * 0.426, 0.488, -2.306],
      [s * 0.592, 0.536, -2.249],
      [s * 0.793, 0.608, -2.116],
      [s * 0.916, 0.696, -1.922],
    ]
    curve(black, 0.066, ...front)
    for (const dy of [-0.019, 0.019])
      curve(white, 0.012, ...front.map(([x, y, z]): Point => [x + s * 0.033, y + 0.029 + dy, z - 0.052]))
    curve(white, 0.012, [s * 0.838, 0.606, -2.162], [s * 0.852, 0.497, -2.181], [s * 0.796, 0.31, -2.195])
    const tail: Point[] = [
      [0, 0.656, 2.364],
      [s * 0.418, 0.68, 2.348],
      [s * 0.798, 0.746, 2.245],
      [s * 0.933, 0.748, 2.092],
      [s * 0.963, 0.722, 1.855],
    ]
    curve(black, 0.071, ...tail)
    for (const dy of [0, -0.043])
      curve(lights, 0.014, ...tail.map(([x, y, z]): Point => [x * 1.034, y + 0.019 + dy, z + 0.061]))
    for (let j = 0; j < 8; j++) {
      const x = 0.51 + j * 0.043
      box(
        body,
        brake,
        [0.018, 0.073, 0.024],
        [s * x, 0.624 + (0.052 * j) / 8, 2.373 - j * 0.013],
      ).rotation.z = -s * 0.43
    }
    for (let j = 0; j < 4; j++) {
      box(body, carbon, [0.27, 0.028, 0.053], [s * 0.61, 0.345 + j * 0.062, 2.325]).rotation.y = s * 0.17
      box(body, black, [0.326, 0.028, 0.06], [s * 0.59, 0.226 + j * 0.05, -2.319]).rotation.y = -s * 0.19
    }
    for (const x of [0.69, 0.536]) {
      mesh(body, new T.CylinderGeometry(0.078, 0.069, 0.276, 32), chrome, s * x, 0.242, 2.303).rotation.x =
        Math.PI / 2
      mesh(body, new T.CylinderGeometry(0.064, 0.063, 0.018, 32), black, s * x, 0.242, 2.439).rotation.x =
        Math.PI / 2
    }
    for (let j = 0; j < 4; j++)
      box(body, carbon, [0.024, 0.177, 0.563], [s * (0.074 + j * 0.113), 0.166, 2.159]).rotation.x = -0.155
  }
  mesh(body, new T.TorusGeometry(0.138, 0.014, 8, 32), black, -0.328, 0.892, -0.337).rotation.x = 0.32
  oval(trim, 0, 0.74, -0.52, 0.661, 0.124, 0.176)
  for (const s of [-1, 1]) {
    const z = s * 2.236
    oval(carbon, 0, 0.348, z, 0.881, 0.207, 0.114)
    curve(
      paint,
      0.044,
      [s * 0.837, 0.608, 2.181],
      [s * 0.86, 0.401, 2.226],
      [s * 0.827, 0.233, 2.314],
      [s * 0.77, 0.17, 2.326],
    )
    curve(
      paint,
      0.039,
      [s * 0.811, 0.51, -2.181],
      [s * 0.871, 0.301, -2.222],
      [s * 0.774, 0.179, -2.311],
      [s * 0.41, 0.155, -2.359],
    )
    curve(paint, 0.032, [s * 0.27, 0.39, -2.359], [s * 0.333, 0.27, -2.377], [s * 0.41, 0.155, -2.359])
    for (let j = 0; j < 4; j++) box(body, trim, [0.51, 0.016, 0.029], [0, 0.21 + j * 0.046, -2.365])
    oval(paint, 0, s === 1 ? 0.69 : 0.466, z, 0.882, 0.113, 0.142)
    oval(carbon, 0, 0.139, z, 0.953, 0.048, 0.201)
  }
  for (let i = 0; i < 8; i++)
    box(body, carbon, [0.865, 0.038, 0.082], [0, 0.852 - i * 0.009, 1.164 + i * 0.106]).rotation.x = 0.17
  box(body, brake, [0.46, 0.021, 0.033], [0, 0.856, 1.214])
  bake(body)
  return body
}
function coupe(fastback: boolean) {
  const body = new T.Group()
  const tube = (m: T.Material, r: number, ...points: Point[]) =>
    mesh(
      body,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 20, r, 7),
      m,
    )
  const hood = fastback ? 0.88 : 0.78
  for (const s of [-1, 1]) {
    const panels: Point[][] = [],
      arch: Point[][] = []
    for (let i = 0; i <= 144; i++) {
      const z = (i / 72 - 1) * 2.33
      const d = Math.abs(z) - tune.wheelbase / 2
      const bulge = Math.exp(-d * d * 3.2)
      const tip = T.MathUtils.smoothstep(Math.abs(z), 1.94, 2.34)
      const w = s * (0.921 + (fastback ? 0.022 : 0) + 0.069 * bulge - 0.064 * tip)
      const base = Math.abs(d) < 0.41 ? 0.36 + Math.sqrt(0.41 ** 2 - d * d) : 0.155
      const h = hood + (0.947 - hood) * T.MathUtils.smoothstep(z, -1.25, 0.83) - 0.066 * tip
      const f = h + 0.066 * bulge
      const p = (x: number, y: number): Point => [w * x, y, z - 0.085 * Math.sign(z) * tip * x * x]
      panels.push([
        p(0, h),
        p(0.33, h),
        p(0.42, h - 0.013),
        p(0.7, h + 0.008),
        p(0.79, f),
        p(0.95, f - 0.014),
        p(1, f - 0.066),
        p(0.995, f - 0.109),
        p(0.977, Math.max(f - 0.135, base)),
        p(0.96, base + 0.045),
        p(0.99, base),
      ])
      arch.push([p(0.993, base + 0.014), p(0.996, base - 0.01), p(0.71, base - 0.01)])
      if (fastback && z < -0.89 && i > 0) {
        const row = panels[i],
          prev = panels[i - 1]
        strip(
          body,
          carbon,
          [prev, row].map((r) =>
            [0.055, 0.28].map((x) => [r[0][0] + x * w, r[0][1] + 0.004, r[0][2] - 0.004 * tip]),
          ),
        )
      }
    }
    strip(body, paint, panels)
    strip(body, carbon, arch)
    for (const z of [-1, 1]) {
      mesh(
        body,
        new T.CylinderGeometry(0.404, 0.405, 0.036, 40),
        black,
        s * 0.663,
        0.357,
        (z * tune.wheelbase) / 2,
      ).rotation.z = Math.PI / 2
      const seam = panels[72 + z * 23].slice(6, 10)
      for (let j = 1; j < seam.length; j++) {
        const a = seam[j - 1],
          b = seam[j]
        tube(black, 0.004, a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]], b)
      }
    }
    tube(trim, 0.008, [s * 0.968, 0.31, -1.045], [s * 0.919, 0.253, 0], [s * 0.973, 0.396, 1.041])
    tube(paint, 0.024, [s * 0.975, 0.25, -1.04], [s * 0.928, 0.203, 0], [s * 0.977, 0.345, 1.029])
    const cabin: Point[][] = []
    for (let i = 0; i <= 56; i++) {
      const u = i / 56,
        z = (fastback ? -0.95 : -1.22) + u * (fastback ? 2.96 : 2.84)
      const k = Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), fastback ? 1.76 : 2.65))
      const base = 0.831 + 0.087 * u,
        h = base + k * (fastback ? 0.476 : 0.546)
      const w = s * (0.812 - 0.147 * k)
      cabin.push([
        [0, h, z],
        [w * 0.65, h - 0.008 * k, z],
        [w * 0.94, h - 0.042 * k, z],
        [w, h - 0.071 * k, z],
        [s * 0.784, base + 0.105 * k, z],
        [s * 0.815, base - 0.037, z],
      ])
    }
    strip(body, crystal, cabin)
    strip(
      body,
      paint,
      cabin.slice(18, fastback ? 32 : 38).map((r) => r.slice(0, 4).map(([x, y, z]) => [x, y + 0.012, z])),
    )
    tube(paint, 0.039, ...cabin.map((r) => r[3]))
    tube(black, 0.023, ...cabin.map((r) => r[4]))
    for (const n of [16, 34, 44])
      tube(n === 34 ? black : paint, n === 44 ? 0.066 : 0.025, ...cabin[n].slice(3))
    box(body, carbon, [0.092, 0.105, 2.04], [s * 0.911, 0.151, 0])
    box(body, chrome, [0.027, 0.031, 0.17], [s * (fastback ? 0.942 : 0.922), 0.74, 0.49])
    box(body, black, [0.44, 0.5, 0.21], [s * 0.34, 0.89, 0.33]).rotation.x = 0.18
    box(body, black, [0.23, 0.14, 0.12], [s * 0.34, 1.165, 0.391])
    tube(carbon, 0.029, [s * 0.79, 0.855, -0.6], [s * 0.95, 0.93, -0.66], [s * 1.01, 0.94, -0.67])
    mesh(body, new T.SphereGeometry(1, 16, 8), paint, s * 1.003, 0.966, -0.66).scale.set(0.131, 0.066, 0.095)
    for (const end of [-1, 1]) {
      const rear = end > 0
      const top = rear ? 0.878 : hood - 0.064
      const bumper: Point[][] = [],
        intake: Point[][] = [],
        splitter: Point[][] = []
      for (let j = 0; j <= 22; j++) {
        const u = j / 22
        const z = end * (2.354 - 0.114 * u ** 4)
        const v = (y: number, d: number, x = 0.88): Point => [s * x * u, y, z + end * d]
        bumper.push([
          v(top, -0.139),
          v(top, -0.014),
          v(top - 0.032, 0.009),
          v(0.411, 0.001),
          v(0.363, 0.025),
          v(0.269, 0),
          v(0.163, -0.08),
          v(0.138, -0.21),
        ])
        intake.push([
          v(top - 0.046, 0.017, 0.858),
          v(top - 0.07, 0.03, 0.866),
          v(top - 0.293, 0.03, 0.843),
          v(top - 0.307, 0.013, 0.829),
        ])
        splitter.push([
          v(0.277, -0.02, 0.899),
          v(0.251, 0.012, 0.91),
          v(0.18, 0.022, 0.912),
          v(0.157, 0.075, 0.935),
          v(0.123, 0.067, 0.941),
          v(0.117, -0.29, 0.91),
        ])
      }
      strip(body, paint, bumper)
      strip(body, carbon, intake)
      strip(body, carbon, splitter)
    }
    if (s > 0) {
      for (let i = 0; i < 5; i++) box(body, trim, [0.96, 0.016, 0.04], [0, hood - 0.32 + i * 0.04, -2.38])
      box(body, black, [0.916, 0.117, 0.08], [0, 0.299, -2.354])
      box(body, black, [0.63, 0.188, 0.035], [0, 0.449, 2.38])
      box(body, brake, [0.383, 0.022, 0.021], [0, 0.795, 2.396])
    }
    for (const dy of [0, 0.079]) {
      const line: Point[] = [0.476, 0.57, 0.68, 0.792].map((x) => [
        s * x,
        hood - 0.205 - dy + (x - 0.47) * 0.128,
        -2.402 + 0.114 * (x / 0.856) ** 4,
      ])
      tube(white, 0.012, ...line)
    }
    for (const j of [0, 1, 2]) {
      const z = -2.385 + 0.114 * (0.692 / 0.88) ** 4
      box(body, black, [0.257, 0.024, 0.044], [s * 0.674, 0.303 + 0.037 * j, z]).rotation.y = s * 0.21
    }
    tube(
      paint,
      0.021,
      [0, hood - 0.067, -2.357],
      [s * 0.46, hood - 0.063, -2.35],
      [s * 0.76, hood - 0.072, -2.293],
      [s * 0.869, hood - 0.123, -2.216],
    )
    if (fastback) {
      for (let j = 0; j < 3; j++)
        box(
          body,
          lights,
          [0.057, 0.183, 0.026],
          [s * (0.477 + j * 0.128), 0.69, 2.404 - 0.022 * j],
        ).rotation.z = -s * 0.27
      if (s > 0) box(body, carbon, [1.74, 0.058, 0.172], [0, 0.909, 2.265]).rotation.x = -0.23
    } else {
      for (const x of [0.465, 0.692]) {
        mesh(
          body,
          new T.TorusGeometry(0.083, 0.022, 8, 28),
          lights,
          s * x,
          0.686,
          2.408 - 0.115 * (x / 0.86) ** 4,
        ).rotation.y = s * 0.54 * (x / 0.86) ** 3
        mesh(
          body,
          new T.TorusGeometry(0.045, 0.007, 8, 24),
          brake,
          s * x,
          0.686,
          2.407 - 0.115 * (x / 0.86) ** 4,
        ).rotation.y = s * 0.54 * (x / 0.86) ** 3
      }
    }
    for (const x of [0.56, 0.732]) {
      mesh(body, new T.CylinderGeometry(0.083, 0.078, 0.24, 24), chrome, s * x, 0.235, 2.299).rotation.x =
        Math.PI / 2
      mesh(body, new T.CylinderGeometry(0.066, 0.065, 0.01, 24), black, s * x, 0.235, 2.421).rotation.x =
        Math.PI / 2
    }
    for (let i = 0; i < 4; i++) box(body, carbon, [0.022, 0.16, 0.43], [s * (0.066 + i * 0.12), 0.165, 2.184])
  }
  bake(body)
  return body
}
export class Car {
  root = new T.Group()
  shadow: T.Mesh
  body = new T.Group()
  private shells = [hypercar()]
  model = 0
  private plate = new T.CanvasTexture(document.createElement('canvas'))
  configure(id: number, color: string, label: string) {
    this.model = id
    this.shells[id] ??= coupe(id === 2)
    if (!this.shells[id].parent) this.body.add(this.shells[id])
    this.shells.forEach((shell, i) => (shell.visible = i === id))
    this.wing.visible = id !== 2
    for (const panel of this.panels) panel.visible = !id
    paint.color.set(color)
    const c = this.plate.image.getContext('2d')!
    c.fillStyle = '#eff0de'
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#16468e'
    c.fillRect(0, 0, 55, 128)
    c.fillStyle = 'white'
    c.font = 'bold 22px sans-serif'
    c.textAlign = 'center'
    c.fillText('IND', 27, 93)
    c.fillStyle = '#14181c'
    c.font = '900 84px sans-serif'
    c.fillText(label || 'SKYBANNER', 281, 94, 421)
    this.plate.needsUpdate = true
  }
  wing = new T.Group()
  glow = new T.PointLight(0xff1506, 0, 4, 2)
  panels: T.Mesh[] = []
  flares: T.Sprite[] = []
  probe = new T.CubeCamera(
    0.45,
    72,
    new T.WebGLCubeRenderTarget(64, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
  )
  sampled = -999
  markImpact(d: Drive) {
    if (d.shock < 0.22 || !d.contact) return
    const dx = d.contactPoint.x - d.position.x,
      dz = d.contactPoint.z - d.position.z
    const c = Math.cos(d.yaw),
      s = Math.sin(d.yaw)
    scuff.value.set(c * dx - s * dz, d.contactPoint.y - d.position.y + tune.height, s * dx + c * dz, d.shock)
  }
  reflect(renderer: T.WebGLRenderer, scene: T.Scene, frame: number, high: boolean, wet: boolean) {
    paint.roughness = wet ? 0.135 : 0.224
    crystal.roughness = wet ? 0.047 : 0.085
    if (!high) {
      paint.envMap = crystal.envMap = null
      this.sampled = -999
      return
    }
    if (
      frame - this.sampled < 36 ||
      (this.sampled >= 0 && this.probe.position.distanceToSquared(this.root.position) < 16)
    )
      return
    this.sampled = frame
    this.probe.position.copy(this.root.position).y += 1.11
    this.root.visible = false
    const shadows = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    this.probe.update(renderer, scene)
    renderer.shadowMap.autoUpdate = shadows
    this.root.visible = true
    paint.envMap = crystal.envMap = this.probe.renderTarget.texture
    paint.envMapIntensity = 1.34
  }
  wheels: T.Group[] = []
  constructor() {
    const w = wheel()
    this.root.add(this.body)
    this.body.add(this.wing, this.glow)
    this.plate.image.width = 512
    this.plate.image.height = 128
    this.plate.colorSpace = T.SRGBColorSpace
    const plate = new T.MeshBasicMaterial({ map: this.plate, toneMapped: false })
    mesh(this.body, new T.PlaneGeometry(0.572, 0.143), plate, 0, 0.449, 2.406)
    mesh(this.body, new T.PlaneGeometry(0.478, 0.119), plate, 0, 0.292, -2.407).rotation.y = Math.PI
    this.glow.position.set(0, 0.49, 2.64)
    strip(
      this.wing,
      carbon,
      Array.from({ length: 31 }, (_, i) => {
        const x = (i - 15) / 15
        return [
          [x * 0.978, 0.044 * x * x, -0.125],
          [x * 0.978, 0.044 * x * x + 0.022, 0],
          [x * 0.978, 0.052 * x * x, 0.107],
          [x * 0.978, 0.052 * x * x - 0.028, 0.109],
          [x * 0.978, 0.044 * x * x - 0.02, -0.126],
        ]
      }),
    )
    for (const s of [-1, 1]) {
      box(this.wing, paint, [0.025, 0.103, 0.273], [s * 0.971, 0.055, 0]).rotation.x = -0.14
      box(this.wing, carbon, [0.041, 0.331, 0.084], [s * 0.501, -0.18, -0.023]).rotation.x = -0.32
      this.panels.push(box(this.body, carbon, [0.166, 0.034, 0.46], [s * 0.684, 0.886, 1.57]))
    }
    for (let i = 0; i < 4; i++) {
      const tire = w.clone()
      this.root.add(tire)
      this.wheels.push(tire)
      const side = i % 2 ? 1 : -1
      box(
        this.root,
        metal(0xc42914),
        [0.041, 0.18, 0.084],
        [side * 0.932, 0.376, ((i < 2 ? -1 : 1) * tune.wheelbase) / 2 + 0.117],
      )
    }
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#000e')
    gradient.addColorStop(0.62, '#000a')
    gradient.addColorStop(1, '#0000')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
    for (const s of [-1, 1]) {
      const light = canvas.cloneNode() as HTMLCanvasElement
      const g = light.getContext('2d')!
      g.drawImage(canvas, 0, 0)
      g.globalCompositeOperation = 'source-in'
      g.fillStyle = 'white'
      g.fillRect(0, 0, 128, 128)
      const flare = new T.Sprite(
        new T.SpriteMaterial({
          map: new T.CanvasTexture(light),
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      )
      flare.material.color.setHex(0xff2105)
      flare.scale.set(0.97, 0.26, 1)
      flare.position.set(s * 0.52, 0.709, 2.437)
      this.body.add(flare)
      this.flares.push(flare)
    }
    const shadow = mesh(
      this.root,
      new T.PlaneGeometry(3.37, 6.85),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }),
      0,
      0.022,
      0,
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.castShadow = false
    this.shadow = shadow
  }
  update(d: Drive, alpha: number, hand = false, wet = false, surge = 0) {
    if (!d.ticks) scuff.value.w = 0
    this.shadow.visible = !d.airborne
    this.root.position.lerpVectors(d.previous, d.position, alpha)
    this.root.position.y -= tune.height
    this.root.rotation.set(
      d.grade,
      T.MathUtils.lerp(d.previousYaw, d.yaw, alpha) + d.skills.spin,
      d.bank,
      'YXZ',
    )
    this.body.position.y = d.heave
    this.body.rotation.set(d.pitch, 0, d.roll)
    const hot = hand || d.braking
    brake.color.setRGB(hot ? 6 : 1, hot ? 0.094 : 0.006, 0.003)
    lights.color.setRGB(hot ? 9 : 2, hot ? 0.17 : 0.016, 0.004)
    for (const f of this.flares) f.material.opacity = hot ? 0.83 : 0.21
    this.glow.intensity = hot ? (wet ? 12 : 5) : 0.25
    const lift = Math.max(surge, d.boost * 0.83, Math.min(1, d.speed / 60) * (hot ? 1 : 0.5))
    this.wing.position.set(0, this.model === 1 ? 1.139 + lift * 0.067 : 0.836 + lift * 0.204, 2.122)
    this.wing.rotation.x = -0.035 - lift * 0.179
    for (const panel of this.panels) panel.rotation.x = 0.139 + lift * 0.39
    electric.color.setRGB(0.02, 0.06 + surge * 3, 0.06 + surge * 5)
    burn.value = surge
    phase.value = d.ticks * 0.39
    paint.emissive.setRGB(0, 0.065 * surge, 0.085 * surge)
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i],
        x = ((i % 2) - 0.5) * tune.track,
        z = (i < 2 ? -0.5 : 0.5) * tune.wheelbase
      w.position.set(
        x,
        tune.radius + T.MathUtils.clamp(d.suspension[i] - x * d.bank + z * d.grade, -0.06, 0.045),
        z,
      )
      w.rotation.order = 'YXZ'
      w.rotation.y = i < 2 ? d.steerAngle : 0
      w.rotation.x = -d.travel / tune.radius
    }
  }
}

import type { Motorist } from './traffic.ts'
import { road, wrap } from './circuit.ts'
// Each traffic car draws its four wheels together using this shared rim.
const hub = new T.CylinderGeometry(0.349, 0.349, 0.216, 18).rotateZ(Math.PI / 2)
const rim = hub.toNonIndexed()
const colors = []
for (let i = 0; i < rim.attributes.position.count; i++) {
  const side = Math.abs(rim.attributes.normal.getX(i)) > 0.95
  const v = side && Math.floor(i / 3) % 2 ? 0.22 : 0.019
  colors.push(v, v, v)
}
rim.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
const wheelMaterial = new T.MeshLambertMaterial({ vertexColors: true })

export function trafficModel(c: Motorist, id: number, livery?: number) {
  const root = new T.Group(),
    shell = new T.Group()
  root.add(shell)
  const { kind, length: l, width: w, height: h } = c
  const taxi = kind === 'taxi',
    bus = kind === 'bus',
    cargo = bus || kind === 'van',
    short = cargo || kind === 'compact' || kind === 'suv'
  const finish = metal(
    livery ??
      (taxi
        ? 0xffb310
        : bus
          ? 0x158ea8
          : [0x375775, 0xa53528, 0xd9dddf, 0x334049, 0xe3d7b8, 0x246963, 0x807674][id % 7]),
    0.31,
    0.35,
  )
  finish.roughness = 0.265
  const lamp = flat(0xb51d12)
  const belt = cargo ? 1.14 : h * 0.58
  const shape = [
    [-0.5, 0.4, 0.76],
    [-0.487, 0.456, 0.844],
    [-0.46, 0.48, 0.91],
    [-0.32, 0.5, 0.98],
    [0.28, 0.5, 1],
    [0.46, 0.48, 0.98],
    [0.489, 0.46, 0.943],
    [0.5, 0.425, 0.88],
  ]
  for (const s of [-1, 1]) {
    strip(
      shell,
      finish,
      shape.map(([z, x, y]) => [
        [0, belt * y + 0.026, z * l],
        [s * w * x * 0.58, belt * y + 0.013, z * l],
        [s * w * x * 0.85, belt * y, z * l],
        [s * w * x, belt * y - 0.075, z * l],
        [s * w * x * 1.014, belt * 0.61, z * l],
        [s * w * x, 0.29, z * l],
        [s * w * x * 0.92, 0.19, z * l],
        [0, 0.19, z * l],
      ]),
    )
    const back = short ? 0.48 : 0.32,
      front = cargo ? -0.45 : -0.29
    const cabin = [
      [front, belt * 0.95, 0.44],
      [cargo ? -0.37 : -0.113, h - 0.085, 0.36],
      [back - 0.14, h - 0.065, 0.37],
      [back, short ? h - 0.21 : belt, 0.436],
    ]
    strip(
      shell,
      glass,
      cabin.map(([z, y, x]) => [
        [0, y + 0.045, z * l],
        [s * x * w, y - 0.03, z * l],
        [s * w * 0.456, belt - 0.04, z * l],
      ]),
    )
    const roofFront = cargo ? -0.37 : -0.113
    const roofBack = short ? 0.436 : back - 0.14
    strip(
      shell,
      finish,
      [
        [roofFront, h - 0.078],
        [roofFront + 0.05, h],
        [roofBack - 0.04, h],
        [roofBack, h - 0.08],
      ].map(([z, y]) => [
        [0, y + 0.045, z * l],
        [s * w * 0.29, y - 0.009, l * z],
        [s * w * 0.37, y - 0.045, l * z],
        [s * w * 0.395, y - 0.104, l * z],
      ]),
    )
    for (let j = 1; j <= (bus ? 6 : 2); j++) {
      const z = roofFront + ((roofBack - roofFront) * j) / (bus ? 6 : 2)
      strip(
        shell,
        finish,
        [z * l - 0.052, z * l + 0.052].map((a) => [
          [s * w * 0.465, belt - 0.04, a],
          [s * w * 0.38, h - 0.033, a],
        ]),
      )
    }
    box(shell, trim, [0.024, 0.035, 0.17], [s * w * 0.49, belt - 0.16, 0])
    if (taxi || bus)
      box(shell, bus ? white : metal(0x163d69), [0.018, 0.084, l * 0.78], [s * w * 0.5, belt - 0.17, 0])
    box(shell, black, [0.466, short ? 0.27 : 0.17, 0.081], [s * w * 0.334, belt * 0.7, l * 0.495])
    for (const dy of [-0.028, 0.028])
      box(shell, lamp, [0.401, 0.029, 0.068], [s * w * 0.334, belt * 0.7 + dy, l * 0.502])
    box(shell, chrome, [0.084, 0.061, 0.068], [s * w * 0.246, belt * 0.7, l * 0.504])
    box(shell, white, [0.36, 0.14, 0.08], [s * w * 0.324, belt * 0.64, -l * 0.5])
    box(shell, chrome, [0.16, 0.1, 0.17], [s * w * 0.52, belt + 0.065, -0.19 * l])
  }
  for (const s of [-1, 1]) {
    box(
      shell,
      finish,
      [w * 0.85, belt * 0.87 - 0.2, 0.082],
      [0, (belt * 0.87 + 0.2) / 2, s * (l * 0.5 - 0.04)],
    )
    box(shell, taxi ? chrome : black, [w * 0.94, 0.115, 0.13], [0, 0.33, s * l * 0.497])
    box(shell, white, [0.38, 0.12, 0.028], [0, 0.47, s * (l * 0.5 + 0.015)])
  }
  if (short) {
    box(shell, finish, [w * 0.887, h - belt - 0.05, 0.13], [0, (h + belt) / 2 - 0.06, l * 0.459])
    box(shell, glass, [w * 0.743, (h - belt) * 0.62, 0.04], [0, (h + belt) / 2, l * 0.46 + 0.068])
  }
  if (kind === 'van')
    box(shell, finish, [w * 0.926, h - belt, 0.61 * l], [0, (h + belt) * 0.5 - 0.045, 0.15 * l])
  if (taxi) {
    box(shell, black, [0.61, 0.205, 0.24], [0, h + 0.055, 0])
    box(shell, finish, [0.53, 0.138, 0.248], [0, h + 0.058, 0])
    for (const s of [-1, 1]) {
      box(shell, chrome, [0.094, 0.086, l * 0.78], [s * w * 0.48, 0.4, 0])
      mesh(shell, new T.SphereGeometry(0.156, 12, 8), white, s * w * 0.328, 0.65, -l * 0.485)
    }
  }
  box(shell, black, [w * 0.43, 0.23, 0.045], [0, belt * 0.61, -l * 0.507])
  for (const y of [0.54, 0.59, 0.64, 0.69])
    box(shell, chrome, [w * 0.39, 0.017, 0.06], [0, belt * y, -l * 0.51])
  for (const side of [-1, 1]) {
    box(shell, chrome, [0.055, 0.049, 0.23], [side * w * 0.499, belt - 0.17, l * 0.21])
    box(shell, black, [0.054, 0.078, l * 0.85], [side * w * 0.47, 0.28, 0])
  }
  if (livery) {
    box(shell, black, [w * 0.96, 0.055, 0.26], [0, h * 0.81, l * 0.425])
    for (const s of [-1, 1]) {
      box(shell, black, [0.04, h * 0.26, 0.09], [w * 0.31 * s, h * 0.68, l * 0.425])
      box(shell, white, [0.15, 0.025, l * 0.22], [s * 0.13, h + 0.044, 0])
    }
  }
  bake(shell)
  const details = shell.children.filter((part) => {
    const material = (part as T.Mesh).material
    return material !== finish && material !== glass && material !== lamp
  })
  const wheels = new T.InstancedMesh(rim, wheelMaterial, 4)
  wheels.castShadow = true
  root.add(wheels)
  const tire = new T.Object3D()
  tire.scale.setScalar(bus ? 1.27 : 0.98)
  const offsets: T.Vector3[] = []
  for (const s of [-1, 1])
    for (const a of [-1, 1]) {
      offsets.push(new T.Vector3(s * (w / 2 - 0.067), bus ? 0.448 : 0.341, l * 0.307 * a))
    }
  const shade = mesh(
    root,
    new T.CircleGeometry(1, 16),
    new T.MeshBasicMaterial({ color: 0x15171b, transparent: true, opacity: 0.52, depthWrite: false }),
    0,
    0.032,
    0,
  )
  shade.rotation.x = -Math.PI / 2
  shade.scale.set(w * 0.67, l * 0.605, 1)
  shade.castShadow = false
  return {
    root,
    update(alpha: number, eye: T.Vector3, high: boolean) {
      root.position.lerpVectors(c.last, c.position, alpha)
      root.position.y -= 0.62
      const slope = (road[wrap(c.index + 1)].p.y - road[wrap(c.index - 1)].p.y) / 4
      root.rotation.set(
        slope,
        T.MathUtils.lerp(c.lastYaw, c.yaw, alpha),
        road[c.index].bank,
        'YXZ',
      )
      shell.rotation.set(c.pitch, 0, c.lean)
      lamp.color.setHex(c.braking ? 0xff6443 : 0xba1714)
      const near = root.position.distanceToSquared(eye) < (high ? 100 : 65) ** 2
      for (const part of details) part.visible = near
      if (near || !wheels.boundingSphere) {
        tire.rotation.x = -c.travel / 0.35
        for (let i = 0; i < offsets.length; i++) {
          tire.position.copy(offsets[i])
          tire.updateMatrix()
          wheels.setMatrixAt(i, tire.matrix)
        }
        wheels.instanceMatrix.needsUpdate = true
        if (!wheels.boundingSphere) wheels.computeBoundingSphere()
      }
    },
  }
}
