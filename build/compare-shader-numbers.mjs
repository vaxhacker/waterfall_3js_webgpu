// Compare two trusted checkouts of the same release, before changing how
// Renderer writes Globals. Each process loads its own GPU audit harness.
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { on } from 'node:events'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [, , other, slice = '0/1'] = process.argv
if (!other) throw Error('Use node build/compare-shader-numbers.mjs ../reference [index/parts]')
const [part, parts] = slice.split('/').map(Number)
assert.ok(/^\d+\/\d+$/.test(slice) && part < parts && Number.isSafeInteger(parts), 'Use a zero-based slice')

let clock = 0
let seed = 1
performance.now = () => ++clock / 100
Math.random = () => {
  seed = (seed * 48271) % 2147483647
  return seed / 2147483647
}
const { setup, m, globalSpan, globalsLength } = await import(pathToFileURL(resolve('tests/gpu-commands.mjs')))

// Keep the test harness as the authority on offsets. Also compare field
// declarations so that a renamed or retyped field cannot silently disappear.
function layout() {
  const wgsl = readFileSync('packages/waterfall-core/src/gpu/common.wgsl', 'utf8')
  const body = wgsl.split('struct Globals {')[1].split('}')[0].replace(/\/\/[^\n]*/g, '')
  const data = new Float32Array(globalsLength)
  const fields = []
  let offset = 0
  const member = /\s*(\w+)\s*:\s*(mat4x4f|vec4f|array<vec4f,\s*\d+>)\s*,/y
  while (body.slice(member.lastIndex).trim()) {
    const match = member.exec(body)
    assert.ok(match, `Unsupported Globals member after ${fields.at(-1)?.name ?? 'start'}`)
    const [, name, type] = match
    const span = globalSpan(data, name)
    assert.equal(span.byteOffset, offset, name)
    // Optional whitespace after an array comma does not affect its length or layout.
    fields.push({ name, type: type.replace(/,\s+/g, ','), offset, size: span.byteLength })
    offset += span.byteLength
  }
  assert.ok(fields.length)
  assert.equal(offset, data.byteLength)
  return fields
}

const names = m.presets.map(({ name }) => name)
const fields = layout()
function capture(i) {
  clock = 0
  seed = 1
  const { s, device, maps, output, rig, sim, renderer } = setup(m.preset(i))
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const uploads = []
  // Let the harness check the bounds, length and finiteness of every
  // upload, then use its snapshot before the next camera reuses the data.
  const write = device.queue.writeBuffer
  let state
  device.queue.writeBuffer = (buffer, ...args) => {
    write(buffer, ...args)
    if (buffer.size !== 4 * m.frameRoom || !(buffer.usage & GPUBufferUsage.UNIFORM)) return
    const view = ['main', 'mirror'][renderer.uniforms.indexOf(buffer)] ?? 'probe'
    const u = device.log.uniforms.at(-1)
    uploads.push({ label: `${state} ${view}`, bytes: Buffer.from(u.buffer, u.byteOffset, u.byteLength) })
  }
  function draw(label, render) {
    state = label
    const start = uploads.length
    render()
    assert.ok(uploads.length > start, `${names[i]} missing ${label}`)
  }
  const plan = m.photoPlan(320, 180, { edge: 0, samples: 4, budget: 'Small' })
  const film = device.createTexture({ size: [plan.passWidth, plan.passHeight], format: 'rgba16float' })
  try {
    const steps = m.advanceLive(sim, 1 / 60, s, m.renderSettings(s, sim))
    const live = m.renderSettings(s, sim)
    rig.update(output.width / output.height, live.fov, 0, live, sim.terrain, sim)
    draw('live', () => stage.draw(output, live, steps, 1 / 60, 0))
    // Render frames inherit unchanged settings. Spread the authored scene.
    const reflective = m.renderSettings({ ...s, orbCount: 4, model: 'Physical', reflection: 60 }, sim)
    draw('reflections', () => stage.draw(output, reflective, 0, 0, 0))
    const offset = { ...m.photoSample(plan, 0, 1), batch: Symbol('print') }
    draw('photo', () => stage.draw(film, live, 0, 0, 0, 1, undefined, { plan, offset, detail: 'Ultra' }))
    return uploads
  } catch (error) {
    // Avoid dumping the entire bundled data URL in a renderer stack.
    throw Error(`${names[i]} in ${state}: ${error.message}`)
  } finally {
    stage.releasePhoto()
    stage.destroy()
    film.destroy()
    maps.destroy()
    output.destroy()
  }
}

async function compare() {
  const indices = names.map((_, i) => i).filter(i => i % parts === part)
  assert.ok(indices.length, 'Empty slice')
  const child = fork(new URL(import.meta.url), ['--reference'], { cwd: other, serialization: 'advanced' })
  const messages = on(child, 'message', { close: ['exit'] })
  async function receive() {
    const { done, value } = await messages.next()
    assert.ok(!done, 'Reference exited early')
    return value[0]
  }
  let count = 0
  const views = new Map()
  try {
    const reference = await receive()
    assert.deepEqual(reference.names, names, 'Scene list changed')
    assert.deepEqual(reference.fields, fields, 'Globals layout changed')
    for (const i of indices) {
      child.send(i)
      const actual = capture(i)
      const expected = await receive()
      assert.equal(actual.length, expected.length, `${names[i]} upload count`)
      for (const [j, { label, bytes }] of actual.entries()) {
        const where = `${names[i]} ${label} upload ${j}`
        const before = expected[j]
        assert.equal(label, before.label, where)
        assert.equal(bytes.length, before.bytes.length, where)
        if (!bytes.equals(before.bytes)) {
          const byte = bytes.findIndex((value, k) => value !== before.bytes[k])
          const field = fields.find(f => byte < f.offset + f.size)
          assert.fail(`${where} differs in ${field.name} at byte ${byte}`)
        }
        views.set(label, (views.get(label) ?? 0) + 1)
        count++
      }
    }
    console.log(Object.fromEntries(views))
    console.log(slice, indices.length, 'scenes,', count, 'uploads,', fields.length, 'fields match')
  } finally {
    await messages.return()
    if (child.connected) child.disconnect()
  }
}

if (other === '--reference' && process.send) {
  process.on('message', i => process.send(capture(i)))
  process.send({ names, fields })
} else await compare()
