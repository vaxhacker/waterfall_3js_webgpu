import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const bundle = (contents, metafile = false) => build({
  stdin: { resolveDir: process.cwd(), contents }, format: 'esm', platform: 'node', bundle: true, write: false, metafile,
})
const { outputFiles } = await bundle(`
  export * from './src/sim/arrival'
  export { mixerBuses, mixKey } from './src/sim/mixer'
  export { applyPatch } from './src/sim/recipe'
  export { defaults, preset, presets } from './src/sim/settings'
  export { bank, readySounds } from './build/ready-sounds.mjs'
`)
const { applyPatch, arrival, arrive, bank, defaults, forgetArrivals, levelsTaken, mixKey, mixerBuses, playing, preset, presets,
  readySounds } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const measured = JSON.parse(await readFile('src/sim/arrival-levels.json', 'utf8'))
const loudness = (key, name, level) => measured[key][name] + 20 * Math.log10(level / 100)
const stripOf = (key) => mixerBuses.find(({ sources }) => sources.includes(key)).id

test('every source and every ready-made sound has been measured', () => {
  assert.deepEqual(Object.keys(measured).sort(), [...new Set(bank.map(({ key }) => key))].sort())
  for (const { key, name } of bank)
    assert.ok(measured[key][name] > -60 && measured[key][name] < 0, `${key} ${name || 'as it starts'}: ${measured[key][name]}`)
  // The first two sound only with macaws or a water forge in the scene. DTMF
  // has not been measured: its window brings its own volume.
  for (const { id, sources } of mixerBuses) for (const key of sources)
    assert.ok(measured[key] || ['audioMacaw', 'audioHammer', 'audioDtmf'].includes(key), `${id} has ${key}`)
})

test('over the usual water every sound comes in equally loud', () => {
  const water = playing(defaults), found = []
  for (const [key, sounds] of Object.entries(readySounds)) {
    if (key === 'audioField') continue
    for (const { name } of sounds) {
      const level = arrival(defaults, key, name), against = loudness(key, name, level) - water
      // PAN•FORD plays deep sines, which come in 6 LU higher.
      if (level < 80) found.push([against - (key === 'audioPanFord' ? 6 : 0), `${key} ${name} ${level}`])
      else assert.ok(level === 80 && against < -7, `${key} ${name} could be louder`)
    }
  }
  found.sort(([a], [b]) => a - b)
  assert.ok(found[0][0] > -9 && found.at(-1)[0] < -5, `${found[0]} … ${found.at(-1)}`)
  assert.ok(found.at(-1)[0] - found[0][0] < 1.5, `${found[0]} … ${found.at(-1)}`)
})

test('the level follows what already plays, and the strip that is muted does not count', () => {
  const quiet = applyPatch(defaults, { audioRoar: 20, audioSpray: 10, audioDrops: 5, audioField: 0 })
  assert.ok(arrival(quiet, 'audioSynth') < arrival(defaults, 'audioSynth'))
  const muted = applyPatch(defaults, { audioMixFallsMute: 1, audioMixFieldMute: 1 })
  assert.equal(playing(muted), -Infinity)
  const alone = arrival(muted, 'audioSynth')
  assert.ok(alone > 0 && alone <= arrival(quiet, 'audioSynth'), 'alone it is still heard')
  assert.equal(arrival({ ...defaults, audioSynth: 90 }, 'audioSynth'), arrival(defaults, 'audioSynth'), 'its own old level does not count')
})

test('each one that joins stays near the others and the sum does not run away', () => {
  let s = defaults
  const before = playing(s), keys = Object.keys(readySounds).filter((key) => key !== 'audioField')
  for (const key of keys) {
    const [{ name }] = readySounds[key], rest = playing(s, key), level = arrival(s, key, name), own = loudness(key, name, level)
    if (level < 80) assert.ok(own < rest && own > rest - 14, `${key} is ${(own - rest).toFixed(1)} against the others`)
    s = applyPatch(s, { [key]: level })
  }
  assert.ok(playing(s) - before < 8, `${keys.length} instruments add ${(playing(s) - before).toFixed(1)} dB`)
})

test('only a silent instrument, or one that nobody has set, takes a level', () => {
  forgetArrivals()
  const sound = { audioCityTone: 40 }, [first, second] = readySounds.audioCity.map(({ name }) => name)
  assert.deepEqual(arrive({ ...defaults, audioCity: 31 }, 'audioCity', first, sound), sound, 'a level of the scene stays')
  assert.deepEqual(arrive({ ...defaults, routes: { audioCity: 1 } }, 'audioCity', first, sound), sound, 'an LFO has it')
  let s = applyPatch(defaults, arrive(defaults, 'audioCity', first, sound))
  assert.equal(s.audioCity, arrival(defaults, 'audioCity', first))
  assert.equal(s.audioCityTone, 40)
  const next = arrive(s, 'audioCity', second, sound)
  levelsTaken(next)
  assert.equal(next.audioCity, arrival(defaults, 'audioCity', second), 'the next sound finds its own')
  s = applyPatch(s, next)
  // Somebody moves it, even back to where it was: from now on it stays.
  levelsTaken({ audioCity: s.audioCity + 9 })
  levelsTaken({ audioCity: s.audioCity })
  assert.deepEqual(arrive(s, 'audioCity', first, sound), sound)
  const again = applyPatch(defaults, arrive(defaults, 'audioCity', first, sound))
  forgetArrivals()
  assert.deepEqual(arrive(again, 'audioCity', second, sound), sound, 'a scene that brings the same number keeps it')
})

