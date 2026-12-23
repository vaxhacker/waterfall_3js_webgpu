import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['wf2080-design', 'wf2080-waves', 'wf2080-score', 'wf2080-processor', 'config', 'settings', 'camera', 'dynamics']
      .map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', minify: true, loader: { '.wgsl': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const rate = 48000
const base = { ...m.wf2080.defaults, audioWf2080: 100, audioRoot: 110 }
// Run the functions as the worker and the audio thread do: from their text.
const compute = new Function(`return ${m.computeWave.toString()}`)()
const waves = m.waveNames.map((_, i) => compute(i, m.loopRate))

function processor(order = waves.keys()) {
  let Module
  const scope = {
    sampleRate: rate, currentTime: 0, registerProcessor: (_, made) => { Module = made },
    AudioWorkletProcessor: class { port = { onmessage() {} } },
  }
  const run = new Function('scope', `with (scope) { ${m.wfSource()} }`)
  run(scope)
  const node = new Module({ processorOptions: { sourceRate: m.loopRate } })
  const send = data => node.port.onmessage({ data })
  const load = wave => send({ wave, zones: waves[wave] })
  for (const wave of order) load(wave)
  return {
    send, load,
    set(s, bar = 0) {
      const sound = m.soundOf(s)
      send({ sound: m.wfSounds.indexOf(sound), frame: m.wfFrame(sound, s), notes: m.wfNotes(sound, s, bar) })
    },
    play(seconds) {
      const l = new Float32Array(Math.round(seconds * rate / 128) * 128), r = new Float32Array(l.length)
      for (let i = 0; i < l.length; i += 128) {
        node.process([], [[l.subarray(i, i + 128), r.subarray(i, i + 128)]])
        scope.currentTime += 128 / rate
      }
      return { l, r }
    },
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
    p.send({ sound: 0, frame: drop ? { ...frame, ring: 0 } : frame, notes: m.wfNotes(m.wfSounds[0], s, 0) })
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
    p.send({ when: 0, notes: m.wfNotes(m.soundOf(s), s, 2) })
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

test('an unused WF-2080 leaves no trace in saved scenes', () => {
  const s = m.preset(3), used = { ...s, audioWf2080: 60, audioMixWf2080Dry: -4 }
  const file = settings => m.sceneJSON(settings, new m.CameraRig(settings), new m.Simulation(), 3)
  assert.ok(!file(s).includes('Wf2080'))
  const saved = JSON.parse(file(used)).settings
  assert.deepEqual(Object.keys(saved).filter(key => key.includes('Wf2080')).sort(), ['audioMixWf2080Dry', 'audioWf2080'])
  assert.equal(m.validateSettings(saved).audioWf2080Sound, 1)
  assert.deepEqual(Object.keys(m.presetPatch(3, used)).filter(key => key.includes('Wf2080')).sort(), ['audioMixWf2080Dry', 'audioWf2080'])
})
