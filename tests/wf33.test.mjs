/** WF-33: its blend, its paths, its notes, and the sound of the audio thread's own code. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'wf33-design', 'wf33-path', 'wf33-score', 'wf33-tables', 'wf33-kernel', 'wf33-processor', 'wf33',
      'config', 'settings', 'camera', 'dynamics', 'pulse-clock',
    ].map((name) => `export * from './src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const rate = 48000
const sixteenth = 60 / 96 / 4
const base = { ...m.wf33.defaults, audioWf33: 100, audioRoot: 110 }
const partOf = (s) => m.wf33Sounds[m.wf33SoundAt(s)].part

// ── A player without a browser ──────────────────────────────────────────

/** Runs the text that goes to the audio thread, as the browser would. */
function player(sampleRate = rate) {
  let Module
  let now = 0
  const tell = new Function('sampleRate', 'registerProcessor', 'AudioWorkletProcessor',
    `let currentTime = 0; ${m.wf33Source()}; return (time) => { currentTime = time }`)(
    sampleRate, (_, made) => { Module = made }, class { port = { onmessage() {} } })
  const node = new Module()
  const send = (data) => node.port.onmessage({ data })
  for (const [table, name] of m.tableNames.entries()) send({ table, copies: m.wf33Table(name) })
  let spent = 0
  const beat = (s, step, when, notes = m.wf33Notes(partOf(s), step)) => ({
    when, phase: m.wf33PhaseAt(step, s), pace: 1 / (16 * m.wf33BarsOf(s) * sixteenth), sixteenth, notes,
  })
  return {
    send, beat, node,
    spent: () => spent,
    start: (s, beats = []) => send({ frame: m.wf33Frame(s), beats }),
    set: (s) => send({ frame: m.wf33Frame(s) }),
    /** Play on for some seconds, with the score of `s` unless `notes` is false. */
    play(s, seconds, notes = true) {
      const l = new Float32Array(Math.round((seconds * sampleRate) / 128) * 128)
      const r = new Float32Array(l.length)
      const from = process.cpuUsage().user
      for (let i = 0; i < l.length; i += 128) {
        const step = Math.ceil(now / sixteenth - 1e-9)
        if (notes && step * sixteenth < now + 128 / sampleRate - 1e-9) send(beat(s, step, step * sixteenth))
        node.process([], [[l.subarray(i, i + 128), r.subarray(i, i + 128)]])
        now += 128 / sampleRate
        tell(now)
      }
      spent += (process.cpuUsage().user - from) / 1e6
      return { l, r }
    },
  }
}
const rms = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length)
const peak = (x) => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const mean = (x) => x.reduce((sum, v) => sum + v, 0) / x.length

export { m, player, rms, peak, mean, base, rate, sixteenth }

test('the four sounds keep their factory stereo spread without a tuning control', () => {
  assert.deepEqual(m.wf33Sounds.map(({ name }) => name), ['Vapor', 'Chimes', 'Engine', 'Brine'])
  assert.ok(!('audioWf33Detune' in m.wf33.defaults))
  for (const audioWf33Sound of m.wf33Sounds.keys()) {
    const s = { ...base, audioWf33Sound }
    const frame = m.wf33Frame(s)
    assert.ok(!('detune' in frame))
    assert.deepEqual(m.wf33Frame({ ...s, audioWf33Detune: 40 }), frame)
  }
})

test('a corner has one element to itself, and the blend keeps its loudness', () => {
  const gains = new Float64Array(4)
  for (const [i, [x, y]] of [[-1, 1], [1, 1], [-1, -1], [1, -1]].entries()) {
    m.wf33Blend(x, y, gains)
    assert.deepEqual([...gains], [0, 1, 2, 3].map((n) => Number(n === i)))
  }
  for (let i = 0; i < 200; i++) {
    m.wf33Blend(Math.sin(i), Math.cos(3 * i), gains)
    assert.ok(Math.abs(gains.reduce((sum, g) => sum + g * g, 0) - 1) < 1e-12)
  }
})

