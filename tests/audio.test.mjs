import './grains.test.mjs'
import './tape.test.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { wildlifeTests, renderWildlife } from './wildlife.mjs'
import { checkProbeAudio } from './probe-listen.mjs'
import { equalizerTests, checkEqualizer } from './equalizer.mjs'
import { checkChannelTone } from './channel-tone.mjs'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/sound'
      export * from './src/sim/audio-design'
      export * from './src/sim/audio-nodes'
      export * from './src/sim/soundscape'
      export * from './src/sim/wildlife'
      export * from './src/sim/fire-sound'
      export * from './src/sim/equalizer'
      export * from './src/sim/reverb'
      export * from './src/sim/reverb-impulses'
      export * from './src/sim/rhythm'
      export * from './src/sim/percussion'
      export * from './src/sim/mixer'
      export * from './src/sim/chant-score'
      export * from './src/sim/chant'
      export * from './src/sim/sequencer'
      export * from './src/sim/carrier'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  format: 'esm',
})
const source = outputFiles[0].text
const model = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
wildlifeTests(model)
equalizerTests(model)
const {
  audioAdvice,
  audioControls,
  audioDefaults,
  audioPresets,
  beatPresets,
  busAudible,
  busGain,
  carrierDepth,
  carrierPresets,
  chantFormants,
  chantLine,
  chantPresets,
  chantStyles,
  clearSwitches,
  callPhrase,
  delayTimes,
  divineNotes,
  divinePresets,
  environmentPresets,
  eqCurve,
  eqRecipes,
  euclideanHit,
  FallsAudio,
  formants,
  grainPitch,
  grainShape,
  joinLoop,
  lanes,
  laneSettings,
  macawPosition,
  mixerBuses,
  mixerDefaults,
  mixerKeys,
  mixerPresets,
  mixKey,
  percussion,
  reverbPresets,
  resetStrip,
  roomImpulse,
  rooms,
  sessionNotes,
  sessionPresets,
  studioPresets,
  synthPatterns,
  synthPresets,
  tailFeedback,
  tailIntervals,
  tailMatrix,
} = model

test('all audio presets carry complete, valid patches without enabling playback', () => {
  const keys = Object.keys(audioDefaults).sort()
  assert.deepEqual(keys, Object.keys(audioControls).sort())
  assert.deepEqual(keys, Object.keys(audioAdvice).sort())
  for (const [name, patch] of Object.entries(audioPresets)) {
    assert.deepEqual(Object.keys(patch).sort(), keys, name)
    for (const k of keys) {
      const [, lo, hi] = audioControls[k]
      assert.ok(patch[k] >= lo && patch[k] <= hi && audioAdvice[k], name + ' ' + k)
    }
  }
  for (const patch of Object.values(studioPresets)) {
    for (const k of [
      'audioChoir',
      'audioPulse',
      'audioCalls',
      'audioOrbit',
      'audioReverse',
      'audioResonance',
      'audioChant',
      'audioSynth',
      'audioCarrier',
    ])
      assert.equal(patch[k], 0, 'original mixes stay unchanged')
  }
  const audio = new FallsAudio()
  audio.update(20, 1, false, audioPresets.IDM)
  assert.equal(audio.enabled, false)
  assert.equal(audio.output, undefined)
  assert.equal(audio.capture(), undefined)
  assert.deepEqual(audio.meterLevels('Master'), [0, 0])
  audio.close()
})

test('session mixes and carrier studies are complete, distinct, named and never enable playback', () => {
  const audio = new FallsAudio()
  assert.equal(Object.keys(sessionPresets).length, 15)
  assert.equal(Object.keys(divinePresets).length, 4)
  const unique = new Set()
  for (const [bank, notes] of [
    [sessionPresets, sessionNotes],
    [divinePresets, divineNotes],
  ]) {
    assert.deepEqual(Object.keys(notes), Object.keys(bank))
    for (const [name, patch] of Object.entries(bank)) {
      assert.ok(notes[name]?.length > 25 && name in audioPresets)
      assert.ok(patch.audioChant || patch.audioSynth)
      assert.equal(!!patch.audioCarrier, bank === divinePresets)
      unique.add(JSON.stringify(patch))
      audio.update(6, 4, false, patch)
      assert.equal(audio.output, undefined)
      assert.equal(audio.enabled, false)
    }
  }
  assert.equal(unique.size, 19)
  for (const bank of [chantPresets, synthPresets, carrierPresets]) {
    for (const patch of Object.values(bank)) {
      assert.ok(!('audioLevel' in patch) && !('audioRoom' in patch) && !('audioTempo' in patch))
      for (const [key, value] of Object.entries(patch)) {
        const [, lo, hi] = audioControls[key]
        assert.ok(value >= lo && value <= hi, key)
      }
    }
  }
})

test('chant lines have playable formants, breathing space, stable cadences and tempo-scaled timing', () => {
  assert.equal(chantStyles.length, Object.keys(chantPresets).length)
  for (const style of Object.values(chantPresets)) {
    for (const audioTempo of [40, 200]) {
      const settings = { ...audioDefaults, ...style, audioTempo, audioChantPace: 1 }
      for (const i of [0, 1]) {
        const line = chantLine(settings, i)
        const fast = chantLine({ ...settings, audioChantPace: 2 }, i)
        const reprise = chantLine(settings, i + 2)
        assert.ok(line.pause > 0 && line.pause === fast.pause * 2)
        assert.equal(line.reply, !!i)
        assert.equal(line.events.at(-1).pitch, reprise.events.at(-1).pitch)
        for (const [index, event] of line.events.entries()) {
          assert.equal(event.duration, fast.events[index].duration * 2)
          assert.ok(event.duration > 0 && event.vowel >= 0 && event.vowel <= 100)
          const frequencies = chantFormants(event.vowel)
          assert.equal(frequencies.length, 4)
          for (const [i, hz] of frequencies.entries())
            assert.ok(hz > (frequencies[i - 1] ?? 250) && hz < 4000)
        }
      }
    }
  }
})

test('two-bar synth scores stay inside their cycle and carrier sway remains symmetrical in pitch', () => {
  assert.equal(synthPatterns.length, Object.keys(synthPresets).length)
  for (const score of synthPatterns) {
    for (const line of [score.bass, score.upper]) {
      assert.ok(line.length > 1)
      for (const [beat, pitch, duration, accent] of line) {
        assert.ok(Number.isInteger(beat) && beat >= 0 && beat < 32 && duration > 0)
        assert.ok(pitch >= -12 && pitch <= 36 && accent > 0 && accent <= 1)
      }
    }
  }
  for (let steps = 0; steps <= 12; steps += 0.5) {
    const { centre, amount } = carrierDepth(steps)
    assert.ok(Math.abs(centre - amount - 2 ** (-steps / 12)) < 1e-9)
    assert.ok(Math.abs(centre + amount - 2 ** (steps / 12)) < 1e-9)
  }
})

