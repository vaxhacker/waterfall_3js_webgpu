import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Matrix4, Vector3 } from 'three'
import { cameraBlock } from '../build/camera-block.mjs'

const wgsl = await readFile('src/gpu/common.wgsl', 'utf8')
const source = await readFile('src/gpu/camera-block.ts', 'utf8')
async function load(code) {
  const { outputFiles } = await build({
    stdin: { contents: code, loader: 'ts', resolveDir: process.cwd() },
    bundle: true, write: false, format: 'esm', platform: 'node',
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

const { cameraAt, cameraFloats, writeCamera } = await load(source)

test('the camera writer follows the WGSL declaration and ends just before fluid', () => {
  assert.equal(source, cameraBlock(wgsl), 'run node build/camera-block.mjs')
  assert.deepEqual(cameraAt, { vp: 0, inv: 16, light: 32, eye: 48, sun: 52 })
  assert.equal(cameraFloats, 56)
})

test('the camera writer rejects unknown fields, duplicate fields and changes in type', () => {
  for (const change of ['lost: mat4x4f,', 'inv: mat4x4f,', 'vp: vec4f,', '', 'vp: mat4x4f, extra: f32,']) {
    assert.throws(() => cameraBlock(wgsl.replace('vp: mat4x4f,', change)), /camera/i)
  }
})

test('a commented copy of the old layout cannot mask a changed declaration', () => {
  const old = wgsl.slice(0, wgsl.indexOf('}') + 1)
  const changed = wgsl.replace('vp: mat4x4f,', 'lost: mat4x4f,')
  assert.throws(() => cameraBlock(`/* ${old} */\n${changed}`), /camera/i)
  assert.equal(cameraBlock(`// common uniforms\n${wgsl}`), source)
})

test('all five camera fields have their original bytes without writing to the next field', () => {
  const matrix = n => new Matrix4().fromArray(Array.from({ length: 16 }, (_, i) => n + i / 11))
  const vp = matrix(1), inverse = matrix(3), light = matrix(5)
  const position = new Vector3(-0, -2.3, 83.2)
  const sun = new Vector3(0.03, -0.8, 0.43)
  const time = 1 / 60, exposure = 1.35
  const expected = new Float32Array([
    ...vp.elements, ...inverse.elements, ...light.elements,
    ...position.toArray(), time, ...sun.toArray(), exposure, 11, 12, 13, 14,
  ])
  const data = new Float32Array(60)
  data.set([11, 12, 13, 14], 56)
  writeCamera(data, { vp, inverse, camera: { position } }, light, time, sun, exposure)
  assert.deepEqual(new Uint8Array(data.buffer), new Uint8Array(expected.buffer))
})

test('even a swap of equal-sized matrices follows their declared names', async () => {
  const swapped = wgsl.replace('vp: mat4x4f,', 'saved: mat4x4f,')
    .replace('light: mat4x4f,', 'vp: mat4x4f,').replace('saved: mat4x4f,', 'light: mat4x4f,')
  const changed = await load(cameraBlock(swapped))
  const data = new Float32Array(cameraFloats)
  const vp = new Matrix4().makeScale(2, 3, 4)
  const light = new Matrix4().makeTranslation(5, 6, 7)
  changed.writeCamera(data, { vp, inverse: new Matrix4(), camera: { position: new Vector3() } }, light, 0, new Vector3(), 1)
  assert.deepEqual(Array.from(data.subarray(0, 16)), light.elements)
  assert.deepEqual(Array.from(data.subarray(32, 48)), vp.elements)
})