test('every path stays in the square, has no jumps and ends where it began', () => {
  const at = new Float64Array(2)
  for (const path of m.wf33Paths.keys()) {
    const points = Array.from({ length: 2001 }, (_, i) => {
      m.wf33Way(path, i / 2000, at)
      return [...at]
    })
    for (const [i, [x, y]] of points.entries()) {
      assert.ok(Math.max(Math.abs(x), Math.abs(y)) <= 1.0001, m.wf33Paths[path].name)
      if (i) assert.ok(Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) < 0.06, `${m.wf33Paths[path].name} ${i}`)
    }
    assert.ok(Math.hypot(points[0][0] - points[2000][0], points[0][1] - points[2000][1]) < 1e-9)
  }
})

test('any step gives the same notes, and slow chords can enter in their middle', () => {
  for (const { part } of m.wf33Sounds) {
    const round = 8 * m.wf33Span
    for (let step = 0; step < round; step++) assert.deepEqual(m.wf33Notes(part, step), m.wf33Notes(part, step + round))
    // Something plays in every bar, except that a slow chord lasts two.
    for (let bar = 0; bar < 16; bar += part === 'Chords' ? 2 : 1)
      assert.ok(Array.from({ length: 16 }, (_, i) => m.wf33Notes(part, 16 * bar + i)).flat().length, `${part} ${bar}`)
  }
  const whole = m.wf33Notes('Chords', 32)
  assert.deepEqual(m.wf33UnderWay('Chords', 52).map(([note, , left]) => [note, left]), whole.map(([note]) => [note, 12]))
  assert.deepEqual(m.wf33UnderWay('Sequence', 5), [])
  for (const step of [-1, 31, 63]) assert.deepEqual(m.wf33UnderWay('Chords', step), [])
})

test('every copy of a wave closes, is equally loud and has no offset', () => {
  for (const name of m.tableNames) for (const copy of m.wf33Table(name)) {
    assert.equal(copy.length, m.tableSize + 1)
    assert.equal(copy[0], copy[m.tableSize])
    assert.ok(Math.abs(rms(copy.subarray(0, m.tableSize)) - 0.5) < 0.01, name)
    assert.ok(Math.abs(mean(copy.subarray(0, m.tableSize))) < 1e-3, name)
  }
})

/** One held note of one corner, after its attack. */
function held(sound, [x, y], hz, sampleRate = rate, length = 1) {
  const s = { ...base, audioWf33Sound: sound, audioWf33Path: 0, audioWf33X: x, audioWf33Y: y, audioWf33Chorus: 0 }
  const p = player(sampleRate)
  // The left channel sits four cents low. Put its fundamental exactly on the test frequency.
  const step = 12 * Math.log2(hz / m.wf33Low(s.audioRoot)) + 0.04
  p.start(s, [{ when: 0, phase: 0, pace: 0, sixteenth: 1, notes: [[step, 1, 60]] }])
  p.play(s, 5, false)
  return p.play(s, length, false).l
}
/** Strength of one frequency. */
function toneOf(x, hz, sampleRate = rate) {
  let a = 0
  let b = 0
  for (const [i, v] of x.entries()) {
    a += v * Math.cos((2 * Math.PI * hz * i) / sampleRate)
    b += v * Math.sin((2 * Math.PI * hz * i) / sampleRate)
  }
  return (2 * Math.hypot(a, b)) / x.length
}

test('a high note has its harmonics and hardly anything between them', () => {
  // Whole numbers of cycles in a second, so that nothing leaks.
  for (const [sound, y] of [[0, 100], [0, -100], [2, 100], [2, -100], [3, 100], [3, -100]]) for (const hz of [587, 1567]) {
    const x = held(sound, [-100, y], hz).subarray(0, rate - (rate % 128))
    let harmonic = 0
    for (let k = 1; k * hz < rate / 2; k++) harmonic += toneOf(x, k * hz) ** 2 / 2
    const rest = 1 - harmonic / rms(x) ** 2
    assert.ok(rest < 1e-3, `${sound} ${y} ${hz}: ${rest}`)
  }
})