test('mixer defaults preserve the full stereo mix and every source belongs to a single strip', () => {
  const sources = mixerBuses.flatMap(({ sources }) => sources)
  assert.equal(sources.length, new Set(sources).size)
  for (const key of sources) assert.ok(key in audioControls)
  assert.equal(mixerBuses.length, 15)
  assert.equal(mixerKeys.length, mixerBuses.length * 15)
  for (const key of mixerKeys) {
    assert.equal(audioDefaults[key], mixerDefaults[key])
    if (/Tape[AB]$/.test(key)) assert.equal(audioDefaults[key], -60)
    else if (!/(?:Hz|Q)$/.test(key)) assert.equal(audioDefaults[key], 0)
    for (const patch of Object.values(audioPresets)) assert.equal(patch[key],mixerDefaults[key])
  }
  assert.equal(busGain(0), 1)
  assert.equal(busGain(-60), 0)
  for (const patch of Object.values(mixerPresets)) {
    assert.equal(Object.keys(patch).length, mixerBuses.length * 3)
    for (const [key, value] of Object.entries(patch)) {
      assert.ok(mixerKeys.includes(key) && !/Mute|Solo/.test(key))
      const [, lo, hi] = audioControls[key]
      assert.ok(value >= lo && value <= hi)
    }
  }
})

test('mixer gates combine multiple solos, prioritize mute and reset independently', () => {
  const playing = (s) => mixerBuses.map(({ id }) => id).filter((id) => busAudible(s, id))
  for (const { id } of mixerBuses) {
    const solo = { ...mixerDefaults, [mixKey(id, 'Solo')]: 1 }
    assert.deepEqual(playing(solo), [id])
    const muted = { ...solo, [mixKey(id, 'Mute')]: 1 }
    assert.deepEqual(playing(muted), [])
    assert.deepEqual(playing({ ...muted, ...clearSwitches('Mute') }), [id])
    assert.equal(playing({ ...muted, ...clearSwitches('Solo') }).length, mixerBuses.length - 1)
    assert.deepEqual({ ...muted, ...resetStrip(id) }, mixerDefaults)
  }
  const band = { ...mixerDefaults, audioMixChoirSolo: 1, audioMixGrainsSolo: 1 }
  assert.deepEqual(playing(band), ['Grains', 'Choir'])
  assert.deepEqual(playing({ ...band, audioMixChoirMute: 1 }), ['Grains'])
})

test('probe listening overrides the solo group and honours mutes without editing the mix', () => {
  const saved = Object.freeze({...mixerDefaults, audioMixBellsSolo:1, audioMixMetalSolo:1})
  const playing=(s,id)=>mixerBuses.map(b=>b.id).filter(bus=>busAudible(s,bus,undefined,id))
  for (const id of ['Falls','Birds','Fire']) {
    assert.deepEqual(playing(saved,id), [id])
    assert.deepEqual(playing({...saved,[mixKey(id,'Mute')]:1}, id), [])
    assert.deepEqual(playing(saved), ['Bells','Metal'])
  }
})

test('Euclidean rings distribute every pulse count evenly and wrap the requested phase', () => {
  for (let steps = 2; steps <= 32; steps++) {
    for (let pulses = 0; pulses <= 32; pulses++) {
      for (let rotation = 0; rotation < 32; rotation++) {
        const part = { steps, pulses, rotation }
        const hits = []
        for (let t = 0; t < steps; t++) {
          assert.equal(euclideanHit(t, part), euclideanHit(t + steps, part))
          if (euclideanHit(t, part)) hits.push(t)
        }
        assert.equal(hits.length, Math.min(steps, pulses))
        if (!pulses) continue
        assert.ok(hits.includes(rotation % steps))
        const gaps = hits.map((t, i) => (hits[i + 1] ?? hits[0] + steps) - t)
        assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1)
      }
    }
  }
})

test('beat selectors load distinct legal rings without overwriting reverb, harmony or master level', () => {
  const seen = new Set()
  assert.equal(audioDefaults.audioEuclid, 0)
  for (const [name, patch] of Object.entries(beatPresets)) {
    assert.ok(patch.audioEuclid > 0)
    for (const [key, value] of Object.entries(patch)) {
      const [, min, max] = audioControls[key]
      assert.ok(value >= min && value <= max, name + ' ' + key)
    }
    for (const key of ['audioRoom', 'audioRoot', 'audioLevel', 'audioChoir'])
      assert.equal(patch[key], undefined)
    for (const id of lanes) {
      const pattern = laneSettings(patch, id)
      assert.ok(pattern.steps >= pattern.pulses && pattern.pulses > 0 && pattern.rotation < pattern.steps)
      seen.add(pattern.instrument)
    }
  }
  assert.deepEqual(seen, new Set(percussion))
})

test('EQ buses tune independently with a flat bypass and correctly centred parametric bells', () => {
  const frequencies = [30, 80, 300, 1000, 3600, 11000, 19000]
  for (const bus of ['chain', 'audio']) {
    const recipes = eqRecipes(bus)
    assert.equal(Object.keys(recipes.Flat).length, 9 + 2 * model.bands.length * model.bandFields.length)
    for (const patch of Object.values(recipes)) {
      assert.ok(Object.keys(patch).every((k) => k.startsWith(bus + 'Eq')))
      assert.ok(eqCurve(bus, patch, frequencies).every(Number.isFinite))
      const bypassed = { ...patch, [bus + 'EqMix']: 0 }
      assert.ok(eqCurve(bus, bypassed, frequencies).every((x) => x === 0))
    }
    const bell = { ...recipes.Flat, [bus + 'EqCHz']: 1000, [bus + 'EqCGain']: 9 }
    const narrow = eqCurve(bus, { ...bell, [bus + 'EqCQ']: 12 }, frequencies)
    assert.ok(Math.abs(narrow[3] - 9) < 1e-6)
    assert.ok(narrow[4] < eqCurve(bus, bell, frequencies)[4])
  }
})

test('the macaw voice follows the same crossing and stereo direction as the flock', () => {
  const scene = { birds: 4, spacing: 1, flight: 1, flockWidth: 1 }
  const start = macawPosition(scene, 0, 0)
  const end = macawPosition(scene, 0, 1)
  assert.ok(start.pan < 0 && end.pan > 0)
  assert.ok(Math.abs(start.x + 1.8) < 1e-8)
  assert.ok(Math.abs(end.x - start.x - 4) < 1e-8)
  assert.ok(macawPosition(scene, 1, 1).x < end.x)
  assert.equal(audioDefaults.audioMacaw, 0)
})

