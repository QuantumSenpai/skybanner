import assert from 'node:assert/strict'
import { BoxGeometry } from 'three'
import { compress } from '../src/compress.ts'

const mesh = new BoxGeometry(1, 2, 3, 8, 8, 8).toNonIndexed()
mesh.deleteAttribute('uv')
const packed = compress(mesh.clone())
assert.ok(packed.attributes.position.count < mesh.attributes.position.count / 2)
const restored = packed.toNonIndexed()
for (const name of ['position', 'normal'])
  assert.deepEqual(restored.attributes[name].array, mesh.attributes[name].array)