test('a wave keeps its color on a faster sound card', () => {
  for (const y of [100, -100]) {
    const [slow, fast] = [rate, 2 * rate].map((r) => [held(0, [-100, y], 165, r), r])
    for (const k of [1, 2, 4, 6, 8]) {
      const [a, b] = [slow, fast].map(([x, r]) => toneOf(x, 165 * k, r))
      assert.ok(Math.abs(20 * Math.log10(a / b)) < 1.5, `${y} harmonic ${k}: ${a} ${b}`)
    }
  }
})

test('equal notes are equally loud', () => {
  const s = { ...base, audioWf33Path: 0, audioWf33X: 100, audioWf33Y: -100, audioWf33Chorus: 0 }
  const p = player()
  p.start(s)
  const levels = Array.from({ length: 6 }, () => {
    p.send({ when: 0, phase: 0, pace: 0, sixteenth: 1, notes: [[12, 1, 1]] })
    const level = rms(p.play(s, 1, false).l)
    p.play(s, 4, false)
    return level
  })
  assert.ok(Math.max(...levels) < 1.05 * Math.min(...levels), String(levels))
})

test('every sound is heard at once, keeps below its ceiling and has no offset', () => {
  for (const [sound, { name }] of m.wf33Sounds.entries()) {
    const s = { ...base, audioWf33Sound: sound }
    const p = player()
    p.start(s)
    const first = p.play(s, 1)
    const { l, r } = p.play(s, 9)
    assert.ok(rms(first.l) > 0.25 * rms(l), `${name} is late`)
    for (const side of [l, r]) {
      assert.ok(rms(side) > 0.02 && peak(side) < 0.99, `${name} ${rms(side)} ${peak(side)}`)
      assert.ok(Math.abs(mean(side)) < 1e-3, name)
      assert.ok(side.every(Number.isFinite), name)
    }
  }
})

test('the stick changes the sound', () => {
  const at = (x, y) => {
    const s = { ...base, audioWf33Path: 0, audioWf33X: x, audioWf33Y: y, audioWf33Chorus: 0 }
    const p = player()
    p.start(s)
    p.play(s, 1)
    return p.play(s, 1).l
  }
  const places = [[-100, 100], [100, 100], [-100, -100], [100, -100]].map(([x, y]) => at(x, y))
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) {
    const same = a.reduce((sum, v, n) => sum + v * b[n], 0) / a.length / rms(a) / rms(b)
    assert.ok(Math.abs(same) < 0.9, String(same))
  }
})

test('a corner brought back with the stick keeps both ears in phase with a continuous take', () => {
  // Compare the upper wavetable and bent wave after the stick and filters settle.
  for (const x of [-100, 100]) {
    const reveal = (from) => {
      const p = player()
      const s = { ...base, audioWf33Path: 0, audioWf33X: x, audioWf33Y: 100, audioWf33Chorus: 0 }
      p.start({ ...s, audioWf33X: from }, [{ ...p.beat(s, 0, 0, [[12, 1, 64]]), pace: 0 }])
      p.play(s, 1.5, false)
      p.set(s)
      p.play(s, 1, false)
      return p.play(s, 0.2, false)
    }
    const steady = reveal(x), moved = reveal(-x)
    for (const ear of ['l', 'r']) {
      const error = rms(moved[ear].map((v, i) => v - steady[ear][i]))
      assert.ok(error < 0.001 * rms(steady[ear]), `${x} ${ear}: ${error}`)
    }
  }
})