test('stereo reverb combines tempo and free delay within the delay lines and keeps feedback stable', () => {
  const s = {
    ...audioDefaults,
    audioTempo: 120,
    audioPredelay: 47,
    audioDelayBeats: 4,
    audioStereoOffset: -28,
  }
  assert.deepEqual(
    delayTimes(s).map((v) => Math.round(v * 1000)),
    [325, 297],
  )
  for (const audioStereoOffset of [-120, 120]) {
    const max = {
      ...s,
      audioTempo: 40,
      audioWander: 12,
      audioDelayBeats: 8,
      audioPredelay: 1000,
      audioStereoOffset,
    }
    assert.ok(delayTimes(max).every((v) => v > 0.012 && v + 0.012 < 3))
  }
  assert.equal(tailFeedback(0), 0)
  assert.ok(tailFeedback(12) < 1)
  assert.equal(audioControls.audioTail[2], 60)
  assert.equal(audioControls.audioTail[3], 0.1)
  assert.ok(Math.abs(tailFeedback(4) ** (4 / 0.183) - 0.001) < 1e-9)
  for (const patch of Object.values(reverbPresets)) {
    for (const [key, value] of Object.entries(patch)) {
      const [, lo, hi] = audioControls[key]
      assert.ok(value >= lo && value <= hi)
    }
    assert.ok(rooms[patch.audioRoom].model)
    assert.equal(patch.audioLevel, undefined)
  }
})

test('the long-tail network conserves energy in its scattering matrix and loses it in every loop', () => {
  for (const [i, row] of tailMatrix.entries()) {
    for (const [j, column] of tailMatrix.entries()) {
      assert.equal(
        row.reduce((dot, gain, k) => dot + gain * column[k], 0),
        Number(i === j),
      )
    }
  }
  for (const seconds of [12, 17, 36.8, 60]) {
    for (const loop of tailIntervals) {
      const g = tailFeedback(seconds, loop)
      assert.ok(g > 0 && g < 0.99)
      assert.ok(Math.abs(g ** (seconds / loop) - 0.001) < 1e-12)
      assert.equal(tailFeedback(60, loop), tailFeedback(600, loop))
    }
  }
  assert.equal(reverbPresets['Endless observatory'].audioTail, 60)
  assert.equal(reverbPresets['Ice cathedral'].audioTail, 36.8)
})

test('synthetic stereo spaces have bounded energy and distinct plate, outdoor and nonlinear envelopes', async () => {
  assert.equal(rooms.length, 20)
  assert.deepEqual(
    rooms.slice(0, 5).map((room) => room.file),
    ['', 'audio/forest.wav', 'audio/hall.wav', 'audio/reactor.wav', 'audio/church.wav'],
  )
  const power = (a) => a.reduce((sum, x) => sum + x * x, 0)
  const results = new Set()
  for (const room of rooms.slice(5)) {
    const [l, r] = await roomImpulse(room, 16000)
    assert.equal(l.length, Math.ceil(room.seconds * 16000))
    assert.ok(Math.abs(power(l) + power(r) - 2 * 0.68 ** 2) < 0.00001, room.name)
    const difference = l.reduce((sum, x, i) => sum + (x - r[i]) ** 2, 0)
    assert.ok(difference > 0.2, room.name)
    results.add(difference)
    const front = power(l.slice(0, l.length / 3)),
      rear = power(l.slice(-l.length / 3))
    if (room.model === 'gate') assert.ok(rear > 0.1 * front && rear < front)
    if (room.model === 'reverse') assert.ok(rear > 20 * front)
    if (room.model === 'plate') assert.ok(front > rear && rear > 1e-8)
    if (room.group === 'Outdoors') assert.ok(l.slice(0, 220).every((x) => x === 0))
  }
  assert.equal(results.size, rooms.length - 5)
})

