import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hit, modules, render, rms } from './music-dsp.mjs'

const { bank, tape } = await modules({ bank: 'devices/bank', tape: 'devices/tape' })
const sources = Array.from({ length: 16 }, (_, i) => tape.recording(i + 1))
for (const id of ['breakdeck', 'cirrusbay', 'driftbank', 'ionbath']) {
  test(id + ' loop ends at zero on both channels', () => {
    const d = bank.deviceBank.get(id)
    for (const { name, patch } of [{ name: 'defaults', patch: {} }, ...d.presets]) {
      const f = render(d, patch, { length: 16, sources, notes: [hit(60, 16)], loop: true })
      assert.ok(rms(f.left) > 0.001, name + ' is heard')
      for (const side of [f.left, f.right]) assert.equal(Math.abs(side.at(-1)), 0, name)
    }
  })
}
test('Spectra Veil carries a held key and its hall into the repeating pass', t => {
  const d = bank.deviceBank.get('spectraveil')
  const inspect = patch => {
    const opening = { left: new Float32Array(24000), right: new Float32Array(24000) }
    const options = { loop: true, notes: [hit(60, 1, 3)] }
    const { left } = render(d, { ...patch, room: 75, echo: 0 }, { ...options, opening })
    const first = render(d, { ...patch, room: 75, echo: 0 }, options).left
    const dry = render(d, { ...patch, room: 0, echo: 0 }, { ...options, opening: {
      left: new Float32Array(24000), right: new Float32Array(24000),
    } }).left
    return { jump: Math.abs(left.at(-1) - left[0]), hall: rms(left.map((x, i) => x - dry[i]), 0, 12000),
      first, opening: opening.left }
  }
  const before = inspect({ soundVersion: 0 })
  const after = inspect({})
  t.diagnostic(`Spectra Veil step ${before.jump} ${after.jump}, hall RMS ${before.hall} ${after.hall}`)
  assert.equal(before.hall, 0)
  assert.ok(after.hall > 0.001)
  assert.ok(after.jump < 0.02 && after.jump < before.jump)
  assert.deepEqual(after.opening, after.first)
})
