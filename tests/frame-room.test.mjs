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
  const frame = (state = s) => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, state, 0)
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
    const flight = m.fallTime(s)
    assert.deepEqual(readGlobal(wet, 'surgeClocks'), [0, Math.fround(flight), ...Array(14).fill(0)])

    // Hold the sheet for one tick, then accelerate it for two and a half.
    // Sound and the pool use elapsed time. Spray uses elapsed splash flights.
    const held = { ...s, fallDirection: 0 }, fast = { ...s, fallDirection: 2 }
    sim.tick(held)
    assert.equal(sim.advance(2.5 * m.STEP, fast, 1), 2)
    const moving = frame(fast)
    const clocks = readGlobal(moving, 'surgeClocks')
    assert.ok(Math.abs(clocks[0] - 5 * m.STEP / flight) < 1e-7)
    assert.equal(clocks[1], Math.fround(flight))
    assert.ok(Math.abs(readGlobal(moving, 'surgeLandings')[2] - 3.5 * m.STEP) < 1e-7)

    sim.clear()
    const clean = frame()
    assert.deepEqual(readGlobal(clean, 'lipStones'), rocks)
    assert.ok(readGlobal(clean, 'surgeLandings').every(v => v === 0))
    assert.ok(readGlobal(clean, 'surgeClocks').every(v => v === 0))

    // Even a week into a scene, adjacent ticks must occupy distinct slots.
    sim.time = 7 * 86400
    sim.tick(s)
    for (let i = 0; i < 8; i++) {
      sim.sendSurge(-.55 + .14 * i, 1.5)
      sim.tick(s)
    }
    for (let i = 0; i < Math.ceil(m.airTime(s) / m.STEP); i++) sim.tick(s)
    assert.equal(sim.surgeLandings.length, 8)
    const full = frame()
    const packed = readGlobal(full, 'surgeClocks')
    const sites = readGlobal(full, 'surgeLandings')
    for (let i = 0; i < 8; i++) {
      const contact = sim.surgeLandings[7 - i]
      assert.equal(sites[i * 4], Math.fround(contact.x))
      assert.ok(Math.abs(packed[i * 2] - (i + 1) * m.STEP / flight) < 1e-7)
      assert.equal(packed[i * 2 + 1], Math.fround(flight))
    }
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