test('Environments loops through eight complete mixes, keeping listener volume through every morph', async () => {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export * from './src/sim/tours'
        export { morph } from './src/sim/slides'
        export { modulate } from './src/sim/modulation'
        export { validateSettings } from './src/sim/config'
      `,
      resolveDir: process.cwd(),
    },
    loader: { '.bin': 'binary' },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
  })
  const { cueSettings, modulate, morph, parseTour, tours, validateSettings } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  const original = tours.find((tour) => tour.name === 'Environments')
  const tour = parseTour(JSON.stringify(original))
  assert.deepEqual(tour, original)
  assert.equal(tour.loop, true)
  assert.equal(tour.cues.length, 8)
  const patches = Object.values(environmentPresets)
  assert.equal(new Set(patches.map((mix) => JSON.stringify(mix))).size, tour.cues.length)
  for (const [i, c] of tour.cues.entries()) {
    assert.equal(c.hold + c.in + c.out, 45)
    for (const [k, value] of Object.entries(patches[i])) assert.equal(c.settings[k], value, c.scene + ' ' + k)
    const next = tour.cues[(i + 1) % tour.cues.length]
    const scan = new Set()
    for (const audioLevel of [0, 23, 91]) {
      const current = cueSettings(c, { ...c.settings, audioLevel })
      const after = cueSettings(next, current)
      for (const phase of [0, 0.22, 0.5, 0.81, 1]) {
        const frame = morph(current, after, phase, c.mode === 'Cascade morph')
        const live = validateSettings(modulate(frame, phase * c.hold))
        scan.add(live.audioPlayhead)
        assert.equal(live.audioLevel, audioLevel)
      }
    }
    assert.ok(scan.size > 2)
  }

  // Old captured cues keep the level saved with the scene. The opt-in
  // belongs to the cue, so it also survives a JSON edit or reorder.
  const [first] = tour.cues
  const saved = { ...first, settings: { ...first.settings, audioLevel: 14 } }
  delete saved.keepVolume
  delete saved.settings.audioChoir
  delete saved.settings.audioReverse
  const script = (cue) => JSON.stringify({ ...tour, cues: [cue] })
  const loaded = parseTour(script(saved)).cues[0]
  assert.equal(cueSettings(loaded, first.settings).audioLevel, 14)
  assert.equal(loaded.settings.audioChoir, 0)
  assert.equal(loaded.settings.audioReverse, 0)
  assert.throws(() => parseTour(script({ ...first, keepVolume: 1 })))
})

test('reversing grains keeps the same slice and the filter bank stays on harmonics', () => {
  for (const audioPitch of [-24, -5, 0, 7, 24]) {
    const settings = { ...audioDefaults, audioPitch, audioSpread: 100, audioGrainSize: 600 }
    for (const x of [0, 0.17, 0.6, 1]) {
      const f = grainShape(settings, 5, x, 0.35)
      const r = grainShape(settings, 5, x, 0.35, true)
      assert.equal(r.pan, f.pan)
      assert.ok(Math.abs(f.offset + f.rate * f.length + r.offset - 5) < 1e-9)
      for (const root of [55, 73, 217, 330]) {
        const frequency = grainPitch(root, r.rate, x)
        assert.ok(frequency > 0 && frequency < 16000)
        assert.ok(Number.isInteger(frequency / root))
      }
    }
  }
})

test('vowels sweep smoothly and a quieter phrase always answers from the other bank', () => {
  const middle = formants(50)
  assert.ok(middle[0] > Math.max(formants(0)[0], formants(100)[0]))
  assert.ok(middle[1] > formants(0)[1] && middle[1] < formants(100)[1])
  for (let i = 0; i < 100; i++) {
    const next = formants(i + 1)
    assert.ok(formants(i).every((hz, j) => hz > 0 && Math.abs(next[j] - hz) < 32))
  }
  for (const root of [55, 73, 117.49, 235, 330]) {
    for (const x of [0, 0.5, 0.9999]) {
      const phrase = callPhrase(root, () => x)
      assert.ok(phrase.length >= 4)
      assert.equal(Math.sign(phrase[0].pan), -Math.sign(phrase.at(-1).pan))
      assert.ok(phrase[0].level > phrase.at(-1).level)
      let time = 0
      for (const note of phrase) {
        assert.ok(Math.abs(note.pan) < 1)
        assert.ok(note.offset >= time && note.length > 0)
        assert.ok([note.start, note.peak, note.end].every((hz) => hz > 500 && hz < 3200))
        time = note.offset + note.length
      }
    }
  }
})

test('windowed grains stay inside the source at both transposition and playhead limits', () => {
  for (const audioPitch of [-24, 0, 24]) {
    for (const audioPlayhead of [0, 50, 100]) {
      const patch = { ...audioDefaults, audioPlayhead, audioPitch, audioSpread: 100, audioGrainSize: 600 }
      const grains = [0, 0.5, 1].map((u) => grainShape(patch, 5, u, u))
      for (const grain of grains) {
        assert.ok(grain.offset >= 0 && grain.offset + grain.rate * grain.length <= 5)
        assert.ok(Math.abs(grain.pan) <= 1 && grain.level > 0 && grain.level <= 1)
        assert.equal(grain.rate, 2 ** (audioPitch / 12))
      }
      assert.ok(grains[0].offset < grains[2].offset)
    }
  }
})

test('the loop crossfade joins both channels without a full-scale jump', () => {
  const tracks = [1, -1].map((sign) =>
    Float32Array.from({ length: 2000 }, (_, i) => (i < 1000 ? sign : -sign)),
  )
  const start = joinLoop({
    length: 2000,
    sampleRate: 1000,
    numberOfChannels: 2,
    getChannelData: (i) => tracks[i],
  })
  assert.equal(start, 0.35)
  for (const samples of tracks) assert.ok(Math.abs(samples.at(-1) - samples[350]) < 0.01)
})

const files = [...rooms.map(({ file }) => file).filter(Boolean), 'audio/water.wav']
test('bundled field recording and measured spaces have stereo WAVE headers', async () => {
  for (const path of files) {
    const data = await readFile('public/' + path)
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')
    assert.equal(data.readUInt16LE(22), 2)
    assert.ok(data.length > 100000)
  }
})

// Mount an isolated mixer so these checks work on machines without WebGPU.
// Use native keyboard and pointer events through the Lit shadow roots.
async function testMixer(page) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/mixer'
        import { defaults } from './src/sim/settings'
        import { editMapping } from './src/sim/modulation'
        const studio = document.createElement('sound-mixer')
        studio.style.width = '278px'
        window.noteClock = 0
        studio.addEventListener('rhythm-clock', e => e.detail(() => window.noteClock))
        studio.audioState = 'off'
        studio.settings = { ...defaults, audioLevel: 23, birds: 0 }
        studio.addEventListener('route-amount', ({detail}) => studio.settings = { ...studio.settings, ...editMapping(studio.settings, detail) })
        studio.addEventListener('tune', ({detail}) => studio.settings = { ...studio.settings, ...detail })
        document.body.append(studio)
      `,
    },
    bundle: true,
    write: false,
    target: 'es2022',
    plugins: [litStyles],
  })
  page.setDefaultTimeout(5000)
  await page.addScriptTag({ content: outputFiles[0].text })
  const mixer = page.locator('sound-mixer')
  const click = async (name) => mixer.getByRole('button', { name, exact: true }).click()
  const read = (key) => mixer.evaluate((el, k) => el.settings[k], key)
  const rack = mixer
  assert.equal(await rack.getByRole('meter').count(), (mixerBuses.length + 3) * 2)
  const strip = rack.getByRole('group', { name: 'Falls channel', exact: true })
  await click('Edit Falls EQ')
  const tone=rack.locator('channel-tone')
  await tone.getByRole('slider',{name:'Mid gain',exact:true}).press('ArrowUp')
  assert.equal(await read('audioMixFallsMid'),.1)
  await click('Bypass Falls EQ')
  assert.equal(await read('audioMixFallsBypass'),1)
  await click('Reset Falls EQ')
  assert.equal(await read('audioMixFallsMid'),0)
  await strip.getByRole('slider', { name: /Dry gain/ }).press('ArrowLeft')
  assert.equal(await read('audioMixFallsDry'), -0.1)
  await strip.getByRole('slider', { name: /Pan/ }).press('Home')
  assert.equal(await read('audioMixFallsPan'), -100)
  await strip.getByRole('slider', { name: /Room send/ }).press('Home')
  assert.equal(await read('audioMixFallsRoom'), -60)
  await click('Solo Falls')
  const recording = mixer.getByRole('button', { name: 'Edit Recording sources' })
  assert.equal(await recording.innerText(), 'Silent')
  assert.match(await recording.getAttribute('aria-description'), /Another channel is soloed/)
  await click('Solo Choir')
  await click('Mute Choir')
  await click('Mixes')
  await click('Dawn canopy')
  assert.equal(await read('audioMixFallsSolo'), 1)
  assert.equal(await read('audioMixFallsPan'), -100)
  assert.equal(await read('audioMixChoirMute'), 1)
  await click('Balances')
  await click('Wide valley')
  assert.equal(await read('audioMixFallsPan'), -42)
  assert.equal(await read('audioMixChoirMute'), 1)
  await click('Clear mutes')
  assert.equal(await read('audioMixChoirMute'), 0)
  assert.equal(await read('audioMixChoirSolo'), 1)
  await click('Clear solos')
  assert.equal(await read('audioMixChoirSolo'), 0)
  await click('Select Choir channel')
  await click('Choir source levels')
  await rack.getByRole('slider', { name: /Breath choir/ }).press('Home')
  assert.equal(await read('audioChoir'), 0)
  await click('Balances')
  await click('Reset mixer and switches')
  for (const key of mixerKeys) assert.equal(await read(key), mixerDefaults[key], key)
  await click('Select Fire channel')
  await click('Fire source levels')
  await rack.getByRole('slider', { name: /Timber pops/ }).press('ArrowRight')
  assert.equal(await read('audioTimber'), 1)
  await click('Solo Fire')
  assert.equal(await read('audioMixFireSolo'), 1)
  await click('Clear solos')
  assert.equal(await read('audioMixFireSolo'), 0)
  await mixer.evaluate((el) => {
    el.reader = () => [0.5, 0.125]
    el.audioState='running'
  })
  const peak = (ear) => rack.getByRole('meter', { name: 'Master ' + ear + ' peak' })
  await rack.locator('[aria-valuenow="-6.0"]').first().waitFor()
  assert.equal(await peak('left').getAttribute('aria-valuenow'), '-6.0')
  assert.equal(await peak('right').getAttribute('aria-valuenow'), '-18.1')
  await mixer.evaluate((el) => {
    el.audioState='off'
    el.reader=undefined
  })
  await rack.locator('[aria-valuenow="-60.0"]').first().waitFor()
  const overflow = await rack.locator('mix-strip').evaluateAll((strips) =>
    strips.filter((strip) => strip.scrollWidth > strip.clientWidth).map((strip) => ({
      name: strip.getAttribute('aria-label'), actual: strip.scrollWidth, width: strip.clientWidth,
    })),
  )
  assert.deepEqual(overflow, [])
  await click('Voices')
  await click('Pine logs')
  for (const key of ['audioFlame', 'audioTimber', 'audioEmbers']) assert.ok((await read(key)) > 0)
  await click('Cold hearth')
  for (const key of ['audioFlame', 'audioTimber', 'audioEmbers']) assert.equal(await read(key), 0)
  await click('Add three calling macaws')
  assert.equal(await read('birds'), 3)
  assert.ok((await read('audioMacaw')) > 0)
  await click('Rhythm')
  await click('Star map')
  assert.equal(await read('audioRing2Rotation'), 9)
  const ring = mixer.getByRole('slider', { name: 'Ring 2 phase', exact: true })
  await ring.press('ArrowRight')
  assert.equal(await read('audioRing2Rotation'), 10)
  await ring.press('Home')
  assert.equal(await read('audioRing2Rotation'), 0)
  await mixer.getByLabel('Instrument on ring 2').selectOption({ label: '3 · Rim' })
  assert.equal(await read('audioRing2Voice'), 3)
  await click('Mute rings')
  assert.equal(await read('audioEuclid'), 0)
  await click('Play rings')
  assert.equal(await read('audioEuclid'), beatPresets['Star map'].audioEuclid)
  await click('Cut paper')
  assert.equal(await read('audioTempo'),174)
  assert.equal(await read('audioBreakPattern'),2)
  assert.equal(await read('audioEuclid'),beatPresets['Star map'].audioEuclid)
  const breaks=mixer.locator('break-editor')
  assert.ok(await breaks.evaluate(el=>el.scrollWidth<=el.clientWidth))
  await breaks.getByRole('img',{name:/The scissors/}).waitFor()
  await breaks.getByRole('slider',{name:/Pattern · The scissors/}).press('End')
  assert.equal(await read('audioBreakPattern'),7)
  await breaks.getByRole('img',{name:/Folding map/}).waitFor()
  await breaks.locator('settings-details[heading="Kit balance"] summary').click()
  await breaks.getByRole('slider',{name:'Snare trim',exact:true}).press('Home')
  assert.equal(await read('audioBreakSnare'),0)
  await click('Reverb')
  await click('’80s kit')
  const room = mixer.getByLabel('Reverb space')
  assert.equal(await room.inputValue(), '11')
  await room.selectOption('9')
  assert.equal(await read('audioRoom'), 9)
  await click('Endless observatory')
  assert.equal(await read('audioTail'), 60)
  await mixer.getByRole('slider', { name: /Tail extension/ }).press('ArrowLeft')
  assert.equal(await read('audioTail'), 59.9)
  await click('Output EQ')
  await mixer.getByText('Output EQ presets',{exact:true}).first().click()
  await click('Warm tape')
  assert.equal(await read('audioEqTrim'), -2)
  await click('Output EQ · C · Body')
  await mixer.getByRole('slider', { name: /Body gain/ }).press('ArrowUp')
  assert.equal(await read('audioEqCGain'), 0.1)
  const graph = mixer.getByRole('img', { name: /Output EQ response/ })
  await graph.scrollIntoViewIfNeeded()
  const { width, height } = await graph.boundingBox()
  await graph.click({ position: { x: width / 2, y: height * 0.22 } })
  assert.ok(Math.abs((await read('audioEqCHz')) - 632) < 30)
  assert.ok((await read('audioEqCGain')) > 10)
  await click('Mixes')
  for (const name of ['Quay at dusk', 'Offshore current', 'Magnetic splice', 'Oxide dust', 'Last ferry home']) {
    await click(name)
    assert.equal(await read('audioSynthPattern'), sessionPresets[name].audioSynthPattern)
    assert.equal(await read('audioTempo'), 108)
    assert.equal(await read('audioLevel'), 23)
  }
  await click('Cloister at dusk')
  assert.equal(await read('audioChantGroup'), 1)
  assert.ok((await read('audioChant')) > 0)
  await click('Chant')
  await click('Thai response')
  assert.equal(await read('audioChantStyle'), 1)
  assert.equal(await read('audioChantGroup'), 4)
  await mixer.getByLabel('Chant melody').selectOption({ index: 3 })
  assert.equal(await read('audioChantStyle'), 3)
  await mixer.getByRole('slider', { name: /Vowel movement/ }).press('Home')
  assert.equal(await read('audioChantMotion'), 0)
  await click('Silence chant')
  assert.equal(await read('audioChant'), 0)
  await click('Synth')
  await click('Tape chords')
  assert.equal(await read('audioSynthPattern'), 4)
  assert.equal(await read('audioTempo'), sessionPresets['Cloister at dusk'].audioTempo)
  await mixer.getByLabel('Synth pattern').selectOption({ index: 0 })
  assert.equal(await read('audioSynthPattern'), 0)
  await click('Mixes')
  await click('Divine Moment of Truth')
  await click('Carrier')
  assert.equal(await read('audioCarrierHz'), 440)
  await click('Pure carrier')
  await mixer.getByRole('slider', { name: /Beat offset/ }).press('ArrowRight')
  assert.equal(await read('audioCarrierOffset'), 0.1)
  await click('Silence carrier')
  const { checkGrainPanel } = await import('./grain-render.mjs')
  await checkGrainPanel(page, mixer, read)
  assert.equal(await read('audioCarrier'), 0)
  assert.equal(await read('audioLevel'), 23)
  assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
}