test('Undo goes back to a level that came from here, and what a hand has set stays', () => {
  const key = 'audioNoise', own = arrival(defaults, key, 'Sheet brass')
  const pick = (s, name) => {
    const patch = arrive(s, key, name, {})
    levelsTaken(patch)
    return applyPatch(s, patch)
  }
  const hand = (s, level) => {
    levelsTaken({ [key]: level })
    return applyPatch(s, { [key]: level })
  }
  const start = () => { forgetArrivals(); return pick(defaults, 'Wire whistle') }
  let s = start()
  pick(s, 'Steady hiss')
  assert.equal(pick(s, 'Sheet brass')[key], own, 'after Undo of a pick')
  s = start()
  hand(s, 20)
  assert.equal(pick(s, 'Sheet brass')[key], own, 'after Undo of the fader')
  s = start()
  assert.equal(pick(hand(s, 33), 'Sheet brass')[key], 33)
  assert.equal(pick(hand(s, s[key]), 'Sheet brass')[key], s[key], 'the same number by hand')
  forgetArrivals()
})

test('a strip that is turned up and a sound without a name do not come in louder', () => {
  const up = applyPatch(defaults, { audioMixSynthDry: 6 }), heard = (s, name) => loudness('audioSynth', 'Two panes', arrival(s, 'audioSynth', name))
  assert.ok(heard(up, 'Two panes') + 6 < heard(defaults, 'Two panes') + .5)
  for (const { name } of readySounds.audioSynth) assert.ok(loudness('audioSynth', name, arrival(defaults, 'audioSynth')) < -24.5, name)
})

test('scenes and the sound engine know nothing of it', async () => {
  const { metafile } = await bundle(`export { SoundMixer } from './src/sim/sound-morph'; export { presets } from './src/sim/settings'; export * from './src/sim/random'`, true)
  assert.deepEqual(Object.keys(metafile.inputs).filter((path) => path.includes('arrival')), [])
  assert.ok(presets.length > 500 && preset(0))
})

test('measured arrivals use available dry gain and leave headroom on the source', () => {
  const points = []
  for (const [key, sounds] of Object.entries(readySounds)) {
    if (key === 'audioField') continue
    const ranked = sounds.toSorted((a,b) => measured[key][a.name] - measured[key][b.name])
    for (const { name } of [ranked[0], ranked.at(-1)]) {
      forgetArrivals()
      const dry = mixKey(stripOf(key), 'Dry')
      const before = arrival(defaults, key, name), patch = arrive(defaults, key, name, {})
      const db = patch[dry] ?? 0
      const gain = db + 20 * Math.log10(patch[key] / before)
      assert.ok(db >= 0 && db <= 6 && patch[key] <= 80 && gain >= -.1 && gain <= 6.01)
      assert.ok(loudness(key, name, patch[key]) + db <= (key === 'audioPanFord' ? -18.8 : -24.8))
      points.push({ key, name, before, level: patch[key], db, gain })
    }
  }
  const capped = points.filter(p => p.level === 80).length
  const lifted = points.filter(p => p.gain > .1).length
  console.log('Estimated from the measured bank', { sounds: points.length, originalCap: points.filter(p => p.before === 80).length, capped, lifted })
  for (const p of points.filter(p => p.gain > .1))
    console.log(p.key, p.name, p.before, '→', p.level, 'Dry', p.db, 'dB, direct gain', p.gain.toFixed(1), 'dB')
  assert.ok(capped <= 15 && lifted >= 18)
  forgetArrivals()
})

test('dedicated dry gain belongs to the hand, mappings, shared strips and authored balances first', () => {
  const key = 'audioRainmaker', dry = 'audioMixRainmakerDry'
  const pick = (s, name = 'Glass seeds') => {
    const patch = arrive(s, key, name, {})
    levelsTaken(patch)
    return applyPatch(s, patch)
  }
  forgetArrivals()
  const quiet = pick(defaults)
  assert.ok(quiet[dry] >= 5)
  assert.equal(pick(quiet)[dry], quiet[dry])
  assert.equal(pick(quiet, 'Monsoon')[dry], 0)
  assert.equal(pick(quiet, 'unknown')[dry], 0)
  levelsTaken({ [dry]: 0 })
  assert.equal(pick(defaults)[dry], 0)
  forgetArrivals()
  assert.equal(pick({ ...defaults, [dry]: -12 })[dry], -12)
  assert.equal(pick({ ...defaults, [dry]: 3 })[dry], 3)
  assert.equal(pick({ ...defaults, routes: { [dry]: 1 } })[dry], 0)
  assert.equal(pick({ ...defaults, routes: { macro1: 1 }, macroMap: [{ targets: [{ key: dry }] }] })[dry], 0)
  assert.equal(pick({ ...defaults, routes: { macro1: 1 }, macroMap: [{ targets: [{ key }] }] })[key], 0)
  assert.equal(pick({ ...defaults, audioMixFallsDry: 6 })[dry], 0)
  assert.equal(arrive(defaults, 'audioPanFord', 'Standing water', {}).audioMixPanFordDry, undefined)
  assert.equal(arrive(defaults, 'audioBeat', 'Undertow', {}).audioMixDrumsDry, undefined)
  assert.equal(arrive(defaults, 'audioBirdsong', 'Riverbank', {}).audioMixBirdsDry, undefined)
  forgetArrivals()
})

test('water that never reaches the pool leaves space for a quieter arrival', () => {
  const mist = { ...defaults, boilAway: 1, audioDrops: 0 }
  assert.equal(playing(mist), -Infinity)
  assert.ok(arrival(mist, 'audioSynth') < arrival(defaults, 'audioSynth'))
})