test('a tiny Root sweep through a table boundary keeps the vowel continuous', () => {
  for (const sampleRate of [44100, 48000]) {
    const boundary = Math.min(0.43 * sampleRate, 20640) / m.tableHarmonics[1]
    const s = { ...base, audioRoot: boundary - 0.000001, audioWf33Path: 0,
      audioWf33X: -100, audioWf33Y: 100, audioWf33Chorus: 0 }
    const take = (root) => {
      const p = player(sampleRate)
      p.start(s, [p.beat(s, 0, 0, [[0, 1, 64]])])
      p.play(s, 1, false)
      p.set({ ...s, audioRoot: root })
      return p.play(s, 0.2, false).l
    }
    const steady = take(s.audioRoot), crossed = take(boundary + 0.000001)
    assert.ok(rms(steady) > 0.01)
    assert.ok(rms(crossed.map((v, i) => v - steady[i])) < 0.001 * rms(steady), String(sampleRate))
  }
})

test('dials, sounds, keys and pauses never click', () => {
  const s = { ...base, audioWf33Path: 1, audioWf33Bars: 1 }
  const step = (x) => x.reduce((most, v, i) => (i ? Math.max(most, Math.abs(v - x[i - 1])) : 0), 0)
  const p = player()
  p.start(s)
  const usual = step(p.play(s, 4).l)
  let most = 0
  for (let i = 0; i < 60; i++) {
    const wild = { ...s, audioWf33X: 100 * Math.sin(i), audioWf33Bright: 40 * Math.sin(2 * i), audioWf33Path: i % 5,
      audioWf33Width: i % 2 ? 0 : 140, audioWf33Chorus: i % 3 ? 100 : 0, audioRoot: 110 * (1 + 0.02 * Math.sin(i)) }
    p.set(wild)
    most = Math.max(most, step(p.play(wild, 0.05).l))
  }
  assert.ok(most < 3 * usual, `${most} beside ${usual}`)
  // Another sound or a leap of Root starts anew, and a pause ends all notes.
  // The bend of the curve shows a jump that a loud low wave would hide.
  const bend = (x) => x.reduce((worst, v, i) => (i < 2 ? 0 : Math.max(worst, Math.abs(v - 2 * x[i - 1] + x[i - 2]))), 0)
  for (const sound of m.wf33Sounds.keys()) {
    const one = { ...s, audioWf33Sound: sound }
    const other = { ...one, audioWf33Sound: (sound + 1) % m.wf33Sounds.length }
    const [a, b] = [one, other].map((each) => {
      const alone = player()
      alone.start(each)
      return bend(alone.play(each, 6).l)
    })
    const both = player()
    both.start(one)
    both.play(one, 3.03)
    for (const next of [other, { ...other, audioRoot: 150 }]) {
      both.start(next)
      assert.ok(bend(both.play(next, 0.4).l) < 2 * Math.max(a, b), `${sound} to ${next.audioWf33Sound}`)
    }
    both.send('rest')
    assert.ok(bend(both.play(other, 0.4, false).l) < 1.5 * Math.max(a, b), `pause in ${other.audioWf33Sound}`)
  }
  // Two seconds after a pause nothing sounds, and nothing is computed.
  p.send('rest')
  p.play(s, 2, false)
  assert.equal(peak(p.play(s, 0.1, false).l), 0)
})