// Opt in alongside the browser tests. Unit tests stay usable without Chrome.
if (process.env.CASCADE_AUDIO_BROWSER) {
  test('Chrome renders self and external Bus glue while keeping the Mix detector upstream', async () => {
    const { checkGlue } = await import('./glue-browser.mjs')
    await checkGlue()
  })
  test('Chrome renders the studio online and offline', async () => {
    const { chromium } = await import('playwright-core')
    const browser = await chromium.launch({ channel: 'chrome', headless: true })
    const data = Object.fromEntries(
      await Promise.all(files.map(async (file) => [file, await readFile('public/' + file)])),
    )
    try {
      for (const offline of [false, true]) {
        const page = await browser.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (message) => {
          if (['error', 'warning'].includes(message.type())) errors.push(message.text())
        })
        await page.route('https://cascade.test/**', (route) => {
          const file = new URL(route.request().url()).pathname.slice(1)
          if (!file) return route.fulfill({ contentType: 'text/html', body: '<title>Audio</title>' })
          return route.fulfill({ contentType: 'audio/wav', body: data[file] })
        })
        if (offline) {
          const embedded = Object.fromEntries(
            files.map((file) => [file, 'data:audio/wav;base64,' + data[file].toString('base64')]),
          )
          await page.setContent(
            '<script type="application/json" id="cascade-audio">' + JSON.stringify(embedded) + '</script>',
          )
        } else await page.goto('https://cascade.test/')
        if (!offline) {
          const { checkGrainRender } = await import('./grain-render.mjs')
          await checkGrainRender(page)
          const { checkTapeRender } = await import('./tape-render.mjs')
          await checkTapeRender(page)
          await checkEqualizer(page, source)
          await checkChannelTone(page,source)
          await checkProbeAudio(page,source)
          await renderWildlife(page,source)
        }
        const report = await page.evaluate(async (source) => {
          const {
            FallsAudio,
            audioPresets,
            audioNodes,
            createSoundscape,
            createFire,
            createTrails,
            createMixer,
            createChant,
            createCarrier,
            createReverb,
            createSequencer,
            chantLine,
            chantPresets,
            synthPresets,
            carrierPresets,
            mixerBuses,
            mixerDefaults,
            reverbPresets,
            eqCurve,
            eqRecipes,
            createEqualizer,
            createPercussion,
            percussion,
            beatPresets,
          } = await import('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source))))
          const decoded = []
          const decode = AudioContext.prototype.decodeAudioData
          AudioContext.prototype.decodeAudioData = async function (data) {
            const buffer = await decode.call(this, data)
            decoded.push(buffer.duration)
            return buffer
          }
          const audio = new FallsAudio()
          const start = performance.now()
          await audio.toggle()
          const startup = performance.now() - start
          const ctx = audio.output.context
          const analyser = ctx.createAnalyser()
          audio.output.connect(analyser)
          const samples = new Float32Array(analyser.fftSize)
          const levels = {}
          const measure = async (key, duration) => {
            await new Promise((resolve) => setTimeout(resolve, duration))
            analyser.getFloatTimeDomainData(samples)
            levels[key] = Math.max(...samples.map(Math.abs))
          }
          // Check actual stereo taps and isolation before any effects ring out.
          const left = {
            ...audioPresets.Falls,
            audioMixFallsPan: -100,
            audioMixFallsSolo: 1,
            audioReverb: 0,
          }
          audio.update(14, 4, false, left)
          const taps = ['Master', 'Falls', 'Field']
          for (const id of taps) audio.meterLevels(id)
          await measure('solo left', 360)
          const meterPeaks = taps.map((id) => [...audio.meterLevels(id)])
          audio.update(14, 4, false, { ...left, audioMixFallsMute: 1 })
          await measure('muted solo', 250)
          for (const [name, patch] of Object.entries(audioPresets)) {
            audio.update(14, 4, false, patch)
            await measure(name, 350)
          }
          const solo = {
            ...audioPresets.Falls,
            audioDrops: 0,
            audioField: 0,
            audioRoar: 0,
            audioSpray: 0,
            audioReverb: 0,
          }
          audio.update(14, 4, false, { ...solo, audioGrains: 100, audioDensity: 48, audioGrainSize: 600 })
          await measure('grains', 750)
          audio.update(14, 4, false, { ...solo, audioPad: 100 })
          await measure('drone', 850)
          const capture = audio.capture()
          const track = capture.track.readyState
          capture.detach()
          capture.detach()
          capture.track.stop()
          const step = audio.readStep()
          for (const [name, room] of Object.entries(reverbPresets)) {
            audio.update(14, 4, false, { ...audioPresets.IDM, ...room, audioReverb: 88 })
            await measure('space · ' + name, 480)
          }
          audio.update(14, 4, true)
          await measure('paused', 400)
          await audio.toggle()
          await measure('muted', 100)
          const pending = audio.toggle()
          audio.mute()
          audio.mute()
          await pending
          const prevented = !audio.enabled && audio.readStep() === -1
          audio.close()

          // Render each generator in isolation so a ringing room or drone
          // from an earlier preset cannot hide a broken voice. A left-only
          // impulse should return on the right, left and right in turn.
          const trails = []
          for (const key of ['audioFlame', 'audioTimber', 'audioEmbers', 'cold']) {
            const rate = 32000
            const render = new OfflineAudioContext(2, rate * 2, rate)
            const nodes = audioNodes(render)
            const noise = render.createBuffer(1, rate * 2, rate)
            const channel = noise.getChannelData(0)
            for (let i = 0; i < channel.length; i++) channel[i] = (Math.random() - 0.5) * 0.8
            const wind = render.createBufferSource()
            wind.buffer = noise
            wind.start()
            const fire = createFire(nodes, noise, wind, render.destination)
            const settings = { ...audioPresets.Falls, [key]: 100, audioFireRate: 3, audioFireWidth: 0 }
            fire.update(settings)
            for (let t = 0; t < 2; t += 0.04) fire.schedule(settings, t, t + 0.14)
            const pcm = await render.startRendering()
            const peak = (ear) => pcm.getChannelData(ear).reduce((max, v) => Math.max(max, Math.abs(v)), 0)
            if (peak(0) !== peak(1)) throw Error('Centred fire channels differ')
            levels[key] = peak(0)
          }
          for (const key of ['audioChoir', 'audioCalls', 'audioPulse', 'audioOrbit', 'audioMacaw']) {
            const rate = 24000
            const render = new OfflineAudioContext(2, rate * 4, rate)
            const nodes = audioNodes(render)
            const input = nodes.gain(1)
            const silent = nodes.gain(0)
            const bus = render.destination
            const layer = createSoundscape(nodes, { Choir: bus, Drums: bus, Birds: bus }, silent)
            const settings = {
              ...audioPresets.Falls,
              [key]: 80,
              audioDrift: 12,
              birds: 2,
              audioMacawChance: 100,
            }
            layer.update(settings)
            layer.schedule(settings, 0.2, 0.34)
            if (key === 'audioPulse') layer.pulse(0, 0.2, 110)
            if (key === 'audioOrbit') {
              createTrails(nodes, input, bus)(settings)
              const impulse = render.createBufferSource()
              impulse.buffer = render.createBuffer(2, 128, rate)
              impulse.buffer.getChannelData(0)[0] = 1
              impulse.connect(input)
              impulse.start(0.2)
            }
            const buffer = await render.startRendering()
            const peak = (ear, a = 0, b = 4) =>
              buffer
                .getChannelData(ear)
                .subarray(rate * a, rate * b)
                .reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
            levels[key] = Math.max(peak(0), peak(1))
            if (key === 'audioOrbit') {
              trails.push(peak(1, 0.8, 1.1), peak(0, 2, 2.3), peak(1, 2.7, 3), peak(0, 0, 1.5))
            }
          }
          // Render one unaccompanied strike from each percussion voice.
          // A rest at step 1 must produce complete silence with the same mix.
          for (const [index, name] of [...percussion, 'rest'].entries()) {
            const ctx = new OfflineAudioContext(2, 24000, 24000)
            const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
            const channel = noise.getChannelData(0)
            for (let i = 0; i < channel.length; i++) channel[i] = (Math.random() - 0.5) * 0.8
            const player = createPercussion(audioNodes(ctx), noise, ctx.destination)
            const settings = {
              ...audioPresets.Falls,
              ...beatPresets['Four floor'],
              audioHumanize: 0,
              audioRing1Voice: index % percussion.length,
              audioRing2Level: 0,
              audioRing3Level: 0,
            }
            player.update(settings)
            player.pulse(settings, name === 'rest' ? 1 : 0, 0.1)
            const pcm = await ctx.startRendering()
            levels['ring · ' + name] = Math.max(
              ...[0, 1].map((ear) =>
                pcm.getChannelData(ear).reduce((max, sample) => Math.max(max, Math.abs(sample)), 0),
              ),
            )
          }
          // Check the preview against the actual complex transfer function,
          // including both shelves, cuts, a bell and parallel dry audio.
          const ctxEQ = new OfflineAudioContext(1, 48000, 48000)
          const eq = createEqualizer(ctxEQ, 'audio')
          const shape = { ...eqRecipes('audio')['Warm tape'], audioEqAGain: 3, audioEqMix: 72 }
          eq.update(shape)
          const imp = ctxEQ.createBufferSource()
          imp.buffer = ctxEQ.createBuffer(1, 1, 48000)
          imp.buffer.getChannelData(0)[0] = 1
          imp.connect(eq.input)
          eq.output.connect(ctxEQ.destination)
          imp.start()
          const samplesEQ = (await ctxEQ.startRendering()).getChannelData(0)
          const frequencies = [40, 110, 300, 3200, 10500, 16400]
          const errors = eqCurve('audio', shape, frequencies).map((predicted, i) => {
            const w = (2 * Math.PI * frequencies[i]) / 48000
            const real = samplesEQ.reduce((sum, x, j) => sum + x * Math.cos(w * j), 0)
            const imag = samplesEQ.reduce((sum, x, j) => sum + x * Math.sin(w * j), 0)
            return Math.abs(20 * Math.log10(Math.hypot(real, imag)) - predicted)
          })
          // Give every strip its own stereo impulse. Split the two buses onto
          // four independent tracks to detect crosstalk between dry and room.
          async function route(patch) {
            const ctx = new OfflineAudioContext(4, (mixerBuses.length + 2) * 256, 48000)
            const nodes = audioNodes(ctx)
            const recorder = ctx.createChannelMerger(4)
            recorder.connect(ctx.destination)
            const tracks = [0, 2].map((offset) => {
              const tap = nodes.gain(1)
              const splitter = tap.connect(ctx.createChannelSplitter(2))
              splitter.connect(recorder, 0, offset)
              splitter.connect(recorder, 1, offset + 1)
              return tap
            })
            const desk = createMixer(nodes, tracks[0], tracks[1], nodes.gain(0))
            desk.update({ ...mixerDefaults, ...patch })
            const frames = mixerBuses.map(({ id }, i) => {
              const stimulus = ctx.createBufferSource()
              stimulus.buffer = ctx.createBuffer(2, 128, ctx.sampleRate)
              stimulus.buffer.getChannelData(0)[0] = 0.25
              stimulus.buffer.getChannelData(1)[0] = 0.125
              stimulus.connect(desk.inputs[id])
              const frame = 256 * (i + 1)
              stimulus.start(frame / ctx.sampleRate)
              return frame
            })
            const response = await ctx.startRendering()
            return frames.map((frame) => [0, 1, 2, 3].map((c) => response.getChannelData(c)[frame]))
          }
          const unity = await route({})
          const isolate = await route({
            audioMixFallsSolo: 1,
            audioMixFallsRoom: -60,
            audioMixFallsPan: -100,
            audioMixFieldSolo: 1,
            audioMixFieldDry: -60,
            audioMixFieldPan: 100,
            audioMixBirdsSolo: 1,
            audioMixBirdsMute: 1,
            audioMixGrainsSolo: 1,
            audioMixGrainsDry: -6,
            audioMixGrainsRoom: 3,
          })

          const sr = 24000
          const offline = (seconds) => new OfflineAudioContext(2, Math.ceil(seconds * sr), sr)
          const amplitude = (buffer) =>
            Math.max(
              ...[0, 1].map((c) =>
                buffer.getChannelData(c).reduce((max, sample) => Math.max(max, Math.abs(sample)), 0),
              ),
            )
          // Render both banks in isolation. Each one must dominate its
          // own half of the exchange. Removing the reply leaves a rest.
          const voices = []
          for (const [name, voice] of Object.entries({
            ...chantPresets,
            quiet: chantPresets['Thai response'],
          })) {
            const s = {
              ...audioPresets.Falls,
              ...voice,
              audioTempo: 120,
              audioChantReply: name === 'quiet' ? 0 : voice.audioChantReply,
            }
            const length = ({ events, pause }) => events.reduce((sum, e) => sum + e.duration, pause)
            const split = length(chantLine(s, 0))
            const end = split + length(chantLine(s, 1))
            const ctx = offline(end + 0.2)
            const noise = ctx.createBuffer(1, sr, sr)
            const samples = noise.getChannelData(0)
            for (let i = 0; i < samples.length; i++) samples[i] = 0.54 * Math.random() - 0.27
            const chant = createChant(audioNodes(ctx), noise, ctx.destination)
            chant.update(s)
            chant.schedule(s, 0.1, end)
            const buffer = await ctx.startRendering()
            levels['vowel · ' + name] = amplitude(buffer)
            const power = (channel, from, to) =>
              buffer
                .getChannelData(channel)
                .subarray(Math.round((0.1 + from) * sr), Math.round((0.1 + to) * sr))
                .reduce((sum, v) => sum + v * v, 0) /
              (sr * (to - from))
            voices.push([
              name,
              power(0, 0, split),
              power(1, 0, split),
              power(0, split, end),
              power(1, split, end),
            ])
          }
          for (const [name, preset] of Object.entries(synthPresets)) {
            const ctx = offline(4.3)
            const synth = createSequencer(audioNodes(ctx), ctx.destination)
            const s = { ...audioPresets.Falls, ...preset, audioRoot: 82 }
            synth.update(s)
            for (let i = 0; i < 32; i++) synth.pulse(s, i, 0.1 + i / 8, 1 / 8)
            levels['keys · ' + name] = amplitude(await ctx.startRendering())
          }
          // Estimate frequency directly from rising zero crossings. A shared
          // glide must preserve the chosen offset in absolute hertz.
          const pair = offline(5)
          const carrier = { ...carrierPresets['Pure carrier'], audioCarrierOffset: 5, audioCarrierGlide: 4 }
          const player = createCarrier(audioNodes(pair), pair.destination, carrier)
          player.update(carrier)
          const pitch = await pair.startRendering()
          levels.carrier = amplitude(pitch)
          const frequency = (ear, start, end) => {
            const samples = pitch.getChannelData(ear)
            const edges = []
            for (let i = sr * start; i < sr * end; i++) {
              if (samples[i] <= 0 && samples[i + 1] > 0)
                edges.push(i - samples[i] / (samples[i + 1] - samples[i]))
            }
            return ((edges.length - 1) * sr) / (edges.at(-1) - edges[0])
          }
          const tones = [0, 1].map((ear) => [frequency(ear, 0.125, 0.5), frequency(ear, 4, 4.875)])
          // A saturating master can hide an unstable room return. Exercise
          // the unbounded wet bus in isolation at normal and extended decay.
          async function wetImpulse(rate, tail) {
            const room = new OfflineAudioContext(2, 4 * rate, rate)
            const nodes = audioNodes(room)
            const input = nodes.gain(1)
            const impulse = room.createBuffer(2, 128, rate)
            const configure = createReverb(
              nodes,
              input,
              room.destination,
              impulse,
              async () => impulse,
              new AbortController().signal,
            )
            configure({
              ...audioPresets.Falls,
              audioReverb: 100,
              audioDamping: 16000,
              audioLowCut: 0,
              audioRoom: 0,
              audioTail: tail,
              audioEarly: 100,
              audioDiffusion: 85,
            })
            const source = room.createBufferSource()
            source.buffer = room.createBuffer(2, 128, rate)
            for (const ch of [0, 1]) source.buffer.getChannelData(ch)[0] = 0.25
            source.connect(input)
            source.start(1)
            const signal = await room.startRendering()
            let peak = 0
            for (const ch of [0, 1]) {
              for (const sample of signal.getChannelData(ch)) peak = Math.max(peak, Math.abs(sample))
            }
            if (!(peak > 0 && peak < 1)) throw Error(`Unstable wet return ${peak} at ${rate} Hz, ${tail} s`)
            return peak
          }
          const wetPeaks = []
          for (const rate of [44100, 48000]) {
            for (const tail of [1.2, 4.2, 12]) wetPeaks.push(await wetImpulse(rate, tail))
          }
          // Feed a short low-frequency burst to the left channel only.
          // The late field must reach the other ear and decay for a full
          // minute without storing a minute-long convolution impulse.
          async function tailAt(rate) {
            const hall = new OfflineAudioContext(2, 68 * rate, rate)
            const nodes = audioNodes(hall)
            const roomSource = nodes.gain(1)
            const response = hall.createBuffer(2, 128, rate)
            for (const channel of [0, 1]) response.getChannelData(channel)[0] = 1
            const setRoom = createReverb(
              nodes,
              roomSource,
              hall.destination,
              response,
              async () => response,
              new AbortController().signal,
            )
            setRoom({ ...audioPresets.Falls, audioTail: 60, audioDiffusion: 91, audioDamping: 7300 })
            const strike = hall.createBufferSource()
            strike.buffer = hall.createBuffer(2, rate / 4, rate)
            const wave = strike.buffer.getChannelData(0)
            for (let i = 0; i < wave.length; i++) {
              wave[i] =
                0.5 * Math.sin((Math.PI * i) / wave.length) ** 2 * Math.sin((2 * Math.PI * 193 * i) / rate)
            }
            strike.connect(roomSource)
            strike.start(0.5)
            const field = await hall.startRendering()
            return [0, 1].map((ear) =>
              [3, 17, 32, 47, 62].map((t) => {
                const window = field.getChannelData(ear).subarray(t * rate, (t + 4) * rate)
                const energy = window.reduce((sum, sample) => sum + sample * sample, 0) / window.length
                return 10 * Math.log10(energy)
              }),
            )
          }
          const decay = [...(await tailAt(44100)), ...(await tailAt(48000))]
          return {
            levels,
            tones,
            decay,
            wetPeaks,
            voices,
            decoded,
            track,
            startup,
            trails,
            step,
            prevented,
            eqError: Math.max(...errors),
            meterPeaks,
            unity,
            isolate,
          }
        }, source)
        if (!offline) await testMixer(page)
        console.log({ offline, ...report, errors })
        assert.deepEqual(errors, [])
        assert.equal(report.decoded.length, files.length)
        assert.equal(report.track, 'live')
        for (const [name, leadL, leadR, replyL, replyR] of report.voices) {
          assert.ok(leadL > leadR && leadR > 1e-7, name)
          if (name === 'quiet') assert.ok(replyL < 1e-7 && replyR < 1e-7)
          else assert.ok(replyR > replyL && replyL > 1e-7, name)
        }
        const [[earlyL, lateL], [earlyR, lateR]] = report.tones
        assert.ok(earlyL > 110 && earlyL < 180 && lateL > 218 && lateL <= 220)
        assert.ok(Math.abs(earlyR - earlyL - 5) < 0.6 && Math.abs(lateR - lateL - 5) < 0.05)
        assert.ok(report.levels.carrier < 0.04)
        for (const windows of report.decay) {
          assert.ok(windows.every((x, i) => Number.isFinite(x) && x < (windows[i - 1] ?? 0)))
          const drop = windows[0] - windows.at(-1)
          assert.ok(drop > 48 && drop < 73, 'long tail drop ' + drop)
        }
        assert.ok(report.step > 0 && report.prevented)
        for (const [left, right] of report.meterPeaks.slice(0, 2)) assert.ok(left > 0.001 && right < 1e-5)
        assert.deepEqual(report.meterPeaks[2], [0, 0])
        const within = (actual, expected) =>
          assert.ok(
            actual.every((v, i) => Math.abs(v - expected[i]) < 1e-6),
            JSON.stringify({ actual, expected }),
          )
        for (const frame of report.unity) within(frame, [0.25, 0.125, 0.25, 0.125])
        for (const [i, frame] of report.isolate.entries()) {
          const { id } = mixerBuses[i]
          if (id === 'Falls') within(frame, [0.375, 0, 0, 0])
          else if (id === 'Field') within(frame, [0, 0, 0, 0.375])
          else if (id === 'Grains')
            within(frame, [0.25 * busGain(-6), 0.125 * busGain(-6), 0.25 * busGain(3), 0.125 * busGain(3)])
          else within(frame, [0, 0, 0, 0])
        }
        assert.ok(report.eqError < 0.03, 'EQ preview must agree with the rendered impulse')
        const [first, second, third, leak] = report.trails
        assert.ok(first > second && second > third && third > 1e-5 && leak < 1e-6)
        for (const [key, peak] of Object.entries(report.levels)) {
          if (['muted', 'muted solo', 'paused', 'ring · rest', 'cold'].includes(key)) assert.ok(peak < 1e-5, key)
          else assert.ok(peak > 0.001 && peak < 0.8, key)
        }
        await page.close()
      }
    } finally {
      await browser.close()
    }
  })
}
