import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['mood-design', 'wf2080', 'wf2080-design', 'wf2080-waves', 'wf2080-score', 'wf2080-processor', 'config', 'settings', 'camera', 'dynamics']
      .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).concat("export { paintWf2080 } from './packages/waterfall-core/src/ui/wf2080-pages'").join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', minify: true, loader: { '.wgsl': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const rate = 48000
const base = { ...m.wf2080.defaults, audioWf2080: 100, audioRoot: 110 }
// Run the functions as the worker and the audio thread do: from their text.
const compute = new Function(`return ${m.computeWave.toString()}`)()
const waves = m.waveNames.map((_, i) => compute(i, m.loopRate))

/** The audio thread of one context. Its names are plain variables, as they are
 * in a browser: looking them up in an object makes every block cost 2.7 times
 * as much. */
function thread() {
  let Module, now = 0
  const tell = new Function('sampleRate', 'registerProcessor', 'AudioWorkletProcessor',
    `let currentTime = 0; ${m.wfSource()}; return time => { currentTime = time }`)(
    rate, (_, made) => { Module = made }, class { port = { onmessage() {} } })
  const tick = () => {
    now += 128 / rate
    tell(now)
    return now
  }
  return { Module, tick }
}
function processor(order = waves.keys()) {
  const { tick, Module } = thread()
  const node = new Module({ processorOptions: { sourceRate: m.loopRate } })
  let spent = 0
  const send = data => node.port.onmessage({ data })
  const load = wave => send({ wave, zones: waves[wave] })
  for (const wave of order) load(wave)
  return {
    send, load,
    decks: () => node.decks.length,
    sound: () => node.sound,
    /** Time taken by the audio thread's own work. */
    spent: () => spent,
    set(s, bar = 0) {
      const sound = m.soundOf(s)
      send({ sound: m.wfSounds.indexOf(sound), frame: m.wfFrame(sound, s), notes: m.wfSteps(sound, s, bar) })
    },
    play(seconds) {
      const l = new Float32Array(Math.round(seconds * rate / 128) * 128), r = new Float32Array(l.length)
      const { user } = process.cpuUsage()
      for (let i = 0; i < l.length; i += 128) {
        node.process([], [[l.subarray(i, i + 128), r.subarray(i, i + 128)]])
        tick()
      }
      spent += (process.cpuUsage().user - user) / 1000
      return { l, r }
    },
  }
}
const browserNames = { AudioWorkletNode: globalThis.AudioWorkletNode, Worker: globalThis.Worker }
/** One audio context without a browser. Its decks build the voice as the app
 * does, and `play` runs whatever they connected. The suites share one process,
 * so the browser's names go back once the test ends. */
function context(t) {
  t.after(() => {
    for (const [name, value] of Object.entries(browserNames)) {
      if (value === undefined) delete globalThis[name]
      else globalThis[name] = value
    }
  })
  const { tick, Module } = thread(), live = new Set(), asked = []
  const ctx = { currentTime: 0, state: 'running', audioWorklet: { addModule: async () => {} }, Module, live }
  let workers = 0, worker
  globalThis.AudioWorkletNode = class {
    constructor(ctx, _, options) {
      this.processor = new ctx.Module(options)
      this.port = { postMessage: data => this.processor.port.onmessage({ data }), close() {} }
    }
    connect() { live.add(this.processor) }
    disconnect() { live.delete(this.processor) }
  }
  globalThis.Worker = class {
    constructor() {
      workers++
      worker = this
    }
    postMessage(wave) {
      asked.push(wave)
      setTimeout(() => this.onmessage?.({ data: { wave, zones: waves[wave] } }))
    }
    terminate() { this.onmessage = undefined }
  }
  const gain = () => ({ gain: {}, connect() {}, disconnect() {} })
  return {
    live, asked, workers: () => workers, breakWorker: () => worker.onerror(),
    deck: clock => m.createWf2080({ ctx, gain, set() {} }, undefined, clock),
    play(seconds) {
      const size = Math.round(seconds * rate / 128) * 128, sum = new Float32Array(size), l = new Float32Array(128), r = new Float32Array(128)
      for (let i = 0; i < size; i += 128) {
        for (const each of live) {
          each.process([], [[l, r]])
          for (let k = 0; k < 128; k++) sum[i + k] += l[k]
        }
        ctx.currentTime = tick()
      }
      return sum
    },
    voices: () => [...live].at(-1).decks.at(-1).kernel.voices,
  }
}
const rms = x => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length)
const bend = x => x.reduce((a, v, i) => (i < 2 ? a : Math.max(a, Math.abs(v - 2 * x[i - 1] + x[i - 2]))), 0)