/** The whole voice on a clock, called in the order the app does it. */
async function scene(t, s, tempo = 96) {
  const before = globalThis.AudioWorkletNode
  t.after(() => {
    if (before) globalThis.AudioWorkletNode = before
    else delete globalThis.AudioWorkletNode
  })
  let Module
  const live = new Set()
  const ctx = { currentTime: 0, state: 'running', audioWorklet: { addModule: async () => {} } }
  const tell = new Function('sampleRate', 'registerProcessor', 'AudioWorkletProcessor',
    `let currentTime = 0; ${m.wf33Source()}; return (time) => { currentTime = time }`)(
    rate, (_, made) => { Module = made }, class { port = { onmessage() {} } })
  globalThis.AudioWorkletNode = class {
    constructor(_ctx, _name, options) {
      this.processor = new Module(options)
      this.port = { postMessage: (data) => this.processor.port.onmessage({ data }), close() {} }
    }
    connect() { live.add(this.processor) }
    disconnect() { live.delete(this.processor) }
  }
  const clock = new m.PulseClock()
  const gain = () => ({ gain: {}, connect() {}, disconnect() {} })
  const voice = m.createWf33({ ctx, gain, set() {} }, undefined, clock)
  const begun = []
  const block = [new Float32Array(128), new Float32Array(128)]
  let running = false
  const pulse = (p) => voice.pulse(s, p.step, p.swung, p.seconds)
  const it = {
    ctx, clock, voice, live, begun,
    play(seconds, on = true) {
      for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
        if (on) {
          voice.update(s)
          if (!running) clock.resume(ctx.currentTime, ctx.currentTime + 0.008).forEach(pulse)
          running = true
          clock.schedule(ctx.currentTime, ctx.currentTime + 0.228, 15 / tempo, 0, pulse)
        }
        for (const end = ctx.currentTime + 1 / 60; ctx.currentTime < end;) {
          for (const processor of live) processor.process([], [block])
          ctx.currentTime += 128 / rate
          tell(ctx.currentTime)
        }
      }
    },
    pause() {
      voice.silence()
      running = false
    },
  }
  it.play(1 / 60)
  await voice.ready
  it.play(1 / 60)
  const [{ kernel }] = live
  const { notes } = kernel
  kernel.notes = (list, ...more) => {
    if (list.length) begun.push([ctx.currentTime, list.map(([note]) => note).join(' ')])
    notes(list, ...more)
  }
  return it
}

test('Vapor rejoins a missed two-bar chord once, without repeating a held one', async t => {
  const c = await scene(t, { ...base, audioWf33Sound: 0 }, 120)
  const advance = (to, on) => {
    while (c.ctx.currentTime < to) c.play(1 / 60, on)
  }
  advance(3.68, true)
  c.begun.length = 0
  advance(4.05, false)
  advance(5.2, true)
  advance(5.8, false)
  advance(7.5, true)
  assert.equal(c.begun.length, 1)
  assert.equal(c.begun[0][1], m.wf33Notes('Chords', 32).map(([note]) => note).join(' '))
  assert.ok(Math.abs(c.begun[0][0] - 4.133) < 0.005)
  c.voice.close()
})

test('a pause of any length never strikes a note twice', async (t) => {
  for (const sound of [0, 2]) for (const gap of [0.05, 0.6]) for (let at = 2.1; at < 2.5; at += 0.05) {
    const c = await scene(t, { ...base, audioWf33Sound: sound }, 200)
    c.play(at)
    c.pause()
    c.play(gap, false)
    c.begun.length = 0
    c.play(0.6)
    for (const [i, [when, notes]] of c.begun.entries()) if (i)
      assert.ok(when - c.begun[i - 1][0] > 0.06 || notes !== c.begun[i - 1][1], `${sound} ${gap} ${at}: ${JSON.stringify(c.begun)}`)
    // Nothing is lost either: the slow chord sounds, or the next one is due.
    if (sound) assert.ok(c.begun.length > 1, `${sound} ${gap} ${at}`)
    c.voice.close()
  }
})

test('a closed voice leaves nothing running, and a failure is told', async (t) => {
  const c = await scene(t, base)
  assert.equal(c.voice.read().state, 'active')
  assert.equal(c.live.size, 1)
  const [processor] = c.live
  c.voice.close()
  assert.equal(c.live.size, 0)
  assert.equal(processor.process([], [[new Float32Array(128), new Float32Array(128)]]), false)

  const gain = () => ({ gain: {}, connect() {}, disconnect() {} })
  const ctx = { currentTime: 0, state: 'running', audioWorklet: { addModule: async () => { throw new Error('no') } } }
  const voice = m.createWf33({ ctx, gain, set() {} }, undefined)
  voice.update(base)
  await voice.ready
  assert.equal(voice.read().state, 'unavailable')
})

