import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { offsetAt, road, transitOffset, wrap } from './circuit.ts'
import type { Motorist } from './traffic.ts'

const revision: Record<string, string> = {
  comet: '96a5c333',
  iris: '1f386b3a',
  pulse: '9ec068a5',
  auto: '61e9b656',
  bus: '9b064347',
  taxi: '033345a6',
}
const liveries = ['comet', 'pulse', 'iris']
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const bodies = new Map<string, Promise<T.Group>>()
function load(name: string) {
  const folder = liveries.includes(name) ? 'rivals' : 'traffic'
  const version = revision[name] ? '?v=' + revision[name] : ''
  if (!bodies.has(name))
    bodies.set(
      name,
      loader.loadAsync('/models/' + folder + '/' + name + '.glb' + version).then((g) => g.scene),
    )
  return bodies.get(name)!
}

export function contactGeometry(
  width: number,
  length: number,
  wheels: { x: number; z: number; y: number }[],
) {
  const pieces = [new T.PlaneGeometry(width * 1.58, length * 1.36)]
  for (const { x, y, z } of wheels) pieces.push(new T.PlaneGeometry(y * 2.25, y * 3.2).translate(x, -z, 0))
  return mergeGeometries(pieces)
}

export function fleetWeather(fleet: T.Group, wet: boolean) {
  fleet.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    const mat = part.material
    if (mat.name === 'Paint') {
      mat.metalness = 0.5
      mat.roughness = wet ? 0.159 : 0.237
      mat.clearcoatRoughness = wet ? 0.068 : 0.108
    } else if (mat.name === 'Glass') {
      mat.color.setHex(0x132737)
      mat.roughness = wet ? 0.064 : 0.123
      mat.opacity = wet ? 0.81 : 0.74
      mat.metalness = 0.48
    }
  })
}

function wheelFinish(shader: T.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <metalnessmap_fragment>',
    `
    #include <metalnessmap_fragment>
    float alloy = smoothstep(0.025, 0.22, vColor.r);
    roughnessFactor = mix(0.87, 0.29, alloy);
    metalnessFactor = alloy * 0.72;
  `,
  )
}

function vehicle(asset: T.Group, shadow: T.Material, width: number, length: number) {
  const root = asset.clone()
  const levels = root.children.map((group, i) => {
    const [shell, ...pivots] = group.children as T.Mesh[]
    const body = new T.Group()
    body.add(shell)
    group.add(body)
    const wheels = new T.InstancedMesh(pivots[0].geometry, pivots[0].material, pivots.length)
    group.remove(...pivots)
    group.add(wheels)
    const radius = pivots[0].position.y
    const lamp = new T.MeshStandardMaterial({ color: 0xd51018, emissive: 0xff0903 })
    body.traverse((part) => {
      if (!(part instanceof T.Mesh)) return
      const mat = part.material
      if (mat.name === 'Brake') part.material = lamp
      if (mat.name === 'Glass') {
        mat.depthWrite = false
        mat.forceSinglePass = true
      }
      part.receiveShadow = !i && mat.name !== 'Glass'
      part.castShadow = !i && (mat.name === 'Paint' || mat.name === 'Trim')
    })
    if (!i && !Array.isArray(wheels.material) && pivots[0].geometry.attributes.color)
      wheels.material.onBeforeCompile = wheelFinish
    wheels.castShadow = !i
    return { group, body, lamp, wheels, pivots, radius }
  })
  const contact = new T.Mesh(
    contactGeometry(
      width,
      length,
      levels[0].pivots.map((p) => p.position),
    ),
    shadow,
  )
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.026
  root.add(contact)
  let previousLevel = -1
  let lastTravel = NaN,
    lastSteer = NaN
  function animate(
    distance: number,
    range: number,
    travel: number,
    steer: number,
    braking: boolean,
    pitch = 0,
    lean = 0,
  ) {
    const near = distance < (range + (previousLevel === 0 ? 4 : 0)) ** 2
    levels[0].group.visible = near
    levels[1].group.visible = !near
    const { body, lamp, wheels, pivots, radius } = levels[near ? 0 : 1]
    body.rotation.set(pitch, 0, lean)
    lamp.emissiveIntensity = braking ? 5 : 0.46
    const level = near ? 0 : 1
    if (previousLevel === level && lastTravel === travel && lastSteer === steer) return
    previousLevel = level
    lastTravel = travel
    lastSteer = steer
    for (const [i, pivot] of pivots.entries()) {
      const left = pivot.position.x < 0
      const turn = pivot.name.startsWith('Front') ? steer : 0
      pivot.rotation.set((left ? travel : -travel) / radius, turn + (left ? Math.PI : 0), 0, 'YXZ')
      pivot.updateMatrix()
      wheels.setMatrixAt(i, pivot.matrix)
    }
    wheels.instanceMatrix.needsUpdate = true
    if (!wheels.boundingSphere) wheels.computeBoundingSphere()
  }
  return { root, animate, contact }
}

export async function trafficModel(c: Motorist, rival: number, shadow: T.Material) {
  const { root, animate, contact } = vehicle(await load(liveries[rival] ?? c.kind), shadow, c.width, c.length)
  return {
    root,
    update(alpha: number, eye: T.Vector3, high: boolean) {
      root.position.lerpVectors(c.last, c.position, alpha)
      root.position.y -= 0.62
      const slope = (road[wrap(c.index + 1)].p.y - road[wrap(c.index - 1)].p.y) / 4
      const r = road[c.index]
      const along = (root.position.x - r.p.x) * r.f.x + (root.position.z - r.p.z) * r.f.z
      const ground = r.p.y + r.bank * offsetAt(root.position, c.index) + along * slope
      if (!c.stunned || root.position.y < ground) root.position.y = ground
      contact.visible = root.position.y - ground < 0.09
      root.rotation.set(slope, T.MathUtils.lerp(c.lastYaw, c.yaw, alpha), r.bank, 'YXZ')
      animate(
        root.position.distanceToSquared(eye),
        high ? 72 : 46,
        c.travel,
        c.steering,
        c.braking,
        c.pitch,
        c.lean,
      )
    },
  }
}

export async function tram(scene: T.Group, shadow: T.Material) {
  const asset = await load('tram')
  const cars = [0, 1].map(() => vehicle(asset, shadow, 2.72, 14.5))
  for (const car of cars) scene.add(car.root)
  const track = road
    .slice(20, 321)
    .filter((_, i) => i % 5 === 0)
    .map((r) => r.at(transitOffset(false), 0.155))
  const line = new T.CurvePath<T.Vector3>()
  for (let i = 1; i < track.length; i++) line.add(new T.LineCurve3(track[i - 1], track[i]))
  const front = new T.Vector3(),
    back = new T.Vector3()
  const length = line.getLength()
  return (time: number, eye: T.Vector3, high: boolean) => {
    const phase = time * 0.027 + 0.95
    const travel = length / 2 - (length / 2 - 18) * Math.cos(phase)
    cars.forEach(({ root, animate }, i) => {
      const centre = travel + (0.5 - i) * 15
      line.getPoint((centre + 4.8) / length, front)
      line.getPoint((centre - 4.8) / length, back)
      root.position.lerpVectors(front, back, 0.5)
      const distance = root.position.distanceToSquared(eye)
      root.visible = distance < 280 ** 2
      if (!root.visible) return
      const axis = front.sub(back)
      root.rotation.set(Math.atan2(axis.y, 9.6), Math.atan2(-axis.x, -axis.z), 0, 'YXZ')
      animate(distance, high ? 90 : 56, travel, 0, Math.abs(Math.sin(phase)) < 0.23)
    })
  }
}
