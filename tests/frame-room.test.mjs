import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { globalsLength, m, setup } from './gpu-commands.mjs'

// Several parts append to the numbers of a frame, each on a branch of its own.
// Every one can fit alone and the sum of them not.
test('the numbers of a frame fit the room for them, and a frame writes them all', () => {
  assert.ok(globalsLength <= m.globalsRoom, `the table holds ${globalsLength} numbers, globalsRoom ${m.globalsRoom}`)
  assert.ok(m.globalsRoom * 4 <= 65536, 'every graphics card binds 64 KiB of uniforms, not more')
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
  for (const name of ['core/globals-packing', 'water/pool/local-reflection', 'windows/window-stage']) {
    const code = readFileSync(`src/renderer/${name}.ts`, 'utf8')
    assert.match(code, /new Float32Array\(globalsRoom\)/, name)
    assert.doesNotMatch(code, /new Float32Array\(\d{4,}\)/, name)
  }
})
