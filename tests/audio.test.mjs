import { checkSidechain } from './sidechain-controls.mjs'
import { levelKeys, sourceLevels } from './source-levels.mjs'
import './grains.test.mjs'
import './audio-lifecycle.test.mjs'
import './tape.test.mjs'
import './tape-service.test.mjs'
import './cassette.test.mjs'
import './cassette-magnet.test.mjs'
import './cassette-preparation.test.mjs'
import './return-chains.test.mjs'
import './water-response.test.mjs'
import './converter.test.mjs'
import './reverb-tail.test.mjs'
import './valve-meters.test.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { wildlifeTests, renderWildlife } from './wildlife.mjs'
import { checkProbeAudio } from './probe-listen.mjs'
import { equalizerTests, checkEqualizer } from './equalizer.mjs'
import { checkChannelTone } from './channel-tone.mjs'
import { playbackTests, renderPlayback } from './audio-continuity.mjs'
import { litStyles } from '../build/styles.mjs'

const { outputFiles, metafile } = await build({
  metafile: true,
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/sound'
      export { soundLibrary } from './packages/waterfall-core/src/sim/sound-studio'
      export * from './packages/waterfall-core/src/sim/audio-design'
      export * from './packages/waterfall-core/src/sim/audio-playback'
      export { tapeSource } from './packages/waterfall-core/src/sim/tape-processor'
      export { processorSource } from './packages/waterfall-core/src/sim/glue-processor'
      export { watchMeter } from './packages/waterfall-core/src/sim/worklet-meter'
      export { PulseClock } from './packages/waterfall-core/src/sim/pulse-clock'
      export { faderCurves, moveFader, SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
      export { createRainmaker } from './packages/waterfall-core/src/sim/rainmaker'
      export { createSankyoku } from './packages/waterfall-core/src/sim/sankyoku'
      export * from './packages/waterfall-core/src/sim/audio-nodes'
      export * from './packages/waterfall-core/src/sim/analog'
      export * from './packages/waterfall-core/src/sim/analog-design'
      export {tapeRack} from './packages/waterfall-core/src/sim/tape'
      export * from './packages/waterfall-core/src/sim/soundscape'
      export * from './packages/waterfall-core/src/sim/wildlife'
      export * from './packages/waterfall-core/src/sim/fire-sound'
      export * from './packages/waterfall-core/src/sim/equalizer'
      export * from './packages/waterfall-core/src/sim/reverb'
      export * from './packages/waterfall-core/src/sim/reverb-impulses'
      export * from './packages/waterfall-core/src/sim/rhythm'
      export * from './packages/waterfall-core/src/sim/percussion'
      export * from './packages/waterfall-core/src/sim/break-score'
      export { arrival } from './packages/waterfall-core/src/sim/arrival'
      export * from './packages/waterfall-core/src/sim/mixer'
      export * from './packages/waterfall-core/src/sim/chant-score'
      export * from './packages/waterfall-core/src/sim/chant'
      export * from './packages/waterfall-core/src/sim/sequencer'
      export * from './packages/waterfall-core/src/sim/carrier'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  format: 'esm',
})
test('the sound engine loads without the scene catalog or Three.js', () => {
  const inputs = Object.keys(Object.values(metafile.outputs)[0].inputs)
  assert.deepEqual(inputs.filter(path => path === 'packages/waterfall-core/src/sim/settings.ts' || path === 'packages/waterfall-core/src/sim/macros.ts' || path.includes('/three/build/')), [])
})
const source = outputFiles[0].text
const model = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
// Apart from the sound, whose bundle is loaded many times into one page: the
// settings bring Three.js along, and it warns when it is there twice.
const settings = await build({ entryPoints: ['packages/waterfall-core/src/sim/settings.ts'], bundle: true, target: 'es2022', write: false, format: 'esm' })
const { defaults: sceneDefaults, controls: sceneControls } = await import('data:text/javascript;base64,' + Buffer.from(settings.outputFiles[0].text).toString('base64'))
playbackTests(model)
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

test('Ocean waves starts on its own strip, independent of water flow and the recording', () => {
  const s = studioPresets['Ocean waves']
  assert.equal(audioDefaults.audioNoiseMachine, 0)
  assert.equal(s.audioNoiseMachineColor, 3)
  assert.equal(s.audioResponse, 0)
  assert.deepEqual(mixerBuses.flatMap(strip => strip.sources).filter(key => s[key]), ['audioNoiseMachine'])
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

test('live meters share taps and expire on audio time, offline meters hold their last block until close', () => {
  const timers = new Set()
  const live = new Set()
  const tap = () => ({
    connect(node) { live.add(node) },
    disconnect(node) { assert.ok(live.delete(node), 'tap released once') },
  })
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    createChannelSplitter: () => ({ connect() {}, disconnect() {} }),
    createAnalyser: () => ({ getFloatTimeDomainData(samples) { samples.fill(0.5) } }),
    destination: {},
    createConstantSource: () => ({
      offset: { value: 1 },
      connect(output) { assert.equal(output, ctx.destination) },
      disconnect() {},
      start() {
        assert.equal(this.offset.value, 0)
        timers.add(this)
      },
      stop(at) {
        if (at === undefined) timers.delete(this)
        this.end = at
      },
    }),
  }
  const advance = (to) => {
    ctx.currentTime = to
    for (const timer of [...timers]) if (timer.end <= to) {
      timers.delete(timer)
      timer.onended?.()
    }
  }
  const bank = model.meterBank(ctx)
  const a = tap(), b = tap()
  const first = bank.get(a)
  bank.get(b)
  assert.equal(timers.size, 1)
  advance(0.6)
  assert.equal(bank.get(a), first)
  advance(0.75)
  assert.equal(live.size, 1)
  assert.equal(timers.size, 1)
  advance(1.5)
  assert.equal(live.size + timers.size, 0)
  assert.notEqual(bank.get(a), first)
  bank.release(a)
  assert.equal(live.size, 0, 'a retired processor releases its meter before the idle deadline')
  bank.clear()
  assert.equal(live.size + timers.size, 0)

  const offline = model.meterBank(Object.assign(ctx, { startRendering() {} }))
  const held = offline.get(a)
  advance(90)
  assert.equal(offline.get(a), held)
  assert.deepEqual(held.peaks(), [0.5, 0.5])
  offline.clear()
  assert.equal(live.size + timers.size, 0)
})

test('a stopped player refuses unsupported strip feeds before caching them for playback', () => {
  const player = new FallsAudio()
  const feeds = { Drums: { bus: 'Field', stage: 'post' } }
  const modes = { TapeA: 'pre', TapeB: 'legacy' }
  assert.throws(() => player.submix({}, undefined, feeds), /Strip inputs require strip outputs/)
  assert.throws(() => player.submix({}, modes), /Pre sends require strip outputs/)
  player.patchSources = strips => strips
  player.submix({}, modes, feeds)
  assert.throws(() => player.submix({ Drums: 'Field' }, modes, feeds), /cycle/)
  assert.equal(player.context, undefined)
})

test('every audio strip pair permits a single tap, rejects duplicates and prevents feedback', () => {
  const {checkedStripFeeds,checkedSubmix,stripReaches}=model
  for (const {id:from} of mixerBuses) for (const {id:to} of mixerBuses) {
    const tap = { [to]: {bus:from, stage:'post'} }
    if (from===to) {
      assert.throws(()=>checkedStripFeeds(tap,{}),/cycle/)
      assert.throws(()=>checkedSubmix({[from]:to}),/cycle/)
      continue
    }
    const paths=checkedSubmix({[from]:to})
    assert.throws(()=>checkedStripFeeds(tap,paths),/already receives/)
    assert.throws(()=>checkedStripFeeds(tap,{[to]:from}),/cycle/)
    for (const stage of ['pre','post','mixer']) {
      tap[to].stage=stage
      const feeds=checkedStripFeeds(tap,{})
      assert.deepEqual(feeds,tap)
      assert.ok(Object.isFrozen(feeds[to]))
      assert.equal(stripReaches({},feeds,from,to),true)
      assert.equal(stripReaches({},feeds,to,from),false)
    }
  }
})

test('mixed audio subscriptions and submixes catch cycles across the full bank in either insertion order',()=>{
  const {checkedStripFeeds,checkedSubmix,stripReaches}=model
  const paths={}, taps=[]
  const ids=mixerBuses.map(({id})=>id)
  for(let i=1;i<ids.length;i++){
    if(i%2) paths[ids[i-1]]=ids[i]
    else taps.push([ids[i],{bus:ids[i-1],stage:'pre'}])
  }
  for(const order of [taps,taps.slice().reverse()]){
    const feeds=checkedStripFeeds(Object.fromEntries(order),checkedSubmix(paths))
    assert.ok(stripReaches(paths,feeds,ids[0],ids.at(-1)))
    assert.throws(()=>checkedStripFeeds(feeds,{...paths,[ids.at(-1)]:ids[0]}),/cycle/)
    assert.throws(()=>checkedStripFeeds({...feeds,[ids[0]]:{bus:ids.at(-1),stage:'mixer'}},paths),/cycle/)
  }
})

test('mixer defaults preserve the full stereo mix and every source belongs to a single strip', () => {
  const sources = mixerBuses.flatMap(({ sources }) => sources)
  assert.equal(sources.length, new Set(sources).size)
  for (const key of sources) assert.ok(key in audioControls)
  assert.deepEqual(mixerBuses.map(({ id }) => id), [
    'Falls', 'Field', 'Birds', 'Crickets', 'Grains', 'Drone', 'Choir', 'Bells', 'Metal',
    'Drums', 'Rings', 'Chant', 'Synth', 'Carrier', 'Fire', 'Steel', 'Didgeridoo', 'Spirit', 'Tekher', 'Rainmaker', 'Sankyoku',
    'Apollo', 'Scripture', 'Brin', 'City', 'Infinity', 'PanFord', 'Wf2080', 'Wf33', 'LeakyPipe', 'NoiseMachine',
  ])
  assert.equal(mixerKeys.length, mixerBuses.length * 14)
  for (const key of mixerKeys) {
    assert.equal(audioDefaults[key], mixerDefaults[key])
    if (/TapeA$/.test(key)) assert.equal(audioDefaults[key], -60)
    else if (/TapeB$/.test(key)) assert.equal(audioDefaults[key], key === 'audioMixPanFordTapeB' ? -60 : key === 'audioMixWf2080TapeB' ? 3 : key === 'audioMixWf33TapeB' ? 0 : -6)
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
    for (const key of model.drumVelocityKeys) assert.equal(patch[key], undefined)
    assert.ok(Object.hasOwn(patch, 'audioTempo') && Object.hasOwn(patch, 'audioSwing'))
    assert.ok(Object.hasOwn(patch, 'audioBeat') && Object.hasOwn(patch, 'audioBreakPattern'))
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
    assert.equal(Object.keys(recipes.Flat).length, (bus === 'audio' ? 11 : 9) + 2 * model.bands.length * (model.bandFields.length + (bus === 'audio' ? model.movingFields.length : 0)))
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
    assert.ok(rooms[patch.audioRoom].model || rooms[patch.audioRoom].program)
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

test('the shortened reactor hall keeps the level and stretch of the whole recording', async () => {
  const { shortenedLevel } = model
  const hall = rooms.find(room => room.recorded)
  assert.equal(hall.name, 'R1 Reactor Hall')
  const file = await readFile('packages/waterfall-core/public/' + hall.file)
  const bytesPerSecond = file.readUInt32LE(28)
  assert.equal((file.length - 44) / bytesPerSecond, 7)
  assert.equal(shortenedLevel(undefined, 100, 2), 1)
  // A convolver plays a room at the root of its energy over its length.
  // Both files hold the same energy, so undo the shorter length exactly.
  for (const [size, before, now] of [[50, 10.14, 3.5], [100, 20.28, 7], [200, 20.28, 12]])
    assert.ok(Math.abs(shortenedLevel(hall.recorded, size, now) - Math.sqrt(before / now)) < 1e-12)
})

test('listening to one channel lasts through a blend of two scenes with the same sound', () => {
  const heard = []
  const desk = Object.create(model.SoundMixer.prototype)
  Object.assign(desk, {
    active: 0, voices: [{ monitor: (id) => heard.push(id) }, undefined],
    ctx: { currentTime: 3 }, changes: [],
  })
  const same = { ...sceneDefaults }
  const mix = (b, audioProgress = 0.4) => ({
    side: 'A', reverse: false, position: 0.4, audioProgress,
    shown: (side) => ({ settings: side === 'A' ? same : b }),
  })
  const stop = desk.monitor('Birds')
  for (let i = 0; i < 3; i++) desk.scrub(mix({ ...same, hue: same.hue + 20 }))
  desk.transition(same, { mode: 'Soft morph', target: { ...same }, progress: 0.5, complete: false })
  assert.deepEqual(heard, ['Birds'])
  stop()
  assert.deepEqual(heard, ['Birds', undefined])
  desk.monitor('Birds')
  const other = { ...same, audioRoar: same.audioRoar + 10 }
  desk.scrub(mix(other, 0))
  assert.deepEqual(heard.slice(2), ['Birds'], 'a picture layer that keeps the base sound preserves the monitor')
  desk.scrub(mix(other))
  assert.deepEqual(heard.slice(2), ['Birds', undefined], 'another sound ends it')
  assert.deepEqual(desk.changes, [{ time: 3, action: 'ab', active: 0, progress: .4 }])
})

test('matching A/B decks inspect assigned routes and split on the first audio edit', () => {
  const desk = Object.create(model.SoundMixer.prototype)
  Object.assign(desk, { active: 0, ctx: { currentTime: 3 }, changes: [] })
  let emptyRoutes = 0, insertReads = 0
  const a = { ...sceneDefaults }
  const routes = { hue: 1, audioFxMasterPredelay: 1, audioFxBirdsReverbMix: 0 }
  const b = { ...a, routes: new Proxy(routes, {
    get(target, key) {
      if (key.startsWith('audioFx') && !(key in target)) emptyRoutes++
      return target[key]
    },
  }) }
  Object.defineProperty(b, 'audioFxBirdsReverbMix', {
    get() { insertReads++; return a.audioFxBirdsReverbMix },
  })
  const mix = {
    side: 'A', reverse: false, audioProgress: .4,
    shown: side => ({ settings: side === 'A' ? a : b }),
  }
  desk.scrub(mix)
  assert.equal(desk.passage, undefined, 'picture and shared Master routes keep one deck')
  assert.equal(emptyRoutes, 0)
  assert.equal(insertReads, 1)
  routes.audioFxBirdsReverbMix = 16
  desk.scrub(mix)
  assert.equal(desk.passage?.kind, 'ab')
  desk.cancelTransition()
  routes.audioFxBirdsReverbMix = 0
  b.audioRoar++
  desk.scrub(mix)
  assert.equal(desk.passage?.kind, 'ab')
  assert.equal(insertReads, 1, 'the route and instrument edits each skip the insert scan')
})

test('a failed volume refresh on an outgoing scene leaves the cut queued for retry', () => {
  const desk = Object.create(model.SoundMixer.prototype)
  Object.assign(desk, {
    active: 0, ctx: { currentTime: 3 }, changes: [], beginnings: new Map(), heldPads: new Map(),
    strained() { throw Error('stalled device') },
  })
  const target = { ...sceneDefaults, audioRoar: sceneDefaults.audioRoar + 1 }
  desk.jump(sceneDefaults, target)
  assert.equal(desk.changingScene, true)
  assert.throws(() => desk.updateScene({ ...sceneDefaults, audioLevel: 12 }, 3, undefined, undefined, true), /stalled device/)
  assert.equal(desk.changingScene, true)
  assert.equal(desk.passage.to, target)
})

test('the mixer builds both crossfade curves with one quarter sine and preserves every weight', t => {
  const expected = [true, false].map(reverse => Float32Array.from({ length: 2049 }, (_, i) => {
    const p = Math.max(0, i / 1024 - 1)
    return Math.sin((reverse ? 1 - p : p) * Math.PI / 2)
  }))
  const sin = t.mock.method(Math, 'sin')
  assert.deepEqual(model.faderCurves(), expected)
  assert.equal(sin.mock.callCount(), 1025)
})

test('a blend glides its crossfader and only a cut restarts it', () => {
  const calls = []
  const position = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]) })
  for (let i = 1; i <= 60; i++) model.moveFader(position, i / 60, (i - 1) / 60, i / 60, 0.045)
  model.moveFader(position, 1.02, 59 / 60, 1, 0.055)
  assert.equal(calls.length, 61)
  assert.ok(calls.every(([name]) => name === 'setTargetAtTime'))
  // The closing deck must be 60 dB down when it is released 12 ms after.
  assert.ok(Math.exp(-0.067 / calls.at(-1)[3]) < 0.001)
  calls.length = 0
  model.moveFader(position, 2, 1, 0, 0.22)
  assert.deepEqual(calls, [
    ['cancelScheduledValues', 2], ['setValueAtTime', 1, 2], ['linearRampToValueAtTime', 0, 2.22],
  ])
})

test('synthetic stereo spaces have bounded energy and distinct plate, outdoor and nonlinear envelopes', async () => {
  assert.equal(rooms.filter(room => !room.program).length, 20)
  assert.deepEqual(
    rooms.slice(0, 5).map((room) => room.file),
    ['', 'audio/forest.wav', 'audio/hall.wav', 'audio/reactor.wav', 'audio/church.wav'],
  )
  const power = (a) => a.reduce((sum, x) => sum + x * x, 0)
  const results = new Set()
  for (const room of rooms.slice(5).filter(room => !room.program)) {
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
  assert.equal(results.size, 15)
})

test('Environments loops through eight complete mixes, keeping listener volume through every morph', async () => {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export * from './packages/waterfall-core/src/sim/tours'
        export { morph } from './packages/waterfall-core/src/sim/slides'
        export { modulate } from './packages/waterfall-core/src/sim/modulation'
        export { validateSettings } from './packages/waterfall-core/src/sim/config'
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
    // A stop can replace a preset's wiring. Reconnecting it later must not
    // silently restore a source from the original scene.
    for (const key of Object.keys(c.settings.chainLanes))
      assert.ok(c.settings.routes[key] & 16, c.scene + ' disconnected sidechain ' + key)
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

test('distant calls follow a key change across the octave boundary at 117.5 Hz', () => {
  for (const root of [110, 130]) {
    const ratio = 2 ** ((root < 117.5 ? 3 : -3) / 12)
    const original = callPhrase(root, () => 0.2)
    const shifted = callPhrase(root * ratio, () => 0.2, root)
    for (const [i, note] of shifted.entries()) assert.ok(Math.abs(note.start / original[i].start - ratio) < 1e-9)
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

test('closing the shared sound library skips late decodes and loop assembly', async t => {
  const old = globalThis.document
  globalThis.document = { getElementById: () => undefined }
  t.after(() => {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  })
  let bytes
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: () => bytes }))
  for (const phase of ['read', 'decode', 'playing']) {
    let calls = 0, joins = 0, finish
    const wait = new Promise(resolve => { finish = resolve })
    bytes = phase === 'read' ? wait : Promise.resolve(new ArrayBuffer(8))
    const ctx = {
      sampleRate: 8000,
      createBuffer(numberOfChannels, length, sampleRate) {
        const tracks = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
        return { numberOfChannels, length, sampleRate, getChannelData: i => tracks[i] }
      },
      async decodeAudioData() {
        calls++
        if (phase === 'decode') await wait
        const buffer = ctx.createBuffer(2, 16000, 8000), get = buffer.getChannelData
        buffer.getChannelData = i => { joins++; return get(i) }
        return buffer
      },
    }
    const library = model.soundLibrary(ctx)
    const result = library.recording
    await new Promise(resolve => setImmediate(resolve))
    if (phase !== 'playing') library.close()
    finish(new ArrayBuffer(8))
    const clip = await result
    assert.equal(calls, phase === 'read' ? 0 : 1)
    assert.equal(joins, phase === 'playing' ? 2 : 0)
    assert.equal(!!clip, phase === 'playing')
    if (phase === 'playing') library.close()
  }
})

test('a short quad recording computes the loop fade once per frame and preserves each channel', t => {
  const tracks = Array.from({ length: 4 }, (_, c) =>
    Float32Array.from({ length: 33 }, (_, i) => (i - 10 * c) / 32))
  const expected = tracks.map(samples => {
    const copy = samples.slice()
    for (let i = 0; i < 8; i++) {
      const theta = i * Math.PI / 16
      copy[25 + i] = samples[25 + i] * Math.cos(theta) + samples[i] * Math.sin(theta)
    }
    return copy
  })
  const cos = t.mock.method(Math, 'cos')
  const sin = t.mock.method(Math, 'sin')
  const start = joinLoop({ length: 33, sampleRate: 48000, numberOfChannels: 4, getChannelData: c => tracks[c] })
  assert.equal(start, 8 / 48000)
  assert.deepEqual(tracks, expected)
  assert.equal(cos.mock.callCount(), 8)
  assert.equal(sin.mock.callCount(), 8)
})

const files = [...rooms.map(({ file }) => file).filter(Boolean), 'audio/water.wav']
test('bundled field recording and measured spaces have stereo WAVE headers', async () => {
  for (const path of files) {
    const data = await readFile('packages/waterfall-core/public/' + path)
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')
    assert.equal(data.readUInt16LE(22), 2)
    assert.ok(data.length > 100000)
  }
})

// Drive the shipped Lit window and controls in isolation. Keep browser access
// to the real audio graph independent of GPU availability and scene timing.
async function testMixer(page, context, preflight = false) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './packages/waterfall-core/src/ui/studio-window'
        import './packages/waterfall-core/src/ui/mixer'
        import { defaults } from './packages/waterfall-core/src/sim/settings'
        import { validateSettings } from './packages/waterfall-core/src/sim/config'
        import { editMapping } from './packages/waterfall-core/src/sim/modulation'
        import { FallsAudio } from './packages/waterfall-core/src/sim/sound'
        import { effectOrder } from './packages/waterfall-core/src/sim/effect-chains'
        import { channelIds } from './packages/waterfall-core/src/sim/insert-design'
        const audio = new FallsAudio()
        const frame = document.createElement('studio-window')
        frame.id = 'mixer'
        frame.heading = 'Channel mixer'
        const studio = document.createElement('sound-mixer')
        studio.showAll = true
        studio.audioState = audio.state
        studio.scene = {}
        studio.addEventListener('rhythm-clock', e => e.detail(() => audio.readTick() ?? 0))
        studio.addEventListener('get-audio', e => e.detail(audio))
        const saved = sessionStorage.getItem('console')
        studio.base = studio.settings = saved ? validateSettings(JSON.parse(saved)) :
          { ...defaults, audioLevel: 23, birds: 0,
            effectChains:Object.fromEntries([...channelIds,'Master'].map(id=>[id, effectOrder(defaults,id)])) }
        studio.writes = []
        function update() {
          audio.update(14, 4, studio.paused, studio.settings)
        }
        function tune(detail) {
          studio.writes.push(detail)
          studio.settings = studio.base = { ...studio.base, ...detail }
          update()
        }
        frame.addEventListener('tune', ({detail}) => tune(detail))
        studio.addEventListener('route-amount', ({detail}) => tune(editMapping(studio.base, detail)))
        studio.addEventListener('map-lfo', ({detail:{key, bit}}) => {
          const routes = { ...studio.base.routes }
          const mask = (routes[key] ?? 0) ^ bit
          if (mask) routes[key] = mask
          else delete routes[key]
          tune({ routes })
        })
        studio.addEventListener('toggle-audio', async () => {
          const pending = audio.toggle()
          studio.audioState = audio.state
          await pending
          studio.audioState = audio.state
          studio.sampleRate = audio.sampleRate
          studio.reader = audio.enabled ? audio.meterLevels : undefined
          update()
        })
        studio.peaks = audio.meterLevels
        const timer = setInterval(() => { if (audio.enabled) update() }, 40)
        addEventListener('pagehide', () => { clearInterval(timer); audio.close() })
        frame.append(studio)
        document.body.append(frame)
      `,
    },
    bundle: true,
    write: false,
    target: 'es2022',
    loader: { '.bin': 'binary', '.webp': 'dataurl', '.wgsl': 'text' },
    plugins: [litStyles],
  })
  page.setDefaultTimeout(5000)
  const open = async () => {
    await page.goto('https://cascade.test/')
    await page.addStyleTag({ content: `
      body { background:#101b23; --aqua:#62eed8; --tint:190 34%; --sheen:.16;
        --opacity:.92; --blur:12px; --rim:.26; --radius:12px; }
    ` })
    await page.addScriptTag({ content: outputFiles[0].text })
  }
  const mixer = page.locator('sound-mixer')
  const role = (type, name) => mixer.getByRole(type, { name, exact: true })
  const button = (name) => role('button', name)
  const click = (name) => /^(Mute|Solo) /.test(name)
    ? mixer.locator('.console').getByRole('button',{name,exact:true}).click()
    : button(name).click()
  const menu = (name) => role('combobox', name)
  const select = (name, option) => menu(name).selectOption(option)
  const slider = (name) => role('slider', name)
  const power = (name) => role('switch', name)
  const strip = (id) => mixer.locator('.console mix-strip[track="' + id + '"]')
  const read = (key) => mixer.evaluate((el, k) => el.settings[k], key)
  const writes = () => mixer.evaluate((el) => el.writes.length)
  const racks = mixer.locator('.editor')
  const row = device => racks.locator('rack-device[data-device="'+device+'"]')
  let editor = row('Source')
  const viewport = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  const screenshot = (name) => page.screenshot({ path: '.cache/console-' + name + '.jpg', quality: 90, animations: 'disabled' })
  const visit = async (id, device) => {
    const before = await writes()
    editor = row(device)
    if(await strip(id).locator('.owner').getAttribute('aria-pressed')!=='true')
      await strip(id).locator('.owner').click()
    await editor.waitFor()
    if(await editor.evaluate(el=>el.folded)) await editor.locator('header h3').first().dblclick()
    await editor.evaluate(el=>el.scrollIntoView({block:'start'}))
    if (device==='EQ') await editor.locator('eq-studio').evaluate(el=>el.revealPlot())
    assert.equal(await strip(id).locator('.owner').getAttribute('aria-pressed'), 'true')
    // Every visit starts here, before an analyser reads a single sample.
    // The EQ, Glue and Tape inserts each have a second child for their
    // vintage stage. An editor left over from the last channel can look
    // right and still write the other strip, so check both addresses.
    const fixed = { Source: 'sound-studio', Echo: 'echo-device', ReturnReverb: 'reverb-device', Stereoizer: 'stereoizer-device', Limiter: 'limiter-device' }
    const primary = { EQ: 'eq-studio', Glue: 'master-compressor', Tape: 'tape-studio' }[device]
    const mounted = await editor.evaluate(el => ({
      owner: el.track,
      panels: Array.from(el.children, child => child.localName),
      pair: el.children.length === 2 ? [el.children[0].track, el.children[1].track, el.children[1].effect] : [],
    }))
    assert.deepEqual(mounted, {
      owner: id,
      panels: primary ? [primary, 'vintage-panel'] : [fixed[device]],
      pair: primary ? [id, id, device] : [],
    }, id + ' · ' + device)
    assert.ok(await editor.isVisible())
    assert.equal(await writes(), before, 'Navigation must never write settings · '+id+' '+device+' '+JSON.stringify(await mixer.evaluate(el=>el.writes.at(-1)??null)).slice(0,80))
  }
  const exact = async (label, value, key = 'Enter') => {
    const trigger={ name:'Edit value · ' + label,exact:true }
    const target = await editor.getByRole('button',trigger).count() ? editor
      : await racks.getByRole('button',trigger).count() ? racks : mixer
    await target.getByRole('button',trigger).click()
    const field = target.getByRole('textbox',{name:'Exact value · ' + label, exact:true})
    await field.fill(String(value))
    await field.press(key)
  }
  const mapSideGain = async () => {
    await visit('Chant', 'EQ')
    await select('EQ band', '2')
    await exact('Gain', 5)
    await select('EQ mode', '1')
    await click('Edit Side')
    await exact('Gain', -3)
    const key = 'audioFxChantEqSideCGain'
    const previous = await writes()
    const route = button('LFO A · Gain')
    await route.press('ArrowDown')
    assert.equal(await writes(), previous)
    await slider('LFO A amount · Gain').press('Home')
    await mixer.getByRole('checkbox', { name: /Map range/ }).check()
    // Relative modulation keeps its old travel. A new mapping spans the full dial.
    const { min, max } = (await read('routeRanges'))[key][1]
    assert.deepEqual([min, max], sceneControls[key].slice(1, 3), key)
    await page.keyboard.press('Escape')
    assert.equal((await read('routeAmounts'))[key][1], -1)
    assert.ok(await route.evaluate(el => el.matches(':focus')))
    return { key, route }
  }
  if (preflight) {
    await viewport(1440, 900)
    await open()
    for (const track of ['Falls', 'Chant']) {
      for (const device of ['Source', 'Tape', 'EQ', 'Glue']) await visit(track, device)
    }
    await visit('Master', 'Limiter')
    await mapSideGain()
    assert.equal(await power('Master audio').getAttribute('aria-checked'), 'false')
    return
  }
  const apply = async (subject, name) => {
    const before = await writes()
    const label = subject + ' preset'
    await select(label, { label: name })
    const commit = button('Apply ' + label)
    assert.equal(await commit.count(),0,'Devices recall presets directly')
    await select(label,{label:name})
    assert.equal(await writes(), before + 1, 'Atomic application of ' + name)
    assert.equal(await menu(label).inputValue(), name)
  }
  const layout = async () => {
    const overflow = await mixer.locator('mix-strip,.editor,.rack,header').evaluateAll((nodes) =>
      nodes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => ({
        name: el.getAttribute('aria-label') ?? el.className, actual: el.scrollWidth, width: el.clientWidth,
      })),
    )
    assert.deepEqual(overflow, [])
  }

  const settings = () => mixer.evaluate((el) => el.base)
  const sameSettings = async (expected) => {
    const actual = await settings()
    const keys = new Set([...Object.keys(expected), ...Object.keys(actual)])
    for (const key of keys) assert.deepEqual(actual[key], expected[key], key)
  }
  const lastEdit = () => mixer.evaluate((el) => el.writes.at(-1))
  const journey = (name, run) => context.test(name, async () => {
    await viewport(1440, 900)
    await open()
    try {
      await run()
    } catch (error) {
      // A busy page can also time out while capturing the failure.
      // Keep the original interaction or audio assertion in the report.
      await screenshot(`failure-${name.split(' ')[0]}`).catch(failure => context.diagnostic(String(failure)))
      throw error
    } finally {
      await page.evaluate(() => sessionStorage.removeItem('console'))
    }
  })

  await journey('EQ edits reach the output on both source and Master', async () => {
    const { checkEqAudio } = await import('./eq-audio.mjs')
    await checkEqAudio({ mixer, visit, power, click, slider, select, exact })
  })

  await journey('Channel racks expose the full signal chain and selection stays silent', async () => {
    const consoleStrips = mixer.locator('.console:has(> .channels)')
    const stereo = consoleStrips.locator('mix-strip')
    assert.equal(await stereo.count(), mixerBuses.length + 3)
    assert.equal(await stereo.getByRole('meter').count(), (mixerBuses.length + 3) * 2)
    const haptics = consoleStrips.getByRole('group', { name: 'Haptics channel', exact: true })
    assert.equal(await haptics.getByRole('meter', { name: 'Haptic output intensity', exact: true }).count(), 1)
    assert.equal(await power('Master audio').getAttribute('aria-checked'), 'false')
    await visit('Falls', 'Source')
    await screenshot('desktop')
    const master = strip('Master')
    const position = await master.boundingBox()
    for (const { id, name, sources } of mixerBuses) {
      await visit(id, 'Source')
      assert.equal(await editor.getAttribute('aria-label'), name + ' · Source')
      await click('Select ' + name + ' channel')
      await click('Select ' + name + ' channel')
      assert.deepEqual(await racks.locator('rack-device').evaluateAll(nodes=>nodes.map(el=>el.dataset.device)), ['Source','Tape','EQ','Glue'])
      assert.equal(await writes(), 0)
      assert.deepEqual(await master.boundingBox(), position)
      const levels = await levelKeys(sourceLevels(editor))
      assert.deepEqual(
        levels.filter((key) => sources.includes(key)).sort(),
        [...sources].sort(),
        name + ' needs one editor for every source level',
      )
    }
    await visit('Chant', 'EQ')
    await click('Select Chant channel')
    assert.equal(await editor.getAttribute('aria-label'),'Chant · Equalizer')
    assert.equal(await menu('Device').count()+await menu('Channel').count(),0)
    assert.equal(await mixer.locator('strip-eq').count(),0)
    assert.equal(await writes(), 0)
    assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
    await layout()
  })

  await journey('Folded headers show each processor output and stop sampling while paused', async () => {
    await (await import('./rack-levels.mjs')).checkRackHeaders(mixer)
    assert.equal(await writes(), 0)
  })

  await journey('Rack folds and scroll stay local and expanding an EQ reveals the graph', async () => {
    const painted = () => page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await visit('Chant', 'EQ')
    await painted()
    const eq = row('EQ')
    const face = eq.locator('#face').first()
    const before = await writes()
    await eq.locator('header h3').first().dblclick()
    await painted()
    assert.ok(await face.isHidden())
    await racks.evaluate(el => { el.scrollTop = 131 })
    const top = await racks.evaluate(el => el.scrollTop)
    assert.ok(top > 0)
    await strip('TapeA').locator('.owner').click()
    await painted()
    assert.ok(await face.isVisible())
    await strip('Chant').locator('.owner').click()
    await painted()
    assert.ok(await face.isHidden())
    assert.ok(Math.abs(await racks.evaluate(el => el.scrollTop) - top) < 2)
    await visit('Chant','EQ')
    await painted()
    assert.ok(await face.isVisible())
    const { visiblePlot } = await import('./eq-audio.mjs')
    assert.ok(await visiblePlot(eq), 'Reopening the rack must show the whole EQ graph')
    assert.equal(await writes(), before)
  })

  await journey('Echo, reverb and limiting sit on independent fixed paths', async () => {
    const order = () => racks.locator('rack-device').evaluateAll(nodes => nodes.map(el => el.dataset.device))
    const positions = async () => Promise.all(['TapeA','TapeB','Master'].map(async id => (await strip(id).boundingBox()).x))
    const pinned = await positions()
    await visit('Sankyoku','Source')
    assert.deepEqual(await positions(),pinned)
    const original = await settings()
    await visit('TapeA','Echo')
    assert.deepEqual(await order(),['Echo','Tape','EQ','Glue'])
    await apply('Return A Echo','Ping pong')
    assert.equal(await read('audioReturnEchoFeedback'),67)
    await power('Echo').click()
    assert.equal(await read('audioReturnEchoBypass'),1)
    assert.equal(await read('audioTapeAHeadBypass'),0)
    await visit('TapeB','ReturnReverb')
    assert.deepEqual(await order(),['ReturnReverb','Tape','EQ','Glue'])
    await power('Reverb').click()
    assert.equal(await read('audioReturnReverbBypass'),1)
    assert.equal(await read('audioTapeBHeadBypass'),1)
    await visit('Master','Stereoizer')
    assert.equal(await read('audioImageBypass'), 1)
    await power('Stereoizer').click()
    await exact('Width', 200)
    assert.equal(await read('audioImageWidth'), 200)
    await power('Stereoizer').click()
    assert.equal(await read('audioImageBypass'), 1)
    await visit('Master','Limiter')
    assert.deepEqual(await order(),['Tape','EQ','Glue','Converter','Stereoizer','Limiter'])
    await apply('Master limiter','Peak guard')
    assert.equal(await read('audioLimiterCeiling'),-6)
    assert.equal(await read('audioLimiterBypass'),0)
    await power('Limiter').click()
    assert.equal(await read('audioLimiterBypass'),1)
    await visit('TapeA','Echo')
    assert.equal(await read('audioReturnEchoFeedback'),67)
    await click('Reset Return A strip')
    assert.equal(await read('audioReturnEchoFeedback'),original.audioReturnEchoFeedback)
    assert.equal(await read('audioReturnEchoBypass'),original.audioReturnEchoBypass)
    assert.equal(await read('audioReturnReverbBypass'),1)
    assert.equal(await read('audioLimiterCeiling'),-6)
    assert.equal(await read('audioLevel'),original.audioLevel)
    assert.equal(await mixer.evaluate(el => el.audioState),'off')
  })

  await journey('Strips preserve exact gain, mute, solo and balance through navigation and Undo', async () => {
    const falls = strip('Falls')
    await visit('Falls', 'EQ')
    await select('EQ band', '2')
    await slider('Gain').press('ArrowUp')
    assert.equal(await read('audioMixFallsMid'), 0.1)
    await power('EQ').click()
    assert.equal(await read('audioMixFallsBypass'), 1)
    assert.equal(await read('audioMixFallsMid'), 0.1)
    await apply('Falls EQ', 'Flat')
    assert.equal(await read('audioMixFallsMid'), 0)
    assert.equal(await read('audioMixFallsBypass'), 0)
    const dry = falls.getByRole('slider',{name:'Falls · Dry gain'})
    await dry.press('ArrowLeft')
    assert.equal(await read('audioMixFallsDry'), -0.1)
    await slider('Falls · Pan').press('Home')
    assert.equal(await read('audioMixFallsPan'), -100)
    await falls.getByRole('slider', { name: 'Falls · Return B send', exact: true }).press('Home')
    assert.equal(await racks.getByRole('slider', { name: 'Falls · Return B send', exact: true }).inputValue(), '-60')
    assert.equal(await read('audioMixFallsTapeB'), -60)
    await click('Solo Falls')
    assert.equal(await strip('Field').locator('.status').innerText(), 'Other solo')
    await click('Solo Choir')
    await click('Mute Choir')
    await apply('Sound', 'Dawn canopy')
    assert.equal(await read('audioMixFallsSolo'), 1)
    assert.equal(await read('audioMixFallsPan'), -100)
    assert.equal(await read('audioMixChoirMute'), 1)
    const before = await settings()
    await apply('Sound', 'Wide valley')
    assert.deepEqual(await lastEdit(), mixerPresets['Wide valley'])
    assert.equal(await read('audioMixFallsPan'), -42)
    assert.equal(await read('audioMixChoirMute'), 1)
    await visit('Choir', 'Source')
    await click('Undo change')
    await sameSettings(before)
    await click('Clear mutes')
    assert.equal(await read('audioMixChoirMute'), 0)
    assert.equal(await read('audioMixChoirSolo'), 1)
    await click('Clear solos')
    assert.equal(await read('audioMixChoirSolo'), 0)
    await mixer.getByRole('slider', { name: /Breath choir/ }).press('Home')
    assert.equal(await read('audioChoir'), 0)
    await apply('Sound', 'Reset strips and returns')
    const reset = await settings()
    for (const key of mixerKeys) assert.equal(reset[key], mixerDefaults[key], key)
    assert.equal(await falls.getByRole('button', {name: 'Solo Falls'}).getAttribute('aria-pressed'), 'false')
    await mixer.evaluate((el) => { el.reader = () => [0.5, 0.125] })
    const peak = (ear) => role('meter', 'Master ' + ear + ' peak')
    await mixer.locator('[aria-valuenow="-6.0"]').first().waitFor()
    assert.equal(await peak('left').getAttribute('aria-valuenow'), '-6.0')
    assert.equal(await peak('right').getAttribute('aria-valuenow'), '-18.1')
    await mixer.evaluate((el) => { el.reader = undefined })
    assert.equal(await peak('left').getAttribute('aria-valuenow'), '-60.0')
    await layout()
  })

  await journey('Sources restore multiple levels, preserve the picture and separate rhythm from kit', async () => {
    await viewport(390, 844)
    await visit('Fire', 'Source')
    await slider('Timber pops').press('ArrowRight')
    assert.equal(await read('audioTimber'), 1)
    await click('Solo FireSound')
    assert.equal(await read('audioMixFireSolo'), 1)
    await click('Clear solos')
    assert.equal(await read('audioMixFireSolo'), 0)
    await apply('Fire sounds', 'Pine logs')
    const fire = ['audioFlame', 'audioTimber', 'audioEmbers']
    const levels = await Promise.all(fire.map(read))
    assert.ok(levels.every((value) => value > 0))
    // Model a frame from a live modulation without editing the authored levels.
    await mixer.evaluate((el) => { el.settings = { ...el.base, audioTimber: 99 } })
    await power('FireSound source').click()
    assert.deepEqual(await Promise.all(fire.map(read)), [0, 0, 0])
    await visit('Birds', 'Source')
    assert.equal(await power('FireSound source').count(), 0)
    await visit('Fire', 'Source')
    await power('FireSound source').click()
    assert.deepEqual(await Promise.all(fire.map(read)), levels)
    await visit('Fire', 'Source')
    await apply('Fire sounds', 'Cold hearth')
    assert.deepEqual(await Promise.all(fire.map(read)), [0, 0, 0])
    await visit('Birds', 'Source')
    assert.equal(await read('birds'), 0)
    assert.equal(await read('audioMacawStrike'), 0)
    await visit('Rings', 'Source')
    await apply('Beat', 'Star map')
    assert.equal(await read('audioRing2Rotation'), 9)
    const ring = slider('Ring 2 phase')
    await ring.press('ArrowRight')
    assert.equal(await read('audioRing2Rotation'), 10)
    await ring.press('Home')
    assert.equal(await read('audioRing2Rotation'), 0)
    await select('Instrument on ring 2', { label: '3 · Rim' })
    assert.equal(await read('audioRing2Voice'), 3)
    await power('Rings source').click()
    assert.equal(await read('audioEuclid'), 0)
    await power('Rings source').click()
    assert.equal(await read('audioEuclid'), beatPresets['Star map'].audioEuclid)
    await visit('Drums', 'Source')
    const keep = ['audioTempo', 'audioSwing', 'audioBeat', 'audioPulse', 'audioMixDrumsMute']
    // The first sound wakes a silent kit. The next one keeps a level set by hand.
    const quiet = await settings()
    assert.equal(quiet.audioBeat, 0)
    await apply('Drum kit', 'Air brake')
    assert.equal(await read('audioBeat'), model.arrival(quiet, 'audioBeat', 'Air brake'))
    await exact('Drum level', 47)
    assert.equal(await read('audioBeat'), 47)
    const beforeKit = await Promise.all(keep.map(read))
    await apply('Drum kit', 'Cut paper')
    assert.deepEqual(await Promise.all(keep.map(read)), beforeKit)
    assert.equal(await read('audioBreakPattern'), 2)
    assert.equal(await read('audioEuclid'), beatPresets['Star map'].audioEuclid)
    const breaks = mixer.locator('break-editor')
    assert.ok(await breaks.evaluate(el => el.scrollWidth <= el.clientWidth))
    await breaks.getByRole('img', { name: /The scissors/ }).waitFor()
    await breaks.getByRole('combobox', { name: 'Pattern', exact: true }).selectOption({ index: model.drumScores.length - 1 })
    assert.equal(await read('audioBreakPattern'), model.drumScores.length - 1)
    await breaks.getByRole('img', { name: model.drumScores.at(-1).name }).waitFor()
    await breaks.getByRole('slider', { name: 'Beat 3 velocity' }).press('Home')
    assert.equal(await read('audioBreakVelocity3'), 0)
    await slider('Snare trim').press('Home')
    assert.equal(await read('audioBreakSnare'), 0)
    await layout()
  })

  await journey('Sessions and instruments keep Master volume and explicit playback control', async () => {
    for (const name of ['Quay at dusk', 'Offshore current', 'Magnetic splice', 'Oxide dust', 'Last ferry home']) {
      await apply('Sound', name)
      assert.equal(await read('audioSynthPattern'), sessionPresets[name].audioSynthPattern)
      assert.equal(await read('audioTempo'), 108)
      assert.equal(await read('audioLevel'), 23)
    }
    await apply('Sound', 'Cloister at dusk')
    assert.equal(await read('audioChantGroup'), 1)
    assert.ok((await read('audioChant')) > 0)
    await visit('Chant', 'Source')
    await apply('Chant', 'Thai response')
    assert.equal(await read('audioChantStyle'), 1)
    assert.equal(await read('audioChantGroup'), 4)
    await select('Chant melody', { index: 3 })
    assert.equal(await read('audioChantStyle'), 3)
    await slider('Vowel movement').press('Home')
    assert.equal(await read('audioChantMotion'), 0)
    await power('Chant source').click()
    assert.equal(await read('audioChant'), 0)
    await visit('Synth', 'Source')
    await apply('Synth', 'Tape chords')
    assert.equal(await read('audioSynthPattern'), 4)
    assert.equal(await read('audioTempo'), sessionPresets['Cloister at dusk'].audioTempo)
    assert.equal(await read('audioSynthKeys'), 0)
    assert.equal(await read('audioSynthWow'), 0)
    await select('Pattern', { index: 0 })
    assert.equal(await read('audioSynthPattern'), 0)
    await apply('Sound', 'Divine Moment of Truth')
    await visit('Carrier', 'Source')
    assert.equal(await read('audioCarrierHz'), 440)
    const level = await read('audioCarrier')
    await apply('Carrier', 'Pure carrier')
    await slider('Beat offset').press('ArrowRight')
    assert.equal(await read('audioCarrierOffset'), 0.1)
    assert.equal(await read('audioCarrier'), level)
    await power('Carrier source').click()
    assert.equal(await read('audioCarrier'), 0)
    assert.equal(await read('audioLevel'), 23)
    assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
  })

  await journey('Grains retain keyboard play, freezing, routing and scrubbing on a narrow screen', async () => {
    await viewport(320, 700)
    const { checkGrainPanel } = await import('./grain-render.mjs')
    await checkGrainPanel(page, mixer, read)
    await layout()
  })

  await journey('Reverb and Master EQ support graph edits and independent Mid and Side curves', async () => {
    await visit('TapeB', 'ReturnReverb')
    await apply('Reverb', '’80s kit')
    assert.equal(await menu('Reverb space').inputValue(), '11')
    await select('Reverb space', '9')
    assert.equal(await read('audioRoom'), 9)
    await apply('Reverb', 'Endless observatory')
    assert.equal(await read('audioTail'), 60)
    await slider('Tail extension').press('ArrowLeft')
    assert.equal(await read('audioTail'), 59.9)
    await visit('Master', 'EQ')
    await apply('Master EQ', 'Warm tape')
    assert.equal(await read('audioEqTrim'), -2)
    await select('EQ band', '2')
    await slider('Gain').press('ArrowUp')
    assert.equal(await read('audioEqCGain'), 0.1)
    const graph = mixer.getByRole('img', { name: /Master EQ response/ })
    await graph.scrollIntoViewIfNeeded()
    const { width, height } = await graph.boundingBox()
    await graph.click({ position: { x: width / 2, y: height * 0.22 } })
    assert.ok(Math.abs((await read('audioEqCHz')) - 632) < 30)
    assert.ok((await read('audioEqCGain')) > 10)
    const gain = await read('audioEqCGain')
    await click('Undo EQ edit')
    assert.equal(await read('audioEqCGain'), 0.1)
    await click('Redo EQ edit')
    assert.equal(await read('audioEqCGain'), gain)
    await select('EQ mode', { label: 'Mid/Side' })
    await exact('M/S width', 122)
    await exact('Gain', 5)
    await click('Edit Side')
    await select('EQ band', '1')
    await exact('Gain', 4)
    assert.equal(await read('audioEqSideBGain'), 4)
    assert.equal(await read('audioEqCGain'), 5)
    await viewport(1440, 1160)
    await menu('EQ mode').scrollIntoViewIfNeeded()
    await screenshot('eq')
    const custom = await settings()
    await click('Swap curves')
    assert.equal(await read('audioEqBGain'), 4)
    assert.equal(await read('audioEqSideCGain'), 5)
    await click('Undo EQ edit')
    await sameSettings(custom)
    await menu('Sound preset').focus()
    await menu('Sound preset').press('Escape')
    assert.equal(await button('Apply Sound preset').count(), 0)
    await sameSettings(custom)
    await apply('Sound', 'Dawn canopy')
    const after = await settings()
    for (const [key, value] of Object.entries(custom)) {
      if (/^audio(?:Eq|Level|Mix|Fx|Tape|Glue)/.test(key)) assert.equal(after[key], value, key)
    }
    await visit('Birds', 'Source')
    await click('Undo change')
    await sameSettings(custom)
    await apply('Sound', 'Dawn canopy')
    await exact('Master volume', 48)
    await click('Undo change')
    await sameSettings({ ...custom, audioLevel: 48 })
    await apply('Sound', 'Night relay')
    await mixer.evaluate(el => { el.scene = {} })
    assert.equal(await button('Undo change').count(), 0, 'Never undo one scene into another')
  })

  await journey('Tape edits stay with one channel or return while the sends stay on their source', async () => {
    await visit('Falls', 'Source')
    await exact('Falls · Return A send', -22.4)
    await exact('Falls · Return B send', -16.8)
    await exact('Falls · Dry gain', -3.1)
    await exact('Falls · Return A send', -36, 'Escape')
    assert.equal(await read('audioMixFallsTapeA'), -22.4)
    await visit('Falls', 'Tape')
    await apply('Falls tape', 'Slow dub')
    assert.ok(Object.keys(await lastEdit()).every((k) => k.startsWith('audioFxFallsTape')))
    assert.equal(await read('audioFxFallsTapeMix'), 100)
    assert.equal(await read('audioFxFallsTapeBypass'), 0)
    await click('7.5 IPS')
    await slider('Speed').press('ArrowRight')
    assert.equal(await read('audioFxFallsTapeSpeed'), 7.625)
    await exact('Trim', -4.5)
    assert.equal(await read('audioFxFallsTapeTrim'), -4.5)
    await exact('Tape mix', 41)
    await power('Tape').click()
    assert.equal(await read('audioFxFallsTapeBypass'), 1)
    await power('Tape').click()
    assert.equal(await read('audioFxFallsTapeMix'), 41)
    const beforeVU = await writes()
    await click('Meter tape input')
    assert.equal(await role('meter', 'Left tape input').count(), 1)
    assert.equal(await writes(), beforeVU)
    await visit('Chant','Source')
    const writing=await writes()
    await strip('TapeA').locator('.owner').click()
    await strip('Chant').locator('.owner').click()
    assert.equal(await editor.getAttribute('aria-label'),'Chant · Source')
    assert.equal(await editor.locator('sound-studio').count(),1)
    assert.equal(await writes(),writing,'Return navigation preserves the instrument without writing audio')
    await visit('TapeA', 'Tape')
    assert.equal(await power('Tape').count(), 1)
    await power('Tape').click()
    assert.equal(await read('audioTapeAHeadBypass'), 1)
    assert.equal(await read('audioTapeABypass'), 0)
    await power('Tape').click()
    assert.equal(await read('audioTapeAHeadBypass'), 0)
    assert.equal(await slider('Tape mix').count(), 0)
    assert.equal(await racks.locator('mix-strip[track=TapeA] audio-fader').getByRole('slider').count(), 2)
    assert.equal(await racks.locator('mix-strip[track=TapeA] strip-tone').getByRole('slider').count(), 4)
    await exact('Return A · Level', -4.5)
    await apply('Return A tape', 'Pocket tape')
    assert.ok(Object.keys(await lastEdit()).every((k) => k.startsWith('audioTapeA')))
    await exact('Flutter', 38.7)
    assert.equal(await read('audioTapeAFlutter'), 38.7)
    assert.equal(await read('audioTapeALevel'), -4.5)
    assert.equal(await read('audioMixFallsTapeA'), -22.4)
    assert.equal(await read('audioMixFallsDry'), -3.1)
    assert.equal(await read('audioTapeBypass'), 1)
    await screenshot('return')
    const before = await settings()
    await click('Clear sends to Return A')
    assert.equal(await read('audioMixFallsTapeA'), -60)
    assert.equal(await read('audioMixFallsTapeB'), -16.8)
    assert.equal(await strip('TapeA').locator('.status').innerText(), 'No open sends')
    await visit('TapeB', 'Tape')
    await click('Undo change')
    await sameSettings(before)
    await visit('TapeA', 'EQ')
    await apply('Return A EQ', 'Deep pool')
    assert.equal(await read('audioTapeAMid'), -3)
    await power('EQ').click()
    assert.equal(await read('audioTapeABypass'), 1)
    assert.equal(await read('audioTapeAFlutter'), 38.7)
    await click('Reset Return A strip')
    assert.equal(await read('audioTapeABypass'), 0)
    assert.equal(await read('audioTapeAMid'), 0)
    assert.equal(await read('audioTapeALevel'), -9)
    assert.equal(await read('audioMixFallsTapeA'), -22.4)
    await visit('Master', 'Tape')
    await click('Undo change')
    assert.equal(await read('audioTapeAMid'), -3)
    await apply('Master tape', 'Studio · 15')
    assert.equal(await read('audioTapeBypass'), 0)
    assert.equal(await read('audioFxFallsTapeMix'), 41)
    assert.equal(await read('audioTapeAFlutter'), 38.7)
    await slider('Tape mix').press('Home')
    assert.equal(await power('Tape').getAttribute('aria-checked'), 'false')
    await power('Tape').click()
    assert.equal(await read('audioTapeMix'), 100)
  })

  await journey('Glue handles self and external keys, zero mix, bypass, local scopes and undo', async () => {
    await visit('Chant', 'Glue')
    assert.equal(await menu('Bus glue key').inputValue(), '-1')
    assert.equal(await power('Glue').getAttribute('aria-checked'), 'false')
    await power('Glue').click()
    assert.equal(await read('audioFxChantGlueMix'), 100)
    await exact('Key low cut', 175)
    await select('Lookahead', '2')
    await select('Bus glue key', '0')
    assert.equal(await read('audioFxChantGlueSource'), 1)
    assert.equal(await read('audioFxChantGlueLookahead'), 2)
    assert.equal(await slider('Key low cut').count(), 0)
    await editor.getByText(/Waiting for an audio input/).waitFor()
    await select('Bus glue key', '-1')
    assert.equal(await read('audioFxChantGlueHPF'), 175)
    await apply('Chant Glue', 'Parallel lift')
    assert.ok(Object.keys(await lastEdit()).every((k) => k.startsWith('audioFxChantGlue')))
    assert.equal(await read('audioFxChantGlueMix'), 34)
    await power('Glue').click()
    assert.equal(await read('audioFxChantGlueBypass'), 1)
    await power('Glue').click()
    assert.equal(await read('audioFxChantGlueMix'), 34)
    await visit('TapeB', 'Glue')
    await apply('Return B Glue', 'Bass duck')
    assert.equal(await read('audioFxTapeBGlueSource'), 2)
    assert.equal(await read('audioGlueSource'), 0)
    await visit('Master', 'Glue')
    await apply('Master Glue', 'Light touch')
    assert.equal(await read('audioGlueRange'), 2)
    await visit('Chant', 'Glue')
    await click('Undo change')
    assert.equal(await read('audioGlueMix'), 0)
    assert.equal(await read('audioFxChantGlueMix'), 34)
    assert.equal(await read('audioFxTapeBGlueSource'), 2)
    await screenshot('glue')
  })

  await journey('Routing preserves signed modulation and distinct Mid and Side addresses across reload', async () => {
    const { key, route } = await mapSideGain()
    for (const source of ['B', 'C', 'D']) await click('LFO ' + source + ' · Gain')
    const beforeSC = await writes()
    await checkSidechain(button('Sidechain · Gain'), key, 'ArrowDown')
    assert.equal(await writes(), beforeSC)
    assert.equal((await read('routes'))[key], 15)
    assert.equal((await read('routes')).audioMixChantMid, undefined)
    await route.click()
    await click('Disconnect')
    assert.equal((await read('routes'))[key], 14)
    await route.click()
    assert.equal((await read('routeAmounts'))[key][1], -1)
    const chantSend = { name: 'Chant · Return A send', exact: true }
    await strip('Chant').getByRole('slider', chantSend).focus()
    await click('LFO B · Chant · Return A send')
    assert.equal((await read('routes')).audioMixChantTapeA, 2)
    await apply('Chant EQ', 'Wide banks')
    await visit('Master', 'Limiter')
    await click('Undo change')
    assert.equal(await read('audioMixChantMid'), 5)
    assert.equal(await read(key), -3)
    await exact('Master volume', 32)
    await visit('Chant', 'Source')
    await exact('Chant · Return A send', -22.4)
    await click('Mute Chant')
    const saved = await settings()
    await mixer.evaluate((el) => sessionStorage.setItem('console', JSON.stringify(el.base)))
    await open()
    await sameSettings(saved)
    assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
    assert.equal(await button('Undo change').count(), 0)
    await visit('Chant', 'EQ')
    await click('Edit Side')
    await select('EQ band', '2')
    assert.equal(await slider('Gain').inputValue(), '-3')
    assert.equal(await button('LFO A · Gain').getAttribute('aria-pressed'), 'true')
    assert.equal(await slider('Master volume').inputValue(), '32')
    assert.equal(await strip('Chant').getByRole('slider', chantSend).inputValue(), '-22.4')
    assert.equal(await racks.getByRole('slider', chantSend).inputValue(), '-22.4')
    assert.equal(await strip('Chant').getByRole('button',{name:'Mute Chant'}).getAttribute('aria-pressed'), 'true')
  })

  await journey('Playback follows source, Master, mute and solo through dry and wet paths', async () => {
    // Poll unheld graph samples. The painted meter deliberately holds old
    // peaks and an instantaneous zero can occur between scheduled notes.
    const signal = async (expected, note) => {
      const levels = await mixer.evaluate(async (el, targets) => {
        const end = performance.now() + 4500
        let steady = 0
        let values
        do {
          await new Promise((resolve) => setTimeout(resolve, 32))
          values = Object.fromEntries(Object.keys(targets).map((id) => [id, Math.max(...el.peaks(id))]))
          const pass = Object.entries(targets).every(([id, audible]) =>
            audible ? values[id] > 0.0001 : values[id] < 0.00001)
          steady = pass ? steady + 1 : 0
        } while (steady < 4 && performance.now() < end)
        return { values, steady }
      }, expected)
      assert.equal(levels.steady, 4, note + ' ' + JSON.stringify(levels.values))
      console.log('Real console peaks', note, levels.values)
    }
    await visit('TapeB', 'ReturnReverb')
    await strip('TapeB').locator('input[data-setting=audioTapeBLevel]').press('Home')
    await click('Solo Falls')
    await visit('Chant', 'Source')
    await power('Chant source').click()
    const chant = await read('audioChant')
    assert.ok(chant > 0 && chant <= 80, `Chant starts at ${chant}`)
    assert.equal(await strip('Chant').locator('.status').innerText(), 'Other solo')
    assert.equal(await power('Master audio').getAttribute('aria-checked'), 'false')
    await power('Master audio').click()
    await signal({ Falls: true, Chant: false, Master: true }, 'Falls solo')
    await click('Clear solos')
    await click('Solo Chant')
    await signal({ Falls: false, Chant: true, Master: true }, 'Chant solo')
    await click('Mute Chant')
    await signal({ Chant: false, Master: false }, 'Muted solo')
    assert.equal(await read('audioChant'), chant)
    await click('Clear mutes')
    await power('Chant source').click()
    assert.equal(await read('audioChant'), 0)
    await click('Clear solos')
    await click('Solo Falls')
    await visit('Falls', 'EQ')
    await select('EQ mode', '1')
    await click('Edit Side')
    const unchanged = await writes()
    await editor.getByLabel('Solo curve').check()
    await editor.getByText(/Monitor solo · Side/).waitFor()
    await editor.getByLabel('Solo curve').press('Escape')
    assert.equal(await editor.getByLabel('Solo curve').isChecked(), false)
    await editor.getByRole('checkbox',{name:/^Solo band /}).check()
    await row('EQ').locator('header h3').first().dblclick()
    await visit('Falls', 'Tape')
    await visit('Falls', 'EQ')
    assert.equal(await editor.getByLabel('Solo curve').isChecked(), false)
    assert.equal(await writes(), unchanged)
    await signal({ Falls: true, Master: true }, 'Monitor dismissed')
    await slider('Master volume').press('Home')
    await signal({ Falls: true, Master: false }, 'Master at zero')
    await exact('Master volume', 42)
    await signal({ Falls: true, Master: true }, 'Restored volume')
    await exact('Falls · Return A send', -12)
    await strip('Falls').getByRole('slider',{name:'Falls · Dry gain'}).press('Home')
    await signal({ Falls: false, TapeA: true, TapeB: false, Master: true }, 'Wet A with dry off')
    await visit('TapeA', 'Tape')
    await screenshot('wet')
    await click('Mute Falls')
    await signal({ TapeA: false, Master: false }, 'Sender muted')
    await click('Clear mutes')
    await signal({ TapeA: true, Master: true }, 'Sender restored')
    await click('Mute Return A')
    await signal({ TapeA: false, Master: false }, 'Return muted')
    await click('Clear mutes')
    await exact('Falls · Dry gain', 0)
    await click('Solo Return B')
    await signal({ Falls: false, TapeA: false, TapeB: false, Master: false }, 'Soloed empty return')
    await click('Solo Return A')
    await signal({ Falls: false, TapeA: true, TapeB: false, Master: true }, 'Both returns solo')
    await click('Clear solos')
    assert.equal(await read('audioMixFallsSolo'), 0)
    assert.equal(await read('audioTapeASolo'), 0)
    assert.equal(await read('audioTapeBSolo'), 0)
    await signal({ Falls: true, TapeA: true, Master: true }, 'Sources and returns restored')
    const live = await settings()
    await power('Master audio').click()
    assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
    await sameSettings(live)
  })

  await journey('Mobile layout retains the edited track, fader entry and pinned Master', async () => {
    await visit('Chant', 'EQ')
    await select('EQ mode', '1')
    await click('Edit Side')
    const inBank = async (id) => {
      const bank = await mixer.locator('.console > .channels').boundingBox()
      const active = await strip(id).boundingBox()
      assert.ok(active.x >= bank.x - 1 && active.x + active.width <= bank.x + bank.width + 1,
        id + ' should be fully inside the scrollable bank ' + JSON.stringify({ active, bank }))
    }
    await viewport(390, 844)
    await inBank('Chant')
    const right = (await strip('Master').boundingBox()).x
    // A tap scrolls the window when its control lies at the edge, and takes
    // the console along. Within the mixer the console must stay in place.
    const depth = () => strip('Master').evaluate(el =>
      el.getBoundingClientRect().y - el.getRootNode().host.getBoundingClientRect().y)
    const fixed = await depth()
    await power('Chant source').tap()
    assert.equal(await menu('Sound preset').inputValue(), '', 'A Chant edit must not match a wildlife preset')
    assert.ok(await read('audioChant') > 0 && await read('audioChant') <= 80)
    await strip('Chant').getByRole('button',{name:'Solo Chant'}).tap()
    assert.equal(await read('audioMixChantSolo'), 1)
    await exact('Chant · Return A send', -22.4)
    await exact('Master volume', 34)
    assert.equal(await depth(), fixed)
    await screenshot('phone')
    await visit('TapeB', 'Tape')
    await inBank('TapeB')
    assert.equal((await strip('Master').boundingBox()).x, right)
    await layout()
    await visit('Chant', 'Glue')
    await layout()
    await viewport(320, 700)
    await visit('Chant', 'EQ')
    await inBank('Chant')
    await layout()
    await visit('Master', 'Limiter')
    await layout()
    await viewport(720, 450)
    await visit('Tekher', 'Tape')
    await inBank('Tekher')
    await layout()
    await viewport(1366, 768)
    await visit('Falls', 'Source')
    const pan = slider('Falls · Pan')
    await pan.scrollIntoViewIfNeeded()
    const { x, y, height, width } = await pan.boundingBox()
    const top = y + height / 2
    await page.mouse.move(x + width / 2, top)
    await page.mouse.down()
    await page.mouse.move(x + width / 2, top - 18, { steps: 3 })
    const halfway = await read('audioMixFallsPan')
    await page.mouse.move(x + width / 2, top - 40, { steps: 3 })
    assert.ok(halfway > 0 && halfway < await read('audioMixFallsPan'))
    await page.mouse.up()
    await pan.dblclick({ position: { x: 11, y: 10 } })
    assert.equal(await read('audioMixFallsPan'), 0)
    await layout()
  })

  await journey('Isolation covers all device banks on every source, return and Master', async () => {
    const initial = await settings()
    const legacy = /^(?:Bass|BassHz|Mid|MidHz|MidQ|Air|AirHz|Bypass)$/
    const tracks = [...mixerBuses.map(({ id }) => id), 'TapeA', 'TapeB', 'Master']
    for (const id of tracks) {
      const returning = id === 'TapeA' || id === 'TapeB'
      const stripPrefix = returning ? 'audio' + id : 'audioMix' + id
      const prefix = id === 'Master' ? 'audio' : 'audioFx' + id
      for (const [device, sample] of [['EQ', 'Wide banks'], ['Tape', 'Pocket tape'], ['Glue', 'Bass duck']]) {
        await visit(id, device)
        const picker = editor.locator('preset-picker')
        const bank = await picker.evaluate((el) => ({
          subject: el.subject,
          programs: el.recipes.map(({ patch }) => Object.keys(patch).sort()),
        }))
        const owns = (key) => {
          if (device === 'EQ') return key.startsWith(prefix + 'Eq') ||
            (id !== 'Master' && key.startsWith(stripPrefix) && legacy.test(key.slice(stripPrefix.length)))
          if (device === 'Glue') return key.startsWith(prefix + 'Glue')
          return returning ? key.startsWith(stripPrefix) && !legacy.test(key.slice(stripPrefix.length)) &&
            !/(?:Solo|Mute|Level|Room|Pan)$/.test(key) : key.startsWith(prefix + 'Tape')
        }
        const expected = bank.programs[0]
        assert.ok(expected.length > 0 && expected.every(owns), bank.subject)
        for (const keys of bank.programs) assert.deepEqual(keys, expected, bank.subject)
        await apply(bank.subject, sample)
        assert.deepEqual(Object.keys(await lastEdit()).sort(), expected, bank.subject)
        await click('Undo change')
      }
    }
    await sameSettings(initial)
    assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
  })
}

// Opt in alongside the browser tests. Unit tests stay usable without Chrome.
if (process.env.CASCADE_MIXER_PREFLIGHT === '1' && !process.env.CASCADE_AUDIO_BROWSER) {
  test('the mixer preflight checks insert ownership and mapped EQ limits without playback', async context => {
    const { launchChrome } = await import('./launch-chrome.mjs')
    const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
    try {
      const page = await browser.newPage({ hasTouch: true })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.route('https://cascade.test/', route =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mixer</title>' }))
      await testMixer(page, context, true)
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  })
}

if (process.env.CASCADE_AUDIO_BROWSER) {
  const { testPlaybackLife } = await import('./audio-lifecycle.mjs')
  testPlaybackLife(files)
  test('SCRIPTURE renders the dry voice, stereo echoes, long pauses and its own strip in Chrome', async () => {
    await import('./scripture-render.mjs')
  })
  test('SCRIPTURE lands its words on the bar through tempo, pitch, pauses, two decks and a sleeping timer in Chrome', async () => {
    await import('./scripture-cadence-render.mjs')
  })
  test('PAN•FORD fades its echo with its scene, stays bounded and ends on request in Chrome', async () => {
    await import('./pan-ford-render.mjs')
  })
  test('Chrome edits the channel mixer, shared devices and pinned Master', async (context) => {
    const { launchChrome } = await import('./launch-chrome.mjs')
    const browser = await launchChrome({ channel: 'chrome', headless: true })
    try {
      const page = await browser.newPage({ hasTouch: true })
      const errors = []
      page.on('pageerror', (error) => { errors.push(error.message); console.error(error) })
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) errors.push(message.text())
      })
      await page.route('https://cascade.test/**', async (route) => {
        const file = new URL(route.request().url()).pathname.slice(1)
        if (!file) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mixer</title>' })
        assert.ok(files.includes(file), file)
        return route.fulfill({ contentType: 'audio/wav', body: await readFile('packages/waterfall-core/public/' + file) })
      })
      await context.test('Reverb inserts on strips, returns and Master render independently', async () => {
        const { checkReverbInsert } = await import('./reverb-insert-render.mjs')
        await page.goto('https://cascade.test/')
        await checkReverbInsert(page)
      })
      await testMixer(page, context)
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  })
  test('Chrome renders self and external Bus glue while keeping the Mix detector upstream', async () => {
    const { checkGlue } = await import('./glue-browser.mjs')
    await checkGlue()
  })
  test('Chrome renders the studio online and offline', async () => {
    const { launchChrome } = await import('./launch-chrome.mjs')
    const browser = await launchChrome({ channel: 'chrome', headless: true })
    const data = Object.fromEntries(
      await Promise.all(files.map(async (file) => [file, await readFile('packages/waterfall-core/public/' + file)])),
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
          await renderPlayback(page, source)
          const blends = await import('./brief-blend-render.mjs')
          await blends.checkBriefBlend(page, source)
          await blends.checkHiddenBlend(page, source)
          await blends.checkRestoredLevels(page, source)
          await (await import('./sankyoku-damp-render.mjs')).checkSankyokuDamping(page, source)
          await (await import('./tone-pools-render.mjs')).checkTonePools(page)
          await (await import('./bar-entry-render.mjs')).checkBarEntry(page, source)
          await checkGrainRender(page)
          const { checkTapeRender } = await import('./tape-render.mjs')
          await checkTapeRender(page)
          const { checkReturnRender } = await import('./return-render.mjs')
          await checkReturnRender(page)
          const { checkConverterRender } = await import('./converter-render.mjs')
          await checkConverterRender(page)
          const { checkEffectChains } = await import('./effect-chains-render.mjs')
          await checkEffectChains(page)
          await (await import('./delay-eq-render.mjs')).checkDelayEQ(page)
          await (await import('./moving-delays.mjs')).checkMovingDelays(page)
          await (await import('./rack-levels.mjs')).checkRackLevels(page, source)
          await checkEqualizer(page, source)
          await (await import('./mastering-render.mjs')).checkMastering(page, source)
          await (await import('./delay-bypass-render.mjs')).checkDelayBypass(page)
          await checkChannelTone(page, source, mixerBuses)
          await (await import('./analog-render.mjs')).checkAnalogRender(page, source)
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
          const levels = {}, wallLevels = {}, silenceClocks = {}
          const measure = async (key, duration) => {
            const wall = performance.now(), clock = ctx.currentTime
            const lost = ctx.playbackStats?.underrunDuration
            await new Promise((resolve) => setTimeout(resolve, duration))
            analyser.getFloatTimeDomainData(samples)
            const wallPeak = Math.max(...samples.map(Math.abs))
            // A device resume can leave the audio clock behind the page.
            // Measure the full fade, but fail if playback never catches up.
            const until = clock + duration / 1000
            const deadline = wall + 5000
            while (ctx.currentTime < until) {
              if (performance.now() >= deadline) throw Error(`Audio clock stopped during ${key}`)
              await new Promise(resolve => setTimeout(resolve, Math.max(5, (until - ctx.currentTime) * 1000)))
            }
            analyser.getFloatTimeDomainData(samples)
            wallLevels[key] = wallPeak
            levels[key] = Math.max(...samples.map(Math.abs))
            // Record the wall time and how much of the
            // fade the device could actually render during the wait.
            if (['muted solo', 'paused', 'muted'].includes(key)) {
              silenceClocks[key] = {
                wallMs: Math.round(performance.now() - wall),
                audioMs: Math.round((ctx.currentTime - clock) * 1000),
                lostMs: lost === undefined ? undefined : Math.round((ctx.playbackStats.underrunDuration - lost) * 1000),
              }
            }
          }
          // Check actual stereo taps and isolation before any effects ring out.
          const left = {
            ...audioPresets.Falls,
            audioMixFallsPan: -100,
            audioMixFallsSolo: 1,
            audioTapeBLevel: -60,
          }
          audio.update(14, 4, false, left)
          const taps = ['Master', 'Falls', 'Field']
          for (const id of taps) audio.meterLevels(id)
          await measure('solo left', 360)
          const meterPeaks = taps.map((id) => [...audio.meterLevels(id)])
          // Wall time must not tear down a running fade when a device
          // temporarily stops the audio clock. Resume the same voice rack.
          const channel = audio.insert('Falls')
          await ctx.suspend()
          audio.mute()
          await new Promise(resolve => setTimeout(resolve, 250))
          await audio.resume()
          audio.update(14, 4, false, left)
          if (!channel || audio.insert('Falls') !== channel || audio.output.context !== ctx)
            throw Error('Mute retired a cue while the audio clock was suspended')
          const metrics = audio.timing
          const native = ctx.playbackStats
          if (!native && metrics.underruns !== undefined) throw Error('Unobserved underruns')
          if (native?.totalDuration > 0 && (metrics.underruns !== native.underrunEvents ||
            metrics.underrunDuration !== native.underrunDuration)) throw Error('Mismatched playback statistics')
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
            audioTapeBLevel: -60,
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
            audio.update(14, 4, false, { ...audioPresets.IDM, ...room, audioTapeBLevel: -1 })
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
          const weights = audio.studio.fade.weights
          audio.close()
          if (weights.some(weight => weight.curve !== null)) throw Error('A closed mixer retained a crossfade curve')

          // Render each generator in isolation so a ringing room or drone
          // from an earlier preset cannot hide a broken voice.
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
          for (const key of ['audioChoir', 'audioCalls', 'audioPulse', 'audioMacaw']) {
            const rate = 24000
            const render = new OfflineAudioContext(2, rate * 4, rate)
            const nodes = audioNodes(render)
            const silent = nodes.gain(0)
            const bus = render.destination
            const layer = createSoundscape(nodes, { Choir: bus, Drums: bus, Birds: bus }, silent)
            const settings = {
              ...audioPresets.Falls,
              [key]: 80,
              audioDrift: 12,
              audioLevel: 50,
              audioMacawStrike: 0,
              routes: { audioMacawStrike: 16 },
              audioMacawChance: 100,
            }
            layer.update(settings)
            if (key === 'audioMacaw') layer.update({ ...settings, audioMacawStrike: 100 })
            layer.schedule(settings, 0.2, 0.34)
            if (key === 'audioPulse') layer.pulse(settings, 0, 0.2)
            const buffer = await render.startRendering()
            const peak = (ear, a = 0, b = 4) =>
              buffer
                .getChannelData(ear)
                .subarray(rate * a, rate * b)
                .reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
            levels[key] = Math.max(peak(0), peak(1))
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
          // four independent tracks to detect crosstalk between dry and Return B.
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
          const unity = await route(Object.fromEntries(mixerBuses.map(({id})=>['audioMix'+id+'TapeB', 0])))
          const isolate = await route({
            audioMixFallsSolo: 1,
            audioMixFallsTapeB: -60,
            audioMixFallsPan: -100,
            audioMixFieldSolo: 1,
            audioMixFieldDry: -60,
            audioMixFieldTapeB: 0,
            audioMixFieldPan: 100,
            audioMixBirdsSolo: 1,
            audioMixBirdsMute: 1,
            audioMixGrainsSolo: 1,
            audioMixGrainsDry: -6,
            audioMixGrainsTapeB: 3,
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
              audioTapeBLevel: 0,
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
            silenceClocks, wallLevels,
            levels,
            tones,
            decay,
            wetPeaks,
            voices,
            decoded,
            track,
            startup,
            step,
            prevented,
            eqError: Math.max(...errors),
            meterPeaks,
            unity,
            isolate,
          }
        }, source)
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
        for (const [key, peak] of [...Object.entries(report.wallLevels), ...Object.entries(report.levels)]) {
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