test('every loop closes without a seam and every wave belongs to a sound', () => {
  for (const [i, zones] of waves.entries()) for (const { data, pitch } of zones) {
    const n = data.length - 4
    assert.ok(pitch > 0 && !data.some(v => Math.abs(v) >= 32767), m.waveNames[i])
    assert.deepEqual([data[0], data[n + 1], data[n + 2]], [data[n], data[1], data[2]])
    assert.ok(Math.abs(data[2] - 2 * data[1] + data[n]) <= bend(data), m.waveNames[i])
  }
  assert.deepEqual(new Set(m.wfSounds.flatMap(({ layers }) => layers.map(({ wave }) => wave))), new Set(m.waveNames))
})

test('a chord is the same from any bar, changes when it should, and Drone holds one', () => {
  for (const sound of m.wfSounds) for (let bar = 1; bar < 80; bar++) {
    const same = !sound.bars || bar % sound.bars
    assert[same ? 'deepEqual' : 'notDeepEqual'](m.wfNotes(sound, base, bar), m.wfNotes(sound, base, bar - 1), `${sound.name} ${bar}`)
  }
})

test('Strings are heard within half a second, and changing sounds never clicks or drops out', () => {
  const p = processor()
  p.set(base)
  const { l: first } = p.play(0.5), { l } = p.play(4), usual = rms(l)
  assert.ok(rms(first.subarray(rate * 0.4)) > usual * 0.3, 'late')
  const limit = 3 * bend(l)
  // Quick presses as well, so that three sounds overlap.
  for (const [sound, seconds] of [[0, 3], [2, 3], [1, 0.3], [0, 0.2], [2, 0.1], [1, 4]]) {
    p.set({ ...base, audioWf2080Sound: sound })
    const { l, r } = p.play(seconds)
    assert.ok(Math.max(bend(l), bend(r)) < limit, `click entering ${sound}`)
    assert.ok(l.every(v => Math.abs(v) < 1), 'overload')
    for (let i = 0; i + 9600 <= l.length; i += 9600) assert.ok(rms(l.subarray(i, i + 9600)) > usual * 0.1, `gap entering ${sound}`)
  }
  p.send('rest')
  p.play(3)
  assert.equal(rms(p.play(0.5).l), 0)
})

test('a sound that is let go never swells', () => {
  const take = (from, to) => {
    const p = processor()
    p.set({ ...base, audioWf2080Sound: from })
    p.play(8)
    if (to === 'rest') p.send(to)
    else p.set({ ...base, audioWf2080Sound: to })
    return p.play(0.1).l
  }
  // Against the same take with no change. The new sound has hardly begun.
  for (const from of [0, 1, 2]) {
    const still = take(from, from)
    for (const to of [0, 1, 2, 'rest']) {
      if (from === to) continue
      const changed = take(from, to)
      for (const i of [0, 2400]) {
        const db = 20 * Math.log10(rms(changed.subarray(i, i + 2400)) / rms(still.subarray(i, i + 2400)))
        assert.ok(db < 0.5, `${from} to ${to}: ${db.toFixed(1)} dB after ${i / 48} ms`)
      }
    }
  }
})

test('the mood dial retunes a held chord and Off restores it without an octave jump', async t => {
  const c = context(t), deck = c.deck()
  const written = { ...m.defaults, ...base, audioWf2080Sound: 1, audioRoot: 90, audioMood: 0 }
  const sound = m.soundOf(written)
  deck.update(written)
  await deck.ready
  c.play(0.1)
  const { kernel } = [...c.live][0].decks[0], { update } = kernel
  const changes = []
  kernel.update = (frame, notes) => { changes.push({ frame, notes }); update(frame, notes) }
  // Warm and Calm share the original root. Bright crosses a register boundary.
  for (const audioMood of [2, 3, 1, 0]) {
    const s = m.inMood({ ...written, audioMood })
    deck.update(s)
    assert.equal(changes.length, 1)
    const { frame, notes } = changes.pop()
    assert.equal(frame.fold, m.wfFold(written.audioRoot))
    assert.equal(frame.root, s.audioRoot)
    assert.deepEqual(notes, m.wfSteps(sound, s, 0))
    if (!audioMood) assert.deepEqual(notes, m.wfSteps(sound, written, 0))
    deck.update(s)
    assert.equal(changes.length, 0)
  }
  deck.close()
})

