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

test('the copies of these numbers have the same room', () => {
  for (const name of ['renderer', 'local-reflection', 'window-stage']) {
    const code = readFileSync(`src/gpu/${name}.ts`, 'utf8')
    assert.match(code, /new Float32Array\(frameRoom\)/, name)
    assert.doesNotMatch(code, /new Float32Array\(\d{4,}\)/, name)
  }
})

test('lip rock footprints and surge contacts occupy separate fields in every camera', () => {
  const { device, maps, output, renderer, rig, sim, s } = setup({ riverEnabled: true, lipRocks: 75 })
  const hit = { time: sim.time, x: -1.25, z: 2.5, strength: .625, radius: .4, across: .2 }
  Object.defineProperty(sim, 'surgeLandings', { value: Object.freeze([hit]) })
  try {
    renderer.render(output, rig, sim, s, 0)
    const frames = device.log.uniforms.filter(data => data.length === globalsLength)
    assert.ok(frames.length)
    for (const frame of frames) {
      assert.equal(readGlobal(frame, 'lipFlow')[0], .75)
      assert.ok(readGlobal(frame, 'lipStones').some(value => value !== 0))
      assert.deepEqual(readGlobal(frame, 'surgeLandings'), [hit.x, hit.z, 0, hit.strength, ...Array(28).fill(0)])
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
