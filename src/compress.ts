import { BufferAttribute, type BufferGeometry } from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

await MeshoptSimplifier.ready

// Baked car parts use position and normal only, except for the UV-mapped carbon trim.
export function compress(g: BufferGeometry) {
  const { position, normal, uv } = g.attributes
  if (uv || position.count < 256) return g
  if (!(position instanceof BufferAttribute) || !(normal instanceof BufferAttribute)) return g
  const n = position.count
  const positions = MeshoptSimplifier.generatePositionRemap(position.array as Float32Array, 3)
  const normals = MeshoptSimplifier.generatePositionRemap(normal.array as Float32Array, 3)
  const vertices = new Map<number, number>()
  const indices = n <= 65535 ? new Uint16Array(n) : new Uint32Array(n)
  for (let i = 0; i < n; i++) {
    // Preserve sharp edges where faces share a point but have different normals.
    const key = positions[i] * n + normals[i]
    let index = vertices.get(key)
    if (index === undefined) {
      index = vertices.size
      vertices.set(key, index)
      position.copyAt(index, position, i)
      normal.copyAt(index, normal, i)
    }
    indices[i] = index
  }
  for (const name of ['position', 'normal']) {
    const data = g.attributes[name].array.slice(0, vertices.size * 3)
    g.setAttribute(name, new BufferAttribute(data, 3))
  }
  return g.setIndex(new BufferAttribute(indices, 1))
}