test('a dial that moves leaves the chords and their timing alone', async t => {
  const take = async moving => {
    const c = context(t), deck = c.deck(), step = 15 / 96, counts = []
    deck.update(base)
    await deck.ready
    for (let next = 0, frame = 0; frame < 60 * 12; frame++) {
      const now = frame / 60
      // The sixteenths are written up to 220 ms ahead, as in a scene.
      for (; next * step < now + 0.22; next++) deck.pulse(base, next, next * step, step)
      if (moving) deck.update({ ...base, audioWf2080Bright: Math.sin(0.6 * now) })
      c.play(1 / 60)
      counts.push(c.voices())
    }
    return counts
  }
  const still = await take(false)
  assert.ok(Math.max(...still) > 16, 'a chord rings into the next')
  assert.deepEqual(await take(true), still)
})

test('a late refill restores the missed chord at the next pulse, once', async t => {
  const c = context(t), deck = c.deck()
  const s = { ...base, audioWf2080Sound: 1, audioWf2080Hold: 0.5 }
  deck.update(s)
  await deck.ready
  c.play(2.04)
  const processor = [...c.live][0]
  deck.pulse(s, 17, 2.125, 0.125)
  deck.pulse(s, 18, 2.25, 0.125)
  assert.equal(deck.read().bar, 1)
  assert.equal(processor.score.length, 1)
  assert.deepEqual(processor.score[0].notes, m.wfSteps(m.soundOf(s), s, 1))
  c.play(0.02)
  assert.equal(processor.score.length, 0)
  deck.close()
})

test('a Mood edit retunes the audible chord and restores the queued downbeat at its original time', async t => {
  const c = context(t), deck = c.deck()
  const s = { ...base, audioWf2080Sound: 1, audioWf2080Hold: 0.5, audioMood: 0 }
  const warm = m.inMood({ ...s, audioMood: 2 })
  deck.update(s)
  await deck.ready
  c.play(1.81)
  const processor = [...c.live][0], { kernel } = processor.decks[0]
  const { update } = kernel, changed = []
  kernel.update = (frame, notes) => { changed.push(notes); update(frame, notes) }
  deck.pulse(s, 16, 2, 0.125)
  deck.update(warm)
  assert.equal(deck.read().bar, 0)
  assert.deepEqual(changed, [m.wfSteps(m.soundOf(warm), warm, 0)])
  assert.deepEqual(processor.score, [{ when: 2, notes: m.wfSteps(m.soundOf(warm), warm, 1) }])
  c.play(0.2)
  assert.equal(deck.read().bar, 1)
  assert.equal(processor.score.length, 0)
  deck.close()
})

test('the chord that sounds is the one the Chord page marks, whatever Length does', async t => {
  const c = context(t), deck = c.deck(), step = 15 / 96, sound = m.wfSounds[1]
  let s = { ...base, audioWf2080Sound: 1 }, heard = ''
  deck.update(s)
  await deck.ready
  c.play(0.1)
  const { kernel } = [...c.live][0].decks[0], { chord, update } = kernel
  kernel.chord = notes => { heard = notes.join(); chord(notes) }
  kernel.update = (frame, notes) => { if (notes) heard = notes.join(); update(frame, notes) }
  let wrong = 0
  const length = 768 / rate
  for (let next = 0, now = 0.1; now < 40; now += length) {
    for (; next * step < now + 0.22; next++) deck.pulse(s, next, next * step, step)
    // Eight times as long just before bar 8, whose chord is already on its
    // way, and half as long from the middle of bar 12.
    const audioWf2080Hold = now < 19.9 ? 1 : now < 31 ? 8 : 0.5
    s = { ...s, audioWf2080Hold }
    deck.update(s)
    c.play(length)
    if (heard && heard !== m.wfSteps(sound, s, deck.read().bar).join()) wrong += length
  }
  // Chords are written up to 0.22 s ahead, so the mark leads each of the few changes.
  assert.ok(wrong < 1.7, `the wrong chord for ${wrong.toFixed(1)} s of 40`)
})

