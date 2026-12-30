import {
  generators,
  deviceBank,
  StepSequence,
  checkedGenerator,
  generate,
  patchFor,
  processDevice,
} from './strip-midi.mjs'
import { devices, readRack, fresh, random, source, measure, validate, probes } from './strip-dsp.mjs'
import { patches } from './strip-combos.mjs'
import { appendFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const log = process.argv[2],
  only = process.argv[3]
const report = row => appendFileSync(log, JSON.stringify(row) + '\n')
const issues = {},
  summary = {
    units: 0,
    dials: 0,
    trials: 0,
    attacks: 0,
    controls: 0,
    renders: 0,
    modulations: 0,
    failures: 0,
    aboveFullScale: 0,
  }
const rates = [48000, 44100, 96000],
  lengths = [1, 3, 7, 11, 15, 16, 17, 23, 24],
  tempi = [30, 119, 137, 300]
const validByte = n => Number.isInteger(n) && n >= 0 && n <= 127
function checkWire(s) {
  const v = new Map(),
    wire = s.messages()
  let time = 0
  assert.deepEqual(s.messages(), wire)
  for (const e of wire) {
    const [cmd, key] = e.bytes
    assert.ok(cmd >= 128 && cmd < 240 && e.bytes.slice(1).every(validByte), 'invalid bytes ' + e.bytes)
    assert.ok(
      Number.isFinite(e.seconds) && e.seconds >= time - 1e-9 && e.seconds <= s.seconds + 1e-8,
      'time ' + e.seconds,
    )
    time = e.seconds
    if (e.voice === undefined) {
      summary.controls++
      continue
    }
    if (cmd >> 4 === 9) {
      assert.ok(!v.has(e.voice), 'double note-on')
      v.set(e.voice, [cmd, key, time])
      summary.attacks++
    } else {
      const a = v.get(e.voice)
      assert.ok(a && cmd === a[0] - 16 && key === a[1] && time > a[2], 'unmatched off ' + e.voice)
      v.delete(e.voice)
    }
  }
  assert.equal(v.size, 0)
}
for (const [kind, list] of Object.entries({
  generator: Object.values(generators),
  rack: [...deviceBank.values()],
  studio: Object.values(devices),
})) {
  for (const d of list) {
    if (only && only !== d.id && only !== kind) continue
    const seed = (1973 + [...d.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 0)) >>> 0
    const rng = random(seed),
      start = { ...summary }
    let index = 0,
      max = 0,
      worst = '',
      ordinary = 0,
      peakOrdinary = 0
    console.log('Started', kind, d.id, d.dials.length)
    for (const [mode, patch] of patches(d, rng, 60)) {
      let score
      const length = lengths[index % lengths.length],
        tempo = tempi[(index >> 1) % tempi.length]
      const probe = probes[Math.floor(index / 3) % 8],
        rate = rates[index % 3]
      summary.trials++
      index++
      try {
        if (kind === 'studio') {
          const slot = { ...fresh(d.id), on: true, patch }
          const restored = readRack({ [d.id]: slot })[d.id].patch
          assert.deepEqual(restored, patch)
          if (d.modulate) {
            const sig = source({ rate, probe, seed, field: 'stereo', seconds: 0.055, active: 0.025 })
            for (const tick of [0, 0.00001, 1.5, 23.99, 24, 1001])
              for (let lane = 0; lane < 4; lane++) {
                const x = d.modulate(restored, tick, lane, sig.l, lane / 3)
                assert.ok(Number.isFinite(x), 'invalid modulation ' + x)
                summary.modulations++
              }
          }
          continue
        }
        const seq = new StepSequence()
        seq.clock(tempo, length)
        for (const i of [1, 2, 3]) {
          seq.setTrack(i, { channel: 1 })
          seq.setStep(i, 1, { note: i === 3 ? 127 : 60, velocity: 127, gate: 100 })
          if (length > 1) seq.setStep(i, length, { note: 0, velocity: 119, gate: 88 })
        }
        if (kind === 'generator') {
          const state = checkedGenerator({ active: d.id, layer: true, patches: { [d.id]: patch } })
          const hits = generate(state, length)
          assert.ok(hits.length <= 512)
          for (const h of hits)
            assert.ok(
              h.at >= 0 && h.at + h.length <= length + 1e-7 && validByte(h.note) && validByte(h.velocity),
            )
          seq.setGenerator(1, state)
        } else {
          const data = patchFor(d, patch)
          seq.editChain(1, { add: d.id })
          seq.editChain(1, { configure: d.id, patch: data })
          const incoming = {
            length: 4,
            tempo: 300,
            channel: 1,
            notes: [0, 0.01, 1, 1, 2, 3.99].map((at, i) => ({
              at,
              note: [0, 127, 60, 60, 72, 55][i],
              velocity: 127,
              length: Math.min(0.75, 4 - at),
            })),
            controls: [{ at: 0.1, cc: 1, value: 127 }],
          }
          score = processDevice(d, data, structuredClone(incoming))
          assert.deepEqual(score, processDevice(d, data, structuredClone(incoming)))
        }
        checkWire(seq)
        if (kind === 'rack' && d.render) {
          const sig = source({ rate, seed, probe, field: 'stereo', seconds: 0.201, active: 0.161 })
          const part = d.kind === 'effect'
          const left = part ? sig.l.slice() : new Float32Array(sig.l.length)
          const right = part ? sig.r.slice() : new Float32Array(sig.l.length)
          const sources = [1, 2, 3, 4].map(n => ({ id: 'pad-' + n, rate, left: sig.l, right: sig.r }))
          const opening = d.rings
            ? { left: new Float32Array(left.length), right: new Float32Array(right.length) }
            : undefined
          d.render(patch, {
            ...score,
            scheduled: true,
            opening,
            loop: !!opening,
            left,
            right,
            rate,
            root: index % 2 ? 432 : 444,
            sources,
          })
          const row = measure(sig, { l: left, r: right, stop: sig.stop }, rate)
          // Instruments here receive notes even when the carrier probe is silence.
          validate(row, 'active')
          summary.renders++
          if (row[0] > max) {
            max = row[0]
            worst = mode
          }
          if (probe !== 'overload') {
            peakOrdinary = Math.max(peakOrdinary, row[0])
            if (row[0] > 1) {
              ordinary++
              summary.aboveFullScale++
            }
          }
          if (opening) {
            const first = measure(sig, { l: opening.left, r: opening.right, stop: sig.stop }, rate)
            validate(first, 'active')
            report({ opening: d.id, mode, probe, rate, row: first })
          }
          report({ audio: d.id, mode, probe, rate, row })
        }
      } catch (e) {
        const error = String(e.message).slice(0, 148),
          line = String(e.stack).split('\n')[1]?.slice(0, 152)
        const issue = { id: d.id, kind, mode, length, tempo, rate, probe, seed, error, line }
        if (!issues[d.id]) console.log('FAIL', JSON.stringify(issue))
        issues[d.id] = (issues[d.id] ?? 0) + 1
        summary.failures++
        report({ failure: issue, patch })
      }
    }
    summary.units++
    summary.dials += d.dials.length
    const totals = Object.fromEntries(Object.keys(summary).map(k => [k, summary[k] - start[k]]))
    report({ id: d.id, kind, seed, totals, max, worst, peakOrdinary, ordinary })
    console.log(
      'Completed',
      d.id,
      totals.trials,
      'failures',
      totals.failures,
      'peak',
      max,
      'ordinary',
      peakOrdinary,
    )
  }
}
report({ summary, issues })
console.log(JSON.stringify({ summary, issues }))
process.exitCode = summary.failures ? 1 : 0
