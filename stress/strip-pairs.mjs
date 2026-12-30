import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { generators, deviceBank, StepSequence } from './strip-midi.mjs'
import { random } from './strip-dsp.mjs'
import { patches } from './strip-combos.mjs'
const dest = process.argv[2],
  rng = random(1973)
const report = r => appendFileSync(dest, JSON.stringify(r) + '\n')
const result = { pairs: 0, passes: 0, attacks: 0, bypass: 0, isolated: 0, failures: 0 }
const setups = new Map(
  [...Object.values(generators), ...deviceBank.values()].map(d => {
    const list = []
    for (const [mode, patch] of patches(d, rng, 9)) {
      if (!mode.startsWith('program ')) list.push([mode, patch])
      if (mode === 'combo8') break
    }
    return [d.id, list]
  }),
)
for (const g of Object.values(generators))
  for (const d of deviceBank.values()) {
    const j = result.pairs++
    const before = { ...result }
    for (let i = 0; i < 14; i++) {
      const [mode, G] = setups.get(g.id)[i],
        D = setups.get(d.id)[i][1]
      const s = new StepSequence(),
        ch = 1 + (j % 16),
        other = 1 + (ch % 16),
        length = [1, 7, 16, 23, 24, 15, 3][i % 7]
      const target = wire => wire.filter(e => (e.bytes[0] & 15) === ch - 1).map(e => [e.seconds, e.bytes])
      const rest = wire => wire.filter(e => (e.bytes[0] & 15) !== ch - 1)
      try {
        s.clock([30, 300, 127, 173][(i + j) % 4], length)
        s.setGenerator(1, { active: g.id, layer: true, patches: { [g.id]: G } })
        for (let t = 1; t <= 3; t++) {
          s.setTrack(t, { channel: t === 3 ? other : ch })
          for (let k = 1; k <= length; k++)
            s.setStep(t, k, { note: [0, 127, 60, 60][k % 4], velocity: 127, gate: t === 2 ? 1 : 100 })
        }
        const original = s.messages()
        s.editChain(ch, { add: d.id })
        s.editChain(ch, { configure: d.id, patch: D })
        const processed = s.messages()
        assert.deepEqual(processed, s.messages())
        assert.deepEqual(rest(processed), rest(original))
        result.isolated++
        const held = new Map()
        let last = 0
        for (const { seconds, voice, bytes } of processed) {
          assert.ok(Number.isFinite(seconds) && seconds >= last && seconds <= s.seconds + 1e-8)
          last = seconds
          assert.ok(bytes.slice(1).every(b => Number.isInteger(b) && b >= 0 && b <= 127))
          if (voice === undefined) continue
          const key = (bytes[0] & 15) * 128 + bytes[1]
          if (bytes[0] >> 4 === 9) {
            assert.ok(!held.has(voice))
            held.set(voice, [key, seconds])
            result.attacks++
          } else {
            const on = held.get(voice)
            assert.ok(on && on[0] === key && on[1] < seconds)
            held.delete(voice)
          }
        }
        assert.equal(held.size, 0)
        s.editChain(ch, { bypass: d.id, off: true })
        assert.deepEqual(target(s.messages()), target(original))
        result.bypass++
        s.editChain(ch, { bypass: d.id, off: false })
        assert.deepEqual(s.messages(), processed)
        result.passes++
      } catch (e) {
        const r = {
          g: g.id,
          d: d.id,
          mode,
          length,
          ch,
          error: e.message.slice(0, 180),
          line: String(e.stack)
            .split('\n')
            .find(l => l.includes('strip-pairs.mjs'))
            ?.slice(-39),
        }
        if (result.failures < 6) console.log('FAIL', JSON.stringify(r))
        report(r)
        result.failures++
      }
    }
    report({
      generator: g.id,
      rack: d.id,
      passes: result.passes - before.passes,
      attacks: result.attacks - before.attacks,
      failures: result.failures - before.failures,
    })
  }
report(result)
console.log(JSON.stringify(result))
if (result.failures || result.pairs !== 180) process.exitCode = 1
