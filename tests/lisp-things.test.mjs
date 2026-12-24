import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { read } from './src/sim/lisp'
      export { SceneLisp, fieldNamed, lispName } from './src/ui/scene-lisp'
      export { things } from './src/ui/lisp-things'
      export { legacyColorKey } from './src/sim/material-edits'
      export { controls, defaults, preset, presets } from './src/sim/settings'
      export { applyPatch } from './src/sim/recipe'
      export { editMapping, liveSettings } from './src/sim/modulation'
      export { presetPatch, readTourPatch } from './src/sim/config'
      export { EditHistory } from './src/sim/edit-history'
      export { stepWords } from './src/ui/step-words'
      export { mixerBuses } from './src/sim/strip-catalog'
      export { tours, cueSettings } from './src/sim/tours'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const still = { ...m.defaults, routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
const run = (line, at = still, lisp = new m.SceneLisp()) => lisp.run(line, at)
const texts = (line, at) => run(line, at).lines.map(({ text }) => text)
const says = (line, at) => texts(line, at).join('\n')
/** The scene after a line, as the app makes it. */
const after = (line, at = still) => {
  const { lines, patch } = run(line, at)
  assert.ok(!lines.some(({ wrong }) => wrong), `${line}: ${lines[0]?.text}`)
  return m.applyPatch(at, patch)
}
const refuses = (line, why, at) => {
  const { lines, patch, glides } = run(line, at)
  assert.deepEqual([patch, glides.size, lines[0].wrong], [{}, 0, true], line)
  assert.match(lines[0].text, why, line)
}

test('things have names of their own', () => {
  for (const [name, { example, note }] of Object.entries(m.things)) {
    assert.equal(m.fieldNamed(name), undefined)
    assert.ok(note)
    after(example)
  }
  assert.match(says('(defun track () 1)'), /track already means something/)
  // What someone called so before stays theirs.
  const lisp = new m.SceneLisp()
  lisp.restore(['(defun track (n) (flow n))'])
  assert.deepEqual(lisp.run('(track 3)', still).patch, { flow: 3 })
  assert.equal(lisp.hint('(track ', still), '')
})
test('a thing lists all of its kind, and a click goes on with one', () => {
  assert.equal(says('(length (track))'), String(m.mixerBuses.length))
  assert.equal(says('(car (lfo))'), 'A')
  for (const kind of ['lfo', 'track']) {
    const { lines } = run(`(${kind})`)
    assert.equal(lines.length, m.things[kind].all().length)
    for (const { fill, note } of lines) {
      assert.ok(note)
      after(`${fill})`)
    }
  }
  const { note } = run('(lfo)', after("(lfo 'b :shape \"Saw\" :rate 2 :depth 40 :drives '(flow mist))")).lines[1]
  assert.equal(note, 'Saw, 2 Hz, depth 40%, moves flow, mist')
  assert.match(run('(track)', { ...still, audioPad: 0, audioMixDroneMute: 1 }).lines.find(({ text }) => text === "(track 'drone)").note, /^Drone, 0 dB, muted, source off$/)
})
test('one part is read, and one or several are changed', () => {
  const at = { ...still, rateA: 0.5, depthA: 30, audioMixDroneDry: -6 }
  assert.deepEqual(texts("(lfo 'a :rate)", at), ['0.5'])
  assert.deepEqual(texts("(track 'drone :level)", at), ['-6'])
  assert.deepEqual(run("(lfo 'a :rate 2)", at).patch, { rateA: 2 })
  assert.deepEqual(run("(lfo 'a :rate 2 :depth 40 :shape \"saw\" :sync t)", at).patch, { rateA: 2, depthA: 40, shapeA: 'Saw', syncA: true })
  assert.deepEqual(texts("(lfo 'a :rate 2 :depth 40)", at), ['rate-a 2 Hz', 'depth-a 40%'])
  assert.deepEqual(run("(track 'drone :level -12 :pan 30 :echo -20 :reverb 0 :mid 3 :mid-hz 700)", at).patch,
    { audioMixDroneDry: -12, audioMixDronePan: 30, audioMixDroneTapeA: -20, audioMixDroneTapeB: 0, audioMixDroneMid: 3, audioMixDroneMidHz: 700 })
  // The value of a change is what was set last, as with a setting.
  assert.deepEqual(run("(flow (lfo 'a :depth 40 :rate 2))", at).patch, { depthA: 40, rateA: 2, flow: 2 })
  // Without the parentheses, by text, and for several in turn.
  assert.deepEqual(run("lfo 'a :rate 2", at).patch, { rateA: 2 })
  assert.deepEqual(run('(lfo "A" :rate 2)', at).patch, { rateA: 2 })
  assert.deepEqual(run("(dolist (x '(a b)) (lfo x :rate (+ (lfo x :rate) 1)))", { ...at, rateB: 3 }).patch, { rateA: 1.5, rateB: 4 })
})
test('switches of the mixer take t and nil, and read back so', () => {
  for (const [word, dial] of [['mute', 'Mute'], ['solo', 'Solo'], ['bypass', 'Bypass']]) {
    const key = `audioMixDrone${dial}`
    assert.deepEqual(run(`(track 'drone :${word} t)`).patch, { [key]: 1 })
    assert.deepEqual(run(`(track 'drone :${word} nil)`, { ...still, [key]: 1 }).patch, { [key]: 0 })
    assert.deepEqual([says(`(track 'drone :${word})`), says(`(track 'drone :${word})`, { ...still, [key]: 1 })], ['nil', 't'])
    refuses(`(track 'drone :${word} 1)`, /takes t or nil\. Nothing changed/)
    // The long name still takes its number.
    assert.deepEqual(run(`(${m.lispName(key)} 1)`).patch, { [key]: 1 })
  }
  assert.equal(says("(lfo 'a :sync)"), 'nil')
})
test('every track answers to a plain name, and to the one people see', () => {
  for (const [name, id] of [['drone', 'Drone'], ['pan-ford', 'PanFord'], ['recording', 'Field'], ['field', 'Field'], ['bad-math', 'Tekher'], ['steel-pan', 'Steel'], ['brin', 'Brin'], ['wf-2080', 'Wf2080']])
    assert.deepEqual(run(`(track '${name} :level -9)`).patch, { [`audioMix${id}Dry`]: -9 }, name)
  assert.deepEqual(run('(track 2815 :level -9)').patch, { audioMixCityDry: -9 })
  const plain = m.things.track.all().map(({ name }) => name)
  assert.equal(new Set(plain).size, m.mixerBuses.length)
})
test('what does not fit is explained, and nothing changes', () => {
  const at = after("(lfo 'a :drives '(flow))")
  for (const [line, why] of [
    ["(lfo 'a :rate 2 :depth 900)", /^depth-a takes 0 to 100%\. Nothing changed\.$/], ["(track 'drone :level 20)", /audio-mix-drone-dry takes -60 to 6 dB/],
    ["(lfo 'a :shape \"Plaid\")", /^shape-a takes "Sine"/], ["(lfo 'a :sync 3)", /sync-a takes t or nil/],
    ["(lfo 'x)", /There is no LFO x\. \(lfo\) lists them/], ["(track 'bass :level 2)", /There is no track bass\. \(track\) lists them/],
    ['(lfo :rate 2)', /Say which LFO first/], ["(lfo 'a 2)", /words with a colon/], ["(lfo 'a nil)", /words with a colon/], ["(lfo 'a :speed 2)", /There is no :speed here.*:rate/],
    ["(lfo 'a :rate 2 :depth)", /^:depth needs a value/], ["(lfo 'a :rate :over 4)", /^:rate needs a value/], ["(lfo 'a :over 4)", /Say what should move/],
    ["(lfo 'a :rate 2 :over 900)", /up to 600/], ["(lfo 'a :rate 2 :over 'x)", /up to 600/], ["(lfo 'a :shape \"Saw\" :over 3)", /:shape can’t move gradually\. Leave out :over/], ["(track 'drone :mute t :over 3)", /:mute can’t move gradually/],
    ["(lfo 'a :drives '(rock-height))", /can’t move rock-height\. Nothing changed/], ["(lfo 'a :drives '(mist sky))", /can’t move sky/], ["(lfo 'a :drives '(mist flwo))", /There is no flwo/], ["(lfo 'a :drives 3)", /:drives takes a list/], ["(lfo 'a :drives '(3))", /3 is none/],
    ["(lfo 'a :amounts '((flow . 140)))", /flow takes an amount from -100 to 100%/], ["(lfo 'a :amounts '(flow mist))", /flow takes an amount/], ["(lfo 'a :amounts 40)", /:amounts takes a list/],
    ["(lfo 'a :ranges '((flow :min 90)))", /:min takes 0 to 24 for flow/], ["(lfo 'a :ranges '((flow :min 9 :max 2)))", /:min can’t be above :max/], ["(lfo 'a :ranges '((flow :low 9)))", /A range has :min, :max, :scale, and :curve/], ["(lfo 'a :ranges '((flow :min)))", /:min takes/],
    ["(mist 40) (lfo 'a :rate 4 :drives '(mist)) (flow 99)", /flow takes/],
  ]) refuses(line, why, at)
  assert.deepEqual(at.routes, { flow: 1 })
})
test(':over moves the numbers, and says which parts it can’t', () => {
  const { glides, patch, lines } = run("(lfo 'a :rate 4 :depth 40 :over 3)")
  assert.deepEqual([[...glides], patch], [[['rateA', { to: 4, seconds: 3 }], ['depthA', { to: 40, seconds: 3 }]], {}])
  assert.deepEqual(lines.map(({ text, note }) => [text, note]), [['rate-a 4 Hz', 'in 3 s'], ['depth-a 40%', 'in 3 s']])
  const mixed = run("(lfo 'a :rate 4 :shape \"Saw\" :drives '(mist) :over 3)")
  assert.deepEqual([mixed.glides.size, mixed.patch], [1, { shapeA: 'Saw', routes: { mist: 1 } }])
  assert.ok(mixed.lines.some(({ text }) => text === ':shape and :drives can’t move gradually, so they change at once'))
  // Parts that are so already are not worth a word.
  assert.ok(!/gradually/.test(says("(lfo 'a :rate 4 :shape \"Sine\" :over 3)")))
  // Reading a part on its way gives where it goes, also by its long name.
  assert.equal(run("(lfo 'a :rate 4 :over 3) (flow (lfo 'a :rate)) (mist (rate-a))").patch.mist, 4)
  assert.equal(run("(rate-a 4 :over 3) (lfo 'a :rate 2)").glides.size, 0)
  assert.equal(run("(track 'drone :level -30 :mute t :over 2)").glides.get('audioMixDroneDry').to, -30)
})
test('a list of settings connects those, and leaves everyone else alone', () => {
  const at = {
    ...still, routes: { flow: 1 | 2 | 16, mist: 1, wind: 2, bloom: 16 }, chainLanes: { flow: 2, bloom: 1 },
    routeAmounts: { flow: { 1: -0.4, 2: 0.5, 16: 0.2 }, mist: { 1: 0.3 } }, routeRanges: { mist: { 1: { min: 5, max: 9, curve: 2, scale: 1.5 } }, flow: { 2: { min: 1, max: 2, curve: 1, scale: 1 } } },
  }
  assert.equal(says("(lfo 'a :drives)", at), '(flow mist)')
  const next = after("(lfo 'a :drives '(flow ripple))", at)
  assert.deepEqual(next.routes, { flow: 1 | 2 | 16, wind: 2, bloom: 16, ripple: 1 })
  for (const part of ['routeAmounts', 'routeRanges', 'chainLanes']) assert.deepEqual(next[part], at[part])
  // It is what the letters of the app do: connected again, its old amount and range count again.
  assert.equal(says("(lfo 'a :drives '(flow mist))", next), 'LFO A moves flow (-40%), mist (30%, 5 to 9)')
  assert.deepEqual(after("(lfo 'a :drives nil)", at).routes, { flow: 2 | 16, wind: 2, bloom: 16 })
  assert.equal(says("(lfo 'a :drives nil)", at), 'LFO A moves nothing')
  // One name, text, and names twice. The history gets no step for what is so already.
  assert.deepEqual(after("(lfo 'c :drives 'flow)").routes, { flow: 4 })
  assert.deepEqual(after('(lfo \'d :drives (list "Flow" \'flow \'rate-a))').routes, { flow: 8, rateA: 8 })
  assert.deepEqual(run("(lfo 'a :drives (lfo 'a :drives))", at).patch, {})
  assert.deepEqual(run("(lfo 'a :drives nil) (lfo 'a :drives '(flow mist))", { ...still, routes: { flow: 1, mist: 1 } }).patch, {})
  // The width of falls that run down rock is held, as at the sockets.
  const rock = m.presets.findIndex((_, i) => { const s = m.preset(i); return s.slideRun > 0 && !run("(lfo 'a :drives '(lip))", s).patch.routes })
  assert.ok(rock >= 0)
  refuses("(lfo 'a :drives '(lip))", /can’t move lip now\. Modulation rests here/, { ...m.preset(rock), routes: {} })
})
test('amounts and ranges change with the app’s own edit', () => {
  const at = after("(lfo 'a :depth 50 :drives '(flow mist))")
  assert.equal(says("(lfo 'a :amounts)", at), '((flow . 100) (mist . 100))')
  assert.equal(says("(lfo 'a :ranges)", at), 'nil')
  const { chainLanes: _, ...edited } = { ...m.editMapping(at, { key: 'mist', bit: 1, amount: -0.4 }) }
  assert.deepEqual(run("(lfo 'a :amounts '((mist . -40)))", at).patch, { routeAmounts: edited.routeAmounts })
  assert.deepEqual(run("(lfo 'a :amounts '(mist -40))", at).patch, { routeAmounts: edited.routeAmounts })
  // A range begins as it does in the app: from end to end, with the scale that fits the depth.
  const ranged = after("(lfo 'a :ranges '((flow :min 2 :max 9)))", at)
  assert.deepEqual(ranged.routeRanges, { flow: { 1: { min: 2, max: 9, curve: 1, scale: 2 } } })
  assert.equal(says("(lfo 'a :ranges)", ranged), '((flow :min 2 :max 9 :scale 2 :curve 1) (mist))')
  assert.deepEqual(after("(lfo 'a :ranges '((flow :max 12 :curve 2)))", ranged).routeRanges, { flow: { 1: { min: 2, max: 12, curve: 2, scale: 2 } } })
  assert.deepEqual(after("(lfo 'a :ranges '(flow))", ranged).routeRanges, {})
  assert.deepEqual(after("(lfo 'a :ranges nil)", ranged).routeRanges, {})
  // Like the amount in the app, these connect too.
  assert.deepEqual(after("(lfo 'b :amounts '((wind . 25)))", at).routes, { flow: 1, mist: 1, wind: 2 })
  assert.deepEqual(after("(lfo 'a :amounts (mapcar (lambda (p) (cons (car p) (/ (cdr p) 4))) (lfo 'a :amounts)))", at).routeAmounts, { flow: { 1: 0.25 }, mist: { 1: 0.25 } })
})

/** Everything that makes one LFO of a scene, without its letter. */
const oscillator = (s, id) => {
  const bit = 1 << 'ABCD'.indexOf(id)
  const parts = ['rate', 'depth', 'phase', 'division', 'shape', 'sync', 'envelope', 'attack', 'decay', 'sustain', 'hold', 'release', 'loop'].map((part) => s[part + id])
  const wires = Object.keys(s.routes).filter((key) => s.routes[key] & bit).sort()
    .map((key) => [key, Number((s.routeAmounts[key]?.[bit] ?? 1).toPrecision(9)), s.routeRanges[key]?.[bit] ?? null])
  return JSON.stringify([parts, wires.map(([key, amount, range]) => [key, amount, range && [range.min, range.max, range.scale, range.curve]])])
}
test('a copy is the same LFO, with its waveform and its connections', () => {
  const lisp = new m.SceneLisp()
  let copied = 0
  const scenes = [...m.presets.map((_, i) => () => m.preset(i)), ...m.tours.flatMap(({ cues }) => cues.map((cue) => () => m.cueSettings(cue, m.defaults)))]
  const seen = new Set()
  for (const make of scenes) {
    const s = make()
    const from = ['A', 'B', 'C', 'D'].find((id) => Object.values(s.routes).some((mask) => mask & (1 << 'ABCD'.indexOf(id))))
    if (!from || seen.has(oscillator(s, from))) continue
    seen.add(oscillator(s, from))
    const to = 'ABCD'['ABCD'.indexOf(from) ^ 1]
    const [a, b] = [from, to].map((id) => id.toLowerCase())
    const ways = seen.size % 20 ? [`(lfo '${b} (lfo '${a}))`] : [`(apply 'lfo '${b} (lfo '${a}))`, `(lfo '${b} (lfo '${a}))`, lisp.run(`(lfo '${a})`, s).lines[0].fill.replace(`'${a}`, `'${b}`)]
    for (const line of ways) {
      const { patch, lines } = lisp.run(line, s)
      assert.ok(!lines[0]?.wrong, `${line}: ${lines[0]?.text}`)
      const next = m.applyPatch(s, patch)
      assert.equal(oscillator(next, to), oscillator(s, from), line)
      for (const id of 'ABCD') if (id !== to) assert.equal(oscillator(next, id), oscillator(s, id), `${line} leaves ${id}`)
      // It can be saved, and is in a link.
      m.readTourPatch(JSON.parse(JSON.stringify({ $mix: 1, routes: next.routes, routeAmounts: next.routeAmounts, routeRanges: next.routeRanges })))
    }
    copied++
  }
  assert.ok(copied > 100, `${copied} different LFOs`)
})
test('a copy puts right what the other one had before', () => {
  const at = {
    ...still, rateA: 3, shapeA: 'Hold', envelopeA: true, routes: { flow: 1 | 2, mist: 1, wind: 2 },
    routeAmounts: { flow: { 1: 0.07, 2: 0.9 }, mist: { 2: -0.5 } }, routeRanges: { flow: { 2: { min: 1, max: 2, curve: 1, scale: 1 } }, mist: { 2: { min: 1, max: 2, curve: 1, scale: 1 } } },
  }
  const next = after("(lfo 'b (lfo 'a))", at)
  assert.equal(oscillator(next, 'B'), oscillator(at, 'A'))
  assert.equal(oscillator(next, 'A'), oscillator(at, 'A'))
  assert.equal(oscillator(after("(lfo 'b (lfo 'a) :phase 180)", at), 'B'), oscillator({ ...at, phaseA: 180 }, 'A'))
  // Only what became different is named. The two begin with another depth, phase and division.
  assert.deepEqual(texts("(lfo 'b (lfo 'a))", at), ['LFO B moves flow (7%), mist', 'rate-b 3 Hz', 'depth-b 12%', 'phase-b 0°', 'division-b 4', 'shape-b Hold', 'envelope-b on'])
  const glide = run("(lfo 'b (lfo 'a) :over 4)", at)
  assert.deepEqual([glide.glides.get('rateB'), glide.patch.shapeB], [{ to: 3, seconds: 4 }, 'Hold'])
})
test('a copy of a track is the same track', () => {
  const at = { ...still, audioMixDroneDry: -12, audioMixDronePan: 30, audioMixDroneMute: 1, audioMixDroneMidHz: 700, audioMixDroneBypass: 1 }
  const next = after("(apply 'track 'bells (track 'drone))", at)
  for (const key of Object.keys(at).filter((name) => name.startsWith('audioMixDrone'))) assert.equal(next[key.replace('Drone', 'Bells')], at[key], key)
  assert.equal(next.audioPad, at.audioPad)
})
test('a line can load a scene, change it both ways and read it back', () => {
  const scene = m.presets.findIndex((_, i) => Object.values(m.preset(i).routes).some((mask) => mask & 1))
  const { name } = m.presets[scene]
  const line = `(rate-a 9) (lfo 'a :drives '(wind)) (scene "${name}") (rate-a 3) (lfo 'a :rate (+ (rate-a) 1)) (lfo 'a :drives (cons 'rate-b (lfo 'a :drives))) (list (lfo 'a :rate) (rate-a) (car (lfo 'a :drives)))`
  const { visit, patch, lines } = run(line)
  assert.equal(visit, scene, lines[0].text)
  const loaded = m.preset(scene), next = m.applyPatch(loaded, patch)
  assert.equal(next.rateA, 4)
  assert.deepEqual(next.routes, { ...loaded.routes, rateB: (loaded.routes.rateB ?? 0) | 1 })
  assert.equal(lines.filter(({ text }) => text.startsWith('LFO A moves')).length, 1)
  // Only the scene's own connections count, not the ones made before it came.
  assert.ok(!('wind' in patch.routes) || 'wind' in loaded.routes)
  // A liquid that brings other settings, in the middle.
  const mixed = "(lfo 'a :drives '(flow)) (liquid \"Honey\") (viscosity (* 2 (viscosity))) (lfo 'a :rate 2)"
  const honey = after(mixed)
  assert.deepEqual([honey.routes, honey.rateA, honey.viscosity], [{ flow: 1 }, 2, 2 * m.applyPatch(still, { liquid: 'Honey' }).viscosity])
  assert.match(says("(undo) (lfo 'a :drives '(flow))", still), /history/i)
})
test('the history takes connections back, and says so', () => {
  const at = m.preset(0)
  const history = new m.EditHistory(0, at)
  const next = m.applyPatch(at, run("(lfo 'a :drives '(flow mist)) (lfo 'a :amounts '((mist . 40)))", at).patch)
  assert.ok(history.edit(history.line, next))
  const step = history.step(history.line.at)
  assert.match(m.stepWords(step).effect, /automation changed/)
  const before = history.state(0, at), again = history.state(step.id, at)
  assert.deepEqual([before.routes, again.routes, again.routeAmounts], [at.routes, next.routes, next.routeAmounts])
  // And a scene saved with them opens with them.
  const opened = { ...m.preset(0), ...m.readTourPatch(JSON.parse(JSON.stringify(m.presetPatch(0, next)))) }
  assert.deepEqual([opened.routes, opened.routeAmounts], [next.routes, next.routeAmounts])
})
test('the prompt completes the names, words and choices of a thing', () => {
  const lisp = new m.SceneLisp()
  const at = (text, scene = still) => {
    const caret = text.indexOf('|'), line = text.replace('|', '')
    const { from, to, typed, agreed, options } = lisp.complete(line, caret, scene)
    const put = (insert, end = to) => line.slice(0, from) + insert + line.slice(end)
    return { tab: agreed ? put(agreed, options.length > 1 ? from + typed.length : to) : line, names: options.map(({ text }) => text), notes: options.map(({ note }) => note) }
  }
  for (const [line, next] of [
    ['(lf|', '(lfo '], ["(track 'dro|", "(track 'drone "], ['(track dro|', "(track 'drone "], ["(lfo 'a :ra|", "(lfo 'a :ra"], ["(lfo 'a :rat|", "(lfo 'a :rate "], ["(lfo 'a :rat| 2)", "(lfo 'a :rate 2)"], ["lfo 'a :rat|", "lfo 'a :rate "],
    ["(lfo 'a :shape |", "(lfo 'a :shape "], ["(lfo 'a :shape sa|", "(lfo 'a :shape \"Saw\""], ["(lfo 'a :shape \"sa|\")", "(lfo 'a :shape \"Saw\")"],
    ["(lfo 'a :rate 2 :ov|", "(lfo 'a :rate 2 :over "], ["(lfo 'a :drives '(fire-vis|", "(lfo 'a :drives '(fire-vis"], ["(lfo 'a :drives '(flow viscosi|", "(lfo 'a :drives '(flow viscosity "],
    ["(lfo 'a :drives '(flow) :amo|", "(lfo 'a :drives '(flow) :amounts "], ["(lfo 'a :rate (visc|", "(lfo 'a :rate (viscosity "],
  ]) assert.equal(at(line).tab, next, line)
  assert.deepEqual(at("(lfo '|").names, ['a', 'b', 'c', 'd'])
  assert.equal(at("(track '|").names.length, m.mixerBuses.length)
  assert.deepEqual(at("(track 'drone :mute |").names, ['t', 'nil'])
  assert.ok(['Sine', 'Saw', 'Hold'].every((shape) => at("(lfo 'a :shape |").names.includes(shape)))
  assert.deepEqual(at("(lfo 'a |").names.slice(0, 5), [':rate', ':depth', ':phase', ':division', ':shape'])
  assert.ok(!at("(lfo 'a :rate 2 |").names.includes(':rate') && at("(lfo 'a :rate 2 |").names.includes(':over') && !at("(lfo 'a :shape \"Saw\" |").names.includes(':over'))
  assert.equal(at("(lfo 'a :rat|").notes[0], `${still.rateA} Hz`)
  // Only what an LFO can move, and each once.
  const { names } = at("(lfo 'a :drives '(flow |")
  assert.ok(names.length > 1000 && names.includes('mist') && !names.includes('flow') && !names.includes('rock-height') && !names.includes('sky') && !names.includes('find'))
  assert.deepEqual(at("(lfo 'a :amounts '((|", after("(lfo 'a :drives '(flow mist))")).names, ['flow', 'mist'])
  // A call in the same place takes anything.
  assert.ok(at("(lfo 'a :drives (|").names.includes('find'))
  // For a name that is only known when it runs, the words still fit.
  assert.deepEqual([at("(lfo x :rat|").tab, at("(track (car l) :lev|").tab], ["(lfo x :rate ", "(track (car l) :level "])
  assert.equal(at("(lfo 'b (lfo 'a) :pha|").tab, "(lfo 'b (lfo 'a) :phase ")
  for (const line of ["(lfo 'a :rate |", "(lfo 'a :rate 2 :over |", "(lfo 'a :speed |"]) assert.deepEqual(at(line).names, [], line)
})
test('the prompt says what a part is and what it takes', () => {
  const lisp = new m.SceneLisp()
  for (const [line, hint] of [
    ["(lfo 'a :rate ", `${still.rateA} Hz now, takes 0.01 to 12 Hz`], ["(lfo 'a :rate 2 :depth ", `${still.depthA}% now, takes 0 to 100%`], ["(track 'drone :mute ", 'off now, takes t or nil'],
    ['(lfo ', "'a, 'b, 'c, 'd"], ["(lfo 'a ", ':rate, :depth, :phase, :division and 12 more'], ["(lfo 'a :rate 2 :over ", 'seconds, up to 600'], ["(lfo 'a :drives ", "nothing now, takes a list such as '(flow mist)"],
    ["(lfo x :rate ", 'takes 0.01 to 12 Hz'], ["(lfo 'b (lfo 'a) :phase ", `${still.phaseB}° now, takes 0 to 360°`], ["(lfo '", ''], ["(lfo 'b (lfo 'a) ", ''], ["(lfo 'a :rate 2 ", ''], ["(lfo 'a :speed ", ''], ["(lfo 'a :rate 2", ''], ["(lfo 'a :shape \"", ''],
  ]) assert.equal(lisp.hint(line, still), hint, line)
  assert.match(lisp.hint('(track ', still), /^'falls, 'field, 'birds, 'crickets and \d+ more$/)
})
test('no short line about things holds the page for long', () => {
  const lisp = new m.SceneLisp()
  for (const line of ["(dotimes (i 100000) (lfo 'a))", "(dotimes (i 100000) (track))", "(dotimes (i 100000) (lfo 'b (lfo 'a)))", "(dotimes (i 100000) (lfo 'a :drives '(flow mist)))", `(lfo 'a :drives '(${Object.keys(m.controls).filter((key) => !m.legacyColorKey(key)).map(m.lispName).join(' ')}))`,
    `(lfo 'a :amounts (mapcar (lambda (x) (cons x 40)) '(${Array.from({ length: 4000 }, () => 'flow mist wind').join(' ')})))`]) {
    // The processor's time, because the clock also counts waiting for others.
    const start = process.cpuUsage()
    lisp.run(line, still)
    const { user, system } = process.cpuUsage(start)
    assert.ok(user + system < 10e6, `${line.slice(0, 60)} took ${Math.round((user + system) / 1000)} ms`)
  }
})
test('(setf) and (incf) change a part of a thing', () => {
  const at = after("(lfo 'a :rate 2 :depth 40)")
  assert.equal(after("(setf (lfo 'a :rate) 4 (track 'drone :mute) t)", at).rateA, 4)
  assert.equal(after("(setf (track 'drone :mute) t)").audioMixDroneMute, 1)
  assert.equal(after("(incf (lfo 'a :depth) 10)", at).depthA, 50)
  assert.equal(after("(dolist (x '(a b)) (incf (lfo x :rate) .5))", at).rateA, 2.5)
  assert.deepEqual(after("(setf (lfo 'a :drives) '(flow))").routes, { flow: 1 })
  // All of one at once is a copy.
  assert.equal(after("(setf (lfo 'b) (lfo 'a))", at).depthB, 40)
  refuses("(setf (lfo 'a :depth) 900)", /depth-a takes 0 to 100/)
  refuses("(setf (lfo 'e :depth) 9)", /no LFO e/)
})
