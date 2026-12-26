// How a reading falls over the bars, and the short text that keeps its words.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['instruments/scripture/scripture-cadence', 'instruments/scripture/scripture-design', 'instruments/scripture/scripture-phrase', 'instruments/scripture/scripture-words', 'settings/settings', 'scenes/sharing/config', 'settings/later-settings', 'tours/tours', 'modulation/modulation']
      .map(name => `export * from './src/simulation/${name}'`).join('\n'),
  },
  platform: 'node', format: 'esm', bundle: true, write: false, minify: true, target: 'es2022',
  loader: { '.webp': 'dataurl' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const cuts = m.scriptureCuts.map((_, i) => i)
const scene = (patch = {}) => ({ ...m.scripture.defaults, audioTempo: 96, audioSwing: 0, scriptureWords: '', ...patch })
const span = s => 15 / s.audioTempo * 2 ** (s.audioScripturePitch / 12)
const lead = (part, s) => (part.beat - part.from) / span(s)
const tail = (part, s) => (part.end - part.beat) / span(s)
const compose = (cut, s, n = 0) => m.composeLine(cut, m.startingPhrase(cut, n).seed, s)

test('every word has a cut, a beat and an end, in that order', () => {
  let words = 0
  for (const i of cuts) {
    const { words: said, starts, beats, ends, joins } = m.scriptureLine(i)
    assert.ok([starts, beats, ends].every(list => list.length === said.length))
    for (const [n, start] of starts.entries()) {
      assert.ok(start >= 0 && start <= beats[n] && beats[n] < ends[n] && ends[n] <= (starts[n + 1] ?? m.scriptureCuts[i].seconds), `${m.scriptureCuts[i].file} ${said[n]}`)
      words++
    }
    assert.ok([...joins].every(n => n > 0 && n < said.length))
  }
  assert.equal(words, 505)
})

test('the landing word falls on the bar at any tempo, pitch, swing and cadence', () => {
  for (const cut of cuts) for (const audioScriptureLand of [0, 1, 2]) for (const audioScriptureCadence of m.scriptureCadences.keys())
    for (const [audioTempo, audioScripturePitch, audioSwing] of [[40, -12, 0], [84, 0, 28], [126, -4, 12], [200, 12, 50]]) {
      const s = scene({ audioScriptureLand, audioScriptureCadence, audioTempo, audioScripturePitch, audioSwing, audioScriptureTurns: 60 })
      const line = m.scriptureLine(cut)
      const word = [0, line.words.length - 1, line.subject.at(-1)][audioScriptureLand]
      const score = compose(cut, s)
      const landed = score.parts.find(part => part.at === 0 && part.kind === 'word')
      assert.equal(landed?.beat, line.beats[word], `${m.scriptureCuts[cut].file} ${line.words[word]}`)
    }
})

test('no slice starts before the last one is over', () => {
  let seed = 1
  const roll = (low, high) => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    return low + (high - low) * seed / 2 ** 32
  }
  for (let n = 0; n < 6000; n++) {
    const s = scene({ audioTempo: roll(40, 200), audioSwing: roll(0, 50), audioScripturePitch: roll(-12, 12), audioScriptureLand: Math.floor(roll(0, 3)),
      audioScriptureCadence: Math.floor(roll(0, 5)), audioScripturePull: roll(0, 100), audioScriptureTurns: roll(0, 100) })
    const cut = Math.floor(roll(0, 44)), { parts, start, close, end } = compose(cut, s, n)
    assert.ok(start <= 0 && close <= end && end - start < 700)
    for (const [i, part] of parts.entries()) {
      assert.ok(part.from < part.beat + 1e-9 && part.beat < part.end && part.end <= part.to && part.level > 0 && part.level <= 1)
      const next = parts[i + 1]
      if (next) assert.ok(next.at - lead(next, s) >= part.at + tail(part, s) - 1e-6, `${n} ${part.kind} ${next.kind}`)
    }
  }
})

