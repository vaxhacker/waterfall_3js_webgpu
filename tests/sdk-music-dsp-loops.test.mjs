import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hit, modules, render, rms } from './music-dsp.mjs'

const { bank, tape } = await modules({ bank: 'devices/bank', tape: 'devices/tape' })
const sources = Array.from({ length: 16 }, (_, i) => tape.recording(i + 1))
for (const id of ['breakdeck', 'cirrusbay', 'driftbank', 'ionbath']) {
  test(id + ' loop ends at zero on both channels', t => {
    const d = bank.deviceBank.get(id)
    function last(soundVersion) {
      let max = 0
      // A 1.28 song first. The programs of today end their own notes at the loop.
      for (const patch of [{}, ...d.presets.map(preset => preset.patch)]) {
        const f = render(d, { ...patch, ...soundVersion }, {
          length: 16, sources, notes: [hit(60, 16)], loop: true,
        })
        max = Math.max(max, Math.abs(f.left.at(-1)), Math.abs(f.right.at(-1)))
      }
      return max
    }
    const before = last({ soundVersion: 0 })
    const after = last({})
    t.diagnostic(`${id} endpoint ${before} ${after}`)
    assert.ok(before > 1e-5)
    assert.equal(after, 0)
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
