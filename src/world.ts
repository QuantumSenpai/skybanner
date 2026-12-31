import { wetness, lightning, pavement } from './weather.ts'
import * as T from 'three'
import { read, VK_FORMAT_BC1_RGB_SRGB_BLOCK } from 'three/addons/libs/ktx-parse.module.js'
import { frontage, metro, harbour } from './kolkata.ts'
import { sites } from './skychain.ts'
import {
  laneCount,
  rampOffset,
  rampHalf,
  stripOffset,
  shoulder,
  transitOffset,
  crest,
  gates,
  count,
  road,
  wrap,
  works,
  worksOffset,
  strips,
  stripSide,
  ramps,
  leap,
  rampHeight,
  jumps,
  jumpAt,
} from './circuit.ts'

let seed = 34
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
function surface(grass = false) {
  return texture(512, 512, (ctx) => {
    const im = ctx.createImageData(512, 512)
    for (let i = 0; i < im.data.length; i += 4) {
      const x = (i / 4) % 512,
        y = Math.floor(i / 2048)
      const v = rand() * 35 + Math.sin(x * 0.098) * 3 + Math.cos(y * 0.06136 + x * 0.02454) * 3
      im.data.set(grass ? [v + 98, v + 122, v + 44, 255] : [v + 62, v + 67, v + 73, 255], i)
    }
    ctx.putImageData(im, 0, 0)
    if (!grass) {
      for (let j = 0; j < 6; j++) {
        ctx.strokeStyle = '#201c191f'
        ctx.lineWidth = 0.8
        ctx.beginPath()
        let x = rand() * 512,
          y = rand() * 512
        ctx.moveTo(x, y)
        for (let k = 0; k < 12; k++) {
          x += rand() * 13 - 4
          y += rand() * 8 - 4
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.fillStyle = '#151b200e'
      ctx.fillRect(28, 142, 115, 163)
    }
    for (let j = 0; j < 1200; j++) {
      ctx.fillStyle = rand() > 0.5 ? '#ffffff0a' : '#10131510'
      ctx.fillRect(rand() * 512, rand() * 512, rand() * 9, rand() * 35)
    }
  })
}
function skyMap(light: number) {
  const name = ['qwantani_late_afternoon', 'qwantani_sunset', 'qwantani_night', 'kloofendal_overcast'][light]
  const map = name
    ? new T.TextureLoader().load('/surfaces/' + name + '_puresky.jpg')
    : texture(1024, 512, (ctx) => {
        const storm = light === 4
        const grad = ctx.createLinearGradient(0, 0, 0, 512)
        grad.addColorStop(0, storm ? '#060815' : '#3b3333')
        grad.addColorStop(0.48, storm ? '#61748c' : '#ffdda6')
        grad.addColorStop(1, '#15181d')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 1024, 512)
        const clouds = document.createElement('canvas'),
          c = clouds.getContext('2d')!
        for (let layer = 0; layer < 6; layer++) {
          clouds.width = 12 << layer
          clouds.height = 4 << layer
          for (let i = 0; i < clouds.width * clouds.height; i++) {
            c.fillStyle = rand() < 0.55 ? '#080e19' : '#ced7df'
            c.fillRect(i % clouds.width, Math.floor(i / clouds.width), 1, 1)
          }
          ctx.globalAlpha = (storm ? 0.22 : 0.105) / (1 + layer * 0.65)
          ctx.drawImage(clouds, 0, 0, 1024, 253)
        }
      })
  map.colorSpace = T.SRGBColorSpace
  map.mapping = T.EquirectangularReflectionMapping
  return map
}
function facade(style: number) {
  return texture(256, 512, (ctx) => {
    ctx.fillStyle = ['#ead7b6', '#c1d0d4', '#d39671', '#f6edda', '#597888'][style]
    ctx.fillRect(0, 0, 256, 512)
    for (let j = 0; j < 16; j++) {
      ctx.fillStyle = '#1e2b393e'
      ctx.fillRect(0, j * 32, 256, 3)
      for (let i = 0; i < 8; i++) {
        const w = style === 4 ? 30 : 20
        ctx.fillStyle = ['#324858', '#637e8a', '#253947', '#90a7ab'][~~(rand() * 4)]
        ctx.fillRect(i * 32 + 1, j * 32 + 5, w, 21)
        ctx.fillStyle = '#17243388'
        ctx.fillRect(i * 32 + 1, j * 32 + 5, w, 5)
        ctx.fillRect(i * 32 + 1, j * 32 + 10, 3, 16)
        if (style % 2) ctx.fillRect(i * 32 + w / 2, j * 32 + 6, 2, 20)
        if ((i + j * 5 + style) % 7 === 0) {
          ctx.fillStyle = '#edd4ab99'
          ctx.fillRect(i * 32 + 4, j * 32 + 7, w - 3, 11)
        }
        ctx.fillStyle = '#ffffff77'
        ctx.fillRect(i * 32, j * 32 + 26, w + 1, 2)
      }
    }
  })
}
const lambert = (color: number, map?: T.Texture) =>
  new T.MeshLambertMaterial({ color, map: map ?? null, side: T.DoubleSide })
function foliage(type: string) {
  return texture(256, 256, (ctx) => {
    if (type === 'palm') {
      ctx.strokeStyle = '#acc282'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(0, 148)
      ctx.quadraticCurveTo(105, 38, 256, 185)
      ctx.stroke()
      for (let i = 0; i < 110; i++) {
        const t = i / 110,
          x = t * 256,
          y = 148 - 220 * t + 257 * t * t
        ctx.strokeStyle = rand() < 0.5 ? '#b0ca85' : '#809c61'
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + Math.sin(t * 3) * 42, y + Math.sin(t * 3) * 85)
        ctx.stroke()
      }
    } else if (type === 'grass') {
      for (let i = 0; i < 320; i++) {
        const x = rand() * 256,
          y = rand() * 185 + 40
        ctx.fillStyle = rand() < 0.5 ? '#c1c879' : '#7e9655'
        ctx.beginPath()
        ctx.moveTo(x, 256)
        ctx.lineTo(x + rand() * 68 - 34, y)
        ctx.lineTo(x + 6, 256)
        ctx.fill()
        if (i % 18 === 0) {
          ctx.fillStyle = '#fff5c1'
          ctx.fillRect(x, y, 6, 7)
        }
      }
    } else {
      function twig(x: number, y: number, angle: number, r: number, level: number) {
        const u = x + Math.sin(angle) * r,
          v = y - Math.cos(angle) * r
        ctx.strokeStyle = '#644836'
        ctx.lineWidth = level * 0.6
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(u, v)
        ctx.stroke()
        if (level > 0) {
          for (let i = -1; i <= 1; i++)
            twig(u, v, angle + i * 0.74 + rand() * 0.55 - 0.27, r * (0.57 + rand() * 0.28), level - 1)
          return
        }
        for (let i = 0; i < 24; i++) {
          const shade = ~~(112 + rand() * 94 + (128 - v) * 0.35)
          ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
          ctx.beginPath()
          ctx.ellipse(
            u + rand() * 32 - 16,
            v + rand() * 29 - 15,
            1 + rand() * 2,
            3 + rand() * 4,
            angle + rand() * 2,
            0,
            7,
          )
          ctx.fill()
        }
      }
      for (let i = 0; i < 8; i++) twig(128, 162, (i - 3.5) * 0.52, 31 + rand() * 15, 3)
    }
  })
}
export function buildWorld(scene: T.Scene, renderer: T.WebGLRenderer) {
  const sky = skyMap(0)
  scene.background = scene.environment = sky
  scene.environmentIntensity = 1.34
  scene.fog = new T.FogExp2(0xd4dedf, 0.0041)
  const sun = new T.DirectionalLight(0xffe3b5, 3.15)
  const ambient = new T.HemisphereLight(0xc2dfff, 0xb8a899, 1.04)
  scene.add(sun, sun.target, ambient)
  const street = lambert(0x222938)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 3, far: 185 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00023
  sun.shadow.normalBias = 0.028
  const grain = surface()
  const loader = new T.TextureLoader()
  function asset(name: string, color = true) {
    const t = loader.load('/surfaces/' + name + '.jpg')
    if (color) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 8
    return t
  }
  const asphalt = new T.MeshStandardMaterial({
    map: asset('asphalt_track_diff'),
    normalMap: asset('asphalt_track_nor_gl', false),
    normalScale: new T.Vector2(0.84, 0.84),
    roughnessMap: asset('asphalt_track_rough', false),
    aoMap: asset('asphalt_track_ao', false),
  })
  const { reflect, surface: setSurface } = pavement(asphalt)
  const grass = lambert(0x93ab77)
  async function loadGrass() {
    if (renderer.extensions.has('WEBGL_compressed_texture_s3tc_srgb')) {
      try {
        // This local KTX2 contains native BC1 blocks. Skip the Basis and Zstd decoders.
        const response = await fetch('/surfaces/leafy_grass_diff.ktx2')
        if (!response.ok) throw Error(response.statusText)
        const { vkFormat, levels, pixelWidth, pixelHeight } = read(
          new Uint8Array(await response.arrayBuffer()),
        )
        if (vkFormat !== VK_FORMAT_BC1_RGB_SRGB_BLOCK) throw Error('Expected BC1 sRGB')
        const mipmaps = levels.map(({ levelData }, i) => ({
          data: levelData,
          width: Math.max(1, pixelWidth >> i),
          height: Math.max(1, pixelHeight >> i),
        }))
        const map = new T.CompressedTexture(mipmaps, pixelWidth, pixelHeight, T.RGB_S3TC_DXT1_Format)
        map.colorSpace = T.SRGBColorSpace
        map.needsUpdate = true
        return map
      } catch (error) {
        console.warn('Using JPEG grass', error)
      }
    }
    const map = await loader.loadAsync('/surfaces/leafy_grass_diff.jpg')
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  const grassReady = loadGrass().then(
    (map) => {
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 8
      grass.map = map
    },
    (error) => console.warn('Using solid grass', error),
  )
  const edge = lambert(0xb7ada0, asset('concrete_wall_004')),
    steel = new T.MeshStandardMaterial({
      color: 0xb6c0c2,
      metalness: 0.57,
      roughness: 0.4,
      side: T.DoubleSide,
    }),
    white = lambert(0xffffff, grain),
    yellow = lambert(0xffbe33, grain)
  white.color.multiplyScalar(6)
  yellow.color.multiplyScalar(6)
  const dark = lambert(0x202937),
    red = lambert(0xd34328)
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(0.5, 0.58, 1, 7),
    leaf = new T.PlaneGeometry(1, 1),
    tuft = new T.PlaneGeometry(1, 1)
  const barkGeometry = new T.CylinderGeometry(0.34, 0.64, 1, 9, 6)
  const bp = barkGeometry.attributes.position
  for (let j = 0; j < bp.count; j++) {
    const y = bp.getY(j)
    bp.setX(j, bp.getX(j) + Math.sin(y * 6) * 0.16)
    bp.setZ(j, bp.getZ(j) + Math.sin(y * 8) * 0.13)
  }
  barkGeometry.computeVertexNormals()
  const trunk = new T.MeshStandardMaterial({
      map: asset('bark_willow_diff'),
      normalMap: asset('bark_willow_nor_gl', false),
    }),
    crowns = foliage('crown'),
    wind = { value: 0 },
    gust = { value: 1 }
  const flutter = (color: number, map: T.Texture) => {
    const m = lambert(color, map)
    m.alphaTest = 0.41
    m.alphaToCoverage = true
    m.onBeforeCompile = (shader) => {
      shader.uniforms.wind = wind
      shader.uniforms.gust = gust
      shader.vertexShader =
        'uniform float wind, gust;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        vec3 transformed=position;
        vec3 anchor=instanceMatrix[3].xyz;
        transformed.x+=gust*.038*sin(wind*1.64+anchor.z*.57+anchor.x*.34+position.y)*uv.y;
        transformed.y+=gust*.015*sin(wind*2.+anchor.x+position.x*3.);
      `,
        )
    }
    return m
  }
  const leaves = [0x58803a, 0x9cb450, 0x436f39, 0x709c45, 0x426337, 0xf1a5b4, 0xff9460].map((c) =>
    flutter(c, crowns),
  )
  const palm = flutter(0x97b966, foliage('palm')),
    blades = flutter(0xc8d58b, foliage('grass'))
  const fallen = lambert(0xae7336)
  const detail: T.InstancedMesh[] = []
  const flowering: T.Vector3[] = []
  const dust = lambert(0xb8a58e, grain)
  const facades = [0, 1, 2, 3, 4].map((i) => lambert(0xffffff, facade(i)))
  for (const m of facades)
    m.emissiveMap = texture(256, 512, (ctx) => {
      ctx.fillStyle = '#fff7bd'
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 8; i++)
          if ((i * 7 + j * 13) % 11 < 4) ctx.fillRect(i * 32 + 2, j * 32 + 8, 18, 16)
    })
  const sign = lambert(
    0xffffff,
    texture(128, 128, (ctx) => {
      ctx.fillStyle = '#ffbe00'
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = '#15171b'
      ctx.beginPath()
      for (const [x, y] of [
        [10, 0],
        [65, 0],
        [118, 64],
        [65, 128],
        [10, 128],
        [64, 64],
      ])
        ctx.lineTo(x, y)
      ctx.fill()
    }),
  )
  // Batch by road section so distant neighborhoods can be culled together.
  const batches = new Map<T.Material, Map<T.BufferGeometry, T.Matrix4[]>>()
  const obj = new T.Object3D()
  function place(
    mat: T.Material,
    pos: T.Vector3,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    geometry: T.BufferGeometry = cube,
    lean = 0,
    pitch = 0,
  ) {
    if (!batches.has(mat)) batches.set(mat, new Map())
    const list = batches.get(mat)!
    if (!list.has(geometry)) list.set(geometry, [])
    obj.position.copy(pos)
    obj.scale.set(w, h, d)
    obj.rotation.set(pitch, yaw, lean, 'YXZ')
    obj.updateMatrix()
    list.get(geometry)!.push(obj.matrix.clone())
  }
  const industrial = texture(128, 512, (c) => {
    c.fillStyle = '#afbdc2'
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 4400; i++) {
      c.fillStyle = i % 3 ? '#3928160c' : '#ffffff1e'
      c.fillRect(rand() * 128, rand() * 512, 3, 7)
    }
    for (const x of [5, 116]) {
      c.fillStyle = '#58606b'
      c.fillRect(x, 0, 4, 512)
      for (let j = 0; j < 16; j++) {
        c.fillStyle = '#47525c'
        c.beginPath()
        c.arc(x + 3, j * 32 + 9, 5, 0, 7)
        c.fill()
        c.fillStyle = '#cad6d9'
        c.fillRect(x, j * 32 + 5, 5, 2)
      }
    }
  })
  const iron = new T.MeshStandardMaterial({
      map: industrial,
      color: 0x6b8195,
      metalness: 0.54,
      roughness: 0.42,
    }),
    girders = new T.MeshStandardMaterial({
      map: industrial,
      color: 0xd9dad1,
      metalness: 0.54,
      roughness: 0.31,
    })
  const cables = lambert(0x3d4953)
  const amber = new T.MeshBasicMaterial({ color: 0xffad28 }),
    ice = new T.MeshBasicMaterial({ color: 0x33eaff })
  const planks = lambert(0xffffff, asset('weathered_brown_planks_diff'))
  const signal = [0xff3022, 0xffbd21, 0x3eff99].map((color) => new T.MeshBasicMaterial({ color }))
  const vessels = harbour(scene)
  const brick = lambert(0xa04f39),
    cream = lambert(0xf9e3ba)
  const railBlue = lambert(0x155881)
  function beam(mat: T.Material, a: T.Vector3, b: T.Vector3, w: number, h = w) {
    const d = b.clone().sub(a),
      length = d.length()
    place(mat, a.lerp(b, 0.5), w, h, length + 0.04, Math.atan2(d.x, d.z), cube, 0, -Math.asin(d.y / length))
  }
  function truss(i: number, s: number) {
    const top = (j: number) =>
      16 + 48 * Math.max(0, 1 - Math.min(Math.abs(j - 1080), Math.abs(j - 1320)) / 88)
    const point = (j: number, y: number, side = s) => road[j].at(side * (road[j].half + 3.9), y)
    const tower = i === 1080 || i === 1320
    const h = top(i),
      k = top(i + 8)
    for (const y of [1, -1.1, 10.4]) beam(iron, point(i, y), point(i + 8, y), 0.57, 0.78)
    beam(girders, point(i, 10.82), point(i + 8, 10.82), 0.83, 0.09)
    beam(girders, point(i, h), point(i + 8, k), 0.84, 1.1)
    beam(iron, point(i, 1), point(i, h), tower ? 2 : 0.44, tower ? 3 : 0.49)
    beam(girders, point(i, 1), point(i + 4, 10.4), 0.35)
    beam(girders, point(i + 4, 10.4), point(i + 8, 1), 0.35)
    beam(iron, point(i, 10.4), point(i + 8, k), 0.51)
    beam(iron, point(i, h), point(i + 8, 10.4), 0.32)
    for (const y of [1, 10.4, h]) place(iron, point(i, y), 0.94, 1.35, 1.55, road[i].yaw)
    if (tower || i === 1000 || i === 1392) {
      place(edge, point(i, -12), tower ? 6 : 3, 24, tower ? 10 : 4, road[i].yaw)
      place(iron, point(i, -1.4), 4.2, 1.8, 6, road[i].yaw)
    }
    const outer = (j: number, y: number) => road[j].at(s * (road[j].half + 6.2), y)
    beam(iron, outer(i, -0.42), outer(i + 8, -0.42), 4, 0.58)
    for (const y of [0.46, 1.14]) beam(girders, outer(i, y), outer(i + 8, y), 0.12)
    for (let j = 0; j < 8; j += 2) beam(girders, outer(i + j, 0), outer(i + j, 1.14), 0.091)
    beam(girders, outer(i, -0.2), point(i, -3.5), 0.39)
    beam(iron, point(i, h - 2.6), point(i + 8, k - 2.6), 0.54)
    beam(girders, point(i, h), point(i + 8, k - 2.6), 0.31)
    for (let u = 1; u < 4; u++) beam(cables, point(i, 1 + u * 0.11), point(i + 8, 1 + u * 0.11), 0.057)
    if (i % 16 === 0) place(street, point(i, 10), 0.9, 0.194, 2, road[i].yaw)
    if (tower) {
      for (const j of [-1, 1]) {
        beam(iron, point(i + j * 7, 0), point(i, h), 1.41, 2.2)
        for (let q = 0; q < 7; q++) beam(girders, point(i, q * 8), point(i + j * (7 - q), q * 8 + 6), 0.58)
      }
      place(amber, point(i, h + 1), 0.74, 1.4, 0.74, road[i].yaw)
      place(iron, point(i, h), 5.1, 2.9, 6.1, road[i].yaw)
    }
    // Leave open sky above the launch and landing.
    if ((i >= crest - 30 && i <= crest + 34) || (i >= leap - 6 && i < leap + 76)) return
    beam(girders, point(i, 10.4), road[i].at(s * (road[i].half - 1), 13), 0.44)
    if (s === 1) {
      beam(iron, point(i, 13), point(i, 13, -1), 0.83, 1.03)
      beam(girders, point(i, 15), point(i, 15, -1), 0.54)
      const reach = road[i].half + 3.9
      for (let j = 0; j < 10; j++)
        beam(
          girders,
          road[i].at(reach * (j / 5 - 1), j % 2 ? 15 : 13),
          road[i].at(reach * ((j + 1) / 5 - 1), j % 2 ? 13 : 15),
          0.22,
        )
      if (i % 16 === 0) {
        beam(girders, point(i, 13), point(i + 16, 13, -1), 0.26)
        beam(girders, point(i, 13, -1), point(i + 16, 13), 0.26)
      }
      if (tower || (h > 20 && i % 16 === 0)) {
        beam(iron, point(i, h), point(i, h, -1), 0.92, 1.2)
        beam(girders, point(i, 13), point(i, h, -1), 0.49)
        beam(girders, point(i, 13, -1), point(i, h), 0.49)
      }
    }
  }
  function boat(i: number, s: number) {
    const r = road[i],
      x = s * (38 + (i % 51))
    const at = (offset: number, y: number, z = 0) =>
      r
        .at(x + offset)
        .setY(-2.25 + y)
        .addScaledVector(r.f, z)
    place(iron, at(0, 0.44), 5, 1.3, 19, r.yaw)
    place(brick, at(0, 1.1), 5.3, 0.37, 19.5, r.yaw)
    place(cream, at(0, 2.2), 4.6, 2.2, 15, r.yaw)
    place(railBlue, at(0, 3.55), 5.3, 0.34, 16, r.yaw)
    place(cream, at(0, 4.3, 4), 3.6, 1.6, 4, r.yaw)
    place(dark, at(0, 4.55, 4), 3.72, 0.76, 4.1, r.yaw)
    place(iron, at(0, 8.14), 0.16, 10, 0.16, r.yaw)
    place(red, at(0, 12.59, -1.05), 0.09, 1, 2.1, r.yaw)
    beam(cream, at(0, 12), at(0, 3.6, -7.5), 0.1)
    beam(cream, at(0, 12), at(0, 3.6, 7.5), 0.1)
    place(railBlue, at(0, 5.3, 4), 4.3, 0.27, 4.5, r.yaw)
    for (let j = -6; j <= 6; j += 2) place(dark, at(0, 2.36, j), 4.75, 1.22, 1.69, r.yaw)
    for (const dir of [-1, 1]) beam(cream, at(0, 0.43, dir * 11), at(0, 1.2, dir * 9), 4.96, 0.5)
  }
  const leapSign = lambert(
    0xffffff,
    texture(1024, 192, (c) => {
      c.fillStyle = '#0c1723'
      c.fillRect(0, 0, 1024, 192)
      c.fillStyle = '#6dffff'
      c.font = 'italic 900 78px sans-serif'
      c.fillText('↖  STUNT RAMP', 46, 89)
      c.fillStyle = '#ffcf21'
      c.font = 'bold 42px sans-serif'
      c.fillText('LEFT LANE   /   170+ KM/H', 126, 159)
    }),
  )
  const shops = [0, 1, 2, 3, 4].map((i) => frontage(i === 4, i))
  // Bake surface wear into the existing atlases, with no extra draw calls.
  new T.ImageLoader().load('/surfaces/worn_cracked_plaster.jpg', (image) => {
    for (const m of [...shops, ...facades]) {
      const map = m.map!,
        canvas = map.image as HTMLCanvasElement
      const ctx = canvas.getContext('2d')!
      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 0.43
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      map.needsUpdate = true
    }
  })
  const updateMetro = metro(scene)
  for (const ramp of ramps) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(ramp.vertices, 3))
    g.setIndex(new T.BufferAttribute(ramp.indices, 1))
    g.computeVertexNormals()
    const m = new T.Mesh(g, lambert(0x424c56))
    // Close the exposed edges down to the road.
    const lip = []
    for (let i = 0; i < ramp.vertices.length; i += 6) {
      const a = new T.Vector3().fromArray(ramp.vertices, i)
      const b = new T.Vector3().fromArray(ramp.vertices, i + 3)
      const frame = road[ramp.start + i / 6]
      lip.push(
        ...frame.at(rampOffset(ramp.start + i / 6) - rampHalf).toArray(),
        ...a.toArray(),
        ...b.toArray(),
        ...frame.at(rampOffset(ramp.start + i / 6) + rampHalf).toArray(),
      )
    }
    const sides = new T.BufferGeometry()
    sides.setAttribute('position', new T.Float32BufferAttribute(lip, 3))
    const idx = []
    for (let j = 0; j < lip.length / 3 - 4; j += 4)
      for (const k of [j, j + 2]) idx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4)
    const last = lip.length / 3 - 4
    idx.push(last, last + 1, last + 2, last, last + 2, last + 3)
    sides.setIndex(idx)
    sides.computeVertexNormals()
    m.add(new T.Mesh(sides, dark))
    m.receiveShadow = true
    scene.add(m)
  }
  const chunks: T.Group[] = []
  for (let start = 0; start < count; start += 100) {
    const group = new T.Group()
    group.userData.center = road[wrap(start + 50)].p
    const end = Math.min(count, start + 100)
    function band(
      mat: T.Material,
      a: number,
      b: number,
      h: number,
      k = h,
      side = 0,
      repeats = 1,
      span = false,
    ) {
      const verts = [],
        uv = [],
        idx = []
      for (let j = start; j <= end; j++) {
        const r = road[wrap(j)],
          u = side * r.half
        const v = r.at((span ? -r.half : u) + a, h),
          w = r.at((span ? r.half : u) + b, k)
        verts.push(v.x, v.y, v.z, w.x, w.y, w.z)
        const tile = mat === asphalt ? (j * 754) / count : j / 5
        const margin = mat === asphalt ? (repeats * shoulder) / (2 * r.half) : 0
        uv.push(-margin, tile, repeats + margin, tile)
        const l = 2 * (j - start)
        if (j < end) idx.push(l, l + 1, l + 2, l + 2, l + 1, l + 3)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      g.computeVertexNormals()
      const m = new T.Mesh(g, mat)
      m.receiveShadow = true
      group.add(m)
    }
    band(asphalt, -shoulder, shoulder, 0, 0, 0, laneCount, true)
    if (start < 1000 || start >= 1400)
      for (const side of [-1, 1]) band(dust, side * 1.47, side * shoulder, 0.012, 0.018, side)
    for (const s of [-1, 1]) {
      band(white, -s * 0.22, -s * 0.06, 0.014, 0.014, s)
      band(edge, s * shoulder, s * (shoulder + 0.27), 0, 0.55, s)
      band(steel, s * shoulder, s * shoulder, 0.51, 0.78, s)
      band(edge, s * shoulder, s * (shoulder + 0.27), 0.78, 0.78, s)
      if (s < 0 && start >= 400 && start < 900) {
        band(edge, -2.48, -6.5, 0, 0, s)
        for (let j = 0; j < 8; j++) {
          band(j % 2 ? edge : brick, -6.5 - j, -7.5 - j, -j * 0.45, -j * 0.45, s)
          band(brick, -7.5 - j, -7.5 - j, -j * 0.45, j === 7 ? -14 : -(j + 1) * 0.45, s)
        }
        band(grass, -165, -440, -1.95, -1, s, 18)
        band(brick, -165, -165, -8, -1.95, s)
      } else if (start < 1000 || start >= 1400) band(grass, s * 2.48, s * 56, -0.05, -1.5, s, 6)
      else band(edge, s * shoulder, s * 4.4, -0.04, -0.04, s)
    }
    if (start >= 1000 && start < 1400) {
      band(edge, 196, 220, -10, -8)
      band(grass, 220, 335, -8, -9)
      for (let i = start; i < end; i += 14) {
        const height = 16 + Math.sin(i * 2.65) ** 2 * 46
        place(facades[i % 5], road[i].at(254, height / 2 - 15), 32, height, 25, road[i].yaw)
      }
    }
    for (let i = start; i < end; i++) {
      const { at, yaw, half, lanes, bank, curve } = road[i],
        bridge = i >= 1000 && i < 1400
      for (const s of [-1, 1]) {
        if (i >= crest - 11 && i < crest && i % 3 === 0) {
          const grade = (road[i + 1].p.y - road[i - 1].p.y) / 4
          for (const lane of lanes) {
            place(
              yellow,
              at(lane + s * 0.62, 0.045),
              1.55,
              0.027,
              0.33,
              yaw - s * 0.51,
              cube,
              bank + s * grade * 0.49,
              grade * 0.87,
            )
          }
        }
        if (!bridge && i % 3 === 0) {
          for (let n = 0; n < 4; n++)
            place(
              fallen,
              at(s * (half + 1.8 + Math.sin(i * 31 + n) * 0.35), 0.036),
              0.12,
              0.065,
              0.065,
              n * i,
              tuft,
              bank,
              Math.PI / 2,
            )
        }
        if (s < 0 && i % 5 === 0) {
          const a = road[wrap(i - 1)],
            b = road[wrap(i + 1)]
          for (let j = 1; j < laneCount; j++) {
            const u = (2 * j) / laneCount - 1
            const slope = (b.at(u * b.half).y - a.at(u * a.half).y) / 4
            const heading = yaw - Math.atan2(u * (b.half - a.half), 4)
            place(white, at(u * half, 0.024), 0.155, 0.012, 3.6, heading, cube, bank, slope)
          }
        }
        if (i % 2 === 0) {
          place(steel, at(s * (half + 2.56), 0.52), 0.155, 1.05, 0.12, yaw)
          const curb = (j: number) => road[wrap(j)].at(s * (road[wrap(j)].half + 0.17)).y
          place(
            i % 4 ? white : red,
            at(s * (half + 0.17), 0.029),
            0.34,
            0.085,
            4.06,
            yaw,
            cube,
            bank,
            (curb(i + 1) - curb(i - 1)) / 4,
          )
        }
        if (i % 4 === 0) place(yellow, at(s * (half + 2.32), 0.68), 0.13, 0.12, 0.14, yaw)
        if (i % 10 === 0) {
          place(steel, at(s * (half + 2.88), 4.7), 0.155, 9.4, 0.155, yaw, pole)
          place(steel, at(s * (half + 1.65), 9.53), 2.7, 0.105, 0.138, yaw, cube, -s * 0.17)
          place(street, at(s * (half + 0.31), 9.73), 1.1, 0.135, 0.38, yaw)
        }
        if (s * curve < -0.003 && i % 5 === 0) {
          place(sign, at(s * (half + 2.35), 1.55), 1.22, 1.24, 0.1, yaw - s * 0.69, cube, s > 0 ? Math.PI : 0)
        }
        if ([102, 188, 1522, 1850, 2194].includes(i)) {
          for (let j = 0; j < 9; j++)
            place(
              white,
              at(s * (0.64 + (j * half) / 9), 0.036),
              half / 14,
              0.021,
              3.8,
              yaw,
              cube,
              bank,
              (road[i + 1].p.y - road[i - 1].p.y) / 4,
            )
          for (let j = -2; j <= 2; j++)
            place(yellow, road[i + 6].at(j * 2.36, 0.048), 0.13, 0.022, 11, yaw + s * 0.74, cube, bank)
          place(iron, at(s * (half + 2.85), 3.4), 0.17, 7, 0.17, yaw)
          place(dark, at(s * (half + 2.85), 6.2), 1.17, 3.06, 0.64, yaw)
          for (let j = 0; j < 3; j++)
            place(
              signal[j],
              at(s * (half + 2.85), 7.11 - 0.92 * j).addScaledVector(road[i].f, -0.345),
              0.65,
              0.65,
              0.07,
              yaw,
            )
        }
        if (works.includes(i) && s === 1) {
          const x = worksOffset(i)
          place(edge, at(x, 0.67), 2.1, 1.34, 6, yaw)
          for (let j = -2; j <= 2; j++)
            place(
              red,
              at(x + j * 0.38, 0.75).addScaledVector(road[i].f, -3.04),
              0.19,
              1,
              0.075,
              yaw,
              cube,
              0.34,
            )
          for (const j of [8, 17, 29]) {
            const q = road[i - j]
            place(sign, q.at(q.half + 1.16, 1.55), 1.57, 1.6, 0.19, q.yaw, cube, Math.PI)
            place(amber, q.at(q.half + 1.16, 2.44), 0.36, 0.32, 0.21, q.yaw)
          }
        }
        for (const j of strips)
          if (s === stripSide(j) && i >= j - 4 && i <= j + 1) {
            const x = stripOffset(j)
            for (const dir of [-1, 1])
              place(ice, at(x + dir * 0.81, 0.065), 2.07, 0.066, 0.31, yaw - dir * 0.49, cube, bank)
            for (const dir of [-1, 1])
              place(railBlue, at(x + dir * 1.92, 0.038), 0.173, 0.078, 2.07, yaw, cube, bank)
          }
        const jump = s < 0 && jumpAt(i)
        if (jump) {
          const pitch =
            (rampHeight(i === jump ? i : i + 1, jump) - rampHeight(i - 1, jump)) / (i === jump ? 2 : 4)
          for (const x of [rampOffset(i) - rampHalf + 0.08, rampOffset(i) + rampHalf - 0.08])
            place(
              i % 2 ? ice : amber,
              at(x, rampHeight(i, jump) + 0.072),
              0.142,
              0.12,
              2.06,
              yaw,
              cube,
              bank,
              pitch,
            )
          if (i < jump && i % 2 === 0)
            for (const dir of [-1, 1])
              place(
                yellow,
                at(rampOffset(i) + dir * 0.83, rampHeight(i, jump) + 0.095),
                1.96,
                0.049,
                0.36,
                yaw - dir * 0.42,
                cube,
                bank,
                pitch,
              )
        }
        if (s < 0 && jumps.includes(i + 54)) {
          for (const sign of [-1, 1]) place(iron, at(sign * (half + 2.75), 4.96), 0.24, 9.92, 0.24, yaw)
          place(iron, at(0, 9.92), 2 * half + 5.85, 0.33, 0.4, yaw)
          place(leapSign, at(rampOffset(i) + 2, 8.88), 10.3, 1.96, 0.32, yaw)
        }
        if (bridge) {
          if (i % 8 === 0) truss(i, s)
          if ((i + s * 17) % 93 === 0) boat(i, s)
          continue
        }
        const river = i >= 400 && i < 900 && s < 0
        if (river) {
          if (i % 72 === 0) {
            place(planks, at(-half - 22, -1), 31, 0.82, 13, yaw)
            for (let n = 0; n < 3; n++) {
              place(n === 0 ? brick : railBlue, at(-half - 18 - n * 3.5, 1.11), 3.25, 3.4, 9.5, yaw)
              for (let j = 0; j < 10; j++)
                place(
                  iron,
                  at(-half - 16.29 - n * 3.5, 1.1).addScaledVector(road[i].f, j - 4.5),
                  0.14,
                  3.48,
                  0.09,
                  yaw,
                )
            }
            place(cream, at(-186, 6), 35, 16, 65, yaw)
            place(iron, at(-186, 14), 36, 0.86, 66, yaw)
            for (const z of [-1, 1]) {
              const base = at(-37, 0).addScaledVector(road[i].f, z * 4)
              beam(yellow, base, at(-37, 28), 0.91)
              beam(yellow, at(-37, 22), at(-59, 30 + z * 1.4), 0.62)
            }
            beam(cables, at(-37, 28), at(-59, 31.4), 0.11)
            beam(cables, at(-59, 31), at(-59, 10), 0.086)
            place(red, at(-59, 9), 1.15, 1.63, 1.1, yaw)
            place(railBlue, at(-37, 23), 4, 4, 4, yaw)
          }
          if (i % 4 === 0) {
            place(cream, at(-half - 6, 0.43), 0.26, 1.25, 0.26, yaw)
            beam(iron, at(-half - 6, 1), road[i + 4].at(-road[i + 4].half - 6, 1), 0.12)
          }
          if (i % 64 === 0) {
            place(brick, at(-half - 9, -0.5), 5, 1.1, 6, yaw)
            for (const z of [-1, 1]) {
              const col = at(-half - 9, 1.5).addScaledVector(road[i].f, z * 2)
              place(cream, col, 0.3, 3.4, 0.3, yaw)
            }
            place(brick, at(-half - 9, 3.1), 5.4, 0.46, 6.2, yaw)
            place(cream, at(-half - 9, 3.56), 4.4, 0.54, 5.3, yaw)
          }
        }
        if (river && i % 16 === 0) {
          const height = 24 + rand() * 82
          place(facades[~~(rand() * 5)], at(-235 - rand() * 85, height / 2 - 12), 29, height, 31, yaw)
        }
        const station = i >= 1410 && i < 1510 && s === -1
        const tram = i >= 20 && i < 320 && s === -1
        const metro = i >= 1700 && i < 1990 && s === 1
        const district = !river && (i < 345 || i >= 1400 || (i > 720 && i < 985))
        if (tram || metro) {
          const offset = transitOffset(metro)
          if (i % 5 === 0) {
            const next = road[wrap(i + 5)],
              height = metro ? 7.97 : 0.08
            if (metro) {
              beam(edge, at(offset, 7.38), next.at(offset, 7.38), 4.9, 1.1)
              if (i % 15 === 0) place(edge, at(offset, 3.4), 1.69, 7.4, 1.8, yaw)
            } else {
              beam(edge, at(offset, -0.09), next.at(offset, -0.09), 4.6, 0.22)
              beam(dark, at(offset, 5.2), next.at(offset, 5.2), 0.054)
              if (i % 15 === 0) {
                place(iron, at(offset - 2.1, 2.79), 0.16, 5.9, 0.16, yaw)
                place(iron, at(offset - 1, 5.24), 2.5, 0.11, 0.13, yaw)
              }
            }
            for (const dx of [-0.78, 0.78])
              beam(steel, at(offset + dx, height), next.at(offset + dx, height), 0.14, 0.15)
          }
        }
        if (district && i % 10 === 5) {
          const side = s * (station ? 29 : tram || metro ? 28 : half + 10)
          const bay = Math.floor(i / 10) + s * 2
          const height = station ? 18 : 11 + ((bay * 7 + 25) % 5) * 0.92
          const facadeYaw = yaw - (s * Math.PI) / 2
          const style = station ? 4 : (Math.floor(i / 10) + (s > 0 ? 2 : 0)) % 4
          place(station ? brick : cream, at(side + s * 5.3, height / 2 - 1), 10.4, height + 2, 20.4, yaw)
          place(shops[style], at(side, height / 2 - 0.15), 20.05, height, 1, facadeYaw, leaf)
          place(cream, at(side + s * 4.8, height), 11.1, 0.47, 21, yaw)
          if (station) {
            place(cream, at(side - 0.2 * s, 11.8), 0.6, 0.5, 20.1, yaw)
            for (const z of [-9.65, 9.65]) {
              const col = at(side, 10).addScaledVector(road[i].f, z)
              place(brick, col, 1.32, 20, 1.26, yaw)
              place(cream, col.clone().setY(col.y + 10), 1.75, 1.25, 1.68, yaw)
              place(brick, col.clone().setY(col.y + 11), 1.2, 1.4, 1.2, yaw, pole)
            }
            if (i === 1455 || i === 1415 || i === 1505) {
              place(brick, at(side + s * 4, 20), 10, 8, 14, yaw)
              place(cream, at(side + s * 4, 24), 11, 0.83, 15, yaw)
              place(iron, at(side + s * 4, 25.6), 10, 3, 12, yaw, pole)
              place(cream, at(side + s * 4, 28), 0.55, 4, 0.55, yaw)
            }
          } else {
            const balcony = height * 0.66 - 0.15
            const sill = height * 0.216 - 0.39
            const fabric = style % 2 ? red : railBlue
            for (const z of [-7.5, -2.5, 2.5, 7.5]) {
              const depth = 1.72 + 0.66 * Math.sin(bay + z) ** 2
              const canopy = at(side - s * depth * 0.46, sill).addScaledVector(road[i].f, z)
              place(fabric, canopy, depth, 0.14, 4.88, yaw, cube, s * 0.19)
              place(
                cream,
                at(side - s * 0.13, sill / 2).addScaledVector(road[i].f, z - 2.44),
                0.44,
                sill,
                0.31,
                yaw,
              )
            }
            if (bay % 3 !== 0) {
              place(cream, at(side + s * 4.2, height + 1.18), 4.8, 2, 6 + style, yaw)
            }
            place(iron, at(side - s * 0.52, balcony), 1.33, 0.22, 19.9, yaw)
            place(iron, at(side - s * 1.07, balcony + 0.74), 0.098, 0.09, 19.9, yaw)
            for (let j = -9; j <= 9; j++) {
              const q = at(side - s * 1.07, balcony + 0.36).addScaledVector(road[i].f, j)
              place(iron, q, 0.06, 0.79, 0.06, yaw)
            }
            const x = side - s * 2.25
            place(dark, at(x, 4.6), 0.17, 9.2, 0.17, yaw)
            if (!(s === 1 && i < 20))
              for (const h of [7.75, 8.45, 8.92]) {
                beam(dark, at(x, h), road[wrap(i + 5)].at(x, h - 0.68), 0.047)
                beam(dark, road[wrap(i + 5)].at(x, h - 0.68), road[wrap(i + 10)].at(x, h), 0.047)
              }
          }
        }
        if (!bridge && i > 25 && i % 53 === 0) {
          const z = s * half * 0.64
          const pitch = (road[wrap(i + 1)].p.y - road[wrap(i - 1)].p.y) / 4
          place(dust, at(z, 0.015), 1.31, 0.01, 2.36, yaw + 0.066, cube, bank, pitch)
        }
        const reserved =
          (s === 1 && i < 16) ||
          sites.some((site) => site.side === s && site.index - i >= -5 && site.index - i < 10)
        if (!reserved && !station && !tram && !metro && rand() < (river ? 0.059 : district ? 0.092 : 0.24)) {
          const x = s * (half + (river ? 4.4 : 5.4 + rand() * 6)),
            height = 5.4 + rand() * 6
          const isPalm = river && rand() < 0.75
          place(
            trunk,
            at(x, height * 0.39 - 0.32),
            isPalm ? 0.27 : 0.53,
            height * 0.83 + 1,
            0.39,
            yaw,
            barkGeometry,
            rand() * 0.09 - 0.045,
          )
          if (isPalm) {
            for (let j = 0; j < 14; j++) {
              const a = j * 2.4
              const q = at(x, height * 0.8)
              q.x += Math.cos(a) * 1.46
              q.z -= Math.sin(a) * 1.46
              place(palm, q, 3.9, 2.6, 1, a, leaf, rand() * 0.82 - 0.44)
            }
          } else {
            const tone = rand() < 0.074 ? 5 : ~~(rand() * 5)
            const banyan = !district && height > 8 && i % 3 === 0
            if (tone >= 5) flowering.push(at(x, height * 0.79))
            for (let j = 0; j < 7; j++) {
              const a = j * 2.4,
                d = j === 0 ? 0 : height * (0.14 + rand() * (banyan ? 0.37 : 0.22))
              const center = at(x, height * (j === 0 ? 1.1 : 0.68 + rand() * 0.3))
              center.x += Math.cos(a) * d
              center.z -= Math.sin(a) * d
              const origin = at(x, height * 0.37),
                axis = center.clone().sub(origin)
              place(
                trunk,
                origin.lerp(center, 0.5),
                0.19,
                axis.length(),
                0.19,
                a,
                barkGeometry,
                -Math.atan2(d, axis.y),
              )
              const scale = height * (0.48 + rand() * 0.29)
              if (banyan && j % 2 === 0)
                for (let f = 0; f < 4; f++) {
                  const q = center.clone()
                  q.x += rand() * 0.6
                  q.z += rand() * 0.6
                  q.y -= height * 0.42
                  place(trunk, q, 0.046, height * 0.89, 0.052, a, pole, 0.03 * f)
                }
              for (let k = 0; k < 3; k++)
                place(
                  leaves[tone],
                  center,
                  scale,
                  scale * (banyan ? 0.63 : 0.76 + 0.17 * Math.sin(i + j)),
                  1,
                  a + k * 1.05,
                  leaf,
                  rand() * 0.5 - 0.25,
                  rand() * 0.65 - 0.32,
                )
            }
          }
        }
        if (!river && !tram && rand() < (station ? 0.1 : 0.42)) {
          const x = s * (half + 3.45 + rand() * 3),
            size = 1 + rand() * 2.6
          for (let k = 0; k < 3; k++)
            place(leaves[i % 5], at(x, size * 0.22), size * 1.43, size, 1, yaw + k * 1.05, tuft)
        }
        if (!river)
          for (let j = 0; j < 2; j++)
            place(
              blades,
              at(s * (half + 2.8 + rand() * 1.5), 0.37),
              2.7,
              0.68 + rand() * 0.88,
              1,
              yaw + 1.3 + rand() * 0.7,
              tuft,
            )
        if (!river && i % 13 === 0 && (i < 340 || i > 1610 || rand() < 0.21)) {
          const x = s * (half + 35 + rand() * 17),
            height = 16 + rand() * 42
          const center = at(x, height / 2 - 4)
          place(facades[~~(rand() * 5)], center, 17 + rand() * 10, height, 24, yaw)
          place(edge, at(x, height - 3.95), 22, 0.39, 24.8, yaw)
          place(steel, at(x, height - 2.8), 8, 2.5, 6, yaw)
        }
      }
    }
    batches.forEach((geos, mat) =>
      geos.forEach((matrices, g) => {
        const m = new T.InstancedMesh(g, mat, matrices.length)
        matrices.forEach((v, i) => m.setMatrixAt(i, v))
        m.castShadow = mat !== white && mat !== red && g !== tuft
        if (g === tuft) detail.push(m)
        m.receiveShadow = true
        group.add(m)
      }),
    )
    batches.clear()
    scene.add(group)
    chunks.push(group)
  }
  const ripples = texture(512, 512, (ctx) => {
    ctx.fillStyle = '#377482'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = i % 3 ? '#9fc1bc55' : '#193c4e77'
      ctx.fillRect(rand() * 512, rand() * 512, rand() * 37, rand() * 3)
    }
  })
  ripples.repeat.set(110, 175)
  const water = new T.Mesh(
    new T.PlaneGeometry(6000, 6000),
    new T.MeshStandardMaterial({
      map: ripples,
      bumpMap: ripples,
      bumpScale: 0.28,
      roughness: 0.32,
      metalness: 0.31,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = -2.25
  scene.add(water)
  // Grid and a clear lane-spanning finish stripe.
  const grid = new T.Group()
  grid.position.copy(road[0].p)
  grid.rotation.set((road[1].p.y - road[count - 1].p.y) / 4, road[0].yaw, road[0].bank, 'YXZ')
  const checker = texture(1024, 64, (ctx) => {
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#ffffff' : '#1f2124'
        ctx.fillRect(i * 32, j * 32, 32, 32)
      }
  })
  const line = new T.Mesh(new T.PlaneGeometry(road[0].half * 2, road[0].half / 8), lambert(0xffffff, checker))
  line.rotation.x = -Math.PI / 2
  line.position.y = 0.042
  grid.add(line)
  for (let i = 0; i < 12; i++) {
    const r = road[wrap(-3 - i * 3)]
    const m = new T.Mesh(cube, white)
    m.scale.set(2.7, 0.015, 0.18)
    m.rotation.set(0, r.yaw, r.bank, 'YXZ')
    m.position.copy(r.at(r.lanes[i % laneCount], 0.022))
    scene.add(m)
  }
  scene.add(grid)
  gates.forEach((i, j) => {
    const r = road[i]
    const banner = texture(1024, 96, (ctx) => {
      ctx.fillStyle = '#141c26'
      ctx.fillRect(0, 0, 1024, 96)
      ctx.fillStyle = '#ffcd10'
      for (let k = 0; k < 5; k++) {
        ctx.fillRect(k * 22, 0, 12, 96)
        ctx.fillRect(1012 - k * 22, 0, 12, 96)
      }
      ctx.fillStyle = 'white'
      ctx.textAlign = 'center'
      ctx.font = 'italic 900 62px sans-serif'
      ctx.fillText(i ? 'CHECKPOINT   0' + (j + 1) : 'SKYBANNER    /    FINISH', 512, 70)
    })
    const arch = new T.Group()
    arch.position.copy(r.p)
    arch.rotation.y = r.yaw
    const header = new T.Mesh(cube, lambert(0xffffff, banner))
    header.position.y = 7.8
    header.scale.set(r.half * 2 + 5.8, 1.72, 0.54)
    arch.add(header)
    for (const side of [-1, 1]) {
      const post = new T.Mesh(cube, dark)
      post.position.set(side * (r.half + 2.74), 3.5, 0)
      post.scale.set(0.39, 9, 0.44)
      arch.add(post)
    }
    scene.add(arch)
  })
  const flecks = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.066), lambert(0xffb3c8), 48)
  flecks.frustumCulled = false
  scene.add(flecks)
  const rain = new T.InstancedMesh(
    new T.PlaneGeometry(0.019, 0.52),
    new T.MeshBasicMaterial({
      color: 0xbde3ff,
      opacity: 0.38,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    1080,
  )
  rain.frustumCulled = false
  scene.add(rain)
  const lampPools = new T.InstancedMesh(
    new T.PlaneGeometry(9, 22),
    new T.MeshBasicMaterial({
      map: texture(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
        g.addColorStop(0, '#ffe0ae77')
        g.addColorStop(1, '#ffc49000')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 64, 64)
      }),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    2 * Math.ceil(count / 10),
  )
  let lamps = 0
  for (let i = 0; i < count; i += 10)
    for (const s of [-1, 1]) {
      const r = road[i]
      obj.position.copy(r.at(r.lanes[s < 0 ? 0 : laneCount - 1], 0.058))
      obj.scale.setScalar(1)
      obj.rotation.set((road[wrap(i + 1)].p.y - road[wrap(i - 1)].p.y) / 4 - Math.PI / 2, r.yaw, 0, 'YXZ')
      obj.rotateY(-r.bank)
      obj.updateMatrix()
      lampPools.setMatrixAt(lamps++, obj.matrix)
    }
  lampPools.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      `#include <fog_fragment>
      #ifdef USE_FOG
        gl_FragColor.a *= 1.-fogFactor;
      #endif`,
    )
  }
  scene.add(lampPools)
  const skies: T.Texture[] = [sky]
  let preset = -1
  const bolt = new T.Line(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 26 },
        (_, i) => new T.Vector3(rand() * 4 + Math.sin(i) * 2, 70 - i * 2.6, rand() * 2),
      ),
    ),
    new T.LineBasicMaterial({ color: 0xeefaff }),
  )
  scene.add(bolt)
  return {
    grassReady,
    reflect,
    update(p: T.Vector3, time: number, high: boolean, light: number, lobby: boolean, index: number) {
      const night = light === 2,
        rainfall = wetness(light),
        wet = rainfall > 0,
        storm = light === 4,
        dust = light === 5
      if (preset !== light) {
        preset = light
        if (wet || dust)
          for (let j = 0; j < 1080; j++) {
            obj.rotation.set(0.1, j, storm ? 0.42 : dust ? 1.38 : 0.14)
            obj.scale.set(dust ? 5 : 1, dust ? 0.18 : storm ? 1.52 : 1, 1)
            obj.updateMatrix()
            rain.setMatrixAt(j, obj.matrix)
          }
        skies[light] ??= skyMap(light)
        scene.backgroundRotation.y = scene.environmentRotation.y = light < 2 ? -Math.PI / 6 : 0
        scene.backgroundIntensity = [0.86, 0.95, 0.48, 0.77, 1, 1][light]
        const haze = scene.fog as T.FogExp2
        haze.color.setHex([0xbacddd, 0xe7aa90, 0x28395e, 0x94abb7, 0x425872, 0xd09966][light])
        haze.density = [0.00455, 0.0042, 0.004, 0.006, 0.009, 0.008][light]
        sun.color.setHex([0xffe0ba, 0xff9b66, 0x8ab2ff, 0xd1ecff, 0xadcaff, 0xffb66a][light])
        ambient.color.setHex([0xc2dfff, 0x9fbfff, 0x99b9ff, 0xcfdeef, 0xabcaff, 0xffddb7][light])
        ambient.intensity = [0.86, 0.82, 0.44, 0.96, 0.53, 1.13][light]
        water.material.color.setHex([0xd4e2ea, 0xffccaa, 0x566684, 0xa2b6ca, 0x52677a, 0xefca98][light])
        street.emissive.setHex(light ? 0xffdaa1 : 0)
        lampPools.visible = !!light
        lampPools.material.opacity = night ? 0.44 : wet ? 0.34 * rainfall : 0.13
        for (const m of [...shops, ...facades]) {
          m.emissive.setHex(night ? 0xffb65a : 0)
          m.emissiveIntensity = 0.69
        }
      }
      // Keep the previous environment until the selected JPEG has decoded.
      if (skies[light].image && scene.background !== skies[light])
        scene.background = scene.environment = skies[light]
      setSurface(lobby ? 1 : rainfall, time)
      asphalt.roughness = night ? 0.69 : 1
      gust.value = storm || dust ? 3.5 : wet ? 1.8 : 1

      const flash = storm && lightning(time)
      bolt.visible = flash
      if (flash) bolt.position.copy(road[wrap(index + 54)].p)
      sun.intensity = flash ? 4.8 : [3.86, 2.83, 0.62, 1.24, 0.6, 1.74][light]
      rain.visible = wet || dust
      if (wet || dust) {
        rain.material.color.setHex(dust ? 0xdaa467 : 0xcbdff9)
        rain.count = dust ? 160 : high ? (storm ? 1080 : 590) : 320
        // Only translation changes within each weather preset.
        for (let j = 0; j < rain.count; j++) {
          const matrix = rain.instanceMatrix.array,
            offset = 16 * j
          matrix[offset + 12] =
            p.x + ((Math.sin(j * 114) * 16 + time * (storm || dust ? 12 : 3) + 18) % 36) - 18
          matrix[offset + 13] = p.y + 12 - ((time * (dust ? 1 : storm ? 32 : 22) + j * 7.766) % 14)
          matrix[offset + 14] = p.z + Math.cos(j * 31) * 18
        }
        rain.instanceMatrix.needsUpdate = true
      }

      vessels(time, p, gust.value)
      iron.roughness = wet ? 0.19 : 0.41
      girders.emissive.setHex(night || storm ? 0x25478c : 0)
      const phase = time % 12
      signal.forEach((m, j) =>
        m.color.setHex(
          j === (phase < 5 ? 0 : phase < 6 ? 1 : 2) ? [0xff3022, 0xffbd21, 0x3eff99][j] : 0x24282b,
        ),
      )
      updateMetro(time, p)
      wind.value = time
      ripples.offset.y = time * (storm ? 0.067 : 0.022)
      ripples.offset.x = time * 0.016
      water.material.bumpScale = storm ? 0.93 : wet ? 0.54 : 0.32
      water.material.roughness = storm ? 0.44 : wet ? 0.32 : 0.2
      sun.castShadow = high
      scene.environmentIntensity = (high ? 1.13 : 0.67) * (night ? 0.68 : 1)
      for (const m of detail) m.visible = high && m.parent!.userData.center.distanceToSquared(p) < 220 ** 2
      const nearby = flowering.find((v) => v.distanceToSquared(p) < 45 ** 2)
      flecks.visible = high && !!nearby
      if (nearby && high) {
        for (let j = 0; j < 48; j++) {
          obj.position.copy(nearby)
          obj.position.x += Math.sin(j * 17 + time * 0.65) * 4
          obj.position.z += Math.cos(j * 8 + time * 0.3) * 3
          obj.position.y -= (time * 1.12 + j * 0.53) % 6
          obj.rotation.set(j + time, j * 2, time + j)
          obj.scale.setScalar(1)
          obj.updateMatrix()
          flecks.setMatrixAt(j, obj.matrix)
        }
        flecks.instanceMatrix.needsUpdate = true
      }
      for (const g of chunks) g.visible = g.userData.center.distanceToSquared(p) < (high ? 480 : 390) ** 2
      if (light < 2) sun.position.set(p.x + 31, p.y + (light ? 20 : 31), p.z + 74)
      else sun.position.set(p.x + 57, p.y + 55, p.z - 54)
      sun.target.position.copy(p)
    },
  }
}
