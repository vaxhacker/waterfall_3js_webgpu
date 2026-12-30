import { StepSequence, MidiQueue, generators, deviceBank } from './strip-midi.mjs'
import { random } from './strip-dsp.mjs'
import { patches } from './strip-combos.mjs'
import { appendFileSync } from 'node:fs'
import assert from 'node:assert/strict'
function midiPort() {
  let time = 0
  const sent = []
  const queued = []
  return {
    id: 'test-only',
    name: 'Lab output',
    state: 'connected',
    sent,
    queued,
    opens: 0,
    async open() {
      this.opens++
    },
    async close() {
      this.opens--
    },
    send(bytes, at = time) {
      const item = { bytes: [...bytes], at }
      if (at <= time) sent.push(item)
      else queued.push(item)
    },
    advance(ms) {
      time = ms
      while (queued.length && queued[0].at <= ms) sent.push(queued.shift())
    },
    clear() {
      queued.length = 0
    },
  }
}
const gen = Object.values(generators),
  rack = [...deviceBank.values()],
  dest = process.argv[2]
const programs = new Map(
  [...gen, ...rack].map(d => {
    const options = []
    for (const [key, patch] of patches(d, random(1973), 18)) {
      options.push(patch)
      if (key === 'combo17') break
    }
    return [d.id, options]
  }),
)
const summary = { runs: 0, attacks: 0, controls: 0, edits: 0, stalls: 0, disarms: 0, errors: 0 }
for (let id = 0; id < 96; id++) {
  const rng = random(31121 + id),
    rand = n => Math.floor(rng() * n)
  const s = new StepSequence(),
    port = midiPort(),
    channels = new Set(Array.from({ length: 16 }, (_, i) => i + 1))
  if (id % 2 === 1) delete port.clear
  const q = new MidiQueue(port, s, { origin: 2, start: 2 + rand(40) / 1000, end: Infinity }, channels)
  const pick = d => programs.get(d.id)[rand(programs.get(d.id).length)]
  const length = 1 + (id % 24),
    bpm = [31, 300, 139, 239][Math.floor(id / 24)]
  const assign = (d, c) => s.setGenerator(c, { active: d.id, layer: true, patches: { [d.id]: pick(d) } })
  let t = 0
  try {
    s.clock(bpm, length)
    for (let c = 1; c <= 16; c++) {
      if (c < 16) assign(gen[c - 1], c)
      s.setTrack(c, { channel: c })
      for (let step = 1; step <= length; step++)
        s.setStep(c, step, { note: step % 2 ? 60 : rand(128), velocity: 127, gate: 100 })
      const d = rack[(id + c) % rack.length]
      s.editChain(c, { add: d.id })
      s.editChain(c, { configure: d.id, patch: pick(d) })
    }
    for (let i = 0; i < 48; i++) {
      const stall = rand(7) === 1
      if (stall) summary.stalls++
      t += stall ? 140 + rand(300) : 1 + rand(32)
      port.advance(t)
      const track = 1 + rand(15),
        target = 1 + rand(16)
      if (i % 3 === 2) {
        assign(gen[track - 1], track)
        summary.edits++
      }
      if (i % 4 === 3) {
        s.setTrack(track, { channel: target })
        summary.edits++
      }
      if (i % 5 === 2) {
        for (let c = 1; c <= 16; c++) {
          const d = rack[(id + c) % rack.length]
          s.editChain(c, { configure: d.id, patch: pick(d) })
          s.editChain(c, { bypass: d.id, off: rand(5) === 0 })
          const v = rand(2) ? 127 : 0
          s.setChannel(c, {
            volume: v,
            expression: 127 - v,
            pan: rand(2) ? 127 : 0,
            program: rand(2) ? 127 : 0,
            mute: rand(8) === 1,
          })
          summary.edits += 3
        }
      }
      if (i === 28 || i === 38) {
        channels.delete(track)
        q.disarm(track, t)
        summary.disarms++
      }
      if (i === 33 || i === 43) {
        for (let c = 1; c <= 16; c++) channels.add(c)
        q.invalidate()
      }
      q.schedule(2 + t / 1000, t)
    }
    q.stop(t)
    assert.equal(port.queued.length, 0)
    port.advance(t + 1000)
    const held = new Map(),
      sustain = new Set(),
      bend = new Set(),
      pressure = new Set()
    for (const {
      bytes: [cmd, n, v],
    } of port.sent) {
      const c = cmd & 15,
        op = cmd >> 4
      if (op === 11 && n === 64) v ? sustain.add(c) : sustain.delete(c)
      if (op === 14) n || v !== 64 ? bend.add(c) : bend.delete(c)
      if (op === 13) n ? pressure.add(c) : pressure.delete(c)
      if (op !== 8 && op !== 9) {
        summary.controls++
        continue
      }
      const k = 128 * c + n,
        left = (held.get(k) ?? 0) + (op === 9 ? 1 : -1)
      if (op === 9) summary.attacks++
      assert.ok(left >= 0, 'unexpected release ' + k)
      if (!left) held.delete(k)
      else held.set(k, left)
    }
    assert.equal(
      sustain.size + pressure.size + bend.size + held.size,
      0,
      'stuck notes, pressure, bend or sustain',
    )
    summary.runs++
  } catch (e) {
    q.stop(t)
    const error = {
      id,
      length,
      bpm,
      t,
      error: e.message.slice(0, 130),
      line: String(e.stack).split('\n')[1]?.slice(0, 154),
    }
    summary.errors++
    console.log('FAIL', JSON.stringify(error))
    appendFileSync(dest, JSON.stringify(error) + '\n')
  }
  if ((id + 1) % 12 === 0) console.log(JSON.stringify(summary))
}
appendFileSync(dest, JSON.stringify(summary) + '\n')
if (summary.errors) process.exitCode = 1