test('Root bends the notes that sound and never piles them up', async t => {
  const strings = async (seconds, root) => {
    const c = context(t), deck = c.deck()
    let most = 0
    deck.update(base)
    await deck.ready
    c.play(4)
    const parts = []
    for (let frame = 0; frame < seconds * 60; frame++) {
      deck.update({ ...base, audioRoot: Math.round(root(frame / 60)) })
      parts.push(...c.play(1 / 60))
      most = Math.max(most, c.voices())
    }
    return { most, level: 20 * Math.log10(rms(parts)) }
  }
  const still = await strings(8, () => 110)
  assert.equal(still.most, 16)
  // An LFO at a quarter of a cycle a second, 12% of the range deep.
  const moved = await strings(8, t => 110 + 33 * Math.sin(Math.PI / 2 * t))
  assert.ok(moved.most <= 48, `${moved.most} voices`)
  assert.ok(Math.abs(moved.level - still.level) < 2, `${moved.level} dB against ${still.level}`)
  let turn = 0
  const thrown = await strings(2, () => turn++ % 2 ? 40 : 300)
  assert.ok(thrown.most <= 100, `${thrown.most} voices`)
})

test('a leap of Root and a change of register start new notes, and no old one slides', async t => {
  // Hertz before and after, and the notes that sound a moment later. Less than
  // a semitone just bends the 16 that are there.
  for (const [from, to, count] of [[98, 147, 32], [147, 98, 32], [92, 91, 32], [183, 184, 32], [110, 116, 16]]) {
    const run = async root => {
      const c = context(t), deck = c.deck()
      deck.update({ ...base, audioRoot: from })
      await deck.ready
      c.play(4)
      deck.update({ ...base, audioRoot: root })
      return { out: c.play(0.03), voices: c.voices() }
    }
    const still = await run(from), moved = await run(to)
    assert.equal(moved.voices, count, `${from} to ${to} Hz`)
    if (count === 16) continue
    // The old notes fall by 3 dB in this time and stay where they are.
    const change = rms(moved.out.map((v, i) => v - still.out[i])) / rms(still.out)
    assert.ok(change < 0.5, `${from} to ${to} Hz changes ${change.toFixed(2)} of the sound at once`)
  }
  // A quick hand leaps with every frame, over two octaves in 0.2 seconds.
  const c = context(t), deck = c.deck(), counts = []
  deck.update({ ...base, audioRoot: 55 })
  await deck.ready
  c.play(4)
  for (let frame = 1; frame <= 60; frame++) {
    deck.update({ ...base, audioRoot: Math.round(55 * 4 ** Math.min(1, frame / 12)) })
    c.play(1 / 60)
    counts.push(c.voices())
  }
  assert.ok(Math.max(...counts) <= 48, `${Math.max(...counts)} voices`)
})

test('a failed worker ends the processor as well', async t => {
  const c = context(t), deck = c.deck()
  deck.update(base)
  while (!c.workers()) await undefined
  const [processor] = c.live
  assert.equal(processor.process([], [[new Float32Array(128), new Float32Array(128)]]), true)
  c.breakWorker()
  assert.equal(deck.read().state, 'unavailable')
  assert.equal(c.live.size, 0)
  assert.equal(processor.process([], [[new Float32Array(128), new Float32Array(128)]]), false)
})