test('an extreme setting stays finite and below the ceiling', () => {
  const ends = Object.keys(m.wf33.defaults).filter((key) => !/Wf33$|Sound$/.test(key))
  for (const sampleRate of [44100, 96000]) for (const end of [1, 2]) for (const sound of m.wf33Sounds.keys()) {
    const s = { ...base, audioWf33Sound: sound, audioRoot: end === 1 ? 40 : 440 }
    for (const key of ends) s[key] = m.wf33.controls[key][end]
    const p = player(sampleRate)
    p.start(s)
    const { l, r } = p.play(s, 5)
    for (const side of [l, r]) assert.ok(side.every(Number.isFinite) && peak(side) < 0.99, `${sampleRate} ${end} ${sound}`)
  }
})

test('old scenes stay as they were, and an unused one leaves no trace', () => {
  const old = { ...m.defaults }
  for (const key of Object.keys(m.wf33.defaults)) delete old[key]
  const read = m.validateSettings(old)
  for (const [key, value] of Object.entries(m.wf33.defaults)) assert.equal(read[key], value, key)
  const scene = m.preset(3)
  const file = m.sceneJSON(scene, new m.CameraRig(scene), new m.Simulation(), 3)
  assert.ok(!file.includes('Wf33'))
})

test('live WF-33 unisons release independently and a stolen key can never release its replacement', () => {
  const synth = m.wf33Kernel(rate, m.wf33Shape, m.wf33Rows(), m.wf33Frame(base),
    m.tableNames.map(m.wf33Table), m.wf33Way, m.wf33Blend)
  const play = frames => {
    const left = new Float32Array(frames)
    synth.process(left, new Float32Array(frames))
    return peak(left)
  }
  const first = synth.press(-9, 1)
  const second = synth.press(-9, .7)
  assert.ok(play(1024) > 0)
  first()
  play(rate)
  assert.equal(synth.voices, 1)
  second()
  play(rate)
  assert.equal(synth.idle, true)
  const releases = Array.from({ length: 29 }, () => synth.press(-9, 1))
  play(1024)
  releases[0]()
  play(rate / 2)
  assert.equal(synth.voices, 28)
  for (const release of releases) release()
  play(rate)
  assert.equal(synth.idle, true)
})

test('a sounding voice fades through a steal, and high MIDI notes leave the filter finite', () => {
  const make = root => m.wf33Kernel(rate, m.wf33Shape, m.wf33Rows(), { ...m.wf33Frame(base), root },
    m.tableNames.map(m.wf33Table), m.wf33Way, m.wf33Blend)
  const play = (synth, frames) => {
    const left = new Float32Array(frames), right = new Float32Array(frames)
    synth.process(left, right)
    return [left, right]
  }
  const before = make(440), after = make(440)
  for (const synth of [before, after]) {
    for (let i = 0; i < 28; i++) synth.press(i - 20, i ? 0.01 : 1)
    play(synth, 4096)
  }
  after.press(3, 0)
  const reference = play(before, 128), replaced = play(after, 128)
  for (const side of [0, 1]) {
    assert.ok(Math.abs(reference[side][0] - replaced[side][0]) < 0.002)
    assert.ok(replaced[side].some((sample, i) => Math.abs(sample - reference[side][i]) > 0.005))
  }
  const high = make(1440)
  high.press(127 - 69, 1)
  high.press(60 - 69, 1)
  for (const samples of play(high, 4096)) {
    assert.ok(samples.every(Number.isFinite))
    assert.ok(peak(samples) > 0)
  }
})
