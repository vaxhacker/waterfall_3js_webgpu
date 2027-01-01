import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { globalLayout, globalSource } from '../build/global-layout.mjs'
import { deviceForAudit, globalSpan, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

test('every Globals offset matches the shader, including fields used only by a second camera', () => {
  const shader = readFileSync('packages/waterfall-core/src/gpu/common.wgsl', 'utf8')
  assert.equal(globalSource(shader), readFileSync('packages/waterfall-core/src/gpu/frame/globals.ts', 'utf8'))
  assert.equal(m.frameRoom, globalsLength)
  const data = new Float32Array(globalsLength)
  let written = 0
  for (const [name, offset] of Object.entries(m.globalOffset)) {
    const span = globalSpan(data, name)
    assert.equal(span.byteOffset, offset * Float32Array.BYTES_PER_ELEMENT, name)
    assert.equal(offset, written, name)
    written += span.length
  }
  assert.equal(written, globalsLength)
})

test('the Globals reader accepts comments and spacing but refuses to guess a new layout', () => {
  const { offsets, size } = globalLayout(`
    // struct Globals { wrong: vec4f }
    struct Globals  {
      view : mat4x4f, /* nested /* comment */ */
      roots: array <vec4f, 3>, end: vec4f
    }`)
  assert.deepEqual([...offsets], [['view', 0], ['roots', 16], ['end', 28]])
  assert.equal(size, 32)
  assert.throws(() => globalLayout('struct Globals { x: f32 }'), /Unsupported/)
  assert.throws(() => globalLayout('struct Globals { x: vec4f, x: vec4f }'), /Duplicate/)
  assert.throws(() => globalLayout('struct Globals { x: array<vec4f, 4097> }'), /Invalid/)
  assert.throws(() => globalLayout('struct Globals { x: vec4f, @align(64) y: vec4f }'), /Unsupported/)
})

test('named writes catch a displaced field even if two bad blocks would cancel out', () => {
  assert.throws(() => new m.FrameWriter(new Float32Array(globalsLength + 1)), /Globals needs/)
  const data = new Float32Array(globalsLength)
  const writer = new m.FrameWriter(data)
  writer.begin()
  writer.block('vp', new Float32Array(15))
  assert.throws(() => writer.block('inv', new Float32Array(17)), /Globals.inv starts at float 16, wrote 15/)
  assert.throws(() => writer.finish(), /Globals needs/)
  writer.begin()
  const matrix = Float32Array.from({ length: 16 }, (_, i) => i + 1)
  writer.block('vp', matrix.subarray(0, 6), matrix.subarray(6))
  matrix.fill(0)
  writer.block('inv', matrix)
  writer.block('light', matrix)
  assert.throws(() => writer.vector('sun', { x: 1, y: 2, z: 3 }, 4), /Globals.sun/)
  writer.vector('eye', { x: 3, y: 4, z: 5 }, 6)
  writer.row('sun', 7, 8, 9, 10)
  assert.deepEqual(readGlobal(data, 'vp'), Array.from({ length: 16 }, (_, i) => i + 1))
  assert.deepEqual(readGlobal(data, 'eye'), [3, 4, 5, 6])
  assert.deepEqual(readGlobal(data, 'sun'), [7, 8, 9, 10])
  writer.block('fluid', new Float32Array(globalsLength - m.globalOffset.fluid))
  assert.equal(writer.finish(), data)
})

test('the command recorder validates only the written range and snapshots it before reuse', () => {
  const device = deviceForAudit()
  const buffer = device.createBuffer({ size: 8, usage: GPUBufferUsage.UNIFORM })
  const values = new Float32Array([NaN, 7, 9, Infinity])
  device.queue.writeBuffer(buffer, 0, values, 1, 2)
  values[1] = -Infinity
  assert.throws(() => device.queue.writeBuffer(buffer, 0, values, 0, 2), /invalid #0\/2/)
  assert.throws(() => device.queue.writeBuffer(buffer, 0, values, 2, 2), /invalid #1\/2/)
  assert.deepEqual(device.log.uniforms, [new Float32Array([7, 9])])
  buffer.destroy()
})

test('the command recorder refuses a short source even if the destination fits', () => {
  const device = deviceForAudit()
  const buffer = device.createBuffer({ size: 8, usage: GPUBufferUsage.UNIFORM })
  const values = new Float32Array([7, 9])
  for (const [off, count] of [[1, 2], [-1, 1], [2, -1], [3, undefined]])
    assert.throws(() => device.queue.writeBuffer(buffer, 0, values, off, count), /source/)
  assert.throws(() => device.queue.writeBuffer(buffer, -4, values), /buffer/)
  assert.deepEqual(device.log.uniforms, [])
  buffer.destroy()
})

test('the command recorder takes its own copy of a Node buffer', () => {
  const device = deviceForAudit()
  const buffer = device.createBuffer({ size: 20, usage: GPUBufferUsage.UNIFORM })
  const bytes = Buffer.from([0, 1, 2, 3, 4, 5])
  device.queue.writeBuffer(buffer, 0, bytes, 1, 4)
  bytes.fill(0)
  assert.deepEqual(device.log.samples[0], [1, 2, 3, 4])
  assert.deepEqual([...device.log.uniforms[0]], [1, 2, 3, 4])
  buffer.destroy()
})

test('the live camera reaches the named Globals fields in the submitted frame', () => {
  const { device, maps, output, renderer, rig, sim, s } = setup()
  try {
    sim.tick(s)
    renderer.render(output, rig, sim, s, 0)
    const main = device.log.uniforms.find(data => data.length === globalsLength && readGlobal(data, 'detail')[2] === 0)
    assert.ok(main)
    // An offset check alone cannot catch two equally sized matrices wired backwards.
    for (const [field, values] of Object.entries({
      vp: rig.vp.elements,
      inv: rig.inverse.elements,
      light: renderer.lighting.light.elements,
      eye: [...rig.camera.position.toArray(), rig.pictureTime],
      sun: [...renderer.lighting.sun.toArray(), m.lensExposure(s)],
      cliffSurface: [0, 0, 0, 0],
    })) assert.deepEqual(readGlobal(main, field), values.map(Math.fround), field)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

for (const [label, cut, expected] of [
  ['the lake cliff uploads fractures, grain and lichen as fractions in that order', {}, [.87, .42, .09, 0]],
  ['an excavated lake leaves no cliff weathering on the river bank',
    { riverEnabled: true, waterwaySource: 'Forest river', machineCut: 1, machineArms: 2 }, [0, 0, 0, 0]],
]) test(label, () => {
  const { device, maps, output, renderer, rig, sim, s } = setup({
    region: 'Lake cliff', cliffFracture: 87, cliffGrain: 42, cliffLichen: 9, ...cut,
  })
  try {
    sim.tick(s)
    renderer.render(output, rig, sim, s, 0)
    const main = device.log.uniforms.find(data => data.length === globalsLength && readGlobal(data, 'detail')[2] === 0)
    assert.ok(main)
    assert.deepEqual(readGlobal(main, 'cliffSurface'), expected.map(Math.fround))
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('the copies of these numbers have the same room', () => {
  for (const name of ['renderer', 'local-reflection', 'window-stage']) {
    const code = readFileSync(`packages/waterfall-core/src/gpu/${name}.ts`, 'utf8')
    assert.match(code, /new Float32Array\(frameRoom\)/, name)
    assert.doesNotMatch(code, /new Float32Array\(\d{4,}\)/, name)
  }
})