test('a scene change finds the loops ready', async t => {
  for (const sound of [0, 1, 2]) {
    const c = context(t), s = { ...base, audioWf2080Sound: sound }, first = c.deck()
    first.update(s)
    await first.ready
    assert.deepEqual([c.asked.length, c.workers()], [4, 1])
    c.play(4)
    const next = c.deck()
    next.update(s)
    await next.ready
    assert.equal(next.read().state, 'active')
    // The second deck alone, with nothing asked for again.
    first.close()
    assert.ok(rms(c.play(0.5)) > 0.001, `${m.wfSounds[sound].name} is heard`)
    assert.deepEqual([c.asked.length, c.workers()], [4, 1])
    next.update({ ...s, audioWf2080Sound: (sound + 1) % 3 })
    await new Promise(done => setTimeout(done, 20))
    assert.equal(next.read().sound, (sound + 1) % 3)
    assert.equal(new Set(c.asked).size, c.asked.length)
    next.close()
  }
  // A deck that closes before its loops are done leaves them for the next.
  const c = context(t), gone = c.deck()
  gone.update(base)
  await new Promise(done => setTimeout(done))
  gone.close()
  const next = c.deck()
  next.update(base)
  await next.ready
  assert.equal(next.read().state, 'active')
  assert.ok(rms(c.play(1)) > 0.001)
})

test('a stream of sound changes costs little, never clicks and ends on the last one', () => {
  const p = processor(), cost = work => {
    const before = p.spent()
    return { out: work(), ms: p.spent() - before }
  }
  // Other work on the machine only ever adds time. So the best of a few takes
  // counts, and a slow take gets another chance.
  const best = (work, enough) => {
    let least = work()
    for (let i = 1; i < 5 && (i < 2 || !enough(least)); i++) {
      const next = work()
      if (next.ms < least.ms) least = next
    }
    return least
  }
  const strings = { ...base, audioWf2080Sound: 1 }
  p.set(strings)
  p.play(4)
  const hold = () => cost(() => p.play(5)), steady = best(hold, () => false), limit = 3 * bend(steady.out.l), usual = rms(steady.out.l)
  // 120 a second, as a wheel or the fastest LFO can send them.
  const pour = () => cost(() => {
    let worst = 0
    for (let i = 0; i < 600; i++) {
      p.set({ ...base, audioWf2080Sound: i % 3 })
      const { l, r } = p.play(1 / 120)
      worst = Math.max(worst, bend(l), bend(r))
      assert.ok(p.decks() <= 3, `${p.decks()} decks`)
    }
    assert.ok(worst < limit, `click ${worst} over ${limit}`)
  })
  const flood = best(pour, ({ ms }) => ms < 2 * steady.ms)
  assert.ok(flood.ms < 2 * steady.ms, `flood ${flood.ms}, steady ${steady.ms}`)
  p.set(strings)
  p.play(1)
  const after = best(hold, ({ ms }) => ms < 1.5 * steady.ms)
  assert.ok(after.ms < 1.5 * steady.ms, `after ${after.ms}, steady ${steady.ms}`)
  assert.equal(p.decks(), 1)
  assert.ok(Math.abs(rms(after.out.l) / usual - 1) < 0.35, 'back to Strings')
})

test('a pause during a waiting sound change does not delay the sound on resume', () => {
  const p = processor(), drone = { ...base, audioWf2080Sound: 0 }
  p.set(base)
  p.play(3)
  p.set({ ...base, audioWf2080Sound: 2 })
  p.play(0.02)
  p.set(drone)
  p.play(0.02)
  assert.equal(p.sound(), 2, 'the last change still waits')
  p.send('rest')
  p.play(0.02)
  p.set(drone)
  p.play(0.01)
  assert.equal(p.sound(), 0)
})

test('every picture gets drawn, wherever the four layers meet', () => {
  const ctx = new Proxy({}, { get: (_, key) => key === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true })
  const canvas = { getContext: () => ctx }
  for (const phone of [false, true]) for (let sound = 0; sound < 3; sound++) for (let layer = 0; layer < 4; layer++) {
    for (let bright = -64; bright <= 63; bright++) for (const levels of [[100, 100, 100, 100], [30, 100, 10, 120]]) {
      const settings = { ...base, audioTempo: 96, audioWf2080Sound: sound, audioWf2080Bright: bright }
      m.wfLayerKeys.forEach((key, i) => { settings[key] = levels[i] })
      m.paintWf2080(canvas, { page: 'Tone', layer, status: '', bar: 0, settings, sound: m.wfSounds[sound] }, phone)
    }
  }
})