test('the amount moves words from where they were read onto the cadence', () => {
  const places = [[0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 11, 14], Array.from({ length: 12 }, (_, i) => i * 4 / 3), [0, 4, 8, 12], [0, 2, 4, 6, 8, 10, 12, 14]]
  for (const cut of cuts) for (const [audioScriptureCadence, beats] of places.entries()) {
    const s = scene({ audioScriptureCadence, audioScriptureTurns: 0, audioScripturePull: 100, audioSwing: 30 })
    const { parts } = compose(cut, s)
    assert.deepEqual(parts.flatMap(p => Array.from({ length: p.last - p.word + 1 }, (_, i) => p.word + i)), m.scriptureLine(cut).words.map((_, i) => i))
    for (const { at } of parts) {
      const beat = (at % 16 + 16) % 16
      assert.ok(beats.some(b => Math.abs(b + (b % 2 === 1 ? .3 : 0) - beat) < 1e-6 || Math.abs(b + 16 - beat) < 1e-6), `${beat} in ${m.scriptureCadences[audioScriptureCadence]}`)
    }
    if (audioScriptureCadence === 4) continue
    const read = compose(cut, { ...s, audioScripturePull: 0 }).parts
    for (const [i, part] of read.entries()) if (i)
      assert.ok(Math.abs((part.at - read[i - 1].at) * span(s) - (part.beat - read[i - 1].beat)) < 1e-6, 'zero keeps the reader’s own timing')
  }
})

test('a seed gives one score, and Word changes says how much differs', () => {
  const s = scene({ audioScriptureTurns: 100 })
  const kinds = new Set(), scores = new Set()
  for (let n = 0; n < 40; n++) {
    const score = compose(0, s, n)
    assert.deepEqual(score, compose(0, { ...s }, n))
    scores.add(JSON.stringify(score))
    for (const part of score.parts) kinds.add(part.kind)
  }
  assert.ok(scores.size > 20)
  assert.deepEqual([...kinds].sort(), ['again', 'closing', 'stutter', 'word'])
  const plain = compose(0, { ...s, audioScriptureTurns: 0 }, 3)
  assert.deepEqual(plain, compose(0, { ...s, audioScriptureTurns: 0 }, 19))
  const answers = compose(0, scene({ audioScriptureCadence: 4, audioScriptureTurns: 0 })).parts.map(part => part.side)
  assert.ok(answers[0] === 1 && answers.at(-1) === -1, 'the reply comes from the other side')
})

test('a word set to repeat or rest is heard that way', () => {
  const words = m.markWords('', 0, { states: [0, 0, 1, 0, 0, 2] })
  const { parts } = compose(0, scene({ scriptureWords: words, audioScriptureTurns: 0 }))
  assert.deepEqual(parts.filter(part => part.word === 2).map(part => part.kind), ['word', 'again'])
  assert.deepEqual(parts.filter(part => part.word === 5).map(part => part.kind), ['rest'])
  const picked = compose(0, scene({ scriptureWords: m.markWords('', 0, { land: 4, states: [] }), audioScriptureLand: 2 }))
  assert.equal(picked.parts.find(part => part.at === 0).word, 4)
})

test('the words of a reading are kept in a few letters', () => {
  assert.equal(m.markWords('', 0, { states: [] }), '')
  assert.equal(m.markWords('', 0, { land: undefined, states: [0, 0, 1] }), 'AAB')
  let text = ''
  const kept = new Map()
  for (const cut of cuts) {
    const { words } = m.scriptureLine(cut)
    const marks = { land: cut % 3 ? cut % words.length : undefined, states: words.map((_, i) => (i * 7 + cut) % 3) }
    text = m.markWords(text, cut, marks)
    kept.set(cut, marks)
  }
  for (const [cut, { land, states }] of kept) {
    const marks = m.wordMarks(text, cut)
    assert.equal(marks.land, land)
    assert.deepEqual(states.map((_, i) => marks.states[i] ?? 0), states)
  }
  for (const cut of cuts) text = m.markWords(text, cut, { states: [] })
  assert.equal(text, '')
  for (const bad of ['A', 'AA', 'AAA', 'BAB.AAB', 'AAB.AAB', 'AAw', '~AB', 'A9', 'sAB', 3, null, undefined])
    assert.throws(() => m.readWords(bad), String(bad))
})

