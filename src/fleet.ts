import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { road, transitOffset, wrap } from './circuit.ts'
import type { Motorist } from './traffic.ts'

const liveries = ['comet', 'pulse', 'iris']
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const bodies = new Map<string, Promise<T.Group>>()
function load(name: string) {
  const folder = liveries.includes(name) ? 'rivals' : 'traffic'
  if (!bodies.has(name))
    bodies.set(
      name,
      loader.loadAsync('/models/' + folder + '/' + name + '.glb').then((g) => g.scene),
    )
  return bodies.get(name)!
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
      part.castShadow = !i && (mat.name === 'Paint' || mat.name === 'Trim')
    })
    wheels.castShadow = !i
    return { group, body, lamp, wheels, pivots, radius }
  })
  const contact = new T.Mesh(new T.PlaneGeometry(width * 1.62, length * 1.46), shadow)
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
  return { root, animate }
}

export async function trafficModel(c: Motorist, rival: number, shadow: T.Material) {
  const { root, animate } = vehicle(await load(liveries[rival] ?? c.kind), shadow, c.width, c.length)
  return {
    root,
    update(alpha: number, eye: T.Vector3, high: boolean) {
      root.position.lerpVectors(c.last, c.position, alpha)
      root.position.y -= 0.62
      const slope = (road[wrap(c.index + 1)].p.y - road[wrap(c.index - 1)].p.y) / 4
      root.rotation.set(slope, T.MathUtils.lerp(c.lastYaw, c.yaw, alpha), road[c.index].bank, 'YXZ')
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