test('Drone keeps its ring when the loops arrive one at a time', () => {
  const s = { ...base, audioWf2080Sound: 0 }, [first, ring] = m.wfSounds[0].layers.map(m.waveOf)
  const take = drop => {
    const p = processor([])
    p.set(s)
    p.load(first)
    p.play(0.2)
    p.load(ring)
    // Only the first layer, with or without the ring in its frame.
    const frame = m.wfFrame(m.wfSounds[0], s)
    frame.tones.forEach((tone, i) => { if (i) tone.level = 0 })
    p.send({ sound: 0, frame: drop ? { ...frame, ring: 0 } : frame, notes: m.wfSteps(m.wfSounds[0], s, 0) })
    return p.play(3).l
  }
  const rung = take(false), plain = take(true)
  assert.ok(rms(rung.map((v, i) => v - plain[i])) > rms(plain) * 0.1)
})

test('every setting changes the sound', () => {
  const take = s => {
    const p = processor()
    p.set(s)
    const first = p.play(3)
    p.send({ when: 0, notes: m.wfSteps(m.soundOf(s), s, 2) })
    return [...first.l, ...p.play(2).l]
  }
  const plain = take(base)
  for (const key of Object.keys(m.wf2080.defaults)) {
    const [, low, high] = m.wf2080.controls[key]
    if (key === 'audioWf2080') continue
    if (key === 'audioWf2080Hold') {
      assert.notDeepEqual(m.wfNotes(m.wfSounds[1], { ...base, [key]: high }, 2), m.wfNotes(m.wfSounds[1], base, 2))
      continue
    }
    const changed = take({ ...base, [key]: base[key] === high || high > 4 * base[key] ? high : low })
    const residue = rms(changed.map((v, i) => v - plain[i])) / rms(plain)
    assert.ok(residue > 0.05, `${key} ${residue}`)
  }
})

test('the ensemble is as smooth on a fast device as on a slow one', () => {
  const sound = m.wfSounds[0], s = { ...base, audioWf2080Sound: 0 }
  // The steepest slope, once the swell is over and while each head swings out.
  const slope = fast => {
    const kernel = m.wfKernel(fast, m.loopRate, m.wfFrame(sound, s), waves), l = new Float32Array(128), r = new Float32Array(128)
    kernel.update(m.wfFrame(sound, s), m.wfSteps(sound, s, 0))
    let last = 0, most = 0
    for (let at = 0; at < 9 * fast; at += 128) {
      kernel.process(l, r)
      for (const v of l) {
        if (at > 4 * fast) most = Math.max(most, Math.abs(v - last) * fast)
        last = v
      }
    }
    return most
  }
  const usual = slope(48000), fast = slope(192000)
  assert.ok(fast < usual * 1.3, `${fast} against ${usual}`)
})

test('an unused WF-2080 leaves no trace in saved scenes', () => {
  const s = m.preset(3), used = { ...s, audioWf2080: 60, audioMixWf2080Dry: -4 }
  const file = settings => m.sceneJSON(settings, new m.CameraRig(settings), new m.Simulation(), 3)
  assert.ok(!file(s).includes('Wf2080'))
  const saved = JSON.parse(file(used)).settings
  assert.deepEqual(Object.keys(saved).filter(key => key.includes('Wf2080')).sort(), ['audioMixWf2080Dry', 'audioWf2080'])
  assert.equal(m.validateSettings(saved).audioWf2080Sound, 1)
  assert.deepEqual(Object.keys(m.presetPatch(3, used)).filter(key => key.includes('Wf2080')).sort(), ['audioMixWf2080Dry', 'audioWf2080'])
})

test('files leave out each later setting while it is off, and keep it once used', () => {
  // Written out here, so a change to the shared list shows up.
  const off = { rockSpray: 0, magmaFire: 0, magmaFlame: 1, magmaSparks: 35, mangroves: 0, palmRoots: 0,
    rootHeight: 0.85, rootSpread: 1, rootDensity: 1, rootReach: 1, audioWf2080: 0, audioMixWf2080TapeB: 3 }
  const write = settings => JSON.parse(JSON.stringify({ cues: [{ settings }] }, m.skipUnused)).cues[0].settings
  assert.deepEqual(write({ flow: 6, ...off }), { flow: 6 })
  for (const [key, value] of Object.entries(off)) assert.deepEqual(write({ ...off, [key]: value + 1 }), { [key]: value + 1 }, key)
})
