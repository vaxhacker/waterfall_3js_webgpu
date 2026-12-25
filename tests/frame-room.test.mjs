import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

// Several parts append to the numbers of a frame, each on a branch of its own.
// Every one can fit alone and the sum of them not.
test('the numbers of a frame fit the room for them, and a frame writes them all', () => {
  assert.ok(globalsLength <= m.frameRoom, `Globals in common.wgsl holds ${globalsLength} numbers, frameRoom ${m.frameRoom}`)
  assert.ok(m.frameRoom * 4 <= 65536, 'every graphics card binds 64 KiB of uniforms, not more')
  const { device, maps, output, renderer, rig, sim, s } = setup()
  try {
    renderer.render(output, rig, sim, s, 0)
    assert.ok(device.log.uniforms.some((data) => data.length === globalsLength))
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('lip rocks and surge contacts occupy separate parts of the same frame', () => {
  const { device, maps, output, renderer, rig, sim, s } = setup({
    ...m.preset(m.presets.findIndex(p => p.name === 'Skógafoss')),
    riverEnabled: true, lipRocks: 75, realSurges: 1, surgeKind: 'Tongues', surgePattern: '', fallDirection: 1,
  })
  const frame = () => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, s, 0)
    return device.log.uniforms.find(data => data.length === globalsLength)
  }
  try {
    sim.sendSurge(-.4, 1.5, s)
    for (let i = 0; i < Math.ceil(m.airTime(s) / m.STEP); i++) sim.tick(s)
    const [hit] = sim.surgeLandings
    assert.ok(hit)
    const wet = frame()
    assert.equal(readGlobal(wet, 'lipFlow')[0], .75)
    const rocks = readGlobal(wet, 'lipStones')
    assert.ok(rocks.some(Boolean))
    const contacts = readGlobal(wet, 'surgeLandings')
    assert.deepEqual(contacts.slice(0, 4), [hit.x, hit.z, sim.time - hit.time, hit.strength].map(Math.fround))
    assert.ok(contacts.slice(4).every(v => v === 0))
    sim.clear()
    const clean = frame()
    assert.deepEqual(readGlobal(clean, 'lipStones'), rocks)
    assert.ok(readGlobal(clean, 'surgeLandings').every(v => v === 0))
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('the copies of these numbers have the same room', () => {
  for (const name of ['renderer', 'local-reflection', 'window-stage']) {
    const code = readFileSync(`src/gpu/${name}.ts`, 'utf8')
    assert.match(code, /new Float32Array\(frameRoom\)/, name)
    assert.doesNotMatch(code, /new Float32Array\(\d{4,}\)/, name)
  }
})
