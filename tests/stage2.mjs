import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { MeshStandardMaterial, PerspectiveCamera, Raycaster, ShaderLib, Vector3 } from 'three'
import { pavement, wetness } from '../src/weather.ts'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import R from '@dimforge/rapier3d-compat'
import { Drive } from '../src/drive.ts'
import { count, road } from '../src/circuit.ts'
import { Traffic } from '../src/traffic.ts'
import { Rivals } from '../src/rivals.ts'

const asphalt = new MeshStandardMaterial()
const roadSurface = pavement(asphalt)
const shader = { ...ShaderLib.standard, uniforms: {} }
asphalt.onBeforeCompile(shader)
assert.match(shader.fragmentShader, /roughnessFactor=mix/)
assert.match(shader.fragmentShader, /outgoingLight=mix/)
const { film, shine, roadMirror } = shader.uniforms
const camera = new PerspectiveCamera()
const targets = new Set()
let passes = 0
const renderer = {
  shadowMap: { autoUpdate: true },
  setRenderTarget(target) {
    if (target) targets.add(target)
  },
  render() {
    assert.equal(asphalt.visible, false)
    assert.equal(this.shadowMap.autoUpdate, false)
    passes++
  },
}
for (const [frame, light] of [0, 3, 3, 0, 4, 0].entries()) {
  const water = wetness(light)
  roadSurface.surface(water, frame / 60)
  roadSurface.reflect(renderer, {}, camera, 0, frame, water * 0.91, true)
  assert.equal(film.value, [0, 0.74, 0.74, 0, 1, 0][frame])
  assert.equal(shine.value, water * 0.91)
  assert.ok(asphalt.visible && renderer.shadowMap.autoUpdate)
}
assert.equal(passes, 2)
assert.equal(targets.size, 1)
assert.equal([...targets][0].texture, roadMirror.value)
roadSurface.surface(wetness(3), 1)
roadSurface.reflect(renderer, {}, camera, 0, 60, 0, false)
assert.ok(film.value > 0 && !shine.value && passes === 2)

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const traffic = ['taxi', 'compact', 'sedan', 'suv', 'bus', 'truck', 'auto', 'tram']
for (const name of [...traffic, 'comet', 'pulse', 'iris']) {
  const ambient = traffic.includes(name)
  const data = await readFile('public/models/' + (ambient ? 'traffic/' : 'rivals/') + name + '.glb')
  const glb = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')
  assert.ok(glb.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
  assert.deepEqual(glb.scene.children.map((o) => o.name), ['Near', 'Far'])
  glb.scene.updateMatrixWorld()
  let limit = ambient ? 20000 : 60000
  for (const level of glb.scene.children) {
    const [body, ...wheels] = level.children
    assert.equal(wheels.length, name === 'tram' ? 8 : name === 'auto' ? 3 : 4)
    assert.ok(body.children.some((o) => o.material.name === 'Brake'))
    if (!ambient) {
      const length = name === 'pulse' ? 3.83 : 4.62
      const shell = body.children.filter((m) => ['Paint', 'Glass', 'Distant'].includes(m.material.name))
      const ray = new Raycaster(new Vector3(0.02, 3, length * 0.27), new Vector3(0, -1, 0))
      const expected = { comet: 0.82, pulse: 1.32, iris: 1.13 }
      const [rear] = ray.intersectObjects(shell)
      assert.ok(Math.abs(rear.point.y - expected[name]) < 0.04, name + ' rear profile ' + level.name)
    }
    for (const wheel of wheels) {
      wheel.geometry.computeBoundingBox()
      const box = wheel.geometry.boundingBox
      assert.ok(Math.abs(wheel.position.y + box.min.y * wheel.scale.y) < 0.003, name)
      if (name !== 'tram') assert.equal(wheel.name.startsWith('Front'), wheel.position.z < 0)
      assert.equal(wheel.geometry, wheels[0].geometry)
    }
    let triangles = 0
    level.traverse((o) => {
      if (o.isMesh) triangles += o.geometry.index.count / 3
    })
    assert.ok(triangles > 0 && triangles < limit, name)
    limit = triangles
  }
}

await R.init()
const d = new Drive()
const fleet = new Traffic(d.world)
const rivals = new Rivals(d, fleet)
assert.equal(d.field.length, 15)
assert.deepEqual(new Set(fleet.cars.map((c) => c.kind)), new Set(traffic.slice(0, -1)))
const [racer, slower, alongside] = rivals.cars
function lineUp(c, i, x, speed) {
  c.place(i)
  c.position.copy(road[i].at(x, 0.62))
  c.body.setTranslation(c.position, true)
  c.body.setLinvel(road[i].f.clone().multiplyScalar(speed), true)
  c.speed = speed
}
lineUp(racer, 24, 0, 30)
lineUp(slower, 30, 0, 10)
lineUp(alongside, 24, 3, 30)
racer.race(d, rivals.cars)
assert.ok(racer.line < -2.5 && racer.braking && racer.steering > 0)
const a = road.at(-1).p
const b = road[0].p
for (const [fraction, rank] of [[0.3, 1], [0.7, 2]]) {
  rivals.reset()
  d.finished = true
  d.ticks = 8000
  d.progress = count
  d.previous.lerpVectors(a, b, 0.5 - fraction * 0.4)
  d.position.lerpVectors(a, b, 0.9 - fraction * 0.4)
  racer.progress = racer.index = count - 1
  racer.position.lerpVectors(a, b, 0.3)
  racer.body.setTranslation(a.clone().lerp(b, 0.7), true)
  rivals.after(d)
  assert.equal(rivals.rank, rank)
  assert.ok(Math.abs(racer.finishTick - 7999.5) < 0.001)
  rivals.after(d)
  assert.equal(rivals.rank, rank)
}
d.world.free()
console.log('Eleven compressed models, LODs, pivots, passing and same-tick finishes passed')