test('older scenes stay in Free and their files and links say nothing new', () => {
  const fresh = [...Object.keys(m.scriptureRhythm.defaults), 'scriptureWords']
  const at = 3, s = m.preset(at)
  for (const key of fresh) assert.ok(key in m.laterDefaults && !(key in m.presetPatch(at, s)), key)
  assert.ok(m.presets.every((_, i) => !m.inTime(m.preset(i)) && m.preset(i).scriptureWords === ''))
  const old = structuredClone(s)
  for (const key of fresh) delete old[key]
  assert.deepEqual(m.validateSettings(old), m.validateSettings(s))
  const scriptureWords = m.markWords('', 5, { land: 3, states: [2] })
  const patch = JSON.parse(JSON.stringify(m.presetPatch(at, { ...s, scriptureWords, audioScriptureTiming: 1 })))
  assert.deepEqual([patch.scriptureWords, patch.audioScriptureTiming], [scriptureWords, 1])
  assert.equal(m.restorePatch(at, patch, () => Error('invalid')).scriptureWords, scriptureWords)
  assert.throws(() => m.validateSettings({ ...s, scriptureWords: 'rubbish' }))
})

test('echo notes follow the tempo and never outgrow the delay', () => {
  const free = scene()
  assert.equal(m.timedEchoes(free), free)
  const timed = scene({ audioScriptureTiming: 1, audioTempo: 120 })
  assert.deepEqual([m.timedEchoes(timed).audioScriptureLeft, m.timedEchoes(timed).audioScriptureRight], [375, 500])
  for (let audioTempo = 40; audioTempo <= 200; audioTempo++) for (const note of m.scriptureNotes.keys()) {
    const { audioScriptureLeft: ms } = m.timedEchoes({ ...timed, audioTempo, audioScriptureLeftNote: note })
    if (!note) assert.equal(ms, timed.audioScriptureLeft)
    else assert.ok(ms >= 75 && ms <= 1800 && Number.isInteger(Math.log2(m.scriptureNotes[note][1] * 15000 / audioTempo / ms)))
  }
})

test('Eight readings recalls the programs and puts the landing words over the kick', async () => {
  const tour = m.parseTour(await readFile(new URL('../docs/audio/scripture-tour.json', import.meta.url), 'utf8'))
  const words = ['light', 'dust', 'nights', 'Deep', 'Behold', 'wine', 'Orion', 'deep']
  const heard = new Set()
  assert.equal(tour.cues.length, words.length)
  for (const [i, { settings: s, scene, keepVolume }] of tour.cues.entries()) {
    const program = m.scripturePresets.find(p => Object.entries(p.patch).every(([k, v]) => s[k] === v))
    assert.ok(program && !heard.has(program.name), scene)
    heard.add(program.name)
    assert.ok(keepVolume && s.altar && s.audioBeat && s.audioScripture && s.audioScriptureTiming, scene)
    assert.equal(s.audioScriptureCollection, m.scriptureCollections.indexOf('Single'))
    const cut = s.audioScriptureCut, line = m.scriptureLine(cut)
    const landing = compose(cut, s).parts.find(p => p.at === 0 && p.kind === 'word')
    assert.equal(m.letters(line.words[line.beats.indexOf(landing.beat)]), m.letters(words[i]), scene)
    const frame = tick => m.modulate(s, tick * 15 / s.audioTempo, { readTick: () => tick })
    for (const tick of [0, 16]) assert.ok(frame(tick).sigil > s.sigil, scene)
    assert.ok(Array.from({ length: 32 }, (_, tick) => frame(tick).altarTrim).some(x => x > s.altarTrim), scene)
    assert.deepEqual(s.chainLanes, { sigil: 30, altarTrim: 31 })
  }
})
